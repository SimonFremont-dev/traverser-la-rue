/**
 * Zustand Store Tests
 * Test the application state management
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { act } from '@testing-library/react';
import { useAppStore } from './useAppStore';
import type { AppState } from './useAppStore';

describe('useAppStore', () => {
  beforeEach(() => {
    // Reset the store before each test
    act(() => {
      useAppStore.getState().reset();
    });
  });

  describe('Initial State', () => {
    it('should have initial state with currentStep 1', () => {
      const state = useAppStore.getState();
      expect(state.currentStep).toBe(1);
    });

    it('should have empty job offer initially', () => {
      const state = useAppStore.getState();
      expect(state.jobOffer.text).toBe('');
      expect(state.jobOffer.loading).toBe(false);
      expect(state.jobOffer.error).toBeNull();
    });

    it('should have empty keywords initially', () => {
      const state = useAppStore.getState();
      expect(state.keywords.items).toEqual([]);
      expect(state.keywords.loading).toBe(false);
      expect(state.keywords.error).toBeNull();
    });

    it('should have empty profiles initially', () => {
      const state = useAppStore.getState();
      expect(state.profiles.list).toEqual([]);
      expect(state.profiles.selectedId).toBeNull();
      expect(state.profiles.loading).toBe(false);
      expect(state.profiles.error).toBeNull();
    });

    it('should have empty skills initially', () => {
      const state = useAppStore.getState();
      expect(state.skills.allSkills).toEqual([]);
      expect(state.skills.profileSkills).toEqual([]);
      expect(state.skills.matchedSkills).toEqual([]);
      expect(state.skills.unmatchedKeywords).toEqual([]);
      expect(state.skills.loading).toBe(false);
      expect(state.skills.error).toBeNull();
    });

    it('should have empty resume initially', () => {
      const state = useAppStore.getState();
      expect(state.resume.text).toBe('');
      expect(state.resume.html).toBe('');
      expect(state.resume.loading).toBe(false);
      expect(state.resume.error).toBeNull();
    });

    it('should have empty toasts initially', () => {
      const state = useAppStore.getState();
      expect(state.ui.toasts).toEqual([]);
    });
  });

  describe('Step Navigation Actions', () => {
    describe('nextStep', () => {
      it('should increment currentStep', () => {
        act(() => {
          useAppStore.getState().nextStep();
        });
        const state = useAppStore.getState();
        expect(state.currentStep).toBe(2);
      });

      it('should not go beyond step 4', () => {
        act(() => {
          useAppStore.getState().goToStep(4);
          useAppStore.getState().nextStep();
        });
        const state = useAppStore.getState();
        expect(state.currentStep).toBe(4);
      });
    });

    describe('prevStep', () => {
      it('should decrement currentStep', () => {
        act(() => {
          useAppStore.getState().goToStep(3);
          useAppStore.getState().prevStep();
        });
        const state = useAppStore.getState();
        expect(state.currentStep).toBe(2);
      });

      it('should not go below step 1', () => {
        act(() => {
          useAppStore.getState().prevStep();
        });
        const state = useAppStore.getState();
        expect(state.currentStep).toBe(1);
      });
    });

    describe('goToStep', () => {
      it('should navigate to specific step', () => {
        act(() => {
          useAppStore.getState().goToStep(3);
        });
        const state = useAppStore.getState();
        expect(state.currentStep).toBe(3);
      });

      it('should clamp step to valid range', () => {
        act(() => {
          useAppStore.getState().goToStep(0);
        });
        const state = useAppStore.getState();
        expect(state.currentStep).toBe(1);

        act(() => {
          useAppStore.getState().goToStep(5);
        });
        const state2 = useAppStore.getState();
        expect(state2.currentStep).toBe(4);
      });
    });

    describe('resetStep', () => {
      it('should reset to step 1', () => {
        act(() => {
          useAppStore.getState().goToStep(3);
          useAppStore.getState().resetStep();
        });
        const state = useAppStore.getState();
        expect(state.currentStep).toBe(1);
      });
    });
  });

  describe('Job Offer Actions', () => {
    describe('setJobOfferText', () => {
      it('should set job offer text', () => {
        act(() => {
          useAppStore.getState().setJobOfferText('Test job offer text');
        });
        const state = useAppStore.getState();
        expect(state.jobOffer.text).toBe('Test job offer text');
      });
    });

    describe('setJobOfferLoading', () => {
      it('should set loading state', () => {
        act(() => {
          useAppStore.getState().setJobOfferLoading(true);
        });
        const state = useAppStore.getState();
        expect(state.jobOffer.loading).toBe(true);
      });
    });

    describe('setJobOfferError', () => {
      it('should set error', () => {
        act(() => {
          useAppStore.getState().setJobOfferError('Test error');
        });
        const state = useAppStore.getState();
        expect(state.jobOffer.error).toBe('Test error');
      });

      it('should clear error when set to null', () => {
        act(() => {
          useAppStore.getState().setJobOfferError('Test error');
          useAppStore.getState().setJobOfferError(null);
        });
        const state = useAppStore.getState();
        expect(state.jobOffer.error).toBeNull();
      });
    });

    describe('resetJobOffer', () => {
      it('should reset job offer state', () => {
        act(() => {
          useAppStore.getState().setJobOfferText('Test text');
          useAppStore.getState().setJobOfferLoading(true);
          useAppStore.getState().setJobOfferError('Test error');
          useAppStore.getState().resetJobOffer();
        });
        const state = useAppStore.getState();
        expect(state.jobOffer.text).toBe('');
        expect(state.jobOffer.loading).toBe(false);
        expect(state.jobOffer.error).toBeNull();
      });
    });
  });

  describe('Keywords Actions', () => {
    describe('setKeywords', () => {
      it('should set keywords', () => {
        act(() => {
          useAppStore.getState().setKeywords(['Go', 'Python', 'Docker']);
        });
        const state = useAppStore.getState();
        expect(state.keywords.items).toEqual(['Go', 'Python', 'Docker']);
      });
    });

    describe('setKeywordsLoading', () => {
      it('should set loading state', () => {
        act(() => {
          useAppStore.getState().setKeywordsLoading(true);
        });
        const state = useAppStore.getState();
        expect(state.keywords.loading).toBe(true);
      });
    });

    describe('setKeywordsError', () => {
      it('should set error', () => {
        act(() => {
          useAppStore.getState().setKeywordsError('Test error');
        });
        const state = useAppStore.getState();
        expect(state.keywords.error).toBe('Test error');
      });
    });

    describe('resetKeywords', () => {
      it('should reset keywords state', () => {
        act(() => {
          useAppStore.getState().setKeywords(['Go', 'Python']);
          useAppStore.getState().setKeywordsLoading(true);
          useAppStore.getState().setKeywordsError('Test error');
          useAppStore.getState().resetKeywords();
        });
        const state = useAppStore.getState();
        expect(state.keywords.items).toEqual([]);
        expect(state.keywords.loading).toBe(false);
        expect(state.keywords.error).toBeNull();
      });
    });
  });

  describe('Profiles Actions', () => {
    describe('setProfiles', () => {
      it('should set profiles', () => {
        const profiles = [
          { id: 1, name: 'Profile 1', title: 'Dev', summary: 'Test' },
          { id: 2, name: 'Profile 2', title: 'Dev2', summary: 'Test2' },
        ];
        act(() => {
          useAppStore.getState().setProfiles(profiles);
        });
        const state = useAppStore.getState();
        expect(state.profiles.list).toEqual(profiles);
      });
    });

    describe('selectProfile', () => {
      it('should select a profile', () => {
        const profiles = [{ id: 1, name: 'Profile 1', title: 'Dev', summary: 'Test' }];
        act(() => {
          useAppStore.getState().setProfiles(profiles);
          useAppStore.getState().selectProfile(1);
        });
        const state = useAppStore.getState();
        expect(state.profiles.selectedId).toBe(1);
      });
    });

    describe('setProfilesLoading', () => {
      it('should set loading state', () => {
        act(() => {
          useAppStore.getState().setProfilesLoading(true);
        });
        const state = useAppStore.getState();
        expect(state.profiles.loading).toBe(true);
      });
    });

    describe('setProfilesError', () => {
      it('should set error', () => {
        act(() => {
          useAppStore.getState().setProfilesError('Test error');
        });
        const state = useAppStore.getState();
        expect(state.profiles.error).toBe('Test error');
      });
    });

    describe('resetProfiles', () => {
      it('should reset profiles state', () => {
        act(() => {
          useAppStore.getState().setProfiles([{ id: 1, name: 'Test', title: 'Test', summary: 'Test' }]);
          useAppStore.getState().selectProfile(1);
          useAppStore.getState().setProfilesLoading(true);
          useAppStore.getState().setProfilesError('Test error');
          useAppStore.getState().resetProfiles();
        });
        const state = useAppStore.getState();
        expect(state.profiles.list).toEqual([]);
        expect(state.profiles.selectedId).toBeNull();
        expect(state.profiles.loading).toBe(false);
        expect(state.profiles.error).toBeNull();
      });
    });
  });

  describe('Skills Actions', () => {
    describe('setAllSkills', () => {
      it('should set all skills', () => {
        const skills = [
          { id: 1, name: 'Go', description: 'Go lang', source: 'ESCO', skill_type: 'Programming' },
        ];
        act(() => {
          useAppStore.getState().setAllSkills(skills);
        });
        const state = useAppStore.getState();
        expect(state.skills.allSkills).toEqual(skills);
      });
    });

    describe('setProfileSkills', () => {
      it('should set profile skills', () => {
        const profileSkills = [
          { id: 1, profile_id: 1, skill_id: 1, skill_name: 'Go', level: 'Expert', experience_years: 5 },
        ];
        act(() => {
          useAppStore.getState().setProfileSkills(profileSkills);
        });
        const state = useAppStore.getState();
        expect(state.skills.profileSkills).toEqual(profileSkills);
      });
    });

    describe('setMatchedSkills', () => {
      it('should set matched skills', () => {
        const matchedSkills = [
          { skill_id: 1, skill_name: 'Go', match_type: 'Exact', confidence: 0.95, source: 'ESCO' },
        ];
        act(() => {
          useAppStore.getState().setMatchedSkills(matchedSkills);
        });
        const state = useAppStore.getState();
        expect(state.skills.matchedSkills).toEqual(matchedSkills);
      });
    });

    describe('setUnmatchedKeywords', () => {
      it('should set unmatched keywords', () => {
        act(() => {
          useAppStore.getState().setUnmatchedKeywords(['Unknown1', 'Unknown2']);
        });
        const state = useAppStore.getState();
        expect(state.skills.unmatchedKeywords).toEqual(['Unknown1', 'Unknown2']);
      });
    });

    describe('setSkillsLoading', () => {
      it('should set loading state', () => {
        act(() => {
          useAppStore.getState().setSkillsLoading(true);
        });
        const state = useAppStore.getState();
        expect(state.skills.loading).toBe(true);
      });
    });

    describe('setSkillsError', () => {
      it('should set error', () => {
        act(() => {
          useAppStore.getState().setSkillsError('Test error');
        });
        const state = useAppStore.getState();
        expect(state.skills.error).toBe('Test error');
      });
    });

    describe('resetSkills', () => {
      it('should reset skills state', () => {
        act(() => {
          useAppStore.getState().setAllSkills([{ id: 1, name: 'Go', description: 'Test', source: 'ESCO', skill_type: 'Programming' }]);
          useAppStore.getState().setProfileSkills([{ id: 1, profile_id: 1, skill_id: 1, skill_name: 'Go', level: 'Expert', experience_years: 5 }]);
          useAppStore.getState().setMatchedSkills([{ skill_id: 1, skill_name: 'Go', match_type: 'Exact', confidence: 0.95, source: 'ESCO' }]);
          useAppStore.getState().setUnmatchedKeywords(['Unknown']);
          useAppStore.getState().setSkillsLoading(true);
          useAppStore.getState().setSkillsError('Test error');
          useAppStore.getState().resetSkills();
        });
        const state = useAppStore.getState();
        expect(state.skills.allSkills).toEqual([]);
        expect(state.skills.profileSkills).toEqual([]);
        expect(state.skills.matchedSkills).toEqual([]);
        expect(state.skills.unmatchedKeywords).toEqual([]);
        expect(state.skills.loading).toBe(false);
        expect(state.skills.error).toBeNull();
      });
    });
  });

  describe('Resume Actions', () => {
    describe('setResumeText', () => {
      it('should set resume text', () => {
        act(() => {
          useAppStore.getState().setResumeText('Test resume text');
        });
        const state = useAppStore.getState();
        expect(state.resume.text).toBe('Test resume text');
      });
    });

    describe('setResumeHtml', () => {
      it('should set resume HTML', () => {
        act(() => {
          useAppStore.getState().setResumeHtml('<p>Test resume HTML</p>');
        });
        const state = useAppStore.getState();
        expect(state.resume.html).toBe('<p>Test resume HTML</p>');
      });
    });

    describe('setResumeLoading', () => {
      it('should set loading state', () => {
        act(() => {
          useAppStore.getState().setResumeLoading(true);
        });
        const state = useAppStore.getState();
        expect(state.resume.loading).toBe(true);
      });
    });

    describe('setResumeError', () => {
      it('should set error', () => {
        act(() => {
          useAppStore.getState().setResumeError('Test error');
        });
        const state = useAppStore.getState();
        expect(state.resume.error).toBe('Test error');
      });
    });

    describe('resetResume', () => {
      it('should reset resume state', () => {
        act(() => {
          useAppStore.getState().setResumeText('Test text');
          useAppStore.getState().setResumeHtml('<p>Test HTML</p>');
          useAppStore.getState().setResumeLoading(true);
          useAppStore.getState().setResumeError('Test error');
          useAppStore.getState().resetResume();
        });
        const state = useAppStore.getState();
        expect(state.resume.text).toBe('');
        expect(state.resume.html).toBe('');
        expect(state.resume.loading).toBe(false);
        expect(state.resume.error).toBeNull();
      });
    });
  });

  describe('UI Actions', () => {
    describe('addToast', () => {
      it('should add a toast notification', () => {
        act(() => {
          useAppStore.getState().addToast({ id: '1', type: 'success', message: 'Test message' });
        });
        const state = useAppStore.getState();
        expect(state.ui.toasts.length).toBe(1);
        expect(state.ui.toasts[0].message).toBe('Test message');
      });
    });

    describe('removeToast', () => {
      it('should remove a toast by id', () => {
        act(() => {
          useAppStore.getState().addToast({ id: '1', type: 'success', message: 'Test message' });
          useAppStore.getState().removeToast('1');
        });
        const state = useAppStore.getState();
        expect(state.ui.toasts.length).toBe(0);
      });
    });

    describe('clearToasts', () => {
      it('should clear all toasts', () => {
        act(() => {
          useAppStore.getState().addToast({ id: '1', type: 'success', message: 'Test 1' });
          useAppStore.getState().addToast({ id: '2', type: 'error', message: 'Test 2' });
          useAppStore.getState().clearToasts();
        });
        const state = useAppStore.getState();
        expect(state.ui.toasts.length).toBe(0);
      });
    });

    describe('setModal', () => {
      it('should set modal state', () => {
        act(() => {
          useAppStore.getState().setModal({ isOpen: true, content: 'Test content', onClose: () => {} });
        });
        const state = useAppStore.getState();
        expect(state.ui.modal.isOpen).toBe(true);
        expect(state.ui.modal.content).toBe('Test content');
      });

      it('should close modal', () => {
        act(() => {
          useAppStore.getState().setModal({ isOpen: false, content: '', onClose: () => {} });
        });
        const state = useAppStore.getState();
        expect(state.ui.modal.isOpen).toBe(false);
      });
    });
  });

  describe('Full Reset', () => {
    it('should reset entire store to initial state', () => {
      act(() => {
        useAppStore.getState().goToStep(3);
        useAppStore.getState().setJobOfferText('Test text');
        useAppStore.getState().setKeywords(['Go', 'Python']);
        useAppStore.getState().setProfiles([{ id: 1, name: 'Test', title: 'Test', summary: 'Test' }]);
        useAppStore.getState().selectProfile(1);
        useAppStore.getState().setAllSkills([{ id: 1, name: 'Go', description: 'Test', source: 'ESCO', skill_type: 'Programming' }]);
        useAppStore.getState().setResumeText('Test resume');
        useAppStore.getState().addToast({ id: '1', type: 'success', message: 'Test' });
        useAppStore.getState().reset();
      });
      const state = useAppStore.getState();
      expect(state.currentStep).toBe(1);
      expect(state.jobOffer.text).toBe('');
      expect(state.keywords.items).toEqual([]);
      expect(state.profiles.list).toEqual([]);
      expect(state.profiles.selectedId).toBeNull();
      expect(state.skills.allSkills).toEqual([]);
      expect(state.resume.text).toBe('');
      expect(state.ui.toasts).toEqual([]);
    });
  });

  describe('Selectors', () => {
    it('should get current step', () => {
      const state = useAppStore.getState();
      expect(state.currentStep).toBe(1);
    });

    it('should get selected profile', () => {
      const profiles = [{ id: 1, name: 'Profile 1', title: 'Dev', summary: 'Test' }];
      act(() => {
        useAppStore.getState().setProfiles(profiles);
        useAppStore.getState().selectProfile(1);
      });
      const state = useAppStore.getState();
      expect(state.selectedProfile).toEqual(profiles[0]);
    });

    it('should return null for non-existent profile', () => {
      const profiles = [{ id: 1, name: 'Profile 1', title: 'Dev', summary: 'Test' }];
      act(() => {
        useAppStore.getState().setProfiles(profiles);
      });
      const state = useAppStore.getState();
      expect(state.selectedProfile).toBeNull();
    });
  });
});
