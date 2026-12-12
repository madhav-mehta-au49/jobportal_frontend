'use client';

import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Send, Smile, Paperclip, Image, User } from 'lucide-react';
import useTypingIndicator from '@/hooks/useTypingIndicator';

interface MessageInputProps {
  value?: string;
  onChange?: (value: string) => void;
  onSend?: (message: string) => void;
  onSendMessage?: (message: string) => void;
  onSendProfile?: () => void;
  onSendResume?: () => void;
  onUserActivity?: () => void;
  currentUserRole: string;
  recipientRole?: string;
  connectionId?: number;
  disabled?: boolean;
  sending?: boolean;
  isMobile?: boolean;
  placeholder?: string;
}

const MessageInput: React.FC<MessageInputProps> = ({
  value = '',
  onChange,
  onSend,
  onSendMessage,
  onSendProfile,
  onUserActivity,
  currentUserRole,
  recipientRole,
  connectionId,
  sending = false,
  disabled = false,
  isMobile = false,
  placeholder
}) => {
  const [message, setMessage] = useState(value);
  
  // Use typing indicator hook
  const { startTyping, stopTyping } = useTypingIndicator(connectionId || 0);

  // Update local state when value prop changes
  useEffect(() => {
    setMessage(value);
  }, [value]);

  const handleChange = (newValue: string) => {
    setMessage(newValue);
    if (onChange) onChange(newValue);
    
    // Track user activity
    if (onUserActivity) onUserActivity();
    
    // Start typing indicator when user types
    if (newValue.trim() && connectionId) {
      startTyping();
    } else if (connectionId) {
      stopTyping();
    }
  };

  const handleSend = () => {
    if (!message.trim() || sending || disabled) return;
    
    // Track user activity
    if (onUserActivity) onUserActivity();
    
    // Stop typing indicator
    if (connectionId) {
      stopTyping();
    }
    
    // Call the appropriate send function
    if (onSendMessage) {
      onSendMessage(message);
    } else if (onSend) {
      onSend(message);
    }
    
    setMessage('');
    if (onChange) onChange('');
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const getPlaceholder = () => {
    if (placeholder) return placeholder;
    
    if (currentUserRole === 'candidate') {
      return isMobile 
        ? "Write a message..." 
        : "Write a message… (Send Resume button available)";
    }
    return "Type a message...";
  };

  return (
    <div className={`sticky bottom-0 bg-white border-t border-gray-200 ${isMobile ? 'p-3 shadow-lg' : 'p-4 sm:p-6'} z-10`}>
      <div className={`flex items-center ${isMobile ? 'space-x-2' : 'space-x-3 sm:space-x-4'}`}>
        {/* Send Resume Button for Candidates ONLY */}
        {currentUserRole === 'candidate' && onSendProfile && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onSendProfile}
            className={`${
              isMobile 
                ? 'px-2 py-1.5 text-xs' 
                : 'px-3 py-2 text-xs sm:text-sm'
            } h-auto rounded-full border-green-200 hover:border-green-300 hover:bg-green-50 bg-green-50 font-medium flex-shrink-0 whitespace-nowrap`}
            disabled={sending}
            title="Send Resume"
          >
            <User className={`${isMobile ? 'w-3 h-3' : 'w-3 h-3 sm:w-4 sm:h-4'} text-green-600 mr-1`} />
            <span className={isMobile ? 'text-xs' : 'hidden sm:inline'}>Send Resume</span>
            <span className={isMobile ? 'hidden' : 'sm:hidden'}>Resume</span>
          </Button>
        )}
        
        {/* Message Input Container */}
        <div className="flex-1 relative">
          <div className="flex items-center bg-gray-50 rounded-full border border-gray-200 focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-500 focus-within:ring-opacity-20">
            {/* Emoji Button */}
            <Button
              variant="ghost"
              size="sm"
              className={`${isMobile ? 'p-2' : 'p-2 sm:p-3'} h-auto hover:bg-gray-100 rounded-full ml-2`}
              title="Add emoji"
            >
              <Smile className={`${isMobile ? 'w-4 h-4' : 'w-4 h-4 sm:w-5 sm:h-5'} text-gray-500`} />
            </Button>
            
            {/* Text Input */}
            <Input
              type="text"
              value={message}
              onChange={(e) => handleChange(e.target.value)}
              placeholder={getPlaceholder()}
              className={`flex-1 border-0 bg-transparent focus:ring-0 focus:border-0 ${
                isMobile ? 'text-sm h-8' : 'text-sm sm:text-base h-8 sm:h-10'
              } px-2`}
              onKeyPress={handleKeyPress}
              disabled={sending || disabled}
            />
            
            {/* Attachment Buttons */}
            <div className="flex items-center space-x-1 mr-2">
              <Button
                variant="ghost"
                size="sm"
                className={`${isMobile ? 'p-1.5' : 'p-2'} h-auto hover:bg-gray-100 rounded-full`}
                title="Attach file"
              >
                <Paperclip className={`${isMobile ? 'w-3 h-3' : 'w-4 h-4'} text-gray-500`} />
              </Button>
              
              <Button
                variant="ghost"
                size="sm"
                className={`${isMobile ? 'p-1.5' : 'p-2'} h-auto hover:bg-gray-100 rounded-full`}
                title="Add image"
              >
                <Image className={`${isMobile ? 'w-3 h-3' : 'w-4 h-4'} text-gray-500`} />
              </Button>
              
              {/* Send Button */}
              <Button
                onClick={handleSend}
                disabled={!message.trim() || sending}
                size="sm"
                className={`${
                  isMobile ? 'w-7 h-7 p-0' : 'w-8 h-8 sm:w-9 sm:h-9 p-0'
                } rounded-full bg-blue-600 hover:bg-blue-700 disabled:bg-gray-300 flex items-center justify-center ml-1`}
              >
                {sending ? (
                  <div className={`animate-spin rounded-full ${
                    isMobile ? 'h-3 w-3' : 'h-3 w-3 sm:h-4 sm:w-4'
                  } border-b-2 border-white`}></div>
                ) : (
                  <Send className={`${isMobile ? 'w-3 h-3' : 'w-3 h-3 sm:w-4 sm:h-4'} text-white`} />
                )}
              </Button>
            </div>
          </div>
        </div>
      </div>
      
      {/* Help Text */}
      {!isMobile && (
        <p className="text-xs text-gray-500 mt-2 px-4 sm:px-6 pb-2">
          Press Enter to send • Be professional and respectful
        </p>
      )}
    </div>
  );
};

export default MessageInput;