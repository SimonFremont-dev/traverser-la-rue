/**
 * Type Tests
 * Validate TypeScript types and interfaces match the actual definitions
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
  WorkflowStep,
  ToastNotification,
} from './index';

describe('Type Tests', () => {
  describe('Profile', () => {
    it('should have all required fields', () => {
      const profile: Profile = {
        id: 1,
        name: 'Test Profile',
        email: 'test@example.com',
        created_at: '2024-01-01T00:00:00Z',
        updated_at: '2024-01-01T00:00:00Z',
      };
      expect(profile).toBeDefined();
      expect(profile.id).toBe(1);
      expect(profile.name).toBe('Test Profile');
      expect(profile.email).toBe('test@example.com');
    });

    it('should allow optional fields to be omitted', () => {
      const profile: Profile = {
        id: 1,
        name: 'Test',
        email: 'test@test.com',
      };
      expect(profile).toBeDefined();
      expect(profile.skills).toBeUndefined();
    });
  });

  describe('Skill', () => {
    it('should have all required fields', () => {
      const skill: Skill = {
        id: 1,
        source_id: 1,
        type_id: 1,
        name: 'Go',
        description: 'Go programming language',
      };
      expect(skill).toBeDefined();
      expect(skill.id).toBe(1);
      expect(skill.name).toBe('Go');
      expect(skill.source_id).toBe(1);
    });

    it('should allow transient fields', () => {
      const skill: Skill = {
        id: 1,
        source_id: 1,
        type_id: 1,
        name: 'Go',
        source_name: 'ESCO',
        type_name: 'Programming',
      };
      expect(skill.source_name).toBe('ESCO');
      expect(skill.type_name).toBe('Programming');
    });
  });

  describe('ProfileSkill', () => {
    it('should have all required fields', () => {
      const profileSkill: ProfileSkill = {
        id: 1,
        skill_id: 1,
        proficiency: 'Expert',
        years_experience: 5,
      };
      expect(profileSkill).toBeDefined();
      expect(profileSkill.proficiency).toBe('Expert');
      expect(profileSkill.years_experience).toBe(5);
    });

    it('should allow optional transient fields', () => {
      const profileSkill: ProfileSkill = {
        id: 1,
        skill_id: 1,
        proficiency: 'Advanced',
        years_experience: 3,
        skill_name: 'Go',
        source_name: 'ESCO',
      };
      expect(profileSkill.skill_name).toBe('Go');
    });
  });

  describe('JobOffer', () => {
    it('should have all required fields', () => {
      const jobOffer: JobOffer = {
        id: 1,
        title: 'Senior Developer',
        company: 'Tech Company',
        description: 'We are hiring',
        location: 'San Francisco',
        source: 'LinkedIn',
      };
      expect(jobOffer).toBeDefined();
      expect(jobOffer.title).toBe('Senior Developer');
      expect(jobOffer.company).toBe('Tech Company');
    });

    it('should allow optional fields', () => {
      const jobOffer: JobOffer = {
        id: 1,
        title: 'Developer',
        raw_content: 'Full job description text',
      };
      expect(jobOffer.raw_content).toBe('Full job description text');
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

    it('should allow optional job_offer_id', () => {
      const request: MatchRequest = {
        profile_id: 1,
        keywords: ['Go'],
        job_offer_id: 5,
      };
      expect(request.job_offer_id).toBe(5);
    });
  });

  describe('MatchedSkill', () => {
    it('should have all required fields', () => {
      const matchedSkill: MatchedSkill = {
        profile_skill_id: 1,
        skill_id: 1,
        skill_name: 'Go',
        match_score: 0.95,
        match_type: 'exact',
      };
      expect(matchedSkill).toBeDefined();
      expect(matchedSkill.match_score).toBe(0.95);
      expect(matchedSkill.match_type).toBe('exact');
    });
  });

  describe('MatchResponse', () => {
    it('should have required fields', () => {
      const response: MatchResponse = {
        matched_skills: [],
        unmatched_keywords: ['Unknown'],
        missing_skills: [],
      };
      expect(response).toBeDefined();
      expect(response.matched_skills).toEqual([]);
      expect(response.unmatched_keywords).toEqual(['Unknown']);
    });

    it('should allow optional profile and scores', () => {
      const response: MatchResponse = {
        profile: { id: 1, name: 'Test', email: 'test@test.com' },
        matched_skills: [],
        unmatched_keywords: [],
        missing_skills: [],
        match_score: 0.85,
        match_grade: 'A',
      };
      expect(response.match_score).toBe(0.85);
      expect(response.match_grade).toBe('A');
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

    it('should allow optional fields', () => {
      const request: ResumeGenerationRequest = {
        profile_id: 1,
        keywords: ['Go', 'Python'],
        job_offer_id: 1,
        include_unmatched: true,
      };
      expect(request.keywords).toEqual(['Go', 'Python']);
      expect(request.include_unmatched).toBe(true);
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
          email: 'test@test.com',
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
      expect(source.is_official).toBe(true);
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
    it('should have name and email', () => {
      const request: CreateProfileRequest = {
        name: 'New Profile',
        email: 'new@example.com',
      };
      expect(request).toBeDefined();
      expect(request.name).toBe('New Profile');
      expect(request.email).toBe('new@example.com');
    });
  });

  describe('SkillUpdate', () => {
    it('should have name and optional fields', () => {
      const update: SkillUpdate = {
        name: 'Go',
        proficiency: 'Expert',
        years: 5,
      };
      expect(update).toBeDefined();
      expect(update.name).toBe('Go');
      expect(update.proficiency).toBe('Expert');
    });
  });

  describe('ListProfilesResponse', () => {
    it('should be an array of profiles', () => {
      const response: ListProfilesResponse = [
        { id: 1, name: 'Profile 1', email: 'p1@test.com' },
        { id: 2, name: 'Profile 2', email: 'p2@test.com' },
      ];
      expect(response).toBeDefined();
      expect(response.length).toBe(2);
      expect(response[0].name).toBe('Profile 1');
    });
  });

  describe('ListProfileSkillsResponse', () => {
    it('should be an array of profile skills', () => {
      const response: ListProfileSkillsResponse = [
        { id: 1, skill_id: 1, proficiency: 'Expert', years_experience: 5 },
      ];
      expect(response).toBeDefined();
      expect(response.length).toBe(1);
    });
  });

  describe('ListSkillsResponse', () => {
    it('should have skills array and count', () => {
      const response: ListSkillsResponse = {
        skills: [{ id: 1, source_id: 1, type_id: 1, name: 'Go' }],
        count: 1,
      };
      expect(response).toBeDefined();
      expect(response.skills.length).toBe(1);
      expect(response.count).toBe(1);
    });
  });

  describe('UrlFetchResponse', () => {
    it('should have all required fields for success', () => {
      const response: UrlFetchResponse = {
        content: 'Test content',
        url: 'http://example.com',
        status: '200 OK',
        length: 12,
      };
      expect(response).toBeDefined();
      expect(response.content).toBe('Test content');
    });

    it('should support error case with all required fields', () => {
      const response: UrlFetchResponse = {
        content: '',
        url: 'http://example.com',
        status: 'error',
        length: 0,
        error: 'Failed to fetch',
        hint: 'Try again',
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

  describe('WorkflowStep', () => {
    it('should accept valid step values', () => {
      const step1: WorkflowStep = 1;
      const step4: WorkflowStep = 4;
      expect(step1).toBe(1);
      expect(step4).toBe(4);
    });
  });

  describe('ToastNotification', () => {
    it('should have all required fields', () => {
      const toast: ToastNotification = {
        id: '1',
        type: 'success',
        message: 'Done',
      };
      expect(toast).toBeDefined();
      expect(toast.type).toBe('success');
    });
  });
});
