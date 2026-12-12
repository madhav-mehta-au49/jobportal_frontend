'use client';

import React, { useState } from 'react';
import { notificationTriggers } from '../hooks/useNotificationIntegration';

const NotificationDebugPanel: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [testResults, setTestResults] = useState<string[]>([]);

  // Only show in development
  if (process.env.NODE_ENV !== 'development') {
    return null;
  }

  const addTestResult = (message: string) => {
    setTestResults(prev => [...prev, `${new Date().toLocaleTimeString()}: ${message}`]);
  };

  const testConnectionAccepted = async () => {
    const currentUserId = parseInt(localStorage.getItem('userId') || '1');
    addTestResult('Testing connection accepted notification...');
    
    try {
      // Test the trigger
      notificationTriggers.connectionAccepted(
        currentUserId,
        'Debug Company Ltd.',
        999
      );
      addTestResult('✅ Connection accepted trigger called');
    } catch (error) {
      addTestResult(`❌ Connection accepted test failed: ${error}`);
    }
  };

  const testConnectionAcceptedAPI = async () => {
    addTestResult('Testing connection accepted via direct API...');
    
    try {
      const currentUserId = parseInt(localStorage.getItem('userId') || '1');
      
      const response = await fetch('/api/candidate-notifications', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        credentials: 'include', // Include httpOnly cookies
        body: JSON.stringify({
          type: 'connection_accepted',
          title: 'Connection Request Accepted',
          message: 'Debug Company Ltd. accepted your connection request',
          target_user_id: currentUserId,
          action_url: '/user/connections',
          connection_id: 999
        })
      });
      
      if (response.ok) {
        const result = await response.json();
        addTestResult(`✅ Connection accepted API success: ${JSON.stringify(result)}`);
      } else {
        const errorText = await response.text();
        addTestResult(`❌ Connection accepted API failed: ${response.status} ${errorText}`);
        
        // Try fallback endpoint
        const fallbackResponse = await fetch('/api/notifications', {
          method: 'POST',
          credentials: 'include', // Send httpOnly cookies for auth
          headers: {
            'Accept': 'application/json',
          },
          body: JSON.stringify({
            type: 'connection_accepted',
            title: 'Connection Request Accepted',
            message: 'Debug Company Ltd. accepted your connection request',
            target_user_id: currentUserId,
            action_url: '/user/connections'
          })
        });
        
        if (fallbackResponse.ok) {
          const fallbackResult = await fallbackResponse.json();
          addTestResult(`✅ Fallback API success: ${JSON.stringify(fallbackResult)}`);
        } else {
          const fallbackErrorText = await fallbackResponse.text();
          addTestResult(`❌ Fallback API failed: ${fallbackResponse.status} ${fallbackErrorText}`);
        }
      }
    } catch (error) {
      addTestResult(`❌ Network error: ${error}`);
    }
  };

  const testInterviewScheduled = async () => {
    const currentUserId = parseInt(localStorage.getItem('userId') || '1');
    addTestResult('Testing interview scheduled notification with rich details...');
    
    try {
      // Test the trigger with rich interview data
      notificationTriggers.interviewScheduled(
        currentUserId,
        'Senior Software Engineer',
        'TechCorp Solutions',
        'Sep 10, 2024',
        '2:00 PM',
        888,
        777
      );
      addTestResult('✅ Interview scheduled trigger called');
    } catch (error) {
      addTestResult(`❌ Interview scheduled test failed: ${error}`);
    }
  };

  const testRichInterviewAPI = async () => {
    addTestResult('Testing rich interview notification via direct API...');
    
    try {
      const currentUserId = parseInt(localStorage.getItem('userId') || '1');
      
      const response = await fetch('/api/candidate-notifications', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        credentials: 'include', // Include httpOnly cookies
        body: JSON.stringify({
          type: 'interview_scheduled',
          title: 'Interview Scheduled',
          message: 'TechCorp Solutions scheduled your Technical Interview for Senior Software Engineer on Sep 10, 2024 at 2:00 PM (Zoom)',
          target_user_id: currentUserId,
          action_url: '/user/interviews/888',
          data: {
            interview_type: 'technical',
            scheduled_date: 'Sep 10, 2024',
            scheduled_time: '2:00 PM',
            duration_minutes: 60,
            location: null,
            meeting_link: 'https://zoom.us/j/123456789',
            company_name: 'TechCorp Solutions',
            job_title: 'Senior Software Engineer',
            interview_id: 888
          }
        })
      });
      
      if (response.ok) {
        const result = await response.json();
        addTestResult(`✅ Rich interview notification created: ${JSON.stringify(result)}`);
      } else {
        const errorText = await response.text();
        addTestResult(`❌ Rich interview API failed: ${response.status} ${errorText}`);
        
        // Try fallback endpoint
        const fallbackResponse = await fetch('/api/notifications', {
          method: 'POST',
          credentials: 'include', // Send httpOnly cookies for auth
          headers: {
            'Accept': 'application/json',
          },
          body: JSON.stringify({
            type: 'interview_scheduled',
            title: 'Interview Scheduled',
            message: 'TechCorp Solutions scheduled your Technical Interview for Senior Software Engineer on Sep 10, 2024 at 2:00 PM (Zoom)',
            target_user_id: currentUserId,
            action_url: '/user/interviews/888'
          })
        });
        
        if (fallbackResponse.ok) {
          const fallbackResult = await fallbackResponse.json();
          addTestResult(`✅ Fallback API success: ${JSON.stringify(fallbackResult)}`);
        } else {
          const fallbackErrorText = await fallbackResponse.text();
          addTestResult(`❌ Fallback API failed: ${fallbackResponse.status} ${fallbackErrorText}`);
        }
      }
    } catch (error) {
      addTestResult(`❌ Network error: ${error}`);
    }
  };

  const testDirectAPI = async () => {
    addTestResult('Testing direct API call...');
    
    try {
      const currentUserId = parseInt(localStorage.getItem('userId') || '1');
      
      const response = await fetch('/api/candidate-notifications', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        credentials: 'include', // Include httpOnly cookies
        body: JSON.stringify({
          type: 'connection_accepted',
          title: 'Debug Notification',
          message: 'This is a test notification from debug panel',
          target_user_id: currentUserId,
          action_url: '/user/connections'
        })
      });
      
      if (response.ok) {
        const result = await response.json();
        addTestResult(`✅ Direct API success: ${JSON.stringify(result)}`);
      } else {
        const errorText = await response.text();
        addTestResult(`❌ Direct API failed: ${response.status} ${errorText}`);
        
        // Try fallback endpoint
        const fallbackResponse = await fetch('/api/notifications', {
          method: 'POST',
          credentials: 'include', // Send httpOnly cookies for auth
          headers: {
            'Accept': 'application/json',
          },
          body: JSON.stringify({
            type: 'connection_accepted',
            title: 'Debug Notification (Fallback)',
            message: 'This is a test notification from debug panel (fallback endpoint)',
            target_user_id: currentUserId,
            action_url: '/user/connections'
          })
        });
        
        if (fallbackResponse.ok) {
          const fallbackResult = await fallbackResponse.json();
          addTestResult(`✅ Fallback API success: ${JSON.stringify(fallbackResult)}`);
        } else {
          const fallbackErrorText = await fallbackResponse.text();
          addTestResult(`❌ Fallback API failed: ${fallbackResponse.status} ${fallbackErrorText}`);
        }
      }
    } catch (error) {
      addTestResult(`❌ Network error: ${error}`);
    }
  };

  const clearResults = () => {
    setTestResults([]);
  };

  if (!isOpen) {
    return (
      <div className="fixed bottom-4 right-4 z-50">
        <button
          onClick={() => setIsOpen(true)}
          className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg shadow-lg text-sm font-medium"
        >
          🔔 Debug Notifications
        </button>
      </div>
    );
  }

  return (
    <div className="fixed bottom-4 right-4 w-96 bg-white border border-gray-300 rounded-lg shadow-xl z-50 max-h-96 overflow-hidden">
      <div className="bg-blue-600 text-white px-4 py-2 flex justify-between items-center">
        <span className="font-medium">Notification Debug Panel</span>
        <button
          onClick={() => setIsOpen(false)}
          className="text-white hover:text-gray-200"
        >
          ✕
        </button>
      </div>
      
      <div className="p-4">
        <div className="space-y-2 mb-4">
          <button
            onClick={testConnectionAccepted}
            className="w-full bg-green-600 hover:bg-green-700 text-white px-3 py-2 rounded text-sm"
          >
            Test Connection Accepted Trigger
          </button>
          
          <button
            onClick={testConnectionAcceptedAPI}
            className="w-full bg-emerald-600 hover:bg-emerald-700 text-white px-3 py-2 rounded text-sm"
          >
            Test Connection Accepted API
          </button>
          
          <button
            onClick={testInterviewScheduled}
            className="w-full bg-purple-600 hover:bg-purple-700 text-white px-3 py-2 rounded text-sm"
          >
            Test Rich Interview Notification
          </button>
          
          <button
            onClick={testRichInterviewAPI}
            className="w-full bg-indigo-600 hover:bg-indigo-700 text-white px-3 py-2 rounded text-sm"
          >
            Test Rich Interview API
          </button>
          
          <button
            onClick={testDirectAPI}
            className="w-full bg-orange-600 hover:bg-orange-700 text-white px-3 py-2 rounded text-sm"
          >
            Test Direct API Call
          </button>
          
          <button
            onClick={clearResults}
            className="w-full bg-gray-600 hover:bg-gray-700 text-white px-3 py-2 rounded text-sm"
          >
            Clear Results
          </button>
        </div>
        
        <div className="bg-gray-50 rounded p-2 max-h-40 overflow-y-auto">
          <div className="text-xs text-gray-600 mb-1">Test Results:</div>
          {testResults.length === 0 ? (
            <div className="text-xs text-gray-400">No tests run yet</div>
          ) : (
            testResults.map((result, index) => (
              <div key={index} className="text-xs mb-1 font-mono">
                {result}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

export default NotificationDebugPanel;
