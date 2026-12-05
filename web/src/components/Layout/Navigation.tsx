import { useAppStore } from '../../stores/useAppStore';
import { WORKFLOW_STEPS } from '../../types';

/** Navigation step */
export interface NavigationStep {
  step: number;
  label: string;
  isCompleted: boolean;
  isCurrent: boolean;
  isUpcoming: boolean;
}

/** Navigation props */
export interface NavigationProps {
  className?: string;
}

/**
 * Step navigation component for the workflow.
 * Shows current step and allows navigation between steps.
 *
 * @example
 * ```tsx
 * <Navigation />
 * ```
 */
export function Navigation({ className = '' }: NavigationProps) {
  const { currentStep, nextStep, prevStep } = useAppStore((state) => state.workflow);

  const steps = [
    { step: 1, label: WORKFLOW_STEPS[1] },
    { step: 2, label: WORKFLOW_STEPS[2] },
    { step: 3, label: WORKFLOW_STEPS[3] },
    { step: 4, label: WORKFLOW_STEPS[4] },
  ];

  const getStepState = (step: number): NavigationStep => ({
    step,
    label: WORKFLOW_STEPS[step as keyof typeof WORKFLOW_STEPS] as string,
    isCompleted: step < currentStep,
    isCurrent: step === currentStep,
    isUpcoming: step > currentStep,
  });

  const canGoPrev = currentStep > 1;
  const canGoNext = currentStep < 4;

  return (
    <nav
      className={`bg-white border-b border-slate-200 ${className}`}
      aria-label="Workflow navigation"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Step indicators */}
          <div className="flex items-center gap-8">
            {steps.map((step) => {
              const state = getStepState(step.step);
              return (
                <div key={step.step} className="flex items-center gap-3">
                  {/* Step number */}
                  <div
                    className={`
                      w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold
                      transition-all duration-200
                      ${
                        state.isCompleted
                          ? 'bg-success-500 text-white'
                          : state.isCurrent
                            ? 'bg-primary-600 text-white'
                            : 'bg-slate-100 text-slate-400'
                      }
                    `}
                  >
                    {state.isCompleted ? (
                      <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                        <path
                          fillRule="evenodd"
                          d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                          clipRule="evenodd"
                        />
                      </svg>
                    ) : (
                      step.step
                    )}
                  </div>

                  {/* Step label */}
                  <div className="hidden md:block">
                    <p
                      className={`
                        text-sm font-medium
                        ${
                          state.isCompleted
                            ? 'text-success-600'
                            : state.isCurrent
                              ? 'text-primary-600'
                              : 'text-slate-400'
                        }
                      `}
                    >
                      {step.label}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Navigation buttons */}
          <div className="flex items-center gap-3">
            <button
              onClick={prevStep}
              disabled={!canGoPrev}
              className="px-4 py-2 text-sm font-medium rounded-lg bg-slate-100 text-slate-700 hover:bg-slate-200 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              Back
            </button>
            <button
              onClick={nextStep}
              disabled={!canGoNext}
              className="px-4 py-2 text-sm font-medium rounded-lg bg-primary-600 text-white hover:bg-primary-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              Next
            </button>
          </div>
        </div>
      </div>
    </nav>
  );
}

export default Navigation;
