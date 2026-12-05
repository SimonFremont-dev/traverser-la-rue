import { useCallback } from 'react';
import useAppStore, { showSuccessToast, showErrorToast } from '../stores/useAppStore';
import { profileApi } from '../services/api';
import { Profile, CreateProfileRequest } from '../types';

/**
 * Hook for managing profile operations including CRUD and selection.
 * Integrates with Zustand store for state management.
 */
export function useProfiles() {
  const {
    items: profiles,
    selectedId,
    setItems: setProfiles,
    setSelectedId,
    add: addProfile,
    clear: clearProfiles,
  } = useAppStore((state) => state.profiles);

  const { setLoading } = useAppStore((state) => state.loading);
  const { clearError, setError } = useAppStore((state) => state.error);

  /**
   * Load all profiles from the API
   */
  const loadProfiles = useCallback(async (): Promise<Profile[]> => {
    setLoading(true);
    clearError();

    try {
      const data = await profileApi.getAll();
      setProfiles(data);
      setLoading(false);

      // Select first profile if available
      if (data.length > 0 && !selectedId) {
        setSelectedId(data[0].id);
      }

      return data;
    } catch (err) {
      const error = err as Error;
      setError(error.message, 'Failed to load profiles');
      showErrorToast(error.message || 'Failed to load profiles');
      setLoading(false);
      throw error;
    }
  }, [setProfiles, setLoading, clearError, setError, selectedId, setSelectedId]);

  /**
   * Create a new profile
   * @param profileData - Profile data to create
   * @returns Created profile
   */
  const createProfile = useCallback(
    async (profileData: CreateProfileRequest): Promise<Profile> => {
      setLoading(true);
      clearError();

      try {
        const newProfile = await profileApi.create(profileData);
        addProfile(newProfile);
        setLoading(false);
        showSuccessToast('Profile created successfully');
        return newProfile;
      } catch (err) {
        const error = err as Error;
        setError(error.message, 'Failed to create profile');
        showErrorToast(error.message || 'Failed to create profile');
        setLoading(false);
        throw error;
      }
    },
    [addProfile, setLoading, clearError, setError]
  );

  /**
   * Select a profile by ID
   * @param profileId - Profile ID to select
   */
  const selectProfile = useCallback(
    (profileId: number | null): void => {
      setSelectedId(profileId);
      showSuccessToast('Profile selected');
    },
    [setSelectedId]
  );

  /**
   * Get the currently selected profile
   * @returns Selected profile or null
   */
  const getSelectedProfile = useCallback((): Profile | null => {
    if (!selectedId) return null;
    return profiles.find((p) => p.id === selectedId) || null;
  }, [profiles, selectedId]);

  /**
   * Get profile by ID
   * @param profileId - Profile ID
   * @returns Profile or null
   */
  const getProfileById = useCallback(
    (profileId: number): Profile | null => {
      return profiles.find((p) => p.id === profileId) || null;
    },
    [profiles]
  );

  /**
   * Clear all profiles and reset state
   */
  const resetProfiles = useCallback((): void => {
    clearProfiles();
    setSelectedId(null);
  }, [clearProfiles, setSelectedId]);

  return {
    // State
    profiles,
    selectedId,

    // Loaders
    loadProfiles,

    // Mutations
    createProfile,

    // Selectors
    selectProfile,
    getSelectedProfile,
    getProfileById,

    // Reset
    resetProfiles,
  };
}

export default useProfiles;
