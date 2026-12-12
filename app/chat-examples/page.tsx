'use client';

import React, { useState } from 'react';
import LinkedInChatSystem from '@/components/chat/LinkedInChatSystem';
import FloatingLinkedInChat from '@/components/chat/FloatingLinkedInChat';
import GlobalChatButton from '@/components/chat/GlobalChatButton';

const ChatExamplesPage = () => {
  const [currentView, setCurrentView] = useState<'global' | 'sidebar' | 'floating'>('global');

  const mockContacts = [
    {
      id: '1',
      name: 'Sarah Johnson',
      avatar: '/api/placeholder/40/40',
      lastMessage: 'Thanks for connecting! I saw your profile and would love to discuss opportunities.',
      timestamp: '2 min',
      isOnline: true,
      unread: 2,
      type: 'focused' as const
    },
    {
      id: '2',
      name: 'Tech Recruiter',
      avatar: '/api/placeholder/40/40',
      lastMessage: 'We have an exciting position that matches your skills.',
      timestamp: '5 min',
      isOnline: true,
      unread: 1,
      type: 'focused' as const
    },
    {
      id: '3',
      name: 'John Smith',
      avatar: '/api/placeholder/40/40',
      lastMessage: 'Great presentation today!',
      timestamp: '1 hour',
      isOnline: false,
      unread: 0,
      type: 'other' as const
    },
    {
      id: '4',
      name: 'Marketing Team',
      avatar: '/api/placeholder/40/40',
      lastMessage: 'The campaign results look promising.',
      timestamp: '2 hours',
      isOnline: false,
      unread: 0,
      type: 'other' as const
    }
  ];

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-6xl mx-auto">
        <h1 className="text-3xl font-bold text-gray-900 mb-8">LinkedIn-Style Chat System Examples</h1>
        
        {/* View Selection */}
        <div className="mb-8">
          <div className="flex space-x-4">
            <button
              onClick={() => setCurrentView('global')}
              className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                currentView === 'global'
                  ? 'bg-blue-600 text-white'
                  : 'bg-white text-gray-700 hover:bg-gray-50'
              }`}
            >
              Global Chat Button
            </button>
            <button
              onClick={() => setCurrentView('sidebar')}
              className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                currentView === 'sidebar'
                  ? 'bg-blue-600 text-white'
                  : 'bg-white text-gray-700 hover:bg-gray-50'
              }`}
            >
              Sidebar Chat
            </button>
            <button
              onClick={() => setCurrentView('floating')}
              className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                currentView === 'floating'
                  ? 'bg-blue-600 text-white'
                  : 'bg-white text-gray-700 hover:bg-gray-50'
              }`}
            >
              Floating Chat
            </button>
          </div>
        </div>

        {/* Content Area */}
        <div className="bg-white rounded-lg shadow-lg overflow-hidden">
          {currentView === 'global' && (
            <div className="p-6">
              <h2 className="text-xl font-semibold mb-4">Global Chat Button</h2>
              <p className="text-gray-600 mb-6">
                This is the global chat button that appears on all pages after login. 
                Click the blue button in the bottom-right corner to open the chat interface.
              </p>
              
              {/* Demo Content */}
              <div className="bg-gray-50 p-8 rounded-lg text-center">
                <div className="space-y-4">
                  <h3 className="text-lg font-medium">Sample Page Content</h3>
                  <p className="text-gray-600">This represents any page in your application.</p>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-6">
                    <div className="bg-white p-4 rounded-lg shadow">
                      <h4 className="font-medium">Job Listings</h4>
                      <p className="text-sm text-gray-500 mt-2">Browse available positions</p>
                    </div>
                    <div className="bg-white p-4 rounded-lg shadow">
                      <h4 className="font-medium">Profile</h4>
                      <p className="text-sm text-gray-500 mt-2">Manage your profile</p>
                    </div>
                    <div className="bg-white p-4 rounded-lg shadow">
                      <h4 className="font-medium">Messages</h4>
                      <p className="text-sm text-gray-500 mt-2">View conversations</p>
                    </div>
                  </div>
                  <div className="mt-8 text-sm text-blue-600 font-medium">
                    👉 Look for the blue chat button in the bottom-right corner
                  </div>
                </div>
              </div>
            </div>
          )}

          {currentView === 'sidebar' && (
            <div className="h-[600px] relative">
              <h2 className="text-xl font-semibold p-6 pb-0">Sidebar Chat System</h2>
              <p className="text-gray-600 px-6 mb-4">
                Full sidebar implementation with Focused/Other tabs and contact management.
              </p>
              <LinkedInChatSystem variant="sidebar" />
            </div>
          )}

          {currentView === 'floating' && (
            <div className="h-[600px] relative overflow-hidden">
              <h2 className="text-xl font-semibold p-6 pb-0">Floating Chat Window</h2>
              <p className="text-gray-600 px-6 mb-4">
                Compact floating window for quick messaging.
              </p>
              <div className="relative">
                <FloatingLinkedInChat />
              </div>
            </div>
          )}
        </div>

        {/* Implementation Guide */}
        <div className="mt-8 bg-blue-50 rounded-lg p-6">
          <h3 className="text-lg font-semibold text-blue-900 mb-4">Implementation Guide</h3>
          <div className="space-y-3 text-blue-800">
            <div className="flex items-start space-x-2">
              <span className="text-blue-600 font-bold">1.</span>
              <span>The global chat button is automatically included in your app layout</span>
            </div>
            <div className="flex items-start space-x-2">
              <span className="text-blue-600 font-bold">2.</span>
              <span>Users must be logged in (authenticated) to see the chat button</span>
            </div>
            <div className="flex items-start space-x-2">
              <span className="text-blue-600 font-bold">3.</span>
              <span>The chat system is fully responsive and works on mobile/desktop</span>
            </div>
            <div className="flex items-start space-x-2">
              <span className="text-blue-600 font-bold">4.</span>
              <span>Real-time messaging requires backend integration with your API</span>
            </div>
            <div className="flex items-start space-x-2">
              <span className="text-blue-600 font-bold">5.</span>
              <span>Components are reusable and can be imported anywhere in your app</span>
            </div>
          </div>
        </div>

        {/* Technical Details */}
        <div className="mt-6 bg-gray-50 rounded-lg p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Technical Details</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <h4 className="font-medium text-gray-800 mb-2">Components Created:</h4>
              <ul className="text-sm text-gray-600 space-y-1">
                <li>• <code>GlobalChatButton.tsx</code> - Global floating button</li>
                <li>• <code>LinkedInChatSystem.tsx</code> - Main chat system</li>
                <li>• <code>ChatSidebar.tsx</code> - Contact list sidebar</li>
                <li>• <code>ChatWindow.tsx</code> - Message conversation window</li>
                <li>• <code>MessageInput.tsx</code> - Message composition</li>
                <li>• <code>FloatingLinkedInChat.tsx</code> - Compact floating version</li>
              </ul>
            </div>
            <div>
              <h4 className="font-medium text-gray-800 mb-2">Features Implemented:</h4>
              <ul className="text-sm text-gray-600 space-y-1">
                <li>• Focused/Other contact tabs</li>
                <li>• Real-time online indicators</li>
                <li>• Unread message counts</li>
                <li>• Profile picture support</li>
                <li>• Responsive mobile/desktop design</li>
                <li>• Role-based authentication</li>
                <li>• Smooth animations and transitions</li>
              </ul>
            </div>
          </div>
        </div>
      </div>

      {/* Show Global Chat Button in this demo */}
      <GlobalChatButton />
    </div>
  );
};

export default ChatExamplesPage;