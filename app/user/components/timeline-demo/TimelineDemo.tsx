import React from 'react';
import EnhancedApplicationStatusTimeline from '../applications/EnhancedApplicationStatusTimeline';

// Demo component to showcase the timeline feature
const TimelineDemo: React.FC = () => {
  // Mock application data for demonstration
  const mockApplications = [
    {
      id: 1,
      status: 'pending',
      appliedDate: '2025-07-20T10:00:00Z',
      jobTitle: 'Senior Frontend Developer',
      companyName: 'TechCorp Inc.'
    },
    {
      id: 2,
      status: 'reviewing',
      appliedDate: '2025-07-19T14:30:00Z',
      jobTitle: 'Full Stack Engineer',
      companyName: 'InnovateTech'
    },
    {
      id: 3,
      status: 'interviewed',
      appliedDate: '2025-07-18T09:15:00Z',
      jobTitle: 'React Developer',
      companyName: 'StartupXYZ'
    },
    {
      id: 4,
      status: 'offered',
      appliedDate: '2025-07-15T11:45:00Z',
      jobTitle: 'UI/UX Developer',
      companyName: 'DesignCorp'
    },
    {
      id: 5,
      status: 'hired',
      appliedDate: '2025-07-10T11:45:00Z',
      jobTitle: 'Frontend Lead',
      companyName: 'TechStartup'
    },
    {
      id: 6,
      status: 'rejected',
      appliedDate: '2025-07-12T16:20:00Z',
      jobTitle: 'Backend Developer',
      companyName: 'ServerTech Ltd.'
    }
  ];

  return (
    <div className="p-6 bg-gray-100 min-h-screen">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-3xl font-bold text-gray-800 mb-2">
          📍 Application Status Timeline Demo
        </h1>
        <p className="text-gray-600 mb-8">
          Demonstrating the enhanced application status timeline feature with different status examples.
        </p>

        <div className="space-y-8">
          {mockApplications.map((app) => (
            <div key={app.id} className="bg-white rounded-lg shadow-sm">
              <div className="p-4 bg-gradient-to-r from-blue-50 to-indigo-50 border-b">
                <h3 className="text-lg font-semibold text-gray-800 mb-1">
                  {app.jobTitle} at {app.companyName}
                </h3>
                <p className="text-sm text-gray-600">
                  Current Status: <span className="font-medium capitalize">{app.status}</span>
                </p>
              </div>
              
              <EnhancedApplicationStatusTimeline
                applicationId={app.id}
                currentStatus={app.status}
                appliedDate={app.appliedDate}
                jobTitle={app.jobTitle}
                companyName={app.companyName}
                className="m-0"
              />
            </div>
          ))}
        </div>

        {/* Feature Highlights */}
        <div className="mt-12 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <div className="bg-white p-6 rounded-lg shadow-sm border-l-4 border-blue-500">
            <h3 className="font-semibold text-gray-800 mb-2">🔄 Real-time Updates</h3>
            <p className="text-sm text-gray-600">
              Status automatically refreshes every 30 seconds to show the latest updates from recruiters.
            </p>
          </div>
          
          <div className="bg-white p-6 rounded-lg shadow-sm border-l-4 border-green-500">
            <h3 className="font-semibold text-gray-800 mb-2">📱 Responsive Design</h3>
            <p className="text-sm text-gray-600">
              Timeline adapts to all screen sizes with horizontal layout for desktop and vertical for mobile.
            </p>
          </div>
          
          <div className="bg-white p-6 rounded-lg shadow-sm border-l-4 border-purple-500">
            <h3 className="font-semibold text-gray-800 mb-2">🎨 Professional UI</h3>
            <p className="text-sm text-gray-600">
              Clean, professional design with intuitive color coding and emoji indicators for quick status recognition.
            </p>
          </div>
        </div>

        {/* Timeline Flow Reference */}
        <div className="mt-12 bg-white p-6 rounded-lg shadow-sm">
          <h3 className="text-xl font-semibold text-gray-800 mb-4">📋 Complete Timeline Flow</h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
            <div className="text-center p-3 bg-green-50 rounded">
              <div className="text-2xl mb-2">✅</div>
              <div className="font-medium">Applied</div>
            </div>
            <div className="text-center p-3 bg-purple-50 rounded">
              <div className="text-2xl mb-2">👁️‍🗨️</div>
              <div className="font-medium">Under Review</div>
            </div>
            <div className="text-center p-3 bg-indigo-50 rounded">
              <div className="text-2xl mb-2">📅</div>
              <div className="font-medium">Interview Scheduled</div>
            </div>
            <div className="text-center p-3 bg-teal-50 rounded">
              <div className="text-2xl mb-2">✅</div>
              <div className="font-medium">Interview Completed</div>
            </div>
            <div className="text-center p-3 bg-red-50 rounded">
              <div className="text-2xl mb-2">❌</div>
              <div className="font-medium">Rejected</div>
            </div>
            <div className="text-center p-3 bg-green-50 rounded">
              <div className="text-2xl mb-2">🎉</div>
              <div className="font-medium">Accepted</div>
            </div>
            <div className="text-center p-3 bg-emerald-50 rounded">
              <div className="text-2xl mb-2">👔</div>
              <div className="font-medium">Hired</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default TimelineDemo;
