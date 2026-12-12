import React from 'react';
import { CheckCircleIcon, ClockIcon, XCircleIcon } from 'lucide-react';

interface ProfileStep {
  id: string;
  name: string;
  completed: boolean;
  message?: string;
  order: number;
}

interface ProfileCompletionTimelineProps {
  steps: ProfileStep[];
  completionPercentage: number;
  className?: string;
}

export const ProfileCompletionTimeline: React.FC<ProfileCompletionTimelineProps> = ({
  steps,
  completionPercentage,
  className = ''
}) => {
  // Sort steps by order
  const sortedSteps = [...steps].sort((a, b) => a.order - b.order);

  const getStepIcon = (step: ProfileStep, index: number) => {
    if (step.completed) {
      return <CheckCircleIcon className="h-4 w-4 text-green-500" />;
    } else {
      return <ClockIcon className="h-4 w-4 text-gray-400" />;
    }
  };

  const getStepColor = (step: ProfileStep) => {
    if (step.completed) {
      return 'bg-green-100 border-green-300 text-green-800';
    } else {
      return 'bg-gray-50 border-gray-300 text-gray-600';
    }
  };

  return (
    <div className={`profile-completion-timeline ${className}`}>
      {/* Header with overall completion */}
      <div className="mb-3 pb-2 border-b border-gray-200">
        <div className="flex items-center justify-between">
          <h5 className="text-sm font-semibold text-gray-800">Profile Progress</h5>
          <div className="flex items-center space-x-2">
            <div className="w-16 bg-gray-200 rounded-full h-2">
              <div
                className="bg-green-500 h-2 rounded-full transition-all duration-300"
                style={{ width: `${completionPercentage}%` }}
              ></div>
            </div>
            <span className="text-xs font-medium text-gray-700">{completionPercentage}%</span>
          </div>
        </div>
      </div>

      {/* Timeline Steps */}
      <div className="space-y-2">
        {sortedSteps.map((step, index) => (
          <div key={step.id} className="flex items-center space-x-3">
            {/* Step Icon */}
            <div className="flex-shrink-0">
              {getStepIcon(step, index)}
            </div>
            
            {/* Step Content */}
            <div className="flex-grow">
              <div
                className={`px-2 py-1 rounded-md border text-xs font-medium ${getStepColor(step)}`}
              >
                <div className="flex items-center justify-between">
                  <span>{step.name}</span>
                  {step.completed && (
                    <CheckCircleIcon className="h-3 w-3 text-green-600 ml-1" />
                  )}
                </div>
              </div>
              
              {/* Step Message - only show for incomplete steps */}
              {!step.completed && step.message && (
                <p className="text-xs text-gray-500 mt-1 ml-1">{step.message}</p>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Completion Status Message */}
      <div className="mt-3 pt-2 border-t border-gray-200">
        {completionPercentage === 100 ? (
          <div className="flex items-center space-x-2 text-green-700">
            <CheckCircleIcon className="h-4 w-4" />
            <span className="text-xs font-medium">Profile Complete!</span>
          </div>
        ) : (
          <div className="flex items-center space-x-2 text-orange-600">
            <ClockIcon className="h-4 w-4" />
            <span className="text-xs">
              {4 - sortedSteps.filter(s => s.completed).length} steps remaining
            </span>
          </div>
        )}
      </div>
    </div>
  );
};

// Default profile steps configuration
export const getDefaultProfileSteps = (candidateProfile: any): ProfileStep[] => {
  if (!candidateProfile) return [];

  return [
    {
      id: 'basic_info',
      name: 'Basic Profile',
      completed: !!(candidateProfile.name && candidateProfile.headline),
      message: 'Add your name and professional headline',
      order: 1
    },
    {
      id: 'resume',
      name: 'Resume',
      completed: !!candidateProfile.resume_url,
      message: 'Upload your resume document',
      order: 2
    },
    {
      id: 'education',
      name: 'Education',
      completed: !!(candidateProfile.educations && candidateProfile.educations.length > 0),
      message: 'Add your educational background',
      order: 3
    },
    {
      id: 'skills',
      name: 'Skills',
      completed: !!(candidateProfile.skills && candidateProfile.skills.length > 0),
      message: 'List your professional skills',
      order: 4
    }
  ];
};
