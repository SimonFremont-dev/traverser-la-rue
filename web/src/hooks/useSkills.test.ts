/**
 * useSkills Hook Tests
 * Real API (no arguments): useSkills() -> { profileSkills, databaseSkills, keywords,
 * loadAllSkills, loadProfileSkills, addSkillToProfile, matchSkills, extractAndMatch,
 * getSkillsBySource, getSkillsByType, searchSkills, resetSkills }.
 * Loading/error/toast state lives in the nested zustand store.
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { server } from '../test/setup';
import { useSkills } from './useSkills';
import useAppStore from '../stores/useAppStore';
import type { Skill, ProfileSkill, MatchResponse } from '../types';

const mockDbSkills: Skill[] = [
  { id: 1, source_id: 1, type_id: 1, name: 'Go', description: 'Go language' },
  { id: 2, source_id: 1, type_id: 1, name: 'Python', description: 'Python language' },
  { id: 3, source_id: 2, type_id: 2, name: 'Docker', description: 'Containers' },
  { id: 4, source_id: 2, type_id: 3, name: 'Kubernetes', description: 'Orchestration' },
];

const mockProfileSkills: ProfileSkill[] = [
  { id: 1, skill_id: 1, proficiency: 'Expert', years_experience: 5, skill_name: 'Go' },
  { id: 2, skill_id: 3, proficiency: 'Intermediate', years_experience: 3, skill_name: 'Docker' },
];

describe('useSkills Hook', () => {
  beforeEach(() => {
    useAppStore.getState().resetAll();
  });

  describe('Initial State', () => {
    it('should return empty skills/keywords and all action functions', () => {
      const { result } = renderHook(() => useSkills());

      expect(result.current.profileSkills).toEqual([]);
      expect(result.current.databaseSkills).toEqual([]);
      expect(result.current.keywords).toEqual([]);
      expect(typeof result.current.loadAllSkills).toBe('function');
      expect(typeof result.current.loadProfileSkills).toBe('function');
      expect(typeof result.current.addSkillToProfile).toBe('function');
      expect(typeof result.current.matchSkills).toBe('function');
      expect(typeof result.current.extractAndMatch).toBe('function');
      expect(typeof result.current.getSkillsBySource).toBe('function');
      expect(typeof result.current.getSkillsByType).toBe('function');
      expect(typeof result.current.searchSkills).toBe('function');
      expect(typeof result.current.resetSkills).toBe('function');
    });
  });

  describe('loadAllSkills', () => {
    it('should load all database skills into the store and return them', async () => {
      server.use(
        http.get('/api/skills', () =>
          HttpResponse.json({ skills: mockDbSkills, count: mockDbSkills.length })
        )
      );

      const { result } = renderHook(() => useSkills());

      let returned: Skill[] = [];
      await act(async () => {
        returned = await result.current.loadAllSkills();
      });

      expect(returned).toEqual(mockDbSkills);
      expect(result.current.databaseSkills).toEqual(mockDbSkills);
      expect(useAppStore.getState().loading.isLoading).toBe(false);
      expect(useAppStore.getState().error.message).toBeNull();
    });

    it('should pass filter params to the skills endpoint', async () => {
      let capturedSearch: string | null = null;
      server.use(
        http.get('/api/skills', ({ request }) => {
          const url = new URL(request.url);
          capturedSearch = url.searchParams.get('search');
          const filtered = mockDbSkills.filter((s) =>
            s.name.toLowerCase().includes((capturedSearch || '').toLowerCase())
          );
          return HttpResponse.json({ skills: filtered, count: filtered.length });
        })
      );

      const { result } = renderHook(() => useSkills());

      let returned: Skill[] = [];
      await act(async () => {
        returned = await result.current.loadAllSkills({ search: 'go' });
      });

      expect(capturedSearch).toBe('go');
      expect(returned).toEqual([mockDbSkills[0]]);
      expect(result.current.databaseSkills).toEqual([mockDbSkills[0]]);
    });

    it('should set the store error and rethrow when loading fails', async () => {
      server.use(
        http.get('/api/skills', () =>
          HttpResponse.json({ error: 'Skills DB down' }, { status: 500 })
        )
      );

      const { result } = renderHook(() => useSkills());

      await act(async () => {
        await expect(result.current.loadAllSkills()).rejects.toThrow('Skills DB down');
      });

      expect(result.current.databaseSkills).toEqual([]);
      expect(useAppStore.getState().error.message).toBe('Skills DB down');
      expect(useAppStore.getState().error.details).toBe('Failed to load skills');
      expect(useAppStore.getState().loading.isLoading).toBe(false);
    });
  });

  describe('loadProfileSkills', () => {
    it('should load profile skills for an explicit profile id', async () => {
      server.use(http.get('/api/profiles/1/skills', () => HttpResponse.json(mockProfileSkills)));

      const { result } = renderHook(() => useSkills());

      let returned: ProfileSkill[] = [];
      await act(async () => {
        returned = await result.current.loadProfileSkills(1);
      });

      expect(returned).toEqual(mockProfileSkills);
      expect(result.current.profileSkills).toEqual(mockProfileSkills);
      expect(useAppStore.getState().loading.isLoading).toBe(false);
    });

    it('should use the selected profile id from the store when no id is passed', async () => {
      server.use(http.get('/api/profiles/1/skills', () => HttpResponse.json(mockProfileSkills)));
      useAppStore.getState().profiles.setSelectedId(1);

      const { result } = renderHook(() => useSkills());

      await act(async () => {
        await result.current.loadProfileSkills();
      });

      expect(result.current.profileSkills).toEqual(mockProfileSkills);
    });

    it('should return an empty array and show an error toast when no profile is selected', async () => {
      const { result } = renderHook(() => useSkills());

      let returned: ProfileSkill[] | undefined;
      await act(async () => {
        returned = await result.current.loadProfileSkills();
      });

      expect(returned).toEqual([]);
      expect(result.current.profileSkills).toEqual([]);
      expect(
        useAppStore
          .getState()
          .toasts.toasts.some((t) => t.type === 'error' && t.message === 'No profile selected')
      ).toBe(true);
    });

    it('should set the store error and rethrow when loading profile skills fails', async () => {
      server.use(
        http.get('/api/profiles/2/skills', () =>
          HttpResponse.json({ error: 'Not found' }, { status: 404 })
        )
      );

      const { result } = renderHook(() => useSkills());

      await act(async () => {
        await expect(result.current.loadProfileSkills(2)).rejects.toThrow('Not found');
      });

      expect(result.current.profileSkills).toEqual([]);
      expect(useAppStore.getState().error.message).toBe('Not found');
      expect(useAppStore.getState().error.details).toBe('Failed to load profile skills');
      expect(useAppStore.getState().loading.isLoading).toBe(false);
    });
  });

  describe('addSkillToProfile', () => {
    it('should add a skill to the selected profile and store it', async () => {
      const addedSkill: ProfileSkill = {
        id: 10,
        skill_id: 5,
        proficiency: 'Advanced',
        years_experience: 4,
        skill_name: 'React',
      };
      server.use(
        http.post('/api/profiles/1/skills', () => HttpResponse.json([addedSkill], { status: 201 }))
      );
      useAppStore.getState().profiles.setSelectedId(1);

      const { result } = renderHook(() => useSkills());

      let returned: ProfileSkill | null = null;
      await act(async () => {
        returned = await result.current.addSkillToProfile({
          name: 'React',
          proficiency: 'Advanced',
          years: 4,
        });
      });

      expect(returned).toEqual(addedSkill);
      expect(result.current.profileSkills).toContainEqual(addedSkill);
      expect(
        useAppStore
          .getState()
          .toasts.toasts.some((t) => t.type === 'success' && t.message === 'Skill added to profile')
      ).toBe(true);
    });

    it('should throw when no profile is selected', async () => {
      const { result } = renderHook(() => useSkills());

      await act(async () => {
        await expect(result.current.addSkillToProfile({ name: 'Go' })).rejects.toThrow(
          'No profile selected'
        );
      });

      expect(result.current.profileSkills).toEqual([]);
    });

    it('should set the store error and rethrow when the API call fails', async () => {
      server.use(
        http.post('/api/profiles/1/skills', () =>
          HttpResponse.json({ error: 'Cannot add skill' }, { status: 400 })
        )
      );
      useAppStore.getState().profiles.setSelectedId(1);

      const { result } = renderHook(() => useSkills());

      await act(async () => {
        await expect(result.current.addSkillToProfile({ name: 'Go' })).rejects.toThrow(
          'Cannot add skill'
        );
      });

      expect(useAppStore.getState().error.message).toBe('Cannot add skill');
      expect(useAppStore.getState().error.details).toBe('Failed to add skill to profile');
      expect(result.current.profileSkills).toEqual([]);
      expect(useAppStore.getState().loading.isLoading).toBe(false);
    });
  });

  describe('matchSkills', () => {
    it('should match the store keywords against the given profile', async () => {
      const matchResponse: MatchResponse = {
        matched_skills: [
          {
            profile_skill_id: 1,
            skill_id: 1,
            skill_name: 'Go',
            match_score: 0.95,
            match_type: 'exact',
          },
        ],
        unmatched_keywords: ['Rust'],
        missing_skills: [],
      };
      server.use(
        http.post('/api/match', async ({ request }) => {
          const body = (await request.json()) as { profile_id: number; keywords: string[] };
          expect(body.profile_id).toBe(1);
          expect(body.keywords).toEqual(['Go', 'Rust']);
          return HttpResponse.json(matchResponse);
        })
      );
      useAppStore.getState().keywords.setItems(['Go', 'Rust']);

      const { result } = renderHook(() => useSkills());

      let returned: MatchResponse | undefined;
      await act(async () => {
        returned = await result.current.matchSkills(1);
      });

      expect(returned).toEqual(matchResponse);
      expect(useAppStore.getState().loading.isLoading).toBe(false);
      expect(
        useAppStore
          .getState()
          .toasts.toasts.some(
            (t) => t.type === 'success' && t.message === 'Skills matched successfully'
          )
      ).toBe(true);
    });

    it('should throw when there are no keywords in the store', async () => {
      const { result } = renderHook(() => useSkills());

      await act(async () => {
        await expect(result.current.matchSkills(1)).rejects.toThrow('No keywords to match against');
      });
    });
  });

  describe('extractAndMatch', () => {
    it('should extract keywords from text and match them in one call', async () => {
      server.use(
        http.post('/api/extract-keywords', async ({ request }) => {
          const body = (await request.json()) as { text: string };
          expect(body.text).toContain('Go');
          return HttpResponse.json({ keywords: ['Go', 'Docker'] });
        }),
        http.post('/api/match', async ({ request }) => {
          const body = (await request.json()) as { profile_id: number; keywords: string[] };
          return HttpResponse.json({
            matched_skills: [],
            unmatched_keywords: body.keywords,
            missing_skills: [],
          } satisfies MatchResponse);
        })
      );

      const { result } = renderHook(() => useSkills());

      let returned: MatchResponse | undefined;
      await act(async () => {
        returned = await result.current.extractAndMatch(
          'We are looking for a Go and Docker expert',
          1
        );
      });

      expect(returned?.unmatched_keywords).toEqual(['Go', 'Docker']);
      expect(useAppStore.getState().loading.isLoading).toBe(false);
      expect(
        useAppStore
          .getState()
          .toasts.toasts.some(
            (t) => t.type === 'success' && t.message === 'Keywords extracted and skills matched'
          )
      ).toBe(true);
    });
  });

  describe('Selectors and reset', () => {
    it('should filter database skills by source, type and search, then reset', async () => {
      server.use(
        http.get('/api/skills', () =>
          HttpResponse.json({ skills: mockDbSkills, count: mockDbSkills.length })
        )
      );

      const { result } = renderHook(() => useSkills());

      await act(async () => {
        await result.current.loadAllSkills();
      });

      expect(result.current.getSkillsBySource(1)).toEqual([mockDbSkills[0], mockDbSkills[1]]);
      expect(result.current.getSkillsByType(2)).toEqual([mockDbSkills[2]]);
      expect(result.current.searchSkills('go')).toEqual([mockDbSkills[0]]);
      expect(result.current.searchSkills('nonexistent')).toEqual([]);

      await act(async () => {
        result.current.resetSkills();
      });

      expect(result.current.databaseSkills).toEqual([]);
      expect(result.current.profileSkills).toEqual([]);
    });
  });
});
