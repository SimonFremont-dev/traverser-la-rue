/**
 * useSkills Hook Tests
 * Test skill-related custom hook
 */

import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { setupWorker } from 'msw';
import { useSkills } from './useSkills';
import type { Skill, ProfileSkill, MatchedSkill } from '../types';

// Set up MSW worker
const worker = setupWorker();

// Mock data
const mockAllSkills: Skill[] = [
  { id: 1, name: 'Go', description: 'Go programming', source: 'ESCO', skill_type: 'Programming' },
  { id: 2, name: 'Python', description: 'Python programming', source: 'ESCO', skill_type: 'Programming' },
  { id: 3, name: 'Docker', description: 'Docker containers', source: 'ESCO', skill_type: 'DevOps' },
];

const mockProfileSkills: ProfileSkill[] = [
  { id: 1, profile_id: 1, skill_id: 1, skill_name: 'Go', level: 'Expert', experience_years: 5 },
  { id: 2, profile_id: 1, skill_id: 3, skill_name: 'Docker', level: 'Intermediate', experience_years: 3 },
];

const mockMatchedSkills: MatchedSkill[] = [
  { skill_id: 1, skill_name: 'Go', match_type: 'Exact', confidence: 0.95, source: 'ESCO' },
  { skill_id: 3, skill_name: 'Docker', match_type: 'Exact', confidence: 0.90, source: 'ESCO' },
];

beforeEach(() => {
  worker.start();
});

afterEach(() => {
  worker.resetHandlers();
  worker.stop();
});

describe('useSkills Hook', () => {
  describe('Initial State', () => {
    it('should return initial state', () => {
      const { result } = renderHook(() => useSkills(1));
      const { allSkills, profileSkills, matchedSkills, unmatchedKeywords, loading, error } = result.current;
      
      expect(allSkills).toEqual([]);
      expect(profileSkills).toEqual([]);
      expect(matchedSkills).toEqual([]);
      expect(unmatchedKeywords).toEqual([]);
      expect(loading).toBe(false);
      expect(error).toBeNull();
    });
  });

  describe('loadAllSkills', () => {
    it('should load all skills', async () => {
      worker.use(
        http.get('/api/skills', () => {
          return HttpResponse.json({ skills: mockAllSkills, count: mockAllSkills.length });
        })
      );

      const { result } = renderHook(() => useSkills(1));
      
      await act(async () => {
        await result.current.loadAllSkills();
      });

      expect(result.current.allSkills).toEqual(mockAllSkills);
      expect(result.current.loading).toBe(false);
      expect(result.current.error).toBeNull();
    });

    it('should handle errors when loading skills', async () => {
      worker.use(
        http.get('/api/skills', () => {
          return HttpResponse.json({ error: 'Failed to load' }, { status: 500 });
        })
      );

      const { result } = renderHook(() => useSkills(1));
      
      await act(async () => {
        await result.current.loadAllSkills();
      });

      expect(result.current.allSkills).toEqual([]);
      expect(result.current.error).toBeDefined();
    });
  });

  describe('loadProfileSkills', () => {
    it('should load profile skills', async () => {
      worker.use(
        http.get('/api/profiles/1/skills', () => {
          return HttpResponse.json(mockProfileSkills);
        })
      );

      const { result } = renderHook(() => useSkills(1));
      
      await act(async () => {
        await result.current.loadProfileSkills(1);
      });

      expect(result.current.profileSkills).toEqual(mockProfileSkills);
      expect(result.current.loading).toBe(false);
    });

    it('should handle errors when loading profile skills', async () => {
      worker.use(
        http.get('/api/profiles/1/skills', () => {
          return HttpResponse.json({ error: 'Failed to load' }, { status: 404 });
        })
      );

      const { result } = renderHook(() => useSkills(1));
      
      await act(async () => {
        await result.current.loadProfileSkills(1);
      });

      expect(result.current.profileSkills).toEqual([]);
      expect(result.current.error).toBeDefined();
    });
  });

  describe('matchSkills', () => {
    it('should match skills against keywords', async () => {
      const keywords = ['Go', 'Python', 'Docker', 'Unknown'];
      
      worker.use(
        http.post('/api/match', async ({ request }) => {
          const { profile_id, keywords: reqKeywords } = await request.json();
          return HttpResponse.json({
            profile_id,
            matched_skills: mockMatchedSkills,
            unmatched_keywords: ['Python', 'Unknown'],
          });
        })
      );

      const { result } = renderHook(() => useSkills(1));
      
      await act(async () => {
        await result.current.matchSkills(1, keywords);
      });

      expect(result.current.matchedSkills).toEqual(mockMatchedSkills);
      expect(result.current.unmatchedKeywords).toEqual(['Python', 'Unknown']);
      expect(result.current.loading).toBe(false);
    });

    it('should handle errors when matching skills', async () => {
      worker.use(
        http.post('/api/match', () => {
          return HttpResponse.json({ error: 'Failed to match' }, { status: 400 });
        })
      );

      const { result } = renderHook(() => useSkills(1));
      
      await act(async () => {
        await result.current.matchSkills(1, ['Go', 'Python']);
      });

      expect(result.current.error).toBeDefined();
    });
  });

  describe('addSkillToProfile', () => {
    it('should add a skill to profile', async () => {
      const newSkill = { name: 'Kubernetes', level: 'Beginner', experience_years: 1 };
      const addedSkill: ProfileSkill = {
        id: 4,
        profile_id: 1,
        skill_id: 4,
        skill_name: 'Kubernetes',
        level: 'Beginner',
        experience_years: 1,
      };
      
      worker.use(
        http.post('/api/profiles/1/skills', async ({ request }) => {
          const body = await request.json();
          return HttpResponse.json([...mockProfileSkills, addedSkill], { status: 201 });
        })
      );

      const { result } = renderHook(() => useSkills(1));
      
      // First load profile skills
      await act(async () => {
        await result.current.loadProfileSkills(1);
      });
      
      // Then add new skill
      await act(async () => {
        await result.current.addSkillToProfile(1, newSkill);
      });

      expect(result.current.profileSkills.length).toBe(mockProfileSkills.length + 1);
      expect(result.current.loading).toBe(false);
    });

    it('should handle errors when adding skill', async () => {
      worker.use(
        http.post('/api/profiles/1/skills', () => {
          return HttpResponse.json({ error: 'Failed to add' }, { status: 400 });
        })
      );

      const { result } = renderHook(() => useSkills(1));
      
      await act(async () => {
        await result.current.addSkillToProfile(1, { name: 'Test', level: 'Beginner', experience_years: 1 });
      });

      expect(result.current.error).toBeDefined();
    });
  });

  describe('getSkillByName', () => {
    it('should find skill by name', async () => {
      worker.use(
        http.get('/api/skills', () => {
          return HttpResponse.json({ skills: mockAllSkills, count: mockAllSkills.length });
        })
      );

      const { result } = renderHook(() => useSkills(1));
      
      await act(async () => {
        await result.current.loadAllSkills();
      });

      const skill = result.current.getSkillByName('Go');
      expect(skill).toEqual(mockAllSkills[0]);
    });

    it('should return undefined for non-existent skill', async () => {
      worker.use(
        http.get('/api/skills', () => {
          return HttpResponse.json({ skills: mockAllSkills, count: mockAllSkills.length });
        })
      );

      const { result } = renderHook(() => useSkills(1));
      
      await act(async () => {
        await result.current.loadAllSkills();
      });

      const skill = result.current.getSkillByName('NonExistent');
      expect(skill).toBeUndefined();
    });
  });

  describe('hasSkill', () => {
    it('should check if profile has skill', async () => {
      worker.use(
        http.get('/api/profiles/1/skills', () => {
          return HttpResponse.json(mockProfileSkills);
        })
      );

      const { result } = renderHook(() => useSkills(1));
      
      await act(async () => {
        await result.current.loadProfileSkills(1);
      });

      expect(result.current.hasSkill('Go')).toBe(true);
      expect(result.current.hasSkill('Python')).toBe(false);
    });
  });

  describe('getUnmatchedSkills', () => {
    it('should return skills that are not in profile', async () => {
      worker.use(
        http.get('/api/skills', () => {
          return HttpResponse.json({ skills: mockAllSkills, count: mockAllSkills.length });
        }),
        http.get('/api/profiles/1/skills', () => {
          return HttpResponse.json(mockProfileSkills);
        })
      );

      const { result } = renderHook(() => useSkills(1));
      
      await act(async () => {
        await result.current.loadAllSkills();
        await result.current.loadProfileSkills(1);
      });

      const unmatched = result.current.getUnmatchedSkills();
      expect(unmatched).toEqual([mockAllSkills[1]]); // Python is not in profile skills
    });
  });

  describe('Reset and Loading States', () => {
    it('should reset all state', async () => {
      const { result } = renderHook(() => useSkills(1));
      
      await act(async () => {
        // Set some state
        await result.current.loadAllSkills();
        await result.current.loadProfileSkills(1);
        await result.current.matchSkills(1, ['Go']);
        
        // Reset
        result.current.reset();
      });

      expect(result.current.allSkills).toEqual([]);
      expect(result.current.profileSkills).toEqual([]);
      expect(result.current.matchedSkills).toEqual([]);
      expect(result.current.unmatchedKeywords).toEqual([]);
    });

    it('should track loading state across operations', async () => {
      const { result } = renderHook(() => useSkills(1));
      
      await act(async () => {
        // Multiple operations
        await result.current.loadAllSkills();
        await result.current.loadProfileSkills(1);
      });

      expect(result.current.loading).toBe(false);
    });
  });
});
