/**
 * useProfiles Hook Tests
 * Real API: useProfiles() -> { profiles, selectedId, loadProfiles, createProfile,
 * selectProfile, getSelectedProfile, getProfileById, resetProfiles }.
 * Loading/error/toast state lives in the nested zustand store:
 * useAppStore.getState().loading / .error / .toasts
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { renderHook, act, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { server } from '../test/setup';
import { useProfiles } from './useProfiles';
import useAppStore from '../stores/useAppStore';
import type { Profile } from '../types';

const mockProfiles: Profile[] = [
  { id: 1, name: 'Profile 1', email: 'p1@example.com' },
  { id: 2, name: 'Profile 2', email: 'p2@example.com' },
];

describe('useProfiles Hook', () => {
  beforeEach(() => {
    useAppStore.getState().resetAll();
  });

  describe('Initial State', () => {
    it('should return empty profiles, null selectedId, and all action functions', () => {
      const { result } = renderHook(() => useProfiles());

      expect(result.current.profiles).toEqual([]);
      expect(result.current.selectedId).toBeNull();
      expect(typeof result.current.loadProfiles).toBe('function');
      expect(typeof result.current.createProfile).toBe('function');
      expect(typeof result.current.selectProfile).toBe('function');
      expect(typeof result.current.getSelectedProfile).toBe('function');
      expect(typeof result.current.getProfileById).toBe('function');
      expect(typeof result.current.resetProfiles).toBe('function');

      // Nested store slices start clean
      expect(useAppStore.getState().loading.isLoading).toBe(false);
      expect(useAppStore.getState().error.message).toBeNull();
    });
  });

  describe('loadProfiles', () => {
    it('should load all profiles into the store and return them', async () => {
      server.use(http.get('/api/profiles', () => HttpResponse.json(mockProfiles)));

      const { result } = renderHook(() => useProfiles());

      let returned: Profile[] = [];
      await act(async () => {
        returned = await result.current.loadProfiles();
      });

      expect(returned).toEqual(mockProfiles);
      expect(result.current.profiles).toEqual(mockProfiles);
      expect(useAppStore.getState().loading.isLoading).toBe(false);
      expect(useAppStore.getState().error.message).toBeNull();
    });

    it('should auto-select the first profile when none is selected', async () => {
      server.use(http.get('/api/profiles', () => HttpResponse.json(mockProfiles)));

      const { result } = renderHook(() => useProfiles());

      await act(async () => {
        await result.current.loadProfiles();
      });

      expect(result.current.selectedId).toBe(1);
      expect(result.current.getSelectedProfile()).toEqual(mockProfiles[0]);
    });

    it('should set the store error and rethrow when loading fails', async () => {
      server.use(
        http.get('/api/profiles', () =>
          HttpResponse.json({ error: 'Server exploded' }, { status: 500 })
        )
      );

      const { result } = renderHook(() => useProfiles());

      await act(async () => {
        await expect(result.current.loadProfiles()).rejects.toThrow('Server exploded');
      });

      expect(result.current.profiles).toEqual([]);
      expect(result.current.selectedId).toBeNull();
      expect(useAppStore.getState().error.message).toBe('Server exploded');
      expect(useAppStore.getState().error.details).toBe('Failed to load profiles');
      expect(useAppStore.getState().loading.isLoading).toBe(false);
      // An error toast should have been emitted
      expect(useAppStore.getState().toasts.toasts.some((t) => t.type === 'error')).toBe(true);
    });

    it('should set global loading true while the request is in flight', async () => {
      let resolveRequest: ((response: Response) => void) | undefined;
      server.use(
        http.get('/api/profiles', () => {
          return new Promise<Response>((resolve) => {
            resolveRequest = resolve;
          });
        })
      );

      const { result } = renderHook(() => useProfiles());

      let promise!: Promise<Profile[]>;
      act(() => {
        promise = result.current.loadProfiles();
      });

      // Wait until the request actually reaches the MSW handler
      await waitFor(() => expect(resolveRequest).toBeDefined());
      expect(useAppStore.getState().loading.isLoading).toBe(true);

      await act(async () => {
        resolveRequest!(HttpResponse.json(mockProfiles));
        await promise;
      });

      expect(useAppStore.getState().loading.isLoading).toBe(false);
      expect(result.current.profiles).toEqual(mockProfiles);
    });
  });

  describe('createProfile', () => {
    it('should create a profile, add it to the store, and return it', async () => {
      const request = { name: 'New Profile', email: 'new@example.com' };
      const created: Profile = { id: 3, ...request };

      server.use(
        http.post('/api/profiles', async ({ request: req }) => {
          const body = await req.json();
          return HttpResponse.json({ ...(body as object), id: 3 }, { status: 201 });
        })
      );

      const { result } = renderHook(() => useProfiles());

      let returned: Profile | undefined;
      await act(async () => {
        returned = await result.current.createProfile(request);
      });

      expect(returned).toEqual(created);
      expect(result.current.profiles).toContainEqual(created);
      expect(useAppStore.getState().loading.isLoading).toBe(false);
      expect(useAppStore.getState().error.message).toBeNull();
      expect(
        useAppStore
          .getState()
          .toasts.toasts.some(
            (t) => t.type === 'success' && t.message === 'Profile created successfully'
          )
      ).toBe(true);
    });

    it('should set the store error and rethrow when creation fails', async () => {
      server.use(
        http.post('/api/profiles', () =>
          HttpResponse.json({ error: 'Invalid profile data' }, { status: 400 })
        )
      );

      const { result } = renderHook(() => useProfiles());

      await act(async () => {
        await expect(
          result.current.createProfile({ name: 'Bad', email: 'bad@example.com' })
        ).rejects.toThrow('Invalid profile data');
      });

      expect(result.current.profiles).toEqual([]);
      expect(useAppStore.getState().error.message).toBe('Invalid profile data');
      expect(useAppStore.getState().error.details).toBe('Failed to create profile');
      expect(useAppStore.getState().loading.isLoading).toBe(false);
    });
  });

  describe('Selection', () => {
    it('selectProfile should set selectedId and getSelectedProfile should return the profile', async () => {
      server.use(http.get('/api/profiles', () => HttpResponse.json(mockProfiles)));

      const { result } = renderHook(() => useProfiles());

      await act(async () => {
        await result.current.loadProfiles();
      });

      await act(async () => {
        result.current.selectProfile(2);
      });

      expect(result.current.selectedId).toBe(2);
      expect(result.current.getSelectedProfile()).toEqual(mockProfiles[1]);
    });

    it('getSelectedProfile should return null when nothing is selected', () => {
      const { result } = renderHook(() => useProfiles());

      expect(result.current.getSelectedProfile()).toBeNull();
    });

    it('selectProfile(null) should deselect the current profile', async () => {
      server.use(http.get('/api/profiles', () => HttpResponse.json(mockProfiles)));

      const { result } = renderHook(() => useProfiles());

      await act(async () => {
        await result.current.loadProfiles();
        result.current.selectProfile(null);
      });

      expect(result.current.selectedId).toBeNull();
      expect(result.current.getSelectedProfile()).toBeNull();
    });

    it('getProfileById should find a loaded profile or return null', async () => {
      server.use(http.get('/api/profiles', () => HttpResponse.json(mockProfiles)));

      const { result } = renderHook(() => useProfiles());

      await act(async () => {
        await result.current.loadProfiles();
      });

      expect(result.current.getProfileById(1)).toEqual(mockProfiles[0]);
      expect(result.current.getProfileById(999)).toBeNull();
    });
  });

  describe('resetProfiles', () => {
    it('should clear all profiles and the selection', async () => {
      server.use(http.get('/api/profiles', () => HttpResponse.json(mockProfiles)));

      const { result } = renderHook(() => useProfiles());

      await act(async () => {
        await result.current.loadProfiles();
      });
      expect(result.current.profiles.length).toBe(2);

      await act(async () => {
        result.current.resetProfiles();
      });

      expect(result.current.profiles).toEqual([]);
      expect(result.current.selectedId).toBeNull();
    });
  });
});
