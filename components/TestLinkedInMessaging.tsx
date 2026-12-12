'use client';

import React from 'react';

const TestLinkedInMessaging: React.FC = () => {
  return (
    <div className="h-screen bg-gray-50 flex items-center justify-center">
      <div className="text-center">
        <h1 className="text-2xl font-bold text-gray-900 mb-4">
          LinkedIn Messaging Interface Test
        </h1>
        <p className="text-gray-600">
          Component is loading successfully!
        </p>
        <div className="mt-8 p-4 bg-white rounded-lg shadow-sm border">
          <h2 className="text-lg font-semibold mb-2">Component Status</h2>
          <div className="text-sm text-green-600">✓ React component loaded</div>
          <div className="text-sm text-green-600">✓ Tailwind CSS working</div>
          <div className="text-sm text-green-600">✓ TypeScript compiled</div>
        </div>
      </div>
    </div>
  );
};

export default TestLinkedInMessaging;
