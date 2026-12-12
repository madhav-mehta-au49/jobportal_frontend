'use client';

import React, { useEffect, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import { Badge } from '../../components/ui/badge';
import { 
  MessageCircle, 
  Users, 
  Zap, 
  CheckCircle2, 
  Star, 
  User,
  Building2,
  BrainCircuit
} from 'lucide-react';
import GlobalFloatingChat from '../../components/GlobalFloatingChat';

const FloatingChatDemoPage = () => {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [userRole, setUserRole] = useState<string>('');

  useEffect(() => {
    // Check authentication status
    const userId = localStorage.getItem('userId');
    const role = localStorage.getItem('userRole');
    const authStatus = localStorage.getItem('isAuthenticated') === 'true';
    
    setIsAuthenticated(authStatus && !!userId && !!role);
    setUserRole(role || '');
  }, []);

  const features = [
    {
      icon: <MessageCircle className="w-6 h-6 text-blue-600" />,
      title: 'LinkedIn-Style Interface',
      description: 'Exact replica of LinkedIn\'s messaging design with modern UI/UX'
    },
    {
      icon: <Users className="w-6 h-6 text-green-600" />,
      title: 'Multiple Chat Windows',
      description: 'Chat with multiple contacts simultaneously, just like LinkedIn'
    },
    {
      icon: <Zap className="w-6 h-6 text-yellow-600" />,
      title: 'Real-time Messaging',
      description: 'Instant messaging with live connection status indicators'
    },
    {
      icon: <CheckCircle2 className="w-6 h-6 text-purple-600" />,
      title: 'Responsive Design',
      description: 'Works perfectly on all devices - desktop, tablet, and mobile'
    },
    {
      icon: <Star className="w-6 h-6 text-orange-600" />,
      title: 'Smart Notifications',
      description: 'Unread message badges and notification system'
    },
    {
      icon: <BrainCircuit className="w-6 h-6 text-indigo-600" />,
      title: 'Independent System',
      description: 'Works independently without affecting existing messaging tabs'
    }
  ];

  return (
    <GlobalFloatingChat>
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-green-50">
        {/* Header */}
        <div className="bg-white border-b border-gray-200 shadow-sm">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex items-center justify-between h-16">
              <div className="flex items-center space-x-4">
                <div className="flex items-center space-x-2">
                  <MessageCircle className="w-8 h-8 text-blue-600" />
                  <h1 className="text-xl font-bold text-gray-900">Floating LinkedIn Chat Demo</h1>
                </div>
                <Badge variant="secondary" className="bg-green-100 text-green-800">
                  Live Demo
                </Badge>
              </div>
              
              <div className="flex items-center space-x-3">
                {isAuthenticated ? (
                  <div className="flex items-center space-x-2">
                    <div className="flex items-center space-x-1">
                      {userRole === 'candidate' ? (
                        <User className="w-4 h-4 text-blue-600" />
                      ) : (
                        <Building2 className="w-4 h-4 text-green-600" />
                      )}
                      <span className="text-sm font-medium text-gray-700 capitalize">
                        {userRole}
                      </span>
                    </div>
                    <Badge className="bg-green-100 text-green-800">
                      ✅ Authenticated
                    </Badge>
                  </div>
                ) : (
                  <Badge variant="destructive">
                    ❌ Not Authenticated
                  </Badge>
                )}
              </div>
            </div>
          </div>
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          {/* Hero Section */}
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold text-gray-900 mb-6">
              LinkedIn-Style Floating Chat System
            </h2>
            <p className="text-xl text-gray-600 mb-8 max-w-3xl mx-auto">
              Experience our professional messaging system with LinkedIn's exact interface design. 
              Click the floating chat button in the bottom-right corner to start messaging!
            </p>
            
            {!isAuthenticated && (
              <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-6 max-w-2xl mx-auto">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 bg-yellow-100 rounded-full flex items-center justify-center">
                    <MessageCircle className="w-5 h-5 text-yellow-600" />
                  </div>
                  <div className="text-left">
                    <h3 className="text-lg font-semibold text-yellow-800">
                      Login Required
                    </h3>
                    <p className="text-sm text-yellow-700">
                      Please log in as a candidate or employer to test the floating chat functionality.
                    </p>
                  </div>
                </div>
              </div>
            )}

            {isAuthenticated && (
              <div className="bg-green-50 border border-green-200 rounded-xl p-6 max-w-2xl mx-auto">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 bg-green-100 rounded-full flex items-center justify-center">
                    <CheckCircle2 className="w-5 h-5 text-green-600" />
                  </div>
                  <div className="text-left">
                    <h3 className="text-lg font-semibold text-green-800">
                      🎉 Chat System Active!
                    </h3>
                    <p className="text-sm text-green-700">
                      Look for the floating chat button in the bottom-right corner. Click it to start messaging!
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Features Grid */}
          <div className="mb-16">
            <h3 className="text-2xl font-bold text-gray-900 mb-8 text-center">
              Key Features
            </h3>
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {features.map((feature, index) => (
                <Card key={index} className="hover:shadow-lg transition-all duration-300 border-gray-100">
                  <CardHeader>
                    <div className="flex items-center space-x-3">
                      <div className="p-2 bg-gray-50 rounded-lg">
                        {feature.icon}
                      </div>
                      <CardTitle className="text-lg">{feature.title}</CardTitle>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <CardDescription className="text-gray-600">
                      {feature.description}
                    </CardDescription>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>

          {/* Demo Instructions */}
          <Card className="bg-gradient-to-r from-blue-50 to-indigo-50 border-blue-200">
            <CardHeader>
              <CardTitle className="text-2xl text-blue-900 flex items-center space-x-2">
                <MessageCircle className="w-6 h-6" />
                <span>How to Test the Floating Chat</span>
              </CardTitle>
              <CardDescription className="text-blue-700 text-lg">
                Follow these steps to experience the LinkedIn-style messaging system:
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid md:grid-cols-2 gap-6">
                <div className="space-y-4">
                  <div className="flex items-start space-x-3">
                    <div className="w-8 h-8 bg-blue-600 text-white rounded-full flex items-center justify-center text-sm font-bold">
                      1
                    </div>
                    <div>
                      <h4 className="font-semibold text-blue-900">Look for the Chat Button</h4>
                      <p className="text-sm text-blue-700">
                        Find the floating blue message button in the bottom-right corner of your screen.
                      </p>
                    </div>
                  </div>
                  
                  <div className="flex items-start space-x-3">
                    <div className="w-8 h-8 bg-blue-600 text-white rounded-full flex items-center justify-center text-sm font-bold">
                      2
                    </div>
                    <div>
                      <h4 className="font-semibold text-blue-900">Open the Chat Panel</h4>
                      <p className="text-sm text-blue-700">
                        Click the button to open the LinkedIn-style messaging interface with tabs and search.
                      </p>
                    </div>
                  </div>
                  
                  <div className="flex items-start space-x-3">
                    <div className="w-8 h-8 bg-blue-600 text-white rounded-full flex items-center justify-center text-sm font-bold">
                      3
                    </div>
                    <div>
                      <h4 className="font-semibold text-blue-900">Select Conversations</h4>
                      <p className="text-sm text-blue-700">
                        Browse your connections and click on any contact to open a floating chat window.
                      </p>
                    </div>
                  </div>
                </div>
                
                <div className="space-y-4">
                  <div className="flex items-start space-x-3">
                    <div className="w-8 h-8 bg-green-600 text-white rounded-full flex items-center justify-center text-sm font-bold">
                      4
                    </div>
                    <div>
                      <h4 className="font-semibold text-green-800">Multiple Chats</h4>
                      <p className="text-sm text-green-700">
                        Open multiple chat windows simultaneously, each person gets their own floating window.
                      </p>
                    </div>
                  </div>
                  
                  <div className="flex items-start space-x-3">
                    <div className="w-8 h-8 bg-green-600 text-white rounded-full flex items-center justify-center text-sm font-bold">
                      5
                    </div>
                    <div>
                      <h4 className="font-semibold text-green-800">Minimize & Manage</h4>
                      <p className="text-sm text-green-700">
                        Minimize chat windows to tabs or close them entirely. Everything works like LinkedIn!
                      </p>
                    </div>
                  </div>
                  
                  <div className="flex items-start space-x-3">
                    <div className="w-8 h-8 bg-purple-600 text-white rounded-full flex items-center justify-center text-sm font-bold">
                      6
                    </div>
                    <div>
                      <h4 className="font-semibold text-purple-800">Send Messages</h4>
                      <p className="text-sm text-purple-700">
                        Type and send messages in real-time. Includes emoji, GIF support, and message timestamps.
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {isAuthenticated && (
                <div className="mt-8 p-4 bg-white rounded-lg border border-blue-200">
                  <div className="flex items-center space-x-2 mb-2">
                    <CheckCircle2 className="w-5 h-5 text-green-600" />
                    <span className="font-semibold text-green-800">You're Ready to Test!</span>
                  </div>
                  <p className="text-sm text-gray-600">
                    Your account is authenticated and connected. The floating chat button should be visible in the bottom-right corner.
                    Click it to start using the LinkedIn-style messaging system!
                  </p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Technical Details */}
          <div className="mt-16">
            <h3 className="text-2xl font-bold text-gray-900 mb-8 text-center">
              Technical Implementation
            </h3>
            <div className="grid md:grid-cols-3 gap-6">
              <Card className="border-gray-200">
                <CardHeader>
                  <CardTitle className="text-lg flex items-center space-x-2">
                    <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center">
                      <BrainCircuit className="w-4 h-4 text-blue-600" />
                    </div>
                    <span>Independent System</span>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <ul className="text-sm text-gray-600 space-y-2">
                    <li>• Separate from existing messaging tabs</li>
                    <li>• No interference with current functionality</li>
                    <li>• Modular component architecture</li>
                    <li>• Easy to integrate anywhere</li>
                  </ul>
                </CardContent>
              </Card>

              <Card className="border-gray-200">
                <CardHeader>
                  <CardTitle className="text-lg flex items-center space-x-2">
                    <div className="w-8 h-8 bg-green-100 rounded-lg flex items-center justify-center">
                      <Zap className="w-4 h-4 text-green-600" />
                    </div>
                    <span>Modern Stack</span>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <ul className="text-sm text-gray-600 space-y-2">
                    <li>• Next.js 14 with TypeScript</li>
                    <li>• Tailwind CSS for styling</li>
                    <li>• Real-time API integration</li>
                    <li>• Responsive design patterns</li>
                  </ul>
                </CardContent>
              </Card>

              <Card className="border-gray-200">
                <CardHeader>
                  <CardTitle className="text-lg flex items-center space-x-2">
                    <div className="w-8 h-8 bg-purple-100 rounded-lg flex items-center justify-center">
                      <Star className="w-4 h-4 text-purple-600" />
                    </div>
                    <span>LinkedIn UI</span>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <ul className="text-sm text-gray-600 space-y-2">
                    <li>• Exact LinkedIn design replica</li>
                    <li>• Smooth animations & transitions</li>
                    <li>• Professional color scheme</li>
                    <li>• Consistent spacing & typography</li>
                  </ul>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </div>
    </GlobalFloatingChat>
  );
};

export default FloatingChatDemoPage;
