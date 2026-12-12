import React from 'react';
import Image from 'next/image';
import { 
  MapPin, 
  Users, 
  Globe, 
  Heart, 
  Share2, 
  Bookmark 
} from 'lucide-react';
import { Company } from '../../types';
import { useUser } from '../../../user/contexts/UserContext';

interface CompanyHeaderProps {
  company: Company;
  isFollowing: boolean;
  onToggleFollow: () => void;
}

export const CompanyHeader: React.FC<CompanyHeaderProps> = ({ 
  company, 
  isFollowing, 
  onToggleFollow 
}) => {
  const { userRole } = useUser();
  
  return (
    <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl shadow-sm overflow-hidden mb-4 sm:mb-6">
      <div className="p-4 sm:p-6">
        <div className="flex flex-col gap-4 sm:gap-6">
          {/* Company Info - Mobile First */}
          <div className="flex-1 space-y-3 sm:space-y-4">
            <h1 className="text-xl sm:text-2xl md:text-3xl font-bold text-gray-900 dark:text-white leading-tight">
              {company.name}
            </h1>
            
            <p className="text-base sm:text-lg text-gray-600 dark:text-gray-300">
              {company.industry}
            </p>
            
            {/* Company Details - Mobile Stacked */}
            <div className="flex flex-col sm:flex-row sm:flex-wrap gap-3 sm:gap-6">
              <div className="flex items-center text-gray-600 dark:text-gray-400 text-sm sm:text-base">
                <MapPin className="h-4 w-4 mr-2 flex-shrink-0" />
                <span className="truncate">{company.headquarters}</span>
              </div>
              
              <div className="flex items-center text-gray-600 dark:text-gray-400 text-sm sm:text-base">
                <Users className="h-4 w-4 mr-2 flex-shrink-0" />
                <span>{company.employees.toLocaleString()} employees</span>
              </div>
              
              {company.website && (
                <div className="flex items-center text-gray-600 dark:text-gray-400 text-sm sm:text-base">
                  <Globe className="h-4 w-4 mr-2 flex-shrink-0" />
                  <a 
                    href={company.website} 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors truncate"
                  >
                    {company.website.replace(/^https?:\/\//, '')}
                  </a>
                </div>
              )}
            </div>
            
            {/* Company Tags - Mobile Responsive */}
            <div className="flex flex-wrap gap-2 sm:gap-3">
              <span className="inline-flex items-center px-2 sm:px-3 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200">
                {company.size}
              </span>
              <span className="inline-flex items-center px-2 sm:px-3 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200">
                Founded {company.founded}
              </span>
            </div>
            
            {/* Action Buttons - Mobile Friendly */}
            <div className="flex flex-col sm:flex-row gap-2 sm:gap-3 pt-2">
              <button
                onClick={onToggleFollow}
                className={`inline-flex items-center justify-center px-4 py-3 sm:py-2 rounded-lg text-sm font-medium transition-all duration-200 min-h-[44px] sm:min-h-[auto] ${
                  isFollowing 
                    ? 'bg-red-600 text-white hover:bg-red-700' 
                    : 'bg-white text-gray-700 border border-gray-300 hover:bg-gray-50 dark:bg-gray-700 dark:text-gray-200 dark:border-gray-600 dark:hover:bg-gray-600'
                }`}
              >
                <Heart className={`mr-2 h-4 w-4 ${isFollowing ? 'fill-current' : ''}`} />
                {isFollowing ? 'Following' : 'Follow'}
              </button>
              
              <button 
                className="inline-flex items-center justify-center px-4 py-3 sm:py-2 rounded-lg text-sm font-medium bg-white text-gray-700 border border-gray-300 hover:bg-gray-50 transition-all duration-200 dark:bg-gray-700 dark:text-gray-200 dark:border-gray-600 dark:hover:bg-gray-600 min-h-[44px] sm:min-h-[auto]"
                title="Share company profile"
              >
                <Share2 className="mr-2 h-4 w-4" />
                Share
              </button>
              
              {/* Only show save button for non-employers */}
              {userRole !== 'employer' && (
                <button 
                  className="inline-flex items-center justify-center px-4 py-3 sm:py-2 rounded-lg text-sm font-medium bg-white text-gray-700 border border-gray-300 hover:bg-gray-50 transition-all duration-200 dark:bg-gray-700 dark:text-gray-200 dark:border-gray-600 dark:hover:bg-gray-600 min-h-[44px] sm:min-h-[auto]"
                  title="Save to your list"
                >
                  <Bookmark className="mr-2 h-4 w-4" />
                  Save
                </button>
              )}
            </div>
          </div>
          
          {/* Followers Stats - Mobile Responsive */}
          <div className="block sm:hidden md:block">
            <div className="flex flex-col items-center bg-gray-50 dark:bg-gray-700 p-4 sm:p-5 rounded-lg w-full sm:min-w-[180px]">
              <span className="text-sm text-gray-500 dark:text-gray-400 mb-1">Followers</span>
              <span className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-white mb-2 sm:mb-3">
                {company.followers.toLocaleString()}
              </span>
              
              {/* Follower Growth Chart (Simplified) */}
              <div className="relative w-full h-[40px] sm:h-[60px] mb-2">
                <div className="absolute bottom-0 left-0 right-0 h-[30px] sm:h-[40px] bg-blue-100 dark:bg-blue-900 rounded-md overflow-hidden">
                  <div className="absolute bottom-0 left-0 w-[70%] h-[60%] bg-blue-400 dark:bg-blue-600 rounded-md"></div>
                  <div className="absolute bottom-0 left-[70%] w-[30%] h-[40%] bg-blue-300 dark:bg-blue-500 rounded-md"></div>
                </div>
              </div>
              
              <span className="text-xs text-gray-500 dark:text-gray-400 text-center">
                +12% growth this month
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};