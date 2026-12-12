'use client';

import React, { useState, useEffect } from 'react';
import { Users } from 'lucide-react';
import LinkedInMessagingWorking from './LinkedInMessagingWorking';

interface DashboardConnectionsProps {
  activeConnectionSubTab: string;
  setActiveConnectionSubTab: (tab: string) => void;
}

const DashboardConnections: React.FC<DashboardConnectionsProps> = ({ 
  activeConnectionSubTab, 
  setActiveConnectionSubTab 
}) => {
  const [isMobile, setIsMobile] = useState(false);

  // Check if it's mobile view
  useEffect(() => {
    const checkIsMobile = () => {
      setIsMobile(window.innerWidth < 640); // sm breakpoint
    };

    checkIsMobile();
    window.addEventListener('resize', checkIsMobile);
    return () => window.removeEventListener('resize', checkIsMobile);
  }, []);

  // Map DashboardConnections tabs to LinkedInMessaging tabs
  const getLinkedInTab = (dashboardTab: string) => {
    switch (dashboardTab) {
      case 'myConnections':
        return 'connections';
      case 'sendRequest':
        return 'sent';
      case 'receivedRequests':
        return 'received';
      default:
        return 'connections';
    }
  };

  return (
    <div className="bg-white rounded-lg shadow p-6">
      {/* Header - Responsive */}
      <div className="bg-gradient-to-r from-teal-50 to-blue-50 px-4 sm:px-8 py-4 sm:py-6 border-b border-gray-200 -mx-6 -mt-6 mb-6 sm:mb-8">
        <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center">
          <div>
            <h2 className="text-lg sm:text-2xl font-bold text-gray-900 flex items-center">
              <Users className="mr-2 sm:mr-3 h-5 w-5 sm:h-6 sm:w-6 text-teal-500" />
              Connection Management
            </h2>
            <p className="text-sm sm:text-base text-gray-600 mt-1">View and manage your professional connections and network requests</p>
          </div>
          <div className="hidden md:flex items-center space-x-4 text-sm text-gray-500 mt-3 sm:mt-0">
            <div className="bg-white px-3 py-2 rounded-lg shadow-sm">
              <Users className="inline w-4 h-4 mr-1 text-teal-500" />
              Network Hub
            </div>
          </div>
        </div>
      </div>

      {/* Enhanced Sub-tabs Navigation - Responsive */}
      <div className="border-b border-gray-200 mb-4 sm:mb-6">
        <nav className="flex space-x-2 sm:space-x-6 overflow-x-auto scrollbar-hide">
          <button
            onClick={() => setActiveConnectionSubTab('myConnections')}
            className={`py-3 px-2 border-b-2 font-medium text-xs sm:text-sm transition-colors whitespace-nowrap ${
              activeConnectionSubTab === 'myConnections'
                ? 'border-teal-500 text-teal-600 bg-teal-50'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            <div className="flex items-center">
              <Users className="mr-1 sm:mr-2 h-3 w-3 sm:h-4 sm:w-4" />
              <span>My Connections</span>
              <span className="hidden sm:inline ml-2 bg-teal-100 text-teal-800 text-xs px-2 py-1 rounded-full">Active</span>
            </div>
          </button>
          
          <button
            onClick={() => setActiveConnectionSubTab('sendRequest')}
            className={`py-3 px-2 border-b-2 font-medium text-xs sm:text-sm transition-colors whitespace-nowrap ${
              activeConnectionSubTab === 'sendRequest'
                ? 'border-blue-500 text-blue-600 bg-blue-50'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            <div className="flex items-center">
              <span>Send Request</span>
            </div>
          </button>
          
          <button
            onClick={() => setActiveConnectionSubTab('receivedRequests')}
            className={`py-3 px-2 border-b-2 font-medium text-xs sm:text-sm transition-colors whitespace-nowrap ${
              activeConnectionSubTab === 'receivedRequests'
                ? 'border-orange-500 text-orange-600 bg-orange-50'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            <div className="flex items-center">
              <span>Received</span>
            </div>
          </button>
        </nav>
      </div>

      {/* Enhanced Sub-tab Content - Connection Focused with Request Management */}
      <div className="space-y-4 sm:space-y-6">
        {activeConnectionSubTab === 'myConnections' && (
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
            <div className="bg-gradient-to-r from-teal-600 to-blue-600 px-4 sm:px-6 py-3 sm:py-4 text-white">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
                <h3 className="text-base sm:text-lg font-semibold flex items-center">
                  <Users className="mr-2 h-4 w-4 sm:h-5 sm:w-5" />
                  My Professional Connections
                </h3>
                <span className="text-teal-100 text-xs sm:text-sm mt-1 sm:mt-0">
                  View • Browse • Network
                </span>
              </div>
              <p className="text-teal-100 text-xs sm:text-sm mt-1">
                Browse your established connections and view their profiles
              </p>
            </div>
            
            {/* Connection Management Interface - No Chat */}
            <div className="min-h-[400px] sm:min-h-[600px] bg-gray-50">
              <LinkedInMessagingWorking 
                defaultTab={getLinkedInTab(activeConnectionSubTab) as any}
                hideChat={true}
                connectionsOnly={true}
                hideTabs={true}
              />
            </div>
            
            {/* Footer with connection tips */}
            <div className="bg-gray-50 px-4 sm:px-6 py-2 sm:py-3 border-t border-gray-200">
              <p className="text-xs text-gray-500">
                💡 <strong>Tip:</strong> Switch to the Messaging tab to start conversations with your connections
              </p>
            </div>
          </div>
        )}

        {activeConnectionSubTab === 'sendRequest' && (
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
            <div className="bg-gradient-to-r from-blue-600 to-indigo-600 px-4 sm:px-6 py-3 sm:py-4 text-white">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
                <h3 className="text-base sm:text-lg font-semibold flex items-center">
                  <span className="mr-2">📤</span>
                  Sent Connection Requests
                </h3>
                <span className="text-blue-100 text-xs sm:text-sm mt-1 sm:mt-0">
                  Track • Monitor • Follow-up
                </span>
              </div>
              <p className="text-blue-100 text-xs sm:text-sm mt-1">
                View and manage the connection requests you've sent to other professionals
              </p>
            </div>
            
            {/* Sent Requests Management */}
            <div className="p-4 sm:p-6">
              <div className="text-center py-8 sm:py-12">
                <div className="text-4xl sm:text-5xl mb-3 sm:mb-4">📤</div>
                <h3 className="text-base sm:text-lg font-medium text-gray-400 mb-2">Send Connection Requests</h3>
                <p className="text-xs sm:text-sm text-gray-500">Use the search feature to find and connect with professionals</p>
              </div>
            </div>
          </div>
        )}

        {activeConnectionSubTab === 'receivedRequests' && (
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
            <div className="bg-gradient-to-r from-orange-600 to-red-600 px-4 sm:px-6 py-3 sm:py-4 text-white">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
                <h3 className="text-base sm:text-lg font-semibold flex items-center">
                  <span className="mr-2">📥</span>
                  Received Connection Requests
                </h3>
                <span className="text-orange-100 text-xs sm:text-sm mt-1 sm:mt-0">
                  Accept • Decline • Review
                </span>
              </div>
              <p className="text-orange-100 text-xs sm:text-sm mt-1">
                Review and respond to connection requests from other professionals
              </p>
            </div>
            
            {/* Received Requests Management */}
            <div className="p-4 sm:p-6">
              <div className="text-center py-8 sm:py-12">
                <div className="text-4xl sm:text-5xl mb-3 sm:mb-4">📥</div>
                <h3 className="text-base sm:text-lg font-medium text-gray-400 mb-2">No Pending Requests</h3>
                <p className="text-xs sm:text-sm text-gray-500">Connection requests from other professionals will appear here</p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default DashboardConnections;
