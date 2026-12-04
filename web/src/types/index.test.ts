/**
 * Type Tests
 * Validate TypeScript types and interfaces
 */

import { describe, it, expect } from 'vitest';
import type {
  Profile,
  Skill,
  ProfileSkill,
  JobOffer,
  KeywordExtractionRequest,
  KeywordExtractionResponse,
  MatchRequest,
  MatchResponse,
  MatchedSkill,
  ResumeGenerationRequest,
  ApiResponse,
  PaginatedResponse,
  Source,
  SkillType,
  CreateProfileRequest,
  SkillUpdate,
  ListProfilesResponse,
  ListProfileSkillsResponse,
  ListSkillsResponse,
  UrlFetchResponse,
  HealthCheckResponse,
} from './index';

describe('Type Tests', () => {
  describe('Profile', () => {
    it('should have all required fields', () => {
      const profile: Profile = {
        id: 1,
        name: 'Test Profile',
        title: 'Software Engineer',
        summary: 'Test summary',
        created_at: '2024-01-01T00:00:00Z',
        updated_at: '2024-01-01T00:00:00Z',
      };
      expect(profile).toBeDefined();
      expect(profile.id).toBe(1);
      expect(profile.name).toBe('Test Profile');
      expect(profile.title).toBe('Software Engineer');
    });

    it('should have optional fields with undefined', () => {
      const profile: Profile = {
        id: 1,
        name: 'Test',
        title: 'Test',
        summary: 'Test',
        created_at: '2024-01-01T00:00:00Z',
        updated_at: '2024-01-01T00:00:00Z',
        // Optional fields can be omitted or undefined
      };
      expect(profile).toBeDefined();
    });
  });

  describe('Skill', () => {
    it('should have all required fields', () => {
      const skill: Skill = {
        id: 1,
        name: 'Go',
        description: 'Go programming language',
        source: 'ESCO',
        skill_type: 'Programming',
        created_at: '2024-01-01T00:00:00Z',
      };
      expect(skill).toBeDefined();
      expect(skill.id).toBe(1);
      expect(skill.name).toBe('Go');
      expect(skill.source).toBe('ESCO');
    });

    it('should have optional fields', () => {
      const skill: Skill = {
        id: 1,
        name: 'Go',
        description: 'Go programming language',
        source: 'ESCO',
        skill_type: 'Programming',
        // created_at and updated_at are optional
      };
      expect(skill).toBeDefined();
    });
  });

  describe('ProfileSkill', () => {
    it('should have all required fields', () => {
      const profileSkill: ProfileSkill = {
        id: 1,
        profile_id: 1,
        skill_id: 1,
        skill_name: 'Go',
        level: 'Expert',
        experience_years: 5,
      };
      expect(profileSkill).toBeDefined();
      expect(profileSkill.profile_id).toBe(1);
      expect(profileSkill.skill_id).toBe(1);
      expect(profileSkill.level).toBe('Expert');
    });

    it('should have optional fields', () => {
      const profileSkill: ProfileSkill = {
        id: 1,
        profile_id: 1,
        skill_id: 1,
        skill_name: 'Go',
        level: 'Expert',
        experience_years: 5,
        // description, last_used, created_at are optional
      };
      expect(profileSkill).toBeDefined();
    });
  });

  describe('JobOffer', () => {
    it('should have all required fields', () => {
      const jobOffer: JobOffer = {
        id: 1,
        text: 'We are hiring a Senior Developer',
        title: 'Senior Developer',
        company: 'Tech Company',
        location: 'San Francisco',
        source: 'LinkedIn',
        created_at: '2024-01-01T00:00:00Z',
      };
      expect(jobOffer).toBeDefined();
      expect(jobOffer.text).toBe('We are hiring a Senior Developer');
      expect(jobOffer.company).toBe('Tech Company');
    });

    it('should have optional fields', () => {
      const jobOffer: JobOffer = {
        id: 1,
        text: 'Job description',
        title: 'Developer',
        // company, location, source, created_at are optional
      };
      expect(jobOffer).toBeDefined();
    });
  });

  describe('KeywordExtractionRequest', () => {
    it('should have required text field', () => {
      const request: KeywordExtractionRequest = {
        text: 'Go Python Docker Kubernetes',
      };
      expect(request).toBeDefined();
      expect(request.text).toBe('Go Python Docker Kubernetes');
    });

    it('should have optional fields', () => {
      const request: KeywordExtractionRequest = {
        text: 'Test text',
        language: 'en',
        max_keywords: 10,
        min_length: 3,
      };
      expect(request).toBeDefined();
    });
  });

  describe('KeywordExtractionResponse', () => {
    it('should have keywords array', () => {
      const response: KeywordExtractionResponse = {
        keywords: ['Go', 'Python', 'Docker'],
      };
      expect(response).toBeDefined();
      expect(response.keywords).toEqual(['Go', 'Python', 'Docker']);
    });
  });

  describe('MatchRequest', () => {
    it('should have required fields', () => {
      const request: MatchRequest = {
        profile_id: 1,
        keywords: ['Go', 'Python', 'Docker'],
      };
      expect(request).toBeDefined();
      expect(request.profile_id).toBe(1);
      expect(request.keywords).toEqual(['Go', 'Python', 'Docker']);
    });

    it('should have optional fields', () => {
      const request: MatchRequest = {
        profile_id: 1,
        keywords: ['Go'],
        skill_source: 'ESCO',
        min_confidence: 0.5,
      };
      expect(request).toBeDefined();
    });
  });

  describe('MatchedSkill', () => {
    it('should have all required fields', () => {
      const matchedSkill: MatchedSkill = {
        skill_id: 1,
        skill_name: 'Go',
        match_type: 'Exact',
        confidence: 0.95,
        source: 'ESCO',
      };
      expect(matchedSkill).toBeDefined();
      expect(matchedSkill.skill_id).toBe(1);
      expect(matchedSkill.match_type).toBe('Exact');
    });
  });

  describe('MatchResponse', () => {
    it('should have all required fields', () => {
      const response: MatchResponse = {
        profile_id: 1,
        matched_skills: [],
        unmatched_keywords: ['Unknown'],
      };
      expect(response).toBeDefined();
      expect(response.profile_id).toBe(1);
      expect(response.matched_skills).toEqual([]);
    });
  });

  describe('ResumeGenerationRequest', () => {
    it('should have required profile_id', () => {
      const request: ResumeGenerationRequest = {
        profile_id: 1,
      };
      expect(request).toBeDefined();
      expect(request.profile_id).toBe(1);
    });

    it('should have optional fields', () => {
      const request: ResumeGenerationRequest = {
        profile_id: 1,
        keywords: ['Go', 'Python'],
        job_offer_id: 1,
        format: 'text',
      };
      expect(request).toBeDefined();
    });
  });

  describe('ApiResponse', () => {
    it('should wrap data with optional error and message', () => {
      const response: ApiResponse<string> = {
        data: 'success',
        error: 'Some error',
        message: 'Test message',
      };
      expect(response).toBeDefined();
      expect(response.data).toBe('success');
    });

    it('should work with generic types', () => {
      const profileResponse: ApiResponse<Profile> = {
        data: {
          id: 1,
          name: 'Test',
          title: 'Test',
          summary: 'Test',
          created_at: '2024-01-01T00:00:00Z',
          updated_at: '2024-01-01T00:00:00Z',
        },
      };
      expect(profileResponse.data.id).toBe(1);
    });
  });

  describe('PaginatedResponse', () => {
    it('should have pagination metadata', () => {
      const response: PaginatedResponse<Profile> = {
        data: [],
        total: 0,
        page: 1,
        pageSize: 10,
      };
      expect(response).toBeDefined();
      expect(response.total).toBe(0);
      expect(response.page).toBe(1);
    });
  });

  describe('Source', () => {
    it('should have all required fields', () => {
      const source: Source = {
        id: 1,
        name: 'ESCO',
        is_official: true,
      };
      expect(source).toBeDefined();
      expect(source.name).toBe('ESCO');
    });
  });

  describe('SkillType', () => {
    it('should have all required fields', () => {
      const skillType: SkillType = {
        id: 1,
        name: 'Programming',
      };
      expect(skillType).toBeDefined();
      expect(skillType.name).toBe('Programming');
    });
  });

  describe('CreateProfileRequest', () => {
    it('should have all required fields', () => {
      const request: CreateProfileRequest = {
        name: 'New Profile',
        title: 'Developer',
        summary: 'Summary',
      };
      expect(request).toBeDefined();
      expect(request.name).toBe('New Profile');
    });
  });

  describe('SkillUpdate', () => {
    it('should have all required fields', () => {
      const update: SkillUpdate = {
        name: 'Go',
        level: 'Expert',
        experience_years: 5,
      };
      expect(update).toBeDefined();
      expect(update.name).toBe('Go');
    });
  });

  describe('ListProfilesResponse', () => {
    it('should have profiles array', () => {
      const response: ListProfilesResponse = {
        profiles: [],
      };
      expect(response).toBeDefined();
      expect(response.profiles).toEqual([]);
    });
  });

  describe('ListProfileSkillsResponse', () => {
    it('should have skills array', () => {
      const response: ListProfileSkillsResponse = {
        skills: [],
      };
      expect(response).toBeDefined();
      expect(response.skills).toEqual([]);
    });
  });

  describe('ListSkillsResponse', () => {
    it('should have skills array and count', () => {
      const response: ListSkillsResponse = {
        skills: [],
        count: 0,
      };
      expect(response).toBeDefined();
      expect(response.skills).toEqual([]);
      expect(response.count).toBe(0);
    });
  });

  describe('UrlFetchResponse', () => {
    it('should have all fields', () => {
      const response: UrlFetchResponse = {
        content: 'Test content',
        url: 'http://example.com',
        status: '200 OK',
        length: 12,
      };
      expect(response).toBeDefined();
      expect(response.content).toBe('Test content');
    });

    it('should handle error case', () => {
      const response: UrlFetchResponse = {
        error: 'Failed to fetch',
        hint: 'Try again',
        url: 'http://example.com',
      };
      expect(response).toBeDefined();
      expect(response.error).toBe('Failed to fetch');
    });
  });

  describe('HealthCheckResponse', () => {
    it('should have all required fields', () => {
      const response: HealthCheckResponse = {
        status: 'healthy',
        time: '2024-01-01T00:00:00Z',
        message: 'Backend is running',
      };
      expect(response).toBeDefined();
      expect(response.status).toBe('healthy');
    });
  });
});
