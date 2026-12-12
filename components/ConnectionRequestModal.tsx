'use client';

import React, { useState, useEffect } from 'react';
import { logger } from '@/app/lib/logger';
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogDescription,
  DialogFooter 
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { UserPlus, X, RefreshCw } from 'lucide-react';
import { generateProfileBasedMessage } from '@/utils/profileMessageGenerator';
import { generateEmployerProfileBasedMessage } from '@/utils/employerMessageGenerator';

interface ConnectionRequestModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (message: string) => Promise<void>;
  targetName?: string;
  isLoading?: boolean;
  senderRole?: 'candidate' | 'employer';
  targetRole?: 'candidate' | 'employer';
}

export default function ConnectionRequestModal({ 
  isOpen, 
  onClose, 
  onSubmit, 
  targetName,
  isLoading = false,
  senderRole,
  targetRole
}: ConnectionRequestModalProps) {
  const [message, setMessage] = useState('');
  const [generatingMessage, setGeneratingMessage] = useState(false);

  // Auto-generate message when modal opens
  useEffect(() => {
    if (isOpen && !message) {
      generatePersonalizedMessage();
    }
  }, [isOpen]);

  const generatePersonalizedMessage = async () => {
    setGeneratingMessage(true);
    try {
      let personalizedMessage: string;
      
      // Generate different messages based on sender role
      if (senderRole === 'employer' && targetRole === 'candidate') {
        // Employer connecting to candidate - use employer message generator
        personalizedMessage = await generateEmployerProfileBasedMessage();
      } else {
        // Default candidate connecting to employer - use existing candidate message generator
        personalizedMessage = await generateProfileBasedMessage();
      }
      
      setMessage(personalizedMessage);
    } catch (error) {
      logger.error('Error generating message:', error);
      
      // Set appropriate fallback message based on sender role
      if (senderRole === 'employer' && targetRole === 'candidate') {
        setMessage('Hi! Hiring Manager at Mansi Homeopathic Medicine. Interested in connecting to discuss potential opportunities. Let\'s connect!');
      } else {
        setMessage('Hello, I would like to connect with you and explore potential opportunities.');
      }
    } finally {
      setGeneratingMessage(false);
    }
  };

  const handleSubmit = async () => {
    await onSubmit(message);
    // Clear message after successful submission
    setMessage('');
  };

  const handleClose = () => {
    setMessage(''); // Clear message when modal is closed
    onClose();
  };

  const handleRegenerateMessage = () => {
    generatePersonalizedMessage();
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-[500px] bg-gradient-to-br from-white to-blue-50/30 border-blue-200/50 shadow-2xl">
        <DialogHeader className="space-y-3">
          <DialogTitle className="flex items-center gap-3 text-xl font-bold bg-gradient-to-r from-blue-600 to-blue-700 bg-clip-text text-transparent">
            <div className="p-2 bg-blue-100 rounded-full">
              <UserPlus className="h-5 w-5 text-blue-600" />
            </div>
            Send Connection Request
          </DialogTitle>
          <DialogDescription className="text-gray-600 leading-relaxed">
            {targetName ? (
              senderRole === 'employer' && targetRole === 'candidate' 
                ? `Send a connection request to ${targetName}. Your personalized message has been automatically generated based on your company profile.`
                : `Send a connection request to ${targetName}. Your personalized message has been automatically generated based on your profile.`
            ) : (
              senderRole === 'employer' && targetRole === 'candidate' 
                ? 'Send a connection request. Your personalized message has been automatically generated based on your company profile.'
                : 'Send a connection request. Your personalized message has been automatically generated based on your profile.'
            )}
          </DialogDescription>
        </DialogHeader>
        
        <div className="grid gap-4 py-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <label htmlFor="message" className="text-sm font-semibold text-gray-700">
                {senderRole === 'employer' && targetRole === 'candidate' 
                  ? 'Personal Message (Auto-generated from your company profile)'
                  : 'Personal Message (Auto-generated from your profile)'
                }
              </label>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleRegenerateMessage}
                disabled={isLoading || generatingMessage}
                className="h-8 px-3 text-xs border-blue-200 hover:bg-blue-50 hover:border-blue-300 transition-all duration-200"
              >
                {generatingMessage ? (
                  <>
                    <div className="mr-2 h-3 w-3 animate-spin rounded-full border border-blue-500 border-t-transparent" />
                    Generating...
                  </>
                ) : (
                  <>
                    <RefreshCw className="mr-2 h-3 w-3" />
                    Regenerate
                  </>
                )}
              </Button>
            </div>
            <Textarea
              id="message"
              placeholder={
                senderRole === 'employer' && targetRole === 'candidate'
                  ? "Hi! Hiring Manager at Mansi Homeopathic Medicine. Interested in connecting to discuss potential opportunities. Let's connect!"
                  : "Hi! I'd like to connect with you. I'm interested in opportunities at your company..."
              }
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              disabled={isLoading}
              className="min-h-[140px] resize-none border-blue-200 focus:border-blue-400 focus:ring-blue-400/20 rounded-xl"
              maxLength={500}
            />
            <div className="flex justify-between items-center">
              <div className="text-xs text-blue-600 font-medium">
                💡 Tip: Personalized messages get better response rates
              </div>
              <div className="text-xs text-gray-500 font-medium">
                {message.length}/500 characters
              </div>
            </div>
          </div>
        </div>

        <DialogFooter className="gap-3">
          <Button 
            type="button" 
            variant="outline" 
            onClick={handleClose}
            disabled={isLoading}
            className="border-gray-300 hover:bg-gray-50 transition-all duration-200"
          >
            Cancel
          </Button>
          <Button 
            type="submit" 
            onClick={handleSubmit}
            disabled={isLoading}
            className="bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white shadow-lg hover:shadow-xl transition-all duration-200 transform hover:scale-105"
          >
            {isLoading ? (
              <>
                <div className="mr-2 h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                Sending...
              </>
            ) : (
              <>
                <UserPlus className="mr-2 h-4 w-4" />
                Send Request
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
