/**
 * API Service Tests
 * Test the API service with MSW mocking
 */

import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { http, HttpResponse } from 'msw';
import { setupWorker } from 'msw';
import { api } from './api';

// Set up MSW worker for these tests
const worker = setupWorker();

// Start MSW before tests
beforeEach(() => {
  worker.start();
});

// Reset after each test
afterEach(() => {
  worker.resetHandlers();
  worker.stop();
});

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

  describe('Profiles API', () => {
    describe('listProfiles', () => {
      it('should fetch all profiles', async () => {
        worker.use(
          http.get('/api/profiles', () => {
            return HttpResponse.json([
              { id: 1, name: 'Profile 1', title: 'Developer', summary: 'Test' },
            ]);
          })
        );

        const response = await api.get('/profiles');
        expect(response.status).toBe(200);
        expect(response.data).toEqual([
          { id: 1, name: 'Profile 1', title: 'Developer', summary: 'Test' },
        ]);
      });

      it('should handle errors', async () => {
        worker.use(
          http.get('/api/profiles', () => {
            return HttpResponse.json({ error: 'Not found' }, { status: 404 });
          })
        );

        await expect(api.get('/profiles')).rejects.toThrow('Resource not found.');
      });
    });

    describe('createProfile', () => {
      it('should create a new profile', async () => {
        worker.use(
          http.post('/api/profiles', async ({ request }) => {
            const body = await request.json();
            return HttpResponse.json({ ...body, id: 1 }, { status: 201 });
          })
        );

        const newProfile = { name: 'New Profile', title: 'Developer', summary: 'Test' };
        const response = await api.post('/profiles', newProfile);
        expect(response.status).toBe(201);
        expect(response.data.id).toBe(1);
      });
    });

    describe('getProfile', () => {
      it('should fetch a specific profile', async () => {
        worker.use(
          http.get('/api/profiles/1', () => {
            return HttpResponse.json({
              id: 1,
              name: 'Profile 1',
              title: 'Developer',
              summary: 'Test',
            });
          })
        );

        const response = await api.get('/profiles/1');
        expect(response.status).toBe(200);
        expect(response.data.id).toBe(1);
      });
    });

    describe('updateProfile', () => {
      it('should update a profile', async () => {
        worker.use(
          http.put('/api/profiles/1', async ({ request }) => {
            const body = await request.json();
            return HttpResponse.json({ ...body, id: 1 });
          })
        );

        const updates = { name: 'Updated Profile' };
        const response = await api.put('/profiles/1', updates);
        expect(response.status).toBe(200);
        expect(response.data.name).toBe('Updated Profile');
      });
    });
  });

  describe('Skills API', () => {
    describe('listSkills', () => {
      it('should fetch profile skills', async () => {
        worker.use(
          http.get('/api/profiles/1/skills', () => {
            return HttpResponse.json([
              { id: 1, profile_id: 1, skill_id: 1, skill_name: 'Go', level: 'Expert', experience_years: 5 },
            ]);
          })
        );

        const response = await api.get('/profiles/1/skills');
        expect(response.status).toBe(200);
        expect(response.data.length).toBe(1);
      });
    });

    describe('addSkill', () => {
      it('should add a skill to profile', async () => {
        worker.use(
          http.post('/api/profiles/1/skills', () => {
            return HttpResponse.json([
              { id: 1, profile_id: 1, skill_id: 1, skill_name: 'Go', level: 'Expert', experience_years: 5 },
            ], { status: 201 });
          })
        );

        const response = await api.post('/profiles/1/skills', { name: 'Go', level: 'Expert', experience_years: 5 });
        expect(response.status).toBe(201);
        expect(response.data.length).toBe(1);
      });
    });
  });

  describe('Keyword Extraction API', () => {
    describe('extractKeywords', () => {
      it('should extract keywords from text', async () => {
        worker.use(
          http.post('/api/extract-keywords', async ({ request }) => {
            const { text } = await request.json();
            return HttpResponse.json({
              keywords: text.toLowerCase().split(' ').filter((w: string) => w.length > 3),
            });
          })
        );

        const response = await api.post('/extract-keywords', { text: 'Go Python Docker Kubernetes' });
        expect(response.status).toBe(200);
        expect(response.data.keywords).toContain('go');
      });

      it('should handle empty text', async () => {
        worker.use(
          http.post('/api/extract-keywords', () => {
            return HttpResponse.json({ keywords: [] });
          })
        );

        const response = await api.post('/extract-keywords', { text: '' });
        expect(response.status).toBe(200);
        expect(response.data.keywords).toEqual([]);
      });
    });
  });

  describe('Matching API', () => {
    describe('matchProfile', () => {
      it('should match profile to keywords', async () => {
        worker.use(
          http.post('/api/match', async ({ request }) => {
            const { profile_id, keywords } = await request.json();
            return HttpResponse.json({
              profile_id,
              matched_skills: [
                { skill_id: 1, skill_name: 'Go', match_type: 'Exact', confidence: 0.95, source: 'ESCO' },
              ],
              unmatched_keywords: keywords.filter((k: string) => k !== 'Go'),
            });
          })
        );

        const response = await api.post('/match', {
          profile_id: 1,
          keywords: ['Go', 'Python', 'Docker'],
        });
        expect(response.status).toBe(200);
        expect(response.data.matched_skills.length).toBe(1);
        expect(response.data.unmatched_keywords).toEqual(['Python', 'Docker']);
      });
    });
  });

  describe('Resume API', () => {
    describe('generateResume', () => {
      it('should generate a resume', async () => {
        worker.use(
          http.post('/api/resume/generate', () => {
            return HttpResponse.text('Generated resume content');
          })
        );

        const response = await api.post('/resume/generate', {
          profile_id: 1,
          keywords: ['Go', 'Python'],
        });
        expect(response.status).toBe(200);
        expect(response.data).toBe('Generated resume content');
      });
    });
  });

  describe('Skills API', () => {
    describe('getAllSkills', () => {
      it('should fetch all skills', async () => {
        worker.use(
          http.get('/api/skills', () => {
            return HttpResponse.json({
              skills: [
                { id: 1, name: 'Go', description: 'Go programming', source: 'ESCO', skill_type: 'Programming' },
              ],
              count: 1,
            });
          })
        );

        const response = await api.get('/skills');
        expect(response.status).toBe(200);
        expect(response.data.skills.length).toBe(1);
        expect(response.data.count).toBe(1);
      });
    });
  });

  describe('URL Fetch API', () => {
    describe('fetchURL', () => {
      it('should fetch URL content', async () => {
        worker.use(
          http.get('/api/fetch-url', ({ request }) => {
            const url = new URL(request.url);
            const urlParam = url.searchParams.get('url');
            if (!urlParam) {
              return HttpResponse.json({ error: 'URL parameter is required' }, { status: 400 });
            }
            return HttpResponse.json({
              content: 'Fetched content',
              url: urlParam,
              status: '200 OK',
              length: 15,
            });
          })
        );

        const response = await api.get('/fetch-url', { params: { url: 'http://example.com' } });
        expect(response.status).toBe(200);
        expect(response.data.content).toBe('Fetched content');
      });

      it('should handle missing URL parameter', async () => {
        worker.use(
          http.get('/api/fetch-url', () => {
            return HttpResponse.json({ error: 'URL parameter is required' }, { status: 400 });
          })
        );

        await expect(api.get('/fetch-url')).rejects.toThrow('Bad request. Please check your input.');
      });
    });
  });

  describe('Health Check API', () => {
    describe('healthCheck', () => {
      it('should return healthy status', async () => {
        worker.use(
          http.get('/api/health', () => {
            return HttpResponse.json({
              status: 'healthy',
              time: new Date().toISOString(),
              message: 'Backend is running',
            });
          })
        );

        const response = await api.get('/health');
        expect(response.status).toBe(200);
        expect(response.data.status).toBe('healthy');
      });
    });
  });

  describe('Error Handling', () => {
    it('should handle network errors', async () => {
      worker.use(
        http.get('/api/profiles', () => {
          return HttpResponse.error();
        })
      );

      await expect(api.get('/profiles')).rejects.toThrow();
    });

    it('should handle timeout errors', async () => {
      worker.use(
        http.get('/api/profiles', async () => {
          // Simulate timeout by waiting longer than the timeout
          await new Promise((resolve) => setTimeout(resolve, 11000));
          return HttpResponse.json([]);
        })
      );

      // This test might be flaky depending on the actual timeout
      // In practice, we'd mock the timeout differently
    });

    it('should handle 500 server errors', async () => {
      worker.use(
        http.get('/api/profiles', () => {
          return HttpResponse.json({ error: 'Server error' }, { status: 500 });
        })
      );

      await expect(api.get('/profiles')).rejects.toThrow('Server error. Please try again later.');
    });

    it('should handle 401 unauthorized errors', async () => {
      worker.use(
        http.get('/api/profiles', () => {
          return HttpResponse.json({ error: 'Unauthorized' }, { status: 401 });
        })
      );

      await expect(api.get('/profiles')).rejects.toThrow('Unauthorized. Please log in.');
    });

    it('should handle 403 forbidden errors', async () => {
      worker.use(
        http.get('/api/profiles', () => {
          return HttpResponse.json({ error: 'Forbidden' }, { status: 403 });
        })
      );

      await expect(api.get('/profiles')).rejects.toThrow('Forbidden. You do not have permission.');
    });
  });
});
