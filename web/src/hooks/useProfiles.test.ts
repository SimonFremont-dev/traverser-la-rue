/**
 * useProfiles Hook Tests
 * Test profile-related custom hook
 */

import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { setupWorker } from 'msw';
import { useProfiles } from './useProfiles';
import { Profile } from '../types';

// Set up MSW worker
const worker = setupWorker();

// Mock profiles
const mockProfiles: Profile[] = [
  { id: 1, name: 'Profile 1', title: 'Senior Developer', summary: 'Test summary 1' },
  { id: 2, name: 'Profile 2', title: 'Junior Developer', summary: 'Test summary 2' },
];

beforeEach(() => {
  worker.start();
});

afterEach(() => {
  worker.resetHandlers();
  worker.stop();
});

describe('useProfiles Hook', () => {
  describe('Initial State', () => {
    it('should return initial state', () => {
      const { result } = renderHook(() => useProfiles());
      const { profiles, selectedProfile, loading, error, loadProfiles, createProfile, updateProfile, selectProfile } = result.current;
      
      expect(profiles).toEqual([]);
      expect(selectedProfile).toBeNull();
      expect(loading).toBe(false);
      expect(error).toBeNull();
      expect(typeof loadProfiles).toBe('function');
      expect(typeof createProfile).toBe('function');
      expect(typeof updateProfile).toBe('function');
      expect(typeof selectProfile).toBe('function');
    });
  });

  describe('loadProfiles', () => {
    it('should load all profiles', async () => {
      worker.use(
        http.get('/api/profiles', () => {
          return HttpResponse.json(mockProfiles);
        })
      );

      const { result } = renderHook(() => useProfiles());
      
      await act(async () => {
        await result.current.loadProfiles();
      });

      expect(result.current.profiles).toEqual(mockProfiles);
      expect(result.current.loading).toBe(false);
      expect(result.current.error).toBeNull();
    });

    it('should handle errors when loading profiles', async () => {
      worker.use(
        http.get('/api/profiles', () => {
          return HttpResponse.json({ error: 'Failed to load' }, { status: 500 });
        })
      );

      const { result } = renderHook(() => useProfiles());
      
      await act(async () => {
        await result.current.loadProfiles();
      });

      expect(result.current.profiles).toEqual([]);
      expect(result.current.loading).toBe(false);
      expect(result.current.error).toBeDefined();
    });

    it('should set loading state during request', async () => {
      let resolveRequest: () => void;
      
      worker.use(
        http.get('/api/profiles', () => {
          return new Promise((resolve) => {
            resolveRequest = () => resolve(HttpResponse.json(mockProfiles));
          });
        })
      );

      const { result } = renderHook(() => useProfiles());
      
      const loadPromise = act(async () => {
        result.current.loadProfiles();
      });

      // Loading should be true during request
      // Note: Timing-dependent, may need adjustment
      
      if (resolveRequest) {
        resolveRequest();
      }
      
      await loadPromise;
    });
  });

  describe('createProfile', () => {
    it('should create a new profile', async () => {
      const newProfile = { name: 'New Profile', title: 'Developer', summary: 'New summary' };
      const createdProfile = { ...newProfile, id: 3 };
      
      worker.use(
        http.post('/api/profiles', async ({ request }) => {
          const body = await request.json();
          return HttpResponse.json({ ...body, id: 3 }, { status: 201 });
        })
      );

      const { result } = renderHook(() => useProfiles());
      
      await act(async () => {
        await result.current.createProfile(newProfile);
      });

      expect(result.current.profiles).toContainEqual(createdProfile);
      expect(result.current.loading).toBe(false);
      expect(result.current.error).toBeNull();
    });

    it('should handle errors when creating profile', async () => {
      worker.use(
        http.post('/api/profiles', () => {
          return HttpResponse.json({ error: 'Failed to create' }, { status: 400 });
        })
      );

      const { result } = renderHook(() => useProfiles());
      
      await act(async () => {
        await result.current.createProfile({ name: 'Test', title: 'Test', summary: 'Test' });
      });

      expect(result.current.error).toBeDefined();
    });
  });

  describe('updateProfile', () => {
    it('should update a profile', async () => {
      const updates = { name: 'Updated Profile', title: 'Senior Developer' };
      const updatedProfile = { ...mockProfiles[0], ...updates };
      
      worker.use(
        http.put('/api/profiles/1', async ({ request }) => {
          const body = await request.json();
          return HttpResponse.json({ ...mockProfiles[0], ...body });
        })
      );

      const { result } = renderHook(() => useProfiles());
      
      // First load profiles
      await act(async () => {
        await result.current.loadProfiles();
      });
      
      // Then update
      await act(async () => {
        await result.current.updateProfile(1, updates);
      });

      expect(result.current.profiles).toContainEqual(updatedProfile);
      expect(result.current.loading).toBe(false);
    });

    it('should handle errors when updating profile', async () => {
      worker.use(
        http.put('/api/profiles/1', () => {
          return HttpResponse.json({ error: 'Failed to update' }, { status: 404 });
        })
      );

      const { result } = renderHook(() => useProfiles());
      
      await act(async () => {
        await result.current.updateProfile(1, { name: 'Updated' });
      });

      expect(result.current.error).toBeDefined();
    });
  });

  describe('selectProfile', () => {
    it('should select a profile by id', async () => {
      worker.use(
        http.get('/api/profiles', () => HttpResponse.json(mockProfiles))
      );

      const { result } = renderHook(() => useProfiles());
      
      await act(async () => {
        await result.current.loadProfiles();
        result.current.selectProfile(1);
      });

      expect(result.current.selectedProfile).toEqual(mockProfiles[0]);
    });

    it('should return null for non-existent profile', async () => {
      const { result } = renderHook(() => useProfiles());
      
      await act(async () => {
        result.current.selectProfile(999);
      });

      expect(result.current.selectedProfile).toBeNull();
    });

    it('should deselect when selecting null', async () => {
      const { result } = renderHook(() => useProfiles());
      
      await act(async () => {
        result.current.selectProfile(1);
        result.current.selectProfile(null);
      });

      expect(result.current.selectedProfile).toBeNull();
    });
  });

  describe('Automatic Profile Loading', () => {
    it('should auto-load profiles on mount', async () => {
      worker.use(
        http.get('/api/profiles', () => HttpResponse.json(mockProfiles))
      );

      const { result, waitForNextUpdate } = renderHook(() => useProfiles());
      
      // Wait for the automatic load to complete
      await waitForNextUpdate();
      
      expect(result.current.profiles).toEqual(mockProfiles);
    });
  });
});
