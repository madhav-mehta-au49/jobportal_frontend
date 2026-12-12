import React from 'react';
import { FloatingLinkedInChat } from '../../components/chat';

export default function DemoPage() {
  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-3xl font-bold text-gray-900 mb-8">LinkedIn-Style Chat System Demo</h1>
        
        <div className="bg-white rounded-lg shadow-lg p-6 mb-8">
          <h2 className="text-xl font-semibold mb-4">Features</h2>
          <ul className="space-y-2 text-gray-700">
            <li>• <strong>Responsive Design:</strong> Full-screen on mobile, sidebar on desktop</li>
            <li>• <strong>Role-Based Features:</strong> Send Resume (candidates), View Profile (employers)</li>
            <li>• <strong>LinkedIn-Style UI:</strong> Focused/Other tabs, online indicators, message previews</li>
            <li>• <strong>Real-time Messaging:</strong> Live chat with typing indicators and timestamps</li>
            <li>• <strong>Profile Sharing:</strong> Candidates can share profile links with employers</li>
            <li>• <strong>Modular Components:</strong> Reusable ChatSidebar, ChatWindow, MessageInput</li>
          </ul>
        </div>

        <div className="bg-white rounded-lg shadow-lg p-6">
          <h2 className="text-xl font-semibold mb-4">Usage Examples</h2>
          
          <div className="grid md:grid-cols-2 gap-6">
            <div>
              <h3 className="font-semibold mb-2">1. Floating Chat (Current)</h3>
              <p className="text-sm text-gray-600 mb-3">
                The floating chat button in the bottom-right corner provides quick access to conversations.
                Click it to see the LinkedIn-style interface.
              </p>
              <code className="text-xs bg-gray-100 p-2 rounded block">
                {`<FloatingLinkedInChat />`}
              </code>
            </div>
            
            <div>
              <h3 className="font-semibold mb-2">2. Full Page Messaging</h3>
              <p className="text-sm text-gray-600 mb-3">
                Access <a href="/messaging" className="text-blue-600 hover:underline">/messaging</a> for 
                the full-page messaging experience with expanded sidebar and chat window.
              </p>
              <code className="text-xs bg-gray-100 p-2 rounded block">
                {`<LinkedInMessagingPage />`}
              </code>
            </div>
          </div>

          <div className="mt-6 p-4 bg-blue-50 rounded-lg">
            <h4 className="font-semibold text-blue-900 mb-2">Authentication Required</h4>
            <p className="text-sm text-blue-800">
              The chat system only appears for logged-in users (candidates or employers). 
              Make sure you're logged in to see the floating chat button.
            </p>
          </div>
        </div>

        <div className="mt-8 text-center text-gray-500">
          <p>This demo page shows the LinkedIn-style chat system in action.</p>
          <p className="text-sm">The floating chat button should appear in the bottom-right corner if you're logged in.</p>
        </div>
      </div>

      {/* Floating Chat Component */}
      <FloatingLinkedInChat />
    </div>
  );
}