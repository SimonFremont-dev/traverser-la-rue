/**
 * API Service Tests
 * Test the API service with MSW mocking.
 * MSW server with handlers for all endpoints is set up globally in test/setup.ts.
 */

import { describe, it, expect } from 'vitest';
import { AxiosError } from 'axios';
import { http, HttpResponse } from 'msw';
import api, {
  profileApi,
  profileSkillsApi,
  skillsApi,
  keywordApi,
  matchApi,
  resumeApi,
  urlApi,
  healthApi,
} from './api';
import { server } from '../test/setup';

describe('API Service', () => {
  describe('API Instance', () => {
    it('should have correct baseURL', () => {
      expect(api.defaults.baseURL).toBe('/api');
    });

    it('should have correct timeout', () => {
      expect(api.defaults.timeout).toBe(10000);
    });

    it('should have Content-Type header', () => {
      expect(api.defaults.headers['Content-Type']).toBe('application/json');
    });
  });

  describe('Profiles API (profileApi)', () => {
    describe('getAll', () => {
      it('should fetch all profiles', async () => {
        const profiles = await profileApi.getAll();
        expect(Array.isArray(profiles)).toBe(true);
        expect(profiles.length).toBeGreaterThan(0);
        expect(profiles[0].name).toBe('Main Profile');
      });

      it('should handle errors', async () => {
        server.use(
          http.get('/api/profiles', () => {
            return HttpResponse.json({ error: 'Not found' }, { status: 404 });
          })
        );

        await expect(profileApi.getAll()).rejects.toThrow('Not found');
      });
    });

    describe('create', () => {
      it('should create a new profile', async () => {
        const created = await profileApi.create({
          name: 'New Profile',
          email: 'new@example.com',
        });
        expect(created.id).toBeGreaterThan(0);
        expect(created.name).toBe('New Profile');
        expect(created.email).toBe('new@example.com');
      });
    });

    describe('getById', () => {
      it('should fetch a specific profile', async () => {
        const profile = await profileApi.getById(1);
        expect(profile.id).toBe(1);
        expect(profile.name).toBe('Main Profile');
      });
    });

    describe('update', () => {
      it('should update a profile', async () => {
        const updated = await profileApi.update(1, { name: 'Updated Profile' });
        expect(updated.id).toBe(1);
        expect(updated.name).toBe('Updated Profile');
      });
    });
  });

  describe('Profile Skills API (profileSkillsApi)', () => {
    describe('getAll', () => {
      it('should fetch profile skills', async () => {
        const skills = await profileSkillsApi.getAll(1);
        expect(skills).toHaveLength(4);
        expect(skills.map((s) => s.skill_name)).toEqual(['Go', 'Python', 'Docker', 'Kubernetes']);
      });
    });

    describe('add', () => {
      it('should add a skill to profile', async () => {
        const result = await profileSkillsApi.add(1, {
          name: 'Go',
          proficiency: 'Expert',
          years: 5,
        });
        expect(result).toHaveLength(1);
        expect(result[0].skill_name).toBe('Go');
        expect(result[0].proficiency).toBe('Expert');
        expect(result[0].years_experience).toBe(5);
      });
    });
  });

  describe('Keyword Extraction API (keywordApi)', () => {
    describe('extract', () => {
      it('should extract keywords from text', async () => {
        const response = await keywordApi.extract('Go Python Docker Kubernetes');
        expect(response.keywords).toContain('python');
        expect(response.keywords).toContain('docker');
        expect(response.keywords).toContain('kubernetes');
      });

      it('should handle empty text', async () => {
        const response = await keywordApi.extract('');
        expect(response.keywords).toEqual([]);
      });
    });
  });

  describe('Matching API (matchApi)', () => {
    describe('match', () => {
      it('should match profile to keywords', async () => {
        const response = await matchApi.match({
          profile_id: 1,
          keywords: ['Go', 'Python', 'Docker', 'UnknownThing'],
        });
        expect(response.matched_skills).toHaveLength(3);
        expect(response.matched_skills.map((s) => s.skill_name)).toEqual([
          'Go',
          'Python',
          'Docker',
        ]);
        expect(response.unmatched_keywords).toEqual(['UnknownThing']);
        expect(response.missing_skills).toEqual([]);
      });
    });
  });

  describe('Resume API (resumeApi)', () => {
    describe('generate', () => {
      it('should generate a resume', async () => {
        const resume = await resumeApi.generate({
          profile_id: 1,
          keywords: ['Go', 'Python'],
        });
        expect(typeof resume).toBe('string');
        expect(resume).toContain('CV for ');
        expect(resume).toContain('Email: main@example.com');
        expect(resume).toContain('Keywords: Go, Python');
      });
    });
  });

  describe('Skills API (skillsApi)', () => {
    describe('getAll', () => {
      it('should fetch all skills', async () => {
        const response = await skillsApi.getAll();
        expect(response.count).toBe(10);
        expect(response.skills).toHaveLength(10);
        expect(response.skills[0].name).toBe('Go');
      });
    });
  });

  describe('URL Fetch API (urlApi)', () => {
    describe('fetch', () => {
      it('should fetch URL content', async () => {
        const response = await urlApi.fetch('http://example.com');
        expect(response.url).toBe('http://example.com');
        expect(response.status).toBe('200 OK');
        expect(response.content).toContain('Sample job offer text');
      });

      it('should handle missing URL parameter', async () => {
        await expect(urlApi.fetch('')).rejects.toThrow('URL parameter is required');
      });
    });
  });

  describe('Health Check API (healthApi)', () => {
    describe('check', () => {
      it('should return healthy status', async () => {
        const response = await healthApi.check();
        expect(response.status).toBe('healthy');
        expect(response.message).toBe('Backend is running');
      });
    });
  });

  describe('Error Handling', () => {
    it('should handle network errors', async () => {
      server.use(
        http.get('/api/profiles', () => {
          return HttpResponse.error();
        })
      );

      await expect(profileApi.getAll()).rejects.toThrow(
        'Network error. Please check your connection.'
      );
    });

    it('should handle timeout errors', async () => {
      // MSW's mocked XHR does not enforce axios timeouts, so simulate the
      // ECONNABORTED error that axios produces on timeout via a custom adapter.
      // This still exercises the real response interceptor of the api instance.
      await expect(
        api.get('/profiles', {
          adapter: () =>
            Promise.reject(new AxiosError('timeout of 10000ms exceeded', AxiosError.ECONNABORTED)),
        })
      ).rejects.toThrow('Request timeout. Please try again.');
    });

    it('should handle 500 server errors', async () => {
      server.use(
        http.get('/api/profiles', () => {
          return HttpResponse.json({}, { status: 500 });
        })
      );

      await expect(profileApi.getAll()).rejects.toThrow('Server error. Please try again later.');
    });

    it('should handle 401 unauthorized errors', async () => {
      server.use(
        http.get('/api/profiles', () => {
          return HttpResponse.json({ error: 'Unauthorized' }, { status: 401 });
        })
      );

      await expect(profileApi.getAll()).rejects.toThrow('Unauthorized. Please log in.');
    });

    it('should handle 403 forbidden errors', async () => {
      server.use(
        http.get('/api/profiles', () => {
          return HttpResponse.json({ error: 'Forbidden' }, { status: 403 });
        })
      );

      await expect(profileApi.getAll()).rejects.toThrow('Forbidden. You do not have permission.');
    });
  });
});
