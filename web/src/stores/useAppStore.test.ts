/**
 * Zustand Store Tests
 * Test the application state management (nested state slices)
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import {
  useAppStore,
  getSelectedProfile,
  canProceedToNextStep,
  getMatchedKeywords,
  getUnmatchedKeywords,
} from './useAppStore';
import type { Profile, ProfileSkill, Skill } from '../types';

const sampleProfile = (id: number): Profile => ({
  id,
  name: `Profile ${id}`,
  email: `profile${id}@example.com`,
});

const sampleProfileSkill = (id: number): ProfileSkill => ({
  id,
  skill_id: id,
  proficiency: 'Expert',
  years_experience: 5,
  skill_name: `Skill ${id}`,
});

const sampleSkill = (id: number): Skill => ({
  id,
  source_id: 1,
  type_id: 1,
  name: `Skill ${id}`,
});

describe('useAppStore', () => {
  beforeEach(() => {
    // Reset the store before each test
    useAppStore.getState().resetAll();
  });

  describe('Initial State', () => {
    it('should have initial workflow step of 1', () => {
      const state = useAppStore.getState();
      expect(state.workflow.currentStep).toBe(1);
    });

    it('should have empty job offer text initially', () => {
      const state = useAppStore.getState();
      expect(state.jobOffer.text).toBe('');
    });

    it('should have empty keywords initially', () => {
      const state = useAppStore.getState();
      expect(state.keywords.items).toEqual([]);
    });

    it('should have empty profiles and no selection initially', () => {
      const state = useAppStore.getState();
      expect(state.profiles.items).toEqual([]);
      expect(state.profiles.selectedId).toBeNull();
    });

    it('should have empty profile and database skills initially', () => {
      const state = useAppStore.getState();
      expect(state.profileSkills.items).toEqual([]);
      expect(state.databaseSkills.items).toEqual([]);
    });

    it('should not be loading initially', () => {
      const state = useAppStore.getState();
      expect(state.loading.isLoading).toBe(false);
      expect(state.loading.message).toBe('');
    });

    it('should have no error and no toasts initially', () => {
      const state = useAppStore.getState();
      expect(state.error.message).toBeNull();
      expect(state.error.details).toBeNull();
      expect(state.toasts.toasts).toEqual([]);
    });
  });

  describe('Workflow Actions', () => {
    describe('nextStep', () => {
      it('should increment currentStep', () => {
        useAppStore.getState().workflow.nextStep();
        expect(useAppStore.getState().workflow.currentStep).toBe(2);
      });

      it('should not go beyond step 4', () => {
        useAppStore.getState().workflow.setCurrentStep(4);
        useAppStore.getState().workflow.nextStep();
        expect(useAppStore.getState().workflow.currentStep).toBe(4);
      });
    });

    describe('prevStep', () => {
      it('should decrement currentStep', () => {
        useAppStore.getState().workflow.setCurrentStep(3);
        useAppStore.getState().workflow.prevStep();
        expect(useAppStore.getState().workflow.currentStep).toBe(2);
      });

      it('should not go below step 1', () => {
        useAppStore.getState().workflow.prevStep();
        expect(useAppStore.getState().workflow.currentStep).toBe(1);
      });
    });

    describe('setCurrentStep', () => {
      it('should navigate to a specific step', () => {
        useAppStore.getState().workflow.setCurrentStep(3);
        expect(useAppStore.getState().workflow.currentStep).toBe(3);
      });
    });

    describe('reset', () => {
      it('should reset to step 1', () => {
        useAppStore.getState().workflow.setCurrentStep(3);
        useAppStore.getState().workflow.reset();
        expect(useAppStore.getState().workflow.currentStep).toBe(1);
      });
    });
  });

  describe('Job Offer Actions', () => {
    it('should set job offer text', () => {
      useAppStore.getState().jobOffer.setText('Test job offer text');
      expect(useAppStore.getState().jobOffer.text).toBe('Test job offer text');
    });

    it('should overwrite existing job offer text', () => {
      useAppStore.getState().jobOffer.setText('First');
      useAppStore.getState().jobOffer.setText('Second');
      expect(useAppStore.getState().jobOffer.text).toBe('Second');
    });

    it('should clear job offer text', () => {
      useAppStore.getState().jobOffer.setText('Test text');
      useAppStore.getState().jobOffer.clear();
      expect(useAppStore.getState().jobOffer.text).toBe('');
    });

    it('should remain empty when clearing an already empty job offer', () => {
      useAppStore.getState().jobOffer.clear();
      expect(useAppStore.getState().jobOffer.text).toBe('');
    });
  });

  describe('Keywords Actions', () => {
    it('should set keywords', () => {
      useAppStore.getState().keywords.setItems(['Go', 'Python', 'Docker']);
      expect(useAppStore.getState().keywords.items).toEqual(['Go', 'Python', 'Docker']);
    });

    it('should add a keyword', () => {
      useAppStore.getState().keywords.add('Go');
      expect(useAppStore.getState().keywords.items).toEqual(['Go']);
    });

    it('should append multiple keywords in order', () => {
      useAppStore.getState().keywords.add('Go');
      useAppStore.getState().keywords.add('Python');
      expect(useAppStore.getState().keywords.items).toEqual(['Go', 'Python']);
    });

    it('should remove a specific keyword', () => {
      useAppStore.getState().keywords.setItems(['Go', 'Python', 'Docker']);
      useAppStore.getState().keywords.remove('Python');
      expect(useAppStore.getState().keywords.items).toEqual(['Go', 'Docker']);
    });

    it('should leave items unchanged when removing a non-existent keyword', () => {
      useAppStore.getState().keywords.setItems(['Go']);
      useAppStore.getState().keywords.remove('Rust');
      expect(useAppStore.getState().keywords.items).toEqual(['Go']);
    });

    it('should clear all keywords', () => {
      useAppStore.getState().keywords.setItems(['Go', 'Python']);
      useAppStore.getState().keywords.clear();
      expect(useAppStore.getState().keywords.items).toEqual([]);
    });
  });

  describe('Profiles Actions', () => {
    it('should set profiles', () => {
      const profiles = [sampleProfile(1), sampleProfile(2)];
      useAppStore.getState().profiles.setItems(profiles);
      expect(useAppStore.getState().profiles.items).toEqual(profiles);
    });

    it('should add a profile', () => {
      useAppStore.getState().profiles.add(sampleProfile(1));
      useAppStore.getState().profiles.add(sampleProfile(2));
      expect(useAppStore.getState().profiles.items).toEqual([sampleProfile(1), sampleProfile(2)]);
    });

    it('should select a profile by id', () => {
      useAppStore.getState().profiles.setItems([sampleProfile(1)]);
      useAppStore.getState().profiles.setSelectedId(1);
      expect(useAppStore.getState().profiles.selectedId).toBe(1);
    });

    it('should deselect a profile when set to null', () => {
      useAppStore.getState().profiles.setSelectedId(1);
      useAppStore.getState().profiles.setSelectedId(null);
      expect(useAppStore.getState().profiles.selectedId).toBeNull();
    });

    it('should clear profiles and selection', () => {
      useAppStore.getState().profiles.setItems([sampleProfile(1)]);
      useAppStore.getState().profiles.setSelectedId(1);
      useAppStore.getState().profiles.clear();
      const { items, selectedId } = useAppStore.getState().profiles;
      expect(items).toEqual([]);
      expect(selectedId).toBeNull();
    });

    it('should replace existing profiles when setting items', () => {
      useAppStore.getState().profiles.setItems([sampleProfile(1), sampleProfile(2)]);
      useAppStore.getState().profiles.setItems([sampleProfile(3)]);
      expect(useAppStore.getState().profiles.items).toEqual([sampleProfile(3)]);
    });
  });

  describe('Profile Skills Actions', () => {
    it('should set profile skills', () => {
      const skills = [sampleProfileSkill(1), sampleProfileSkill(2)];
      useAppStore.getState().profileSkills.setItems(skills);
      expect(useAppStore.getState().profileSkills.items).toEqual(skills);
    });

    it('should add a profile skill', () => {
      useAppStore.getState().profileSkills.add(sampleProfileSkill(1));
      useAppStore.getState().profileSkills.add(sampleProfileSkill(2));
      expect(useAppStore.getState().profileSkills.items).toEqual([
        sampleProfileSkill(1),
        sampleProfileSkill(2),
      ]);
    });

    it('should clear profile skills', () => {
      useAppStore.getState().profileSkills.setItems([sampleProfileSkill(1)]);
      useAppStore.getState().profileSkills.clear();
      expect(useAppStore.getState().profileSkills.items).toEqual([]);
    });
  });

  describe('Database Skills Actions', () => {
    it('should set database skills', () => {
      const skills = [sampleSkill(1), sampleSkill(2)];
      useAppStore.getState().databaseSkills.setItems(skills);
      expect(useAppStore.getState().databaseSkills.items).toEqual(skills);
    });

    it('should clear database skills', () => {
      useAppStore.getState().databaseSkills.setItems([sampleSkill(1)]);
      useAppStore.getState().databaseSkills.clear();
      expect(useAppStore.getState().databaseSkills.items).toEqual([]);
    });
  });

  describe('Loading Actions', () => {
    it('should set loading state with default empty message', () => {
      useAppStore.getState().loading.setLoading(true);
      const { isLoading, message } = useAppStore.getState().loading;
      expect(isLoading).toBe(true);
      expect(message).toBe('');
    });

    it('should set loading state with a message', () => {
      useAppStore.getState().loading.setLoading(true, 'Loading profiles...');
      const { isLoading, message } = useAppStore.getState().loading;
      expect(isLoading).toBe(true);
      expect(message).toBe('Loading profiles...');
    });

    it('should clear loading state and message', () => {
      useAppStore.getState().loading.setLoading(true, 'Working...');
      useAppStore.getState().loading.setLoading(false);
      const { isLoading, message } = useAppStore.getState().loading;
      expect(isLoading).toBe(false);
      expect(message).toBe('');
    });
  });

  describe('Error Actions', () => {
    it('should set an error message', () => {
      useAppStore.getState().error.setError('Test error');
      expect(useAppStore.getState().error.message).toBe('Test error');
    });

    it('should set an error message with details', () => {
      useAppStore.getState().error.setError('Test error', 'Stack trace details');
      const { message, details } = useAppStore.getState().error;
      expect(message).toBe('Test error');
      expect(details).toBe('Stack trace details');
    });

    it('should default details to null when not provided', () => {
      useAppStore.getState().error.setError('Test error');
      expect(useAppStore.getState().error.details).toBeNull();
    });

    it('should clear the error', () => {
      useAppStore.getState().error.setError('Test error', 'Details');
      useAppStore.getState().error.clearError();
      const { message, details } = useAppStore.getState().error;
      expect(message).toBeNull();
      expect(details).toBeNull();
    });
  });

  describe('Toast Actions', () => {
    beforeEach(() => {
      vi.useFakeTimers();
    });

    afterEach(() => {
      vi.useRealTimers();
    });

    it('should add a toast with a generated id', () => {
      useAppStore.getState().toasts.addToast({ type: 'success', message: 'Test message' });
      const { toasts } = useAppStore.getState().toasts;
      expect(toasts.length).toBe(1);
      expect(toasts[0].message).toBe('Test message');
      expect(toasts[0].type).toBe('success');
      expect(toasts[0].id).toBeTruthy();
    });

    it('should add multiple toasts', () => {
      vi.setSystemTime(1000);
      useAppStore.getState().toasts.addToast({ type: 'success', message: 'Test 1' });
      vi.setSystemTime(2000);
      useAppStore.getState().toasts.addToast({ type: 'error', message: 'Test 2' });
      const { toasts } = useAppStore.getState().toasts;
      expect(toasts.length).toBe(2);
      expect(toasts[0].message).toBe('Test 1');
      expect(toasts[1].message).toBe('Test 2');
      expect(toasts[0].id).not.toBe(toasts[1].id);
    });

    it('should remove a toast by id', () => {
      useAppStore.getState().toasts.addToast({ type: 'success', message: 'Test message' });
      const id = useAppStore.getState().toasts.toasts[0].id;
      useAppStore.getState().toasts.removeToast(id);
      expect(useAppStore.getState().toasts.toasts.length).toBe(0);
    });

    it('should clear all toasts', () => {
      useAppStore.getState().toasts.addToast({ type: 'success', message: 'Test 1' });
      useAppStore.getState().toasts.addToast({ type: 'error', message: 'Test 2' });
      useAppStore.getState().toasts.clearToasts();
      expect(useAppStore.getState().toasts.toasts).toEqual([]);
    });

    it('should auto-remove a toast after its duration', () => {
      useAppStore.getState().toasts.addToast({
        type: 'info',
        message: 'Auto dismiss',
        duration: 1000,
      });
      expect(useAppStore.getState().toasts.toasts.length).toBe(1);
      vi.advanceTimersByTime(1000);
      expect(useAppStore.getState().toasts.toasts.length).toBe(0);
    });
  });

  describe('Full Reset', () => {
    it('should reset entire store to initial state', () => {
      useAppStore.getState().workflow.setCurrentStep(3);
      useAppStore.getState().jobOffer.setText('Test text');
      useAppStore.getState().keywords.setItems(['Go', 'Python']);
      useAppStore.getState().profiles.setItems([sampleProfile(1)]);
      useAppStore.getState().profiles.setSelectedId(1);
      useAppStore.getState().profileSkills.setItems([sampleProfileSkill(1)]);
      useAppStore.getState().databaseSkills.setItems([sampleSkill(1)]);
      useAppStore.getState().loading.setLoading(true, 'Loading');
      useAppStore.getState().error.setError('Test error', 'Details');
      useAppStore.getState().toasts.addToast({ type: 'success', message: 'Test' });

      useAppStore.getState().resetAll();

      const state = useAppStore.getState();
      expect(state.workflow.currentStep).toBe(1);
      expect(state.jobOffer.text).toBe('');
      expect(state.keywords.items).toEqual([]);
      expect(state.profiles.items).toEqual([]);
      expect(state.profiles.selectedId).toBeNull();
      expect(state.profileSkills.items).toEqual([]);
      expect(state.databaseSkills.items).toEqual([]);
      expect(state.loading.isLoading).toBe(false);
      expect(state.loading.message).toBe('');
      expect(state.error.message).toBeNull();
      expect(state.error.details).toBeNull();
      expect(state.toasts.toasts).toEqual([]);
    });
  });

  describe('Helper Functions', () => {
    it('should get the selected profile and return null when none selected', () => {
      const state = useAppStore.getState();
      expect(getSelectedProfile(state)).toBeNull();

      useAppStore.getState().profiles.setItems([sampleProfile(1), sampleProfile(2)]);
      useAppStore.getState().profiles.setSelectedId(2);
      expect(getSelectedProfile(useAppStore.getState())).toEqual(sampleProfile(2));
    });

    it('should compute matched and unmatched keywords', () => {
      useAppStore.getState().databaseSkills.setItems([
        { ...sampleSkill(1), name: 'Go programming' },
        { ...sampleSkill(2), name: 'Docker' },
      ]);
      useAppStore.getState().keywords.setItems(['Go', 'Docker', 'Unknown']);
      const state = useAppStore.getState();
      const matched = getMatchedKeywords(state);
      const unmatched = getUnmatchedKeywords(state);
      expect(matched).toContain('Go');
      expect(matched).toContain('Docker');
      expect(unmatched).toEqual(['Unknown']);
    });

    it('should check whether the workflow can proceed to the next step', () => {
      const state = useAppStore.getState();
      // Step 1 requires job offer text
      expect(canProceedToNextStep(state)).toBe(false);
      useAppStore.getState().jobOffer.setText('Job offer');
      expect(canProceedToNextStep(useAppStore.getState())).toBe(true);
      // Step 2 requires keywords
      useAppStore.getState().workflow.setCurrentStep(2);
      expect(canProceedToNextStep(useAppStore.getState())).toBe(false);
      useAppStore.getState().keywords.add('Go');
      expect(canProceedToNextStep(useAppStore.getState())).toBe(true);
      // Step 3 requires a selected profile
      useAppStore.getState().workflow.setCurrentStep(3);
      expect(canProceedToNextStep(useAppStore.getState())).toBe(false);
      useAppStore.getState().profiles.add(sampleProfile(1));
      useAppStore.getState().profiles.setSelectedId(1);
      expect(canProceedToNextStep(useAppStore.getState())).toBe(true);
      // Step 4 always allowed
      useAppStore.getState().workflow.setCurrentStep(4);
      expect(canProceedToNextStep(useAppStore.getState())).toBe(true);
    });
  });
});
