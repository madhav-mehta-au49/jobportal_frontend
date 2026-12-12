import React, { useState, useCallback } from 'react';
import { FaBriefcase, FaGraduationCap, FaLightbulb, FaCertificate, FaQuoteLeft, FaExternalLinkAlt, FaChevronDown, FaChevronUp, FaCheck } from 'react-icons/fa';
import ApplicationStatusSection from '../../applications/ApplicationStatusSection';
import ActivityTimeline from './ActivityTimeline';
import ApplicationStatusOverview from './ApplicationStatusOverview';

interface ProfileTabsProps {
  candidateData: any;
}

const ProfileTabs: React.FC<ProfileTabsProps> = ({ candidateData }) => {
  const [activeTab, setActiveTab] = useState('profile');
  const [isAboutExpanded, setIsAboutExpanded] = useState(false);
  
  const switchToProfile = useCallback(() => {
    setActiveTab('profile');
  }, []);

  const switchToActivity = useCallback(() => {
    setActiveTab('activity');
  }, []);
  
  return (
    <div className="bg-white rounded-lg overflow-hidden shadow-sm">
      <div className="border-b border-gray-200">
        <div className="flex">
          <button
            className={`px-6 py-3 text-sm font-medium ${
              activeTab === 'profile'
                ? 'text-blue-600 border-b-2 border-blue-600'
                : 'text-gray-500 hover:text-gray-700'
            }`}
            onClick={switchToProfile}
          >
            Profile
          </button>
          <button
            className={`px-6 py-3 text-sm font-medium ${
              activeTab === 'activity'
                ? 'text-blue-600 border-b-2 border-blue-600'
                : 'text-gray-500 hover:text-gray-700'
            }`}
            onClick={switchToActivity}
          >
            Activity
          </button>
        </div>
      </div>
      
      <div className="p-6">
        {activeTab === 'profile' ? (
          <div>
            <h3 className="text-lg font-semibold mb-4">About</h3>
            <p className="text-gray-700">
              {candidateData.about}
            </p>
          </div>        ) : (
          <div className="overflow-hidden">
            <h3 className="text-lg font-semibold mb-6">Application Status & Activity</h3>
            <div className="space-y-8">
              {/* Application Status Timelines Overview */}
              <div className="overflow-hidden">
                <h4 className="text-md font-medium text-gray-700 mb-4">📍 Application Status Timeline</h4>
                <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
                  <ApplicationStatusOverview />
                </div>
              </div>
              
              {/* Detailed Application Status Section */}
              <div className="overflow-hidden">
                <h4 className="text-md font-medium text-gray-700 mb-4">📊 Application Management</h4>
                <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
                  <ApplicationStatusSection showSimilarJobs={false} />
                </div>
              </div>
              
              {/* Recent Activity Timeline */}
              <div className="overflow-hidden">
                <h4 className="text-md font-medium text-gray-700 mb-4">🕐 Recent Activity</h4>
                <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
                  <ActivityTimeline />
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default ProfileTabs;
