'use client';
import React from 'react';
import { cn } from '@/lib/utils';

interface Step {
  label: string;
  icon?: React.ReactNode;
}

interface StepWizardProps {
  steps: Step[];
  currentStep: number;
  onNext: () => void;
  onPrev: () => void;
  isNextDisabled?: boolean;
  isLastStep?: boolean;
  onComplete?: () => void;
  children: React.ReactNode;
}

export function StepWizard({
  steps, currentStep, onNext, onPrev,
  isNextDisabled = false, isLastStep = false, onComplete, children
}: StepWizardProps) {
  const totalSteps = steps.length;

  return (
    <div className="w-full" role="region" aria-label="Form wizard">
      {/* Step Indicators */}
      <nav aria-label="Progress" className="mb-8">
        <div role="progressbar" aria-valuenow={currentStep} aria-valuemin={1} aria-valuemax={totalSteps}>
          <ol role="list" className="flex items-center justify-center space-x-2 sm:space-x-4">
            {steps.map((step, index) => {
              const stepNum = index + 1;
              const isActive = stepNum === currentStep;
              const isCompleted = stepNum < currentStep;
              return (
                <li key={index} className="flex items-center">
                  <div className="flex items-center">
                    <span className={cn(
                      'flex items-center justify-center w-8 h-8 rounded-full text-sm font-medium transition-colors',
                      isCompleted && 'bg-teal-600 text-white',
                      isActive && 'bg-teal-600 text-white ring-4 ring-teal-100',
                      !isActive && !isCompleted && 'bg-gray-200 text-gray-500'
                    )} aria-current={isActive ? 'step' : undefined}>
                      {isCompleted ? (
                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                        </svg>
                      ) : step.icon || stepNum}
                    </span>
                    <span className={cn(
                      'ml-2 text-sm hidden sm:inline',
                      isActive ? 'font-medium text-teal-600' : 'text-gray-500'
                    )}>{step.label}</span>
                  </div>
                  {index < steps.length - 1 && (
                    <div className={cn(
                      'mx-2 sm:mx-4 w-8 sm:w-16 h-0.5',
                      stepNum < currentStep ? 'bg-teal-600' : 'bg-gray-200'
                    )} />
                  )}
                </li>
              );
            })}
          </ol>
        </div>
      </nav>

      {/* Content */}
      <div role="region" aria-live="polite" aria-label={`Step ${currentStep}: ${steps[currentStep - 1]?.label}`}>
        {children}
      </div>

      {/* Navigation */}
      <div className="flex justify-between mt-8 pt-6 border-t border-gray-200">
        <button
          type="button"
          onClick={onPrev}
          disabled={currentStep === 1}
          className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-[var(--radius)] hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
          aria-label="Previous step"
        >
          ← Previous
        </button>

        {isLastStep ? (
          <button
            type="button"
            onClick={onComplete}
            disabled={isNextDisabled}
            className="px-6 py-2 text-sm font-medium text-white bg-teal-600 rounded-[var(--radius)] hover:bg-teal-700 disabled:opacity-50"
          >
            Complete
          </button>
        ) : (
          <button
            type="button"
            onClick={onNext}
            disabled={isNextDisabled}
            className="px-6 py-2 text-sm font-medium text-white bg-teal-600 rounded-[var(--radius)] hover:bg-teal-700 disabled:opacity-50"
            aria-label="Next step"
          >
            Next →
          </button>
        )}
      </div>
    </div>
  );
}
