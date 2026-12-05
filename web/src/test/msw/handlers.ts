/**
 * MSW Handlers for API Mocking
 * Mock all backend API endpoints for testing
 */

import { http, HttpResponse } from 'msw';
import { setupServer, SetupServer } from 'msw/node';
import type {
  Profile,
  ProfileSkill,
  Skill,
  CreateProfileRequest,
  MatchRequest,
  MatchResponse,
  MatchedSkill,
  ResumeGenerationRequest,
  KeywordExtractionResponse,
  UrlFetchResponse,
  HealthCheckResponse,
  ListSkillsResponse,
} from '../../types';

// Mock data factories
let profileIdCounter = 1;
let skillIdCounter = 1;

const mockSkills: Skill[] = [
  { id: 1, source_id: 1, type_id: 1, name: 'Go', description: 'Go programming language' },
  { id: 2, source_id: 1, type_id: 1, name: 'Python', description: 'Python programming language' },
  {
    id: 3,
    source_id: 1,
    type_id: 1,
    name: 'JavaScript',
    description: 'JavaScript programming language',
  },
  {
    id: 4,
    source_id: 1,
    type_id: 1,
    name: 'TypeScript',
    description: 'TypeScript programming language',
  },
  { id: 5, source_id: 1, type_id: 2, name: 'React', description: 'React JavaScript library' },
  { id: 6, source_id: 1, type_id: 3, name: 'Docker', description: 'Docker container platform' },
  {
    id: 7,
    source_id: 1,
    type_id: 3,
    name: 'Kubernetes',
    description: 'Kubernetes container orchestration',
  },
  { id: 8, source_id: 1, type_id: 4, name: 'PostgreSQL', description: 'PostgreSQL database' },
  { id: 9, source_id: 1, type_id: 4, name: 'SQLite', description: 'SQLite embedded database' },
  { id: 10, source_id: 1, type_id: 5, name: 'Git', description: 'Git version control system' },
];

const mockProfiles: Profile[] = [
  {
    id: profileIdCounter++,
    name: 'Main Profile',
    email: 'main@example.com',
    created_at: '2024-01-01T00:00:00Z',
    updated_at: '2024-01-01T00:00:00Z',
  },
];

// Create a mock profile
function createMockProfile(overrides: Partial<CreateProfileRequest> = {}): Profile {
  return {
    id: profileIdCounter++,
    name: overrides.name || 'Test Profile',
    email: overrides.email || 'test@example.com',
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };
}

// Create mock profile skills
function createMockProfileSkills(_profileId: number, skillNames: string[]): ProfileSkill[] {
  return skillNames.map((name) => {
    const skill = mockSkills.find((s) => s.name === name);
    return {
      id: skillIdCounter++,
      skill_id: skill?.id,
      proficiency: 'Expert',
      years_experience: 5,
      skill_name: name,
    };
  });
}

// Reset counters for clean state between tests
export function resetMockData(): void {
  profileIdCounter = 1;
  skillIdCounter = 1;
}

// API endpoint handlers

export const handlers = [
  // GET /api/profiles - List all profiles
  http.get('/api/profiles', () => {
    return HttpResponse.json(mockProfiles satisfies Profile[]);
  }),

  // POST /api/profiles - Create a new profile
  http.post('/api/profiles', async ({ request }) => {
    const body = (await request.json()) as CreateProfileRequest;
    const profile = createMockProfile(body);
    mockProfiles.push(profile);
    return HttpResponse.json(profile satisfies Profile, { status: 201 });
  }),

  // GET /api/profiles/:id - Get a specific profile
  http.get('/api/profiles/:id', ({ params }) => {
    const { id } = params;
    const profile = mockProfiles.find((p) => p.id === Number(id));
    if (!profile) {
      return HttpResponse.json({ error: 'Profile not found' }, { status: 404 });
    }
    return HttpResponse.json(profile satisfies Profile);
  }),

  // PUT /api/profiles/:id - Update a profile
  http.put('/api/profiles/:id', async ({ params, request }) => {
    const { id } = params;
    const updates = (await request.json()) as Partial<Profile>;
    const index = mockProfiles.findIndex((p) => p.id === Number(id));
    if (index === -1) {
      return HttpResponse.json({ error: 'Profile not found' }, { status: 404 });
    }
    mockProfiles[index] = {
      ...mockProfiles[index],
      ...updates,
      updated_at: new Date().toISOString(),
    };
    return HttpResponse.json(mockProfiles[index] satisfies Profile);
  }),

  // GET /api/profiles/:id/skills - List profile skills
  http.get('/api/profiles/:id/skills', ({ params }) => {
    const { id } = params;
    if (Number(id) === 1) {
      return HttpResponse.json(
        createMockProfileSkills(1, [
          'Go',
          'Python',
          'Docker',
          'Kubernetes',
        ]) satisfies ProfileSkill[]
      );
    }
    return HttpResponse.json([] satisfies ProfileSkill[]);
  }),

  // POST /api/profiles/:id/skills - Add skill to profile
  http.post('/api/profiles/:id/skills', async ({ params, request }) => {
    void params;
    const body = (await request.json()) as { name: string; proficiency?: string; years?: number };
    const skill = mockSkills.find((s) => s.name === body.name) || {
      id: skillIdCounter++,
      source_id: 1,
      type_id: 6,
      name: body.name,
    };
    const newSkill: ProfileSkill = {
      id: skillIdCounter++,
      skill_id: skill.id,
      proficiency: body.proficiency || 'Expert',
      years_experience: body.years || 5,
      skill_name: skill.name,
    };
    return HttpResponse.json([newSkill] satisfies ProfileSkill[], { status: 201 });
  }),

  // POST /api/extract-keywords - Extract keywords from text
  http.post('/api/extract-keywords', async ({ request }) => {
    const body = (await request.json()) as { text: string };
    const text = body.text || '';
    const keywords = text
      .toLowerCase()
      .split(/[\s,;.!?]+/)
      .filter((word) => word.length > 3 && word.length < 30)
      .filter((word, index, self) => self.indexOf(word) === index);
    return HttpResponse.json({ keywords } satisfies KeywordExtractionResponse);
  }),

  // POST /api/match - Match profile to keywords
  http.post('/api/match', async ({ request }) => {
    const body = (await request.json()) as MatchRequest;
    const matchedSkills: MatchedSkill[] = [];
    const unmatchedKeywords: string[] = [];

    body.keywords.forEach((keyword) => {
      const skill = mockSkills.find(
        (s) =>
          s.name.toLowerCase() === keyword.toLowerCase() ||
          s.name.toLowerCase().includes(keyword.toLowerCase())
      );
      if (skill) {
        matchedSkills.push({
          profile_skill_id: skill.id,
          skill_id: skill.id,
          skill_name: skill.name,
          match_score: 0.95,
          match_type: 'exact',
        });
      } else {
        unmatchedKeywords.push(keyword);
      }
    });

    const response: MatchResponse = {
      matched_skills: matchedSkills,
      unmatched_keywords: unmatchedKeywords,
      missing_skills: [],
    };
    return HttpResponse.json(response satisfies MatchResponse);
  }),

  // POST /api/resume/generate - Generate resume
  http.post('/api/resume/generate', async ({ request }) => {
    const body = (await request.json()) as ResumeGenerationRequest;
    const profile = mockProfiles.find((p) => p.id === body.profile_id);

    if (!profile) {
      return HttpResponse.json({ error: 'Profile not found' }, { status: 404 });
    }

    const resumeText = `CV for ${profile.name}\n\nEmail: ${profile.email}\n\n${
      body.keywords && body.keywords.length > 0 ? `Keywords: ${body.keywords.join(', ')}` : ''
    }\n\nExperience: Senior Software Engineer with 10+ years of experience`;

    return HttpResponse.text(resumeText);
  }),

  // GET /api/skills - Get all skills
  http.get('/api/skills', () => {
    const response: ListSkillsResponse = { skills: mockSkills, count: mockSkills.length };
    return HttpResponse.json(response satisfies ListSkillsResponse);
  }),

  // GET /api/fetch-url - Fetch URL content
  http.get('/api/fetch-url', ({ request }) => {
    const url = new URL(request.url);
    const urlParam = url.searchParams.get('url');

    if (!urlParam) {
      return HttpResponse.json({ error: 'URL parameter is required' }, { status: 400 });
    }

    if (urlParam.includes('linkedin.com')) {
      const response: UrlFetchResponse = {
        content: '',
        url: urlParam,
        status: 'error',
        length: 0,
        error:
          'LinkedIn URLs cannot be fetched automatically due to their anti-scraping protection',
        hint: 'Please copy the job description text directly and paste it into the text area',
      };
      return HttpResponse.json(response satisfies UrlFetchResponse);
    }

    const response: UrlFetchResponse = {
      content:
        'Sample job offer text: We are hiring a Senior Developer with experience in Go, Python, and Docker.',
      url: urlParam,
      status: '200 OK',
      length: 100,
    };
    return HttpResponse.json(response satisfies UrlFetchResponse);
  }),

  // GET /api/health - Health check
  http.get('/api/health', () => {
    const response: HealthCheckResponse = {
      status: 'healthy',
      time: new Date().toISOString(),
      message: 'Backend is running',
    };
    return HttpResponse.json(response satisfies HealthCheckResponse);
  }),
];

// Setup MSW worker
export function setupMSW(): SetupServer {
  return setupServer(...handlers);
}

// Export handlers for testing
export { handlers as default };
