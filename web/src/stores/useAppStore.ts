import { create } from 'zustand';
import { devtools, persist } from 'zustand/middleware';
import { Profile, ProfileSkill, Skill, WorkflowStep, ToastNotification } from '../types';

// ============================================================================
// State Interfaces
// ============================================================================

interface JobOfferState {
  text: string;
  setText: (text: string) => void;
  clear: () => void;
}

interface KeywordsState {
  items: string[];
  setItems: (keywords: string[]) => void;
  add: (keyword: string) => void;
  remove: (keyword: string) => void;
  clear: () => void;
}

interface ProfilesState {
  items: Profile[];
  selectedId: number | null;
  setItems: (profiles: Profile[]) => void;
  setSelectedId: (id: number | null) => void;
  add: (profile: Profile) => void;
  clear: () => void;
}

interface ProfileSkillsState {
  items: ProfileSkill[];
  setItems: (skills: ProfileSkill[]) => void;
  add: (skill: ProfileSkill) => void;
  clear: () => void;
}

interface DatabaseSkillsState {
  items: Skill[];
  setItems: (skills: Skill[]) => void;
  clear: () => void;
}

interface WorkflowState {
  currentStep: WorkflowStep;
  setCurrentStep: (step: WorkflowStep) => void;
  nextStep: () => void;
  prevStep: () => void;
  reset: () => void;
}

interface LoadingState {
  isLoading: boolean;
  message: string;
  setLoading: (isLoading: boolean, message?: string) => void;
}

interface ErrorState {
  message: string | null;
  details: string | null;
  setError: (message: string, details?: string) => void;
  clearError: () => void;
}

interface ToastState {
  toasts: ToastNotification[];
  addToast: (toast: Omit<ToastNotification, 'id'>) => void;
  removeToast: (id: string) => void;
  clearToasts: () => void;
}

// ============================================================================
// Combined State
// ============================================================================

interface AppState {
  jobOffer: JobOfferState;
  keywords: KeywordsState;
  profiles: ProfilesState;
  profileSkills: ProfileSkillsState;
  databaseSkills: DatabaseSkillsState;
  workflow: WorkflowState;
  loading: LoadingState;
  error: ErrorState;
  toasts: ToastState;
  // Actions
  resetAll: () => void;
}

// ============================================================================
// Store Creation
// ============================================================================

const initialWorkflowStep: WorkflowStep = 1;

export const useAppStore = create<AppState>()(
  devtools(
    persist(
      (set, get) => ({
        // Job Offer State
        jobOffer: {
          text: '',
          setText: (text) => set({ jobOffer: { ...get().jobOffer, text } }),
          clear: () => set({ jobOffer: { ...get().jobOffer, text: '' } }),
        },

        // Keywords State
        keywords: {
          items: [],
          setItems: (items) => set({ keywords: { ...get().keywords, items } }),
          add: (keyword) =>
            set({ keywords: { ...get().keywords, items: [...get().keywords.items, keyword] } }),
          remove: (keyword) =>
            set({
              keywords: {
                ...get().keywords,
                items: get().keywords.items.filter((k) => k !== keyword),
              },
            }),
          clear: () => set({ keywords: { ...get().keywords, items: [] } }),
        },

        // Profiles State
        profiles: {
          items: [],
          selectedId: null,
          setItems: (items) => set({ profiles: { ...get().profiles, items } }),
          setSelectedId: (selectedId) => set({ profiles: { ...get().profiles, selectedId } }),
          add: (profile) =>
            set({ profiles: { ...get().profiles, items: [...get().profiles.items, profile] } }),
          clear: () => set({ profiles: { ...get().profiles, items: [], selectedId: null } }),
        },

        // Profile Skills State
        profileSkills: {
          items: [],
          setItems: (items) => set({ profileSkills: { ...get().profileSkills, items } }),
          add: (skill) =>
            set({
              profileSkills: {
                ...get().profileSkills,
                items: [...get().profileSkills.items, skill],
              },
            }),
          clear: () => set({ profileSkills: { ...get().profileSkills, items: [] } }),
        },

        // Database Skills State
        databaseSkills: {
          items: [],
          setItems: (items) => set({ databaseSkills: { ...get().databaseSkills, items } }),
          clear: () => set({ databaseSkills: { ...get().databaseSkills, items: [] } }),
        },

        // Workflow State
        workflow: {
          currentStep: initialWorkflowStep,
          setCurrentStep: (step) => set({ workflow: { ...get().workflow, currentStep: step } }),
          nextStep: () => {
            const currentStep = get().workflow.currentStep;
            if (currentStep < 4) {
              set({
                workflow: { ...get().workflow, currentStep: (currentStep + 1) as WorkflowStep },
              });
            }
          },
          prevStep: () => {
            const currentStep = get().workflow.currentStep;
            if (currentStep > 1) {
              set({
                workflow: { ...get().workflow, currentStep: (currentStep - 1) as WorkflowStep },
              });
            }
          },
          reset: () => set({ workflow: { ...get().workflow, currentStep: initialWorkflowStep } }),
        },

        // Loading State
        loading: {
          isLoading: false,
          message: '',
          setLoading: (isLoading: boolean, message: string = '') =>
            set({ loading: { ...get().loading, isLoading, message } }),
        },

        // Error State
        error: {
          message: null,
          details: null,
          setError: (message: string, details: string | null = null) =>
            set({ error: { ...get().error, message, details } }),
          clearError: () => set({ error: { ...get().error, message: null, details: null } }),
        },

        // Toast State
        toasts: {
          toasts: [],
          addToast: (toast) => {
            const id = Date.now().toString();
            set({
              toasts: {
                ...get().toasts,
                toasts: [...get().toasts.toasts, { ...toast, id }],
              },
            });
            // Auto-remove after duration (default 5000ms)
            if (toast.duration !== undefined) {
              setTimeout(() => {
                get().toasts.removeToast(id);
              }, toast.duration);
            } else {
              setTimeout(() => {
                get().toasts.removeToast(id);
              }, 5000);
            }
          },
          removeToast: (id) =>
            set({
              toasts: {
                ...get().toasts,
                toasts: get().toasts.toasts.filter((t) => t.id !== id),
              },
            }),
          clearToasts: () => set({ toasts: { ...get().toasts, toasts: [] } }),
        },

        // Reset all state
        resetAll: () =>
          set({
            jobOffer: { text: '', setText: get().jobOffer.setText, clear: get().jobOffer.clear },
            keywords: {
              items: [],
              setItems: get().keywords.setItems,
              add: get().keywords.add,
              remove: get().keywords.remove,
              clear: get().keywords.clear,
            },
            profiles: {
              items: [],
              selectedId: null,
              setItems: get().profiles.setItems,
              setSelectedId: get().profiles.setSelectedId,
              add: get().profiles.add,
              clear: get().profiles.clear,
            },
            profileSkills: {
              items: [],
              setItems: get().profileSkills.setItems,
              add: get().profileSkills.add,
              clear: get().profileSkills.clear,
            },
            databaseSkills: {
              items: [],
              setItems: get().databaseSkills.setItems,
              clear: get().databaseSkills.clear,
            },
            workflow: {
              currentStep: initialWorkflowStep,
              setCurrentStep: get().workflow.setCurrentStep,
              nextStep: get().workflow.nextStep,
              prevStep: get().workflow.prevStep,
              reset: get().workflow.reset,
            },
            loading: {
              isLoading: false,
              message: '',
              setLoading: get().loading.setLoading,
            },
            error: {
              message: null,
              details: null,
              setError: get().error.setError,
              clearError: get().error.clearError,
            },
            toasts: {
              toasts: [],
              addToast: get().toasts.addToast,
              removeToast: get().toasts.removeToast,
              clearToasts: get().toasts.clearToasts,
            },
          }),
      }),
      {
        name: 'cv-builder-storage',
        partialize: (state) => ({
          // Only persist these parts of the state
          profiles: state.profiles,
          workflow: state.workflow,
        }),
      }
    ),
    { name: 'AppStore' }
  )
);

// ============================================================================
// Selector Hooks
// ============================================================================

// Job Offer selectors
export const useJobOffer = () => useAppStore((state) => state.jobOffer);

// Keywords selectors
export const useKeywords = () => useAppStore((state) => state.keywords);

// Profiles selectors
export const useProfiles = () => useAppStore((state) => state.profiles);

// Profile Skills selectors
export const useProfileSkills = () => useAppStore((state) => state.profileSkills);

// Database Skills selectors
export const useDatabaseSkills = () => useAppStore((state) => state.databaseSkills);

// Workflow selectors
export const useWorkflow = () => useAppStore((state) => state.workflow);

// Loading selectors
export const useLoading = () => useAppStore((state) => state.loading);

// Error selectors
export const useError = () => useAppStore((state) => state.error);

// Toast selectors
export const useToasts = () => useAppStore((state) => state.toasts);

// Combined selectors
export const useAppState = () => useAppStore((state) => state);

// ============================================================================
// Helper Functions
// ============================================================================

/** Get selected profile */
export const getSelectedProfile = (state: AppState): Profile | null => {
  const { profiles } = state;
  if (!profiles.selectedId) return null;
  return profiles.items.find((p) => p.id === profiles.selectedId) || null;
};

/** Check if all required data is available for current step */
export const canProceedToNextStep = (state: AppState): boolean => {
  const { jobOffer, keywords, profiles } = state;

  switch (state.workflow.currentStep) {
    case 1:
      // Need job offer text to proceed to keywords
      return jobOffer.text.trim().length > 0;
    case 2:
      // Need keywords to proceed to skill matching
      return keywords.items.length > 0;
    case 3:
      // Need a selected profile to proceed to resume generation
      return profiles.selectedId !== null;
    default:
      return true;
  }
};

/** Get matched keywords from database */
export const getMatchedKeywords = (state: AppState): string[] => {
  const { keywords, databaseSkills } = state;
  if (databaseSkills.items.length === 0 || keywords.items.length === 0) {
    return [];
  }

  const dbSkillNames = databaseSkills.items.map((s) => s.name.toLowerCase());
  return keywords.items.filter((k) =>
    dbSkillNames.some((name) => name.includes(k.toLowerCase()) || k.toLowerCase().includes(name))
  );
};

/** Get unmatched keywords */
export const getUnmatchedKeywords = (state: AppState): string[] => {
  const { keywords } = state;
  const matched = getMatchedKeywords(state);
  return keywords.items.filter((k) => !matched.includes(k));
};

// ============================================================================
// Action Helpers
// ============================================================================

/** Show success toast */
export const showSuccessToast = (message: string, duration?: number) => {
  useAppStore.getState().toasts.addToast({ type: 'success', message, duration });
};

/** Show error toast */
export const showErrorToast = (message: string, duration?: number) => {
  useAppStore.getState().toasts.addToast({ type: 'error', message, duration });
};

/** Show info toast */
export const showInfoToast = (message: string, duration?: number) => {
  useAppStore.getState().toasts.addToast({ type: 'info', message, duration });
};

/** Show warning toast */
export const showWarningToast = (message: string, duration?: number) => {
  useAppStore.getState().toasts.addToast({ type: 'warning', message, duration });
};

// ============================================================================
// Export
// ============================================================================

export default useAppStore;
