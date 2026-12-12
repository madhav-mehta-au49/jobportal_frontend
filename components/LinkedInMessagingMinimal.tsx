'use client';

import React, { useState } from 'react';
import { logger } from '@/app/lib/logger';

const LinkedInMessagingMinimal: React.FC = () => {
  logger.debug('LinkedInMessagingMinimal component loaded');

  return (
    <div className="h-screen bg-gray-50">
      {/* Test Basic UI Structure */}
      <div className="flex h-full">
        {/* Left Column - Connection List */}
        <div className="w-80 bg-white border-r border-gray-200 flex flex-col">
          <div className="p-4 border-b border-gray-200">
            <h1 className="text-xl font-semibold text-gray-900 mb-4">Messaging</h1>
            <div className="relative">
              <input
                type="text"
                placeholder="Search messages"
                className="w-full px-4 py-2 bg-gray-50 border border-gray-300 rounded-full text-sm"
              />
            </div>
          </div>

          {/* Tabs */}
          <div className="border-b border-gray-200 bg-white">
            <div className="flex">
              {['Focused', 'Jobs', 'Unread', 'My Connections'].map((tab, index) => (
                <button
                  key={tab}
                  className={`px-4 py-3 text-sm font-medium whitespace-nowrap border-b-2 ${
                    index === 0
                      ? 'border-green-600 text-green-600 bg-green-50'
                      : 'border-transparent text-gray-600 hover:bg-gray-50'
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>
          </div>

          {/* Sample Connections */}
          <div className="flex-1 overflow-y-auto">
            {/* Sample Connection 1 */}
            <div className="p-4 border-b border-gray-100 cursor-pointer hover:bg-gray-50">
              <div className="flex items-center space-x-3">
                <div className="relative">
                  <div className="w-12 h-12 bg-blue-500 rounded-full flex items-center justify-center text-white font-semibold">
                    JD
                  </div>
                  <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-green-500 border-2 border-white rounded-full"></div>
                </div>
                <div className="flex-1">
                  <div className="flex items-center justify-between">
                    <h4 className="font-semibold text-gray-900">John Doe</h4>
                    <span className="text-xs text-gray-500">2h</span>
                  </div>
                  <p className="text-sm text-gray-600">Software Engineer</p>
                  <p className="text-sm text-gray-500 truncate">Hey, how are you doing?</p>
                </div>
              </div>
            </div>

            {/* Sample Connection 2 */}
            <div className="p-4 border-b border-gray-100 cursor-pointer hover:bg-gray-50">
              <div className="flex items-center space-x-3">
                <div className="relative">
                  <div className="w-12 h-12 bg-green-500 rounded-full flex items-center justify-center text-white font-semibold">
                    SA
                  </div>
                  <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-green-500 border-2 border-white rounded-full"></div>
                </div>
                <div className="flex-1">
                  <div className="flex items-center justify-between">
                    <h4 className="font-semibold text-gray-900">Sarah Anderson</h4>
                    <span className="text-xs text-gray-500">1d</span>
                  </div>
                  <p className="text-sm text-gray-600">HR Manager</p>
                  <p className="text-sm text-gray-500 truncate">Thanks for connecting!</p>
                </div>
              </div>
            </div>

            {/* Sample Connection 3 */}
            <div className="p-4 border-b border-gray-100 cursor-pointer hover:bg-gray-50">
              <div className="flex items-center space-x-3">
                <div className="relative">
                  <div className="w-12 h-12 bg-purple-500 rounded-full flex items-center justify-center text-white font-semibold">
                    MK
                  </div>
                  <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-gray-300 border-2 border-white rounded-full"></div>
                </div>
                <div className="flex-1">
                  <div className="flex items-center justify-between">
                    <h4 className="font-semibold text-gray-900">Mike Kumar</h4>
                    <span className="text-xs text-gray-500">3d</span>
                  </div>
                  <p className="text-sm text-gray-600">Product Manager</p>
                  <p className="text-sm text-gray-500 truncate">Looking forward to our meeting</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Center Column - Chat Window */}
        <div className="flex-1 flex flex-col bg-white">
          <div className="flex items-center justify-center h-full text-gray-500 bg-gray-50">
            <div className="text-center">
              <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <svg className="w-8 h-8 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                </svg>
              </div>
              <h2 className="text-2xl font-semibold mb-4 text-gray-900">Your conversations</h2>
              <p className="text-lg text-center max-w-md text-gray-600">
                Select a conversation from the list to start messaging
              </p>
            </div>
          </div>
        </div>

        {/* Right Column - Sidebar */}
        <div className="w-80 bg-gray-50 border-l border-gray-200 p-6 space-y-6">
          {/* State Bank Card */}
          <div className="bg-gradient-to-br from-blue-50 to-indigo-100 border border-blue-200 rounded-lg p-4">
            <div className="flex items-center space-x-3 mb-3">
              <div className="w-10 h-10 bg-blue-600 rounded-lg flex items-center justify-center">
                <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                </svg>
              </div>
              <div>
                <h3 className="font-semibold text-blue-900">State Bank of India</h3>
                <p className="text-xs text-blue-700">Promoted</p>
              </div>
            </div>
            <p className="text-sm text-blue-700 mb-3">
              Join India's largest public sector bank. Explore career opportunities.
            </p>
            <button className="w-full bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium py-2 px-4 rounded">
              Learn More
            </button>
          </div>

          {/* Premium Banner */}
          <div className="bg-gradient-to-br from-yellow-50 to-amber-100 border border-yellow-200 rounded-lg p-4">
            <div className="flex items-center space-x-3 mb-3">
              <div className="w-8 h-8 bg-yellow-500 rounded-full flex items-center justify-center">
                <svg className="w-4 h-4 text-white" fill="currentColor" viewBox="0 0 20 20">
                  <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                </svg>
              </div>
              <div>
                <h3 className="font-semibold text-yellow-900">Premium</h3>
                <p className="text-xs text-yellow-700">Career investment</p>
              </div>
            </div>
            <p className="text-sm text-yellow-800 mb-3 font-medium">
              Your career is worth the investment
            </p>
            <button className="w-full bg-yellow-600 hover:bg-yellow-700 text-white text-sm font-medium py-2 px-4 rounded">
              Try Premium Free
            </button>
          </div>

          {/* Profile Growth */}
          <div className="bg-white border border-gray-200 rounded-lg p-4">
            <h3 className="font-semibold text-gray-900 mb-4">Profile Growth</h3>
            <div className="space-y-3">
              <div className="flex items-center justify-between p-3 bg-green-50 rounded-lg">
                <div>
                  <h4 className="font-medium text-sm text-green-900">Profile Views</h4>
                  <p className="text-xs text-green-700">+12 this week</p>
                </div>
                <div className="text-2xl font-bold text-green-600">47</div>
              </div>
              <div className="flex items-center justify-between p-3 bg-blue-50 rounded-lg">
                <div>
                  <h4 className="font-medium text-sm text-blue-900">Connections</h4>
                  <p className="text-xs text-blue-700">+3 total</p>
                </div>
                <div className="text-2xl font-bold text-blue-600">156</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LinkedInMessagingMinimal;
