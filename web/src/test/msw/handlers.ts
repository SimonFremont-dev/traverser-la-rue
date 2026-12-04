/**
 * MSW Handlers for API Mocking
 * Mock all backend API endpoints for testing
 */

import { http, HttpResponse } from 'msw';
import { setupWorker, SetupWorker } from 'msw';

// Mock data types matching Go backend models
export interface Profile {
  id: number;
  name: string;
  title: string;
  summary: string;
  created_at: string;
  updated_at: string;
}

export interface ProfileSkill {
  id: number;
  profile_id: number;
  skill_id: number;
  skill_name: string;
  level: string;
  experience_years: number;
}

export interface Skill {
  id: number;
  name: string;
  description: string;
  source: string;
  skill_type: string;
}

export interface KeywordExtractionResponse {
  keywords: string[];
}

export interface MatchRequest {
  profile_id: number;
  keywords: string[];
}

export interface MatchedSkill {
  skill_id: number;
  skill_name: string;
  match_type: string;
  confidence: number;
  source: string;
}

export interface MatchResponse {
  profile_id: number;
  matched_skills: MatchedSkill[];
  unmatched_keywords: string[];
}

export interface ResumeGenerationRequest {
  profile_id: number;
  keywords?: string[];
  job_offer_id?: number;
  format?: string;
}

export interface JobOffer {
  id: number;
  text: string;
  title: string;
  company: string;
  location: string;
  source: string;
  created_at: string;
}

// Mock data factories
let profileIdCounter = 1;
let skillIdCounter = 1;
let jobOfferIdCounter = 1;

const mockSkills: Skill[] = [
  { id: 1, name: 'Go', description: 'Go programming language', source: 'ESCO', skill_type: 'Programming' },
  { id: 2, name: 'Python', description: 'Python programming language', source: 'ESCO', skill_type: 'Programming' },
  { id: 3, name: 'JavaScript', description: 'JavaScript programming language', source: 'ESCO', skill_type: 'Programming' },
  { id: 4, name: 'TypeScript', description: 'TypeScript programming language', source: 'ESCO', skill_type: 'Programming' },
  { id: 5, name: 'React', description: 'React JavaScript library', source: 'ESCO', skill_type: 'Framework' },
  { id: 6, name: 'Docker', description: 'Docker container platform', source: 'ESCO', skill_type: 'DevOps' },
  { id: 7, name: 'Kubernetes', description: 'Kubernetes container orchestration', source: 'ESCO', skill_type: 'DevOps' },
  { id: 8, name: 'PostgreSQL', description: 'PostgreSQL database', source: 'ESCO', skill_type: 'Database' },
  { id: 9, name: 'SQLite', description: 'SQLite embedded database', source: 'ESCO', skill_type: 'Database' },
  { id: 10, name: 'Git', description: 'Git version control system', source: 'ESCO', skill_type: 'Version Control' },
];

const mockProfiles: Profile[] = [
  {
    id: profileIdCounter++,
    name: 'Main Profile',
    title: 'Senior Software Engineer',
    summary: 'Experienced software engineer with 10+ years of experience in backend development.',
    created_at: '2024-01-01T00:00:00Z',
    updated_at: '2024-01-01T00:00:00Z',
  },
];

// Create a mock profile
function createMockProfile(overrides: Partial<Profile> = {}): Profile {
  return {
    id: profileIdCounter++,
    name: 'Test Profile',
    title: 'Software Engineer',
    summary: 'Test profile for MSW mocking',
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    ...overrides,
  };
}

// Create mock profile skills
function createMockProfileSkills(profileId: number, skillNames: string[]): ProfileSkill[] {
  return skillNames.map((name) => {
    const skill = mockSkills.find((s) => s.name === name) || { id: skillIdCounter++, name, description: '', source: 'Custom', skill_type: 'Other' };
    return {
      id: skillIdCounter++,
      profile_id: profileId,
      skill_id: skill.id,
      skill_name: skill.name,
      level: 'Expert',
      experience_years: 5,
    };
  });
}

// Create mock job offer
function createMockJobOffer(overrides: Partial<JobOffer> = {}): JobOffer {
  return {
    id: jobOfferIdCounter++,
    text: 'We are looking for a Senior Go developer with experience in Docker and Kubernetes. Must have strong knowledge of PostgreSQL and REST API design.',
    title: 'Senior Go Developer',
    company: 'Tech Company Inc.',
    location: 'San Francisco, CA',
    source: 'LinkedIn',
    created_at: new Date().toISOString(),
    ...overrides,
  };
}

// Reset counters for clean state between tests
export function resetMockData(): void {
  profileIdCounter = 1;
  skillIdCounter = 1;
  jobOfferIdCounter = 1;
}

// API endpoint handlers

export const handlers = [
  // GET /api/profiles - List all profiles
  http.get('/api/profiles', () => {
    return HttpResponse.json(mockProfiles);
  }),

  // POST /api/profiles - Create a new profile
  http.post('/api/profiles', async ({ request }) => {
    const newProfile = await request.json();
    const profile = createMockProfile(newProfile);
    mockProfiles.push(profile);
    return HttpResponse.json(profile, { status: 201 });
  }),

  // GET /api/profiles/:id - Get a specific profile
  http.get('/api/profiles/:id', ({ params }) => {
    const { id } = params;
    const profile = mockProfiles.find((p) => p.id === Number(id));
    if (!profile) {
      return HttpResponse.json({ error: 'Profile not found' }, { status: 404 });
    }
    return HttpResponse.json(profile);
  }),

  // PUT /api/profiles/:id - Update a profile
  http.put('/api/profiles/:id', async ({ params, request }) => {
    const { id } = params;
    const updates = await request.json();
    const index = mockProfiles.findIndex((p) => p.id === Number(id));
    if (index === -1) {
      return HttpResponse.json({ error: 'Profile not found' }, { status: 404 });
    }
    mockProfiles[index] = { ...mockProfiles[index], ...updates, updated_at: new Date().toISOString() };
    return HttpResponse.json(mockProfiles[index]);
  }),

  // GET /api/profiles/:id/skills - List profile skills
  http.get('/api/profiles/:id/skills', ({ params }) => {
    const { id } = params;
    // For the first profile, return some mock skills
    if (Number(id) === 1) {
      return HttpResponse.json(createMockProfileSkills(1, ['Go', 'Python', 'Docker', 'Kubernetes']));
    }
    return HttpResponse.json([]);
  }),

  // POST /api/profiles/:id/skills - Add skill to profile
  http.post('/api/profiles/:id/skills', async ({ params, request }) => {
    const { id } = params;
    const { name, level = 'Expert', experience_years = 5 } = await request.json();
    const skill = mockSkills.find((s) => s.name === name) || { id: skillIdCounter++, name, description: '', source: 'Custom', skill_type: 'Other' };
    const newSkill: ProfileSkill = {
      id: skillIdCounter++,
      profile_id: Number(id),
      skill_id: skill.id,
      skill_name: skill.name,
      level,
      experience_years,
    };
    return HttpResponse.json([newSkill], { status: 201 });
  }),

  // POST /api/extract-keywords - Extract keywords from text
  http.post('/api/extract-keywords', async ({ request }) => {
    const { text } = await request.json();
    // Simple keyword extraction - split on spaces and punctuation
    const keywords = text
      .toLowerCase()
      .split(/[\s,;.!?]+/)
      .filter((word) => word.length > 3 && word.length < 30)
      .filter((word, index, self) => self.indexOf(word) === index); // unique
    return HttpResponse.json({ keywords });
  }),

  // POST /api/match - Match profile to keywords
  http.post('/api/match', async ({ request }) => {
    const { profile_id, keywords }: MatchRequest = await request.json();
    const matchedSkills: MatchedSkill[] = [];
    const unmatchedKeywords: string[] = [];

    // Match keywords against mock skills
    keywords.forEach((keyword) => {
      const skill = mockSkills.find(
        (s) => s.name.toLowerCase() === keyword.toLowerCase() || s.name.toLowerCase().includes(keyword.toLowerCase())
      );
      if (skill) {
        matchedSkills.push({
          skill_id: skill.id,
          skill_name: skill.name,
          match_type: 'Exact',
          confidence: 0.95,
          source: skill.source,
        });
      } else {
        unmatchedKeywords.push(keyword);
      }
    });

    return HttpResponse.json({
      profile_id,
      matched_skills: matchedSkills,
      unmatched_keywords: unmatchedKeywords,
    });
  }),

  // POST /api/resume/generate - Generate resume
  http.post('/api/resume/generate', async ({ request }) => {
    const { profile_id, keywords }: ResumeGenerationRequest = await request.json();
    const profile = mockProfiles.find((p) => p.id === profile_id);
    
    if (!profile) {
      return HttpResponse.json({ error: 'Profile not found' }, { status: 404 });
    }

    // Generate a simple text resume
    const resumeText = `CV for ${profile.name}

Title: ${profile.title}

Summary: ${profile.summary}

${keywords && keywords.length > 0 ? `\nKeywords: ${keywords.join(', ')}` : ''}

Experience: Senior Software Engineer with 10+ years of experience`;

    return HttpResponse.text(resumeText);
  }),

  // GET /api/skills - Get all skills
  http.get('/api/skills', () => {
    return HttpResponse.json({ skills: mockSkills, count: mockSkills.length });
  }),

  // GET /api/fetch-url - Fetch URL content
  http.get('/api/fetch-url', ({ request }) => {
    const url = new URL(request.url);
    const urlParam = url.searchParams.get('url');
    
    if (!urlParam) {
      return HttpResponse.json({ error: 'URL parameter is required' }, { status: 400 });
    }

    // Mock response for known URLs
    if (urlParam.includes('linkedin.com')) {
      return HttpResponse.json({
        error: 'LinkedIn URLs cannot be fetched automatically due to their anti-scraping protection',
        hint: 'Please copy the job description text directly and paste it into the text area',
        url: urlParam,
      });
    }

    return HttpResponse.json({
      content: 'Sample job offer text: We are hiring a Senior Developer with experience in Go, Python, and Docker.',
      url: urlParam,
      status: '200 OK',
      length: 100,
    });
  }),

  // GET /api/health - Health check
  http.get('/api/health', () => {
    return HttpResponse.json({
      status: 'healthy',
      time: new Date().toISOString(),
      message: 'Backend is running',
    });
  }),
];

// Setup MSW worker
export function setupMSW(): SetupWorker {
  return setupWorker(...handlers);
}

// Export handlers for testing
export { handlers as default };
