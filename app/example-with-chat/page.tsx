import React from 'react';

export default function ExamplePageWithChat() {
  return (
    <div className="min-h-screen bg-gray-50">
      {/* Your existing page header */}
      <header className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Job Portal Homepage</h1>
              <p className="text-gray-600 mt-2">Find your dream job or discover top talent</p>
            </div>
            <div className="flex items-center space-x-4">
              <span className="text-sm text-gray-500">Welcome back!</span>
              <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                <span className="text-blue-600 font-semibold text-sm">JD</span>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Your existing page content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {/* Content cards */}
          <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Latest Jobs</h3>
            <p className="text-gray-600 mb-4">Discover new opportunities that match your skills.</p>
            <button className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors">
              View Jobs
            </button>
          </div>
          
          <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Top Companies</h3>
            <p className="text-gray-600 mb-4">Connect with leading employers in your industry.</p>
            <button className="bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 transition-colors">
              Explore
            </button>
          </div>
          
          <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Professional Network</h3>
            <p className="text-gray-600 mb-4">Build connections with other professionals.</p>
            <button className="bg-purple-600 text-white px-4 py-2 rounded-lg hover:bg-purple-700 transition-colors">
              Network
            </button>
          </div>
        </div>

        {/* Demo content to show the floating chat works everywhere */}
        <div className="mt-16 bg-white p-8 rounded-lg shadow-sm border border-gray-200">
          <div className="text-center">
            <h2 className="text-2xl font-bold text-gray-900 mb-4">LinkedIn-Style Chat Integration</h2>
            <p className="text-gray-600 mb-6 max-w-2xl mx-auto">
              Notice the floating chat button at the bottom-right corner. It's always visible and provides 
              LinkedIn-style messaging functionality with sidebar → chat window interaction.
            </p>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-left">
              <div className="space-y-4">
                <h3 className="font-semibold text-gray-900">✨ Features Implemented:</h3>
                <ul className="text-sm text-gray-600 space-y-2">
                  <li>🔵 Floating chat button (always visible)</li>
                  <li>📱 Mobile: full-screen experience</li>
                  <li>💻 Desktop: sidebar + chat window side-by-side</li>
                  <li>🎯 Contact selection opens chat window</li>
                  <li>💼 Send Resume button (candidates only)</li>
                  <li>🔍 Search and filter contacts</li>
                  <li>🎨 LinkedIn-style animations and design</li>
                </ul>
              </div>
              
              <div className="space-y-4">
                <h3 className="font-semibold text-gray-900">🚀 Usage Examples:</h3>
                <ul className="text-sm text-gray-600 space-y-2">
                  <li>👉 Click the blue chat button →</li>
                  <li>📋 Browse your connections in sidebar</li>
                  <li>💬 Click a contact to open chat window</li>
                  <li>📝 Send messages with LinkedIn-style input</li>
                  <li>📄 Candidates can send their resume/profile</li>
                  <li>🔄 Everything updates in real-time</li>
                  <li>📱 Try it on mobile for full-screen experience</li>
                </ul>
              </div>
            </div>

            <div className="mt-8 p-4 bg-blue-50 rounded-lg border border-blue-200">
              <p className="text-sm text-blue-700">
                <strong>🎯 Pro Tip:</strong> This floating chat button can be added to any page in your website. 
                Users can seamlessly switch between browsing your site and messaging their connections!
              </p>
            </div>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="bg-white border-t border-gray-200 mt-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="text-center text-gray-500 text-sm">
            <p>&copy; 2024 Job Portal. All rights reserved.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}