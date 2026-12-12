'use client';

import React, { useRef, useEffect } from 'react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { MoreHorizontal, Phone, Video, Star, User, ArrowLeft, Minimize2, X, MessageCircle } from 'lucide-react';
import { ChatMessage } from '../../app/services/connectionService';
import OnlineStatusIndicator from '@/components/OnlineStatusIndicator';
import { TypingBubble } from '@/components/TypingIndicator';
import { useSingleUserStatus } from '@/hooks/useUserStatus';
import useTypingIndicator from '@/hooks/useTypingIndicator';

export interface ChatContact {
  id: number;
  name: string;
  profileImage?: string;
  isOnline: boolean;
  designation?: string;
  company?: string;
  role: 'candidate' | 'employer';
}

export interface ChatWindowProps {
  contact: ChatContact | null;
  messages: ChatMessage[];
  currentUserRole: string;
  currentUserId?: number;
  connectionId?: number;
  onClose?: () => void;
  onMinimize?: () => void;
  isMobile?: boolean;
  renderMessageInput?: () => React.ReactNode;
}

const ChatWindow: React.FC<ChatWindowProps> = ({
  contact,
  messages,
  currentUserRole,
  currentUserId,
  connectionId,
  onClose,
  onMinimize,
  isMobile = false,
  renderMessageInput
}) => {
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Get user status and typing indicator
  const { isOnline, lastSeen } = useSingleUserStatus(contact?.id || 0);
  const { otherUserTyping } = useTypingIndicator(connectionId || 0);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const getUserInitials = (name: string): string => {
    return name.split(' ').map((n: string) => n[0]).join('').toUpperCase().slice(0, 2);
  };

  const formatMessageTime = (timestamp: string): string => {
    const date = new Date(timestamp);
    const now = new Date();
    const diffInMinutes = (now.getTime() - date.getTime()) / (1000 * 60);

    if (diffInMinutes < 1) return 'now';
    if (diffInMinutes < 60) return `${Math.floor(diffInMinutes)}m`;
    if (diffInMinutes < 1440) return `${Math.floor(diffInMinutes / 60)}h`;
    if (diffInMinutes < 10080) return `${Math.floor(diffInMinutes / 1440)}d`;
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  };

  // Helper function to check if message is a profile link
  const isProfileLinkMessage = (message: string): boolean => {
    return (message.includes('**Profile Link**') || message.includes('Profile Link')) && 
           (message.includes('/user/candidate/') || message.includes('View My Complete Profile:'));
  };

  // Helper function to extract profile URL from message
  const extractProfileUrl = (message: string): string | null => {
    const patterns = [
      /https?:\/\/[^\s]+\/user\/candidate\/[^\s\n]+/,
      /📋\s*\*\*View My Complete Profile:\*\*\s*(https?:\/\/[^\s\n]+)/,
      /View My Complete Profile:\s*(https?:\/\/[^\s\n]+)/
    ];
    
    for (const pattern of patterns) {
      const match = message.match(pattern);
      if (match) {
        return match[1] || match[0];
      }
    }
    return null;
  };

  // Helper function to extract candidate name from profile message
  const extractCandidateName = (message: string): string => {
    const namePattern = /\*\*([^*]+)\s+Profile Link\*\*/;
    const match = message.match(namePattern);
    if (match && match[1]) {
      return match[1];
    }
    return 'Candidate';
  };

  if (!contact) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center bg-gray-50 text-center">
        <div className="w-20 h-20 bg-gray-200 rounded-full flex items-center justify-center mb-4">
          <MessageCircle className="w-10 h-10 text-gray-400" />
        </div>
        <h3 className="text-lg font-medium text-gray-600 mb-2">No conversation selected</h3>
        <p className="text-gray-400 text-sm max-w-xs">
          Choose a conversation from the sidebar to start messaging
        </p>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col bg-white">
      {/* Chat Header */}
      <div className="flex items-center justify-between p-4 border-b border-gray-200 bg-white shadow-sm">
        <div className="flex items-center space-x-3">
          {isMobile && (
            <Button
              onClick={onClose}
              variant="ghost"
              size="sm"
              className="p-2 h-auto hover:bg-gray-100 rounded-full mr-2"
            >
              <ArrowLeft className="w-5 h-5 text-gray-500" />
            </Button>
          )}
          
          <div className="relative">
            <Avatar className="w-10 h-10 border-2 border-white shadow-sm">
              <AvatarImage src={contact.profileImage || ""} />
              <AvatarFallback className="bg-gradient-to-br from-blue-500 to-blue-600 text-white font-semibold">
                {getUserInitials(contact.name)}
              </AvatarFallback>
            </Avatar>
            <div className="absolute -bottom-0.5 -right-0.5">
              <OnlineStatusIndicator isOnline={isOnline} size="sm" />
            </div>
          </div>
          
          <div className="flex-1 min-w-0">
            <h2 className="font-semibold text-gray-900 truncate">{contact.name}</h2>
            <div className="flex items-center space-x-2 text-sm">
              <span className="text-gray-600 truncate">
                {contact.designation && contact.company 
                  ? `${contact.designation} at ${contact.company}`
                  : contact.role === 'employer' 
                    ? 'Employer • Hiring Manager'
                    : 'Job Seeker • Professional'
                }
              </span>
            </div>
            <div className="flex items-center space-x-1 mt-0.5">
              <OnlineStatusIndicator 
                isOnline={isOnline}
                lastSeen={lastSeen || undefined}
                showText={true}
                size="sm"
              />
            </div>
          </div>
        </div>
        
        <div className="flex items-center space-x-1">
          <Button variant="ghost" size="sm" className="p-2 h-auto hover:bg-gray-100 rounded-full">
            <Phone className="w-4 h-4 text-gray-500" />
          </Button>
          <Button variant="ghost" size="sm" className="p-2 h-auto hover:bg-gray-100 rounded-full">
            <Video className="w-4 h-4 text-gray-500" />
          </Button>
          <Button variant="ghost" size="sm" className="p-2 h-auto hover:bg-gray-100 rounded-full">
            <Star className="w-4 h-4 text-gray-500" />
          </Button>
          <Button variant="ghost" size="sm" className="p-2 h-auto hover:bg-gray-100 rounded-full">
            <MoreHorizontal className="w-4 h-4 text-gray-500" />
          </Button>
          
          {!isMobile && (
            <>
              {onMinimize && (
                <Button
                  onClick={onMinimize}
                  variant="ghost"
                  size="sm"
                  className="p-2 h-auto hover:bg-gray-100 rounded-full"
                >
                  <Minimize2 className="w-4 h-4 text-gray-500" />
                </Button>
              )}
              
              {onClose && (
                <Button
                  onClick={onClose}
                  variant="ghost"
                  size="sm"
                  className="p-2 h-auto hover:bg-gray-100 rounded-full"
                >
                  <X className="w-4 h-4 text-gray-500" />
                </Button>
              )}
            </>
          )}
        </div>
      </div>

      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-gray-50">
        {messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-gray-500">
            <Avatar className="w-20 h-20 mb-4 border-4 border-white shadow-lg">
              <AvatarImage src={contact.profileImage || ""} />
              <AvatarFallback className="bg-gradient-to-br from-blue-500 to-blue-600 text-white font-semibold text-xl">
                {getUserInitials(contact.name)}
              </AvatarFallback>
            </Avatar>
            <h3 className="text-xl font-semibold mb-2 text-gray-700">{contact.name}</h3>
            <p className="text-center mb-4 max-w-md text-sm sm:text-base text-gray-500">
              You're connected with {contact.name}! Start a conversation to begin your professional discussion.
            </p>
          </div>
        ) : (
          messages.map((message) => {
            const isOwn = message.sender_id === currentUserId;
            const isProfileLink = isProfileLinkMessage(message.message);
            const showViewProfileButton = isProfileLink && !isOwn && currentUserRole === 'employer';
            
            return (
              <div
                key={message.id}
                className={`flex ${isOwn ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-xs sm:max-w-md px-4 py-3 rounded-2xl shadow-sm ${
                    isOwn
                      ? 'bg-blue-600 text-white rounded-br-md'
                      : 'bg-white text-gray-900 rounded-bl-md border border-gray-200'
                  }`}
                >
                  {isProfileLink && !isOwn ? (
                    // Special rendering for received profile link messages
                    <div>
                      <div className="flex items-center mb-2">
                        <User className="w-4 h-4 text-blue-500 mr-2" />
                        <span className="font-semibold text-blue-600 text-sm">
                          {extractCandidateName(message.message)} shared their profile
                        </span>
                      </div>
                      <p className="text-sm text-gray-600 mb-3">
                        "Hi! I'd like to share my professional profile with you. This includes my work experience, skills, education, and contact information."
                      </p>
                      {showViewProfileButton && (
                        <Button
                          onClick={() => {
                            const profileUrl = extractProfileUrl(message.message);
                            if (profileUrl) {
                              window.open(profileUrl, '_blank');
                            }
                          }}
                          size="sm"
                          className="bg-green-600 hover:bg-green-700 text-white rounded-full px-4 py-2 text-xs font-medium transition-all duration-200 shadow-md hover:shadow-lg"
                        >
                          <User className="w-3 h-3 mr-1" />
                          View Profile
                        </Button>
                      )}
                    </div>
                  ) : isProfileLink && isOwn ? (
                    // Special rendering for sent profile link messages
                    <div>
                      <div className="flex items-center mb-2">
                        <User className="w-4 h-4 text-green-400 mr-2" />
                        <span className="font-semibold text-green-200 text-sm">
                          Profile link sent successfully
                        </span>
                      </div>
                      <p className="text-sm text-blue-100">
                        Your professional profile has been shared with this employer.
                      </p>
                    </div>
                  ) : (
                    // Regular message rendering
                    <p className="text-sm leading-relaxed">{message.message}</p>
                  )}
                  
                  <p className={`text-xs mt-2 font-medium ${
                    isOwn ? 'text-blue-100' : 'text-gray-500'
                  }`}>
                    {formatMessageTime(message.created_at)}
                  </p>
                </div>
              </div>
            );
          })
        )}

        {/* Typing Indicator */}
        <TypingBubble isTyping={otherUserTyping} />
        
        <div ref={messagesEndRef} />
      </div>

      {/* Message Input Area */}
      {renderMessageInput ? (
        <div className="border-t border-gray-200 bg-white">
          {renderMessageInput()}
        </div>
      ) : (
        <div className="p-4 border-t border-gray-200 bg-white">
          <div className="text-center text-gray-500 text-sm">
            Message input component not provided
          </div>
        </div>
      )}
    </div>
  );
};

export default ChatWindow;