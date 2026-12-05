import { useCallback } from 'react';
import useAppStore, { showSuccessToast, showErrorToast } from '../stores/useAppStore';
import { skillsApi, profileSkillsApi, keywordApi, matchApi } from '../services/api';
import {
  Skill,
  ProfileSkill,
  SkillUpdate,
  KeywordExtractionResponse,
  MatchRequest,
  MatchResponse,
} from '../types';

/**
 * Hook for managing skill-related operations including:
 * - Loading database skills
 * - Loading profile skills
 * - Matching skills against keywords
 * - Adding skills to profile
 */
export function useSkills() {
  const {
    items: profileSkills,
    setItems: setProfileSkills,
    add: addProfileSkill,
    clear: clearProfileSkills,
  } = useAppStore((state) => state.profileSkills);

  const {
    items: databaseSkills,
    setItems: setDatabaseSkills,
    clear: clearDatabaseSkills,
  } = useAppStore((state) => state.databaseSkills);

  const { setLoading } = useAppStore((state) => state.loading);
  const { clearError, setError } = useAppStore((state) => state.error);
  const { selectedId: selectedProfileId } = useAppStore((state) => state.profiles);
  const { items: keywords } = useAppStore((state) => state.keywords);

  const loadAllSkills = useCallback(
    async (params?: { sourceId?: number; typeId?: number; search?: string }): Promise<Skill[]> => {
      setLoading(true);
      clearError();

      try {
        const data = params ? await skillsApi.getByFilter(params) : await skillsApi.getAll();
        setDatabaseSkills(data.skills || []);
        setLoading(false);
        return data.skills || [];
      } catch (err) {
        const error = err as Error;
        setError(error.message, 'Failed to load skills');
        showErrorToast(error.message || 'Failed to load skills');
        setLoading(false);
        throw error;
      }
    },
    [setDatabaseSkills, setLoading, clearError, setError]
  );

  const loadProfileSkills = useCallback(
    async (profileId?: number): Promise<ProfileSkill[]> => {
      const id = profileId || selectedProfileId;
      if (!id) {
        showErrorToast('No profile selected');
        return [];
      }

      setLoading(true);
      clearError();

      try {
        const data = await profileSkillsApi.getAll(id);
        setProfileSkills(data);
        setLoading(false);
        return data;
      } catch (err) {
        const error = err as Error;
        setError(error.message, 'Failed to load profile skills');
        showErrorToast(error.message || 'Failed to load profile skills');
        setLoading(false);
        throw error;
      }
    },
    [selectedProfileId, setProfileSkills, setLoading, clearError, setError]
  );

  const addSkillToProfile = useCallback(
    async (skillData: SkillUpdate): Promise<ProfileSkill | null> => {
      if (!selectedProfileId) {
        throw new Error('No profile selected');
      }

      setLoading(true);
      clearError();

      try {
        const newSkills = await profileSkillsApi.add(selectedProfileId, skillData);
        if (newSkills.length > 0) {
          addProfileSkill(newSkills[0]);
        }
        setLoading(false);
        showSuccessToast('Skill added to profile');
        return newSkills.length > 0 ? newSkills[0] : null;
      } catch (err) {
        const error = err as Error;
        setError(error.message, 'Failed to add skill to profile');
        showErrorToast(error.message || 'Failed to add skill to profile');
        setLoading(false);
        throw error;
      }
    },
    [selectedProfileId, addProfileSkill, setLoading, clearError, setError]
  );

  const matchSkills = useCallback(
    async (profileId: number): Promise<MatchResponse> => {
      if (keywords.length === 0) {
        throw new Error('No keywords to match against');
      }

      setLoading(true);
      clearError();

      try {
        const request: MatchRequest = {
          profile_id: profileId,
          keywords,
        };
        const response = await matchApi.match(request);
        setLoading(false);
        showSuccessToast('Skills matched successfully');
        return response;
      } catch (err) {
        const error = err as Error;
        setError(error.message, 'Failed to match skills');
        showErrorToast(error.message || 'Failed to match skills');
        setLoading(false);
        throw error;
      }
    },
    [keywords, setLoading, clearError, setError]
  );

  const extractAndMatch = useCallback(
    async (text: string, profileId: number): Promise<MatchResponse> => {
      setLoading(true);
      clearError();

      try {
        const extractResponse: KeywordExtractionResponse = await keywordApi.extract(text);

        const request: MatchRequest = {
          profile_id: profileId,
          keywords: extractResponse.keywords,
        };
        const response = await matchApi.match(request);

        setLoading(false);
        showSuccessToast('Keywords extracted and skills matched');
        return response;
      } catch (err) {
        const error = err as Error;
        setError(error.message, 'Failed to extract and match');
        showErrorToast(error.message || 'Failed to extract and match');
        setLoading(false);
        throw error;
      }
    },
    [setLoading, clearError, setError]
  );

  const getSkillsBySource = useCallback(
    (sourceId: number): Skill[] => {
      return databaseSkills.filter((s) => s.source_id === sourceId);
    },
    [databaseSkills]
  );

  const getSkillsByType = useCallback(
    (typeId: number): Skill[] => {
      return databaseSkills.filter((s) => s.type_id === typeId);
    },
    [databaseSkills]
  );

  const searchSkills = useCallback(
    (search: string): Skill[] => {
      const lowerSearch = search.toLowerCase();
      return databaseSkills.filter((s) => s.name.toLowerCase().includes(lowerSearch));
    },
    [databaseSkills]
  );

  const resetSkills = useCallback((): void => {
    clearProfileSkills();
    clearDatabaseSkills();
  }, [clearProfileSkills, clearDatabaseSkills]);

  return {
    profileSkills,
    databaseSkills,
    keywords,
    loadAllSkills,
    loadProfileSkills,
    addSkillToProfile,
    matchSkills,
    extractAndMatch,
    getSkillsBySource,
    getSkillsByType,
    searchSkills,
    resetSkills,
  };
}

export default useSkills;
