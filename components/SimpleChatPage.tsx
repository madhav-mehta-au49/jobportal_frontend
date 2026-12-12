'use client';

import React, { useState, useEffect } from 'react';
import { logger } from '@/app/lib/logger';
import { useRouter } from 'next/navigation';
import { connectionService } from '@/app/services/connectionService';

interface ChatPageProps {
  connectionId: string;
}

export const ChatPage: React.FC<ChatPageProps> = ({ connectionId }) => {
  const [messages, setMessages] = useState<any[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [currentUserId, setCurrentUserId] = useState<number | null>(null);
  const router = useRouter();

  useEffect(() => {
    // Get current user from localStorage
    const userId = localStorage.getItem('userId');
    if (userId) {
      setCurrentUserId(parseInt(userId));
    }
    
    loadMessages();
  }, [connectionId]);

  const loadMessages = async () => {
    try {
      setLoading(true);
      setError(null);
      
      logger.debug('Loading messages for connection:', connectionId);
      
      const response = await connectionService.getMessages(parseInt(connectionId));
      logger.debug('Messages response:', response);
      
      setMessages(response.data || []);
    } catch (error: any) {
      logger.error('Failed to load messages:', error);
      setError(error.response?.data?.message || 'Failed to load messages');
    } finally {
      setLoading(false);
    }
  };

  const sendMessage = async () => {
    if (!newMessage.trim()) return;

    try {
      const message = await connectionService.sendMessage(parseInt(connectionId), newMessage);
      setMessages(prev => [...prev, message]);
      setNewMessage('');
    } catch (error: any) {
      logger.error('Failed to send message:', error);
      setError(error.response?.data?.message || 'Failed to send message');
    }
  };

  if (loading) {
    return (
      <div className="p-6">
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6">
        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded">
          <h3 className="font-bold">Error Loading Chat</h3>
          <p>{error}</p>
          <button 
            onClick={loadMessages}
            className="mt-2 bg-red-600 text-white px-4 py-2 rounded hover:bg-red-700"
          >
            Try Again
          </button>
          <button 
            onClick={() => router.back()}
            className="mt-2 ml-2 bg-gray-600 text-white px-4 py-2 rounded hover:bg-gray-700"
          >
            Go Back
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto p-6">
      <div className="bg-white rounded-lg shadow">
        {/* Header */}
        <div className="border-b p-4">
          <div className="flex items-center justify-between">
            <h1 className="text-xl font-semibold">Chat - Connection #{connectionId}</h1>
            <button 
              onClick={() => router.back()}
              className="bg-gray-600 text-white px-4 py-2 rounded hover:bg-gray-700"
            >
              Back
            </button>
          </div>
        </div>

        {/* Messages */}
        <div className="h-96 overflow-y-auto p-4 bg-gray-50">
          {messages.length === 0 ? (
            <div className="text-center text-gray-500 mt-8">
              <p>No messages yet. Start the conversation!</p>
            </div>
          ) : (
            <div className="space-y-4">
              {messages.map((message, index) => (
                <div 
                  key={message.id || index}
                  className={`flex ${message.sender_id === currentUserId ? 'justify-end' : 'justify-start'}`}
                >
                  <div 
                    className={`max-w-xs lg:max-w-md px-4 py-2 rounded-lg ${
                      message.sender_id === currentUserId 
                        ? 'bg-blue-600 text-white' 
                        : 'bg-white border'
                    }`}
                  >
                    <p>{message.message}</p>
                    <div className={`text-xs mt-1 ${
                      message.sender_id === currentUserId ? 'text-blue-100' : 'text-gray-500'
                    }`}>
                      {message.created_at ? new Date(message.created_at).toLocaleTimeString() : 'Now'}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Message Input */}
        <div className="border-t p-4">
          <div className="flex space-x-2">
            <input
              type="text"
              value={newMessage}
              onChange={(e) => setNewMessage(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && sendMessage()}
              placeholder="Type your message..."
              className="flex-1 border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <button
              onClick={sendMessage}
              disabled={!newMessage.trim()}
              className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 disabled:bg-gray-400"
            >
              Send
            </button>
          </div>
        </div>

        {/* Debug Info */}
        <div className="border-t p-4 bg-gray-50 text-sm text-gray-600">
          <h4 className="font-semibold mb-2">Debug Info:</h4>
          <p>Connection ID: {connectionId}</p>
          <p>Current User ID: {currentUserId}</p>
          <p>Messages Count: {messages.length}</p>
        </div>
      </div>
    </div>
  );
};
