import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { UserIcon, CogIcon, BuildingIcon } from 'lucide-react';
import { ProfileCompletionTimeline } from './ProfileCompletionTimeline';
import CompanyLogo from './CompanyLogo';

interface CompanyStep {
  id: string;
  name: string;
  completed: boolean;
  message?: string;
  order: number;
}

interface CompanyDropdownContentProps {
  companyProfile: any;
  isLoadingCompanyProfile: boolean;
  onClose: () => void;
  onRefresh: () => void;
  getCompanyProfileCompletion: () => number;
}

// Helper function to get company profile steps
const getCompanyProfileSteps = (companyProfile: any): CompanyStep[] => {
  if (!companyProfile) return [];

  return [
    {
      id: 'basic_info',
      name: 'Company Details',
      completed: !!(companyProfile.name && companyProfile.description),
      message: 'Add company name and description',
      order: 1
    },
    {
      id: 'industry',
      name: 'Industry & Size',
      completed: !!(companyProfile.industry && companyProfile.size),
      message: 'Specify industry and company size',
      order: 2
    },
    {
      id: 'location',
      name: 'Location',
      completed: !!companyProfile.location,
      message: 'Add company location',
      order: 3
    },
    {
      id: 'branding',
      name: 'Logo & Website',
      completed: !!(companyProfile.logo_url || companyProfile.website),
      message: 'Upload logo and add website URL',
      order: 4
    }
  ];
};

export const CompanyDropdownContent: React.FC<CompanyDropdownContentProps> = ({
  companyProfile,
  isLoadingCompanyProfile,
  onClose,
  onRefresh,
  getCompanyProfileCompletion
}) => {
  // Get company profile completion timeline steps
  const companySteps = getCompanyProfileSteps(companyProfile);
  const completionPercentage = getCompanyProfileCompletion();

  if (isLoadingCompanyProfile) {
    return (
      <div className="flex items-center px-4 py-2 text-sm text-gray-700">
        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-500 mr-3"></div>
        Loading company profile...
      </div>
    );
  }

  if (!companyProfile || !companyProfile.id) {
    return (
      <Link
        href="/companies/create"
        className="flex items-center px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
        onClick={onClose}
      >
        <BuildingIcon className="mr-3 h-5 w-5 text-teal-500" />
        <div className="flex flex-col">
          <span>Create Company Profile</span>
          <span className="text-xs text-teal-600">Get started!</span>
        </div>
      </Link>
    );
  }

  return (
    <div className="w-80 max-h-96 overflow-y-auto">
      {/* Company Profile Header */}
      <div className="px-4 py-3 border-b border-gray-200 bg-gradient-to-r from-blue-50 to-indigo-50">
        <Link
          href={`/companies/${companyProfile.slug || companyProfile.id}`}
          className="flex items-center space-x-3 hover:bg-white hover:bg-opacity-50 rounded-lg p-2 transition-colors"
          onClick={() => onClose()}
        >
          <div className="flex-shrink-0">
            <CompanyLogo 
              logo_url={companyProfile.logo_url}
              company_name={companyProfile.name}
              size="md"
            />
          </div>
          <div className="flex-grow min-w-0">
            <p className="font-medium text-gray-900 text-sm truncate">
              {companyProfile.name}
            </p>
            <p className="text-xs text-gray-600 truncate">
              {companyProfile.industry || 'Company Profile'}
            </p>
            <div className="flex items-center mt-1">
              <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-green-100 text-green-800">
                {completionPercentage}% Complete
              </span>
            </div>
          </div>
        </Link>
      </div>

      {/* Company Profile Completion Timeline */}
      <div className="px-4 py-3 border-b border-gray-200">
        <ProfileCompletionTimeline 
          steps={companySteps.map(step => ({
            id: step.id,
            name: step.name,
            completed: step.completed,
            message: step.message,
            order: step.order
          }))}
          completionPercentage={completionPercentage}
        />
      </div>

      {/* Action Buttons */}
      <div className="p-2">
        <Link
          href={`/companies/${companyProfile.slug || companyProfile.id}`}
          className="flex items-center w-full px-3 py-2 text-sm text-gray-700 hover:bg-gray-100 rounded-md transition-colors"
          onClick={onClose}
        >
          <BuildingIcon className="mr-3 h-4 w-4 text-gray-500" />
          <span>View Company Profile</span>
        </Link>
        
        <button
          onClick={() => {
            onClose();
            onRefresh();
          }}
          className="flex items-center w-full px-3 py-2 text-sm text-gray-700 hover:bg-gray-100 rounded-md transition-colors"
        >
          <CogIcon className="mr-3 h-4 w-4 text-blue-500" />
          <span>Refresh Status</span>
        </button>
      </div>

      {/* Quick Actions for Incomplete Items */}
      {completionPercentage < 100 && (
        <div className="border-t border-gray-200 p-3 bg-amber-50">
          <h6 className="text-xs font-semibold text-amber-800 mb-2">Quick Actions</h6>
          <div className="space-y-1">
            {companySteps.filter(step => !step.completed).slice(0, 2).map(step => (
              <Link
                key={step.id}
                href={`/companies/${companyProfile.slug || companyProfile.id}/edit`}
                className="block text-xs text-amber-700 hover:text-amber-900 hover:underline"
                onClick={onClose}
              >
                • {step.message}
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
