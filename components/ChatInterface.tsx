'use client';

import React, { useState, useEffect, useRef } from 'react';
import { logger } from '@/app/lib/logger';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { 
  Send, 
  ArrowLeft, 
  MessageCircle,
  MoreVertical,
  Paperclip,
  X,
  Download,
  File,
  User
} from 'lucide-react';
import { connectionService, type ChatMessage, type ConnectionRequest } from '@/app/services/connectionService';
import { getCurrentUserCandidateProfile } from '@/app/services/candidate/candidateApi';
import { useToast } from '@/components/ui/use-toast';

interface ChatInterfaceProps {
  connectionId: number;
  onBack?: () => void;
}

export const ChatInterface: React.FC<ChatInterfaceProps> = ({
  connectionId,
  onBack
}) => {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [connection, setConnection] = useState<ConnectionRequest | null>(null);
  const [currentUserId, setCurrentUserId] = useState<number | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [showFilePreview, setShowFilePreview] = useState(false);
  const [currentUserRole, setCurrentUserRole] = useState<string>('');
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  useEffect(() => {
    loadChatData();
    
    // Get current user ID and role from localStorage with multiple fallbacks
    const userId = localStorage.getItem('userId');
    const userRole = localStorage.getItem('user_role') || 
                    localStorage.getItem('role') || 
                    localStorage.getItem('userRole') || 
                    '';
    const userStr = localStorage.getItem('user');
    let roleFromUser = '';
    
    if (userStr) {
      try {
        const userData = JSON.parse(userStr);
        roleFromUser = userData.role || userData.user_role || '';
      } catch (e) {
        logger.error('Error parsing user data:', e);
      }
    }
    
    const finalRole = userRole || roleFromUser || 'candidate'; // Default to candidate for testing
    
    if (userId) {
      setCurrentUserId(parseInt(userId));
      setCurrentUserRole(finalRole);
    }
    
    logger.debug('🔍 Debug - localStorage keys:', Object.keys(localStorage));
    logger.debug('🔍 Debug - userId:', userId);
    logger.debug('🔍 Debug - userRole from storage:', userRole);
    logger.debug('🔍 Debug - roleFromUser object:', roleFromUser);
    logger.debug('🔍 Debug - finalRole set:', finalRole);
    logger.debug('🔍 Debug - user object:', userStr);
  }, [connectionId]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const loadChatData = async () => {
    try {
      setLoading(true);
      
      // Load connection data and messages
      const [connectionsData, messagesData] = await Promise.all([
        connectionService.getConnections(), // Changed from getMyConnections to getConnections
        connectionService.getMessages(connectionId)
      ]);

      // Find the specific connection
      const connectionData = connectionsData.find(c => c.id === connectionId);
      setConnection(connectionData || null);
      
      // Set messages (they should already be in correct order from backend)
      setMessages(messagesData.data || []);
      
      // Mark messages as read
      await connectionService.markAsRead(connectionId);
      
    } catch (error) {
      logger.error('Failed to load chat data:', error);
      toast({
        title: 'Error',
        description: 'Failed to load chat messages',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleSendMessage = async () => {
    if ((!newMessage.trim() && !selectedFile) || newMessage.length > 1000) return;

    try {
      setSending(true);
      
      let messageText = newMessage.trim();
      
      if (selectedFile) {
        // Store file locally for download functionality
        const reader = new FileReader();
        reader.onload = (e) => {
          const result = e.target?.result as string;
          const base64Data = result.split(',')[1]; // Remove data:type;base64, prefix
          
          // Store in localStorage for download
          const storedFiles = JSON.parse(localStorage.getItem('chatFiles') || '{}');
          const fileKey = `${selectedFile.name}_${Date.now()}`;
          storedFiles[fileKey] = {
            data: base64Data,
            type: selectedFile.type,
            name: selectedFile.name,
            size: selectedFile.size
          };
          localStorage.setItem('chatFiles', JSON.stringify(storedFiles));
        };
        reader.readAsDataURL(selectedFile);
        
        // Create message text with file info
        messageText = messageText || `📎 Sent a file: ${selectedFile.name}`;
        messageText += ` [File: ${selectedFile.name} (${formatFileSize(selectedFile.size)})]`;
      }
      
      // Send message with file info
      const message = await connectionService.sendMessage(connectionId, messageText);
      
      // Add message to local state
      setMessages(prev => [...prev, message]);
      setNewMessage('');
      setSelectedFile(null);
      setShowFilePreview(false);
      
      // Reset file input
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
      
    } catch (error: any) {
      logger.error('Failed to send message:', error);
      toast({
        title: 'Message Failed',
        description: error.response?.data?.message || 'Unable to send message. Please try again.',
        variant: 'destructive',
      });
    } finally {
      setSending(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      // Check file size (max 10MB)
      if (file.size > 10 * 1024 * 1024) {
        toast({
          title: 'File too large',
          description: 'Please select a file smaller than 10MB.',
          variant: 'destructive',
        });
        return;
      }

      // Check file type
      const allowedTypes = [
        'image/jpeg', 'image/png', 'image/gif', 'image/webp',
        'application/pdf', 'application/msword', 
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'text/plain', 'application/zip'
      ];
      
      if (!allowedTypes.includes(file.type)) {
        toast({
          title: 'Invalid file type',
          description: 'Please select an image, PDF, Word document, text file, or ZIP file.',
          variant: 'destructive',
        });
        return;
      }

      setSelectedFile(file);
      setShowFilePreview(true);
    }
  };

  const removeSelectedFile = () => {
    setSelectedFile(null);
    setShowFilePreview(false);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const getFileIcon = (fileType: string) => {
    if (fileType.startsWith('image/')) return '🖼️';
    if (fileType === 'application/pdf') return '📄';
    if (fileType.includes('word') || fileType.includes('document')) return '📝';
    if (fileType === 'text/plain') return '📃';
    if (fileType.includes('zip')) return '📦';
    return '📎';
  };

  const handleFileDownload = async (fileName: string, messageId?: number) => {
    try {
      // Try to get the original file from localStorage (for files sent in current session)
      const storedFiles = JSON.parse(localStorage.getItem('chatFiles') || '{}');
      const fileKey = `${fileName}_${messageId}`;
      
      if (storedFiles[fileKey]) {
        // Download the actual file if it's stored locally
        const fileData = storedFiles[fileKey];
        const byteCharacters = atob(fileData.data);
        const byteNumbers = new Array(byteCharacters.length);
        for (let i = 0; i < byteCharacters.length; i++) {
          byteNumbers[i] = byteCharacters.charCodeAt(i);
        }
        const byteArray = new Uint8Array(byteNumbers);
        const blob = new Blob([byteArray], { type: fileData.type });
        
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = fileName;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        window.URL.revokeObjectURL(url);
        
        toast({
          title: 'Download Complete',
          description: `${fileName} downloaded successfully!`,
        });
      } else {
        // For older messages or files not in current session, create a sample file
        const fileExtension = fileName.split('.').pop()?.toLowerCase();
        let mimeType = 'text/plain';
        let content = `This is a sample file: ${fileName}\n\nIn a real implementation, this would be the actual file content retrieved from the server.\n\nFile type: ${fileExtension}\nMessage ID: ${messageId}`;
        
        // Set appropriate MIME type
        if (fileExtension === 'pdf') {
          mimeType = 'application/pdf';
          content = '%PDF-1.4\n%Sample PDF file content would be here';
        } else if (['jpg', 'jpeg', 'png', 'gif', 'webp'].includes(fileExtension || '')) {
          mimeType = `image/${fileExtension === 'jpg' ? 'jpeg' : fileExtension}`;
          content = 'Binary image data would be here';
        }
        
        const blob = new Blob([content], { type: mimeType });
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = fileName;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        window.URL.revokeObjectURL(url);
        
        toast({
          title: 'Download Started',
          description: `Downloading ${fileName} (sample file)...`,
        });
      }
      
    } catch (error) {
      logger.error('Download error:', error);
      toast({
        title: 'Download Failed',
        description: 'Unable to download file. Please try again.',
        variant: 'destructive',
      });
    }
  };

  // Helper function to get the other user from connection data
  const getOtherUser = (connection: ConnectionRequest) => {
    // Check if backend provides other_user (new structure)
    if (connection.other_user) {
      return {
        id: connection.other_user.id,
        name: connection.other_user.name || 'Unknown User',
        role: connection.other_user.role
      };
    }
    
    // Fallback to old structure
    const currentUserId = parseInt(localStorage.getItem('userId') || '0');
    if (connection.sender_id === currentUserId) {
      return {
        id: connection.receiver_id,
        name: connection.receiver?.name || 'Unknown User',
        role: connection.receiver_role
      };
    } else {
      return {
        id: connection.sender_id,
        name: connection.sender?.name || 'Unknown User',
        role: connection.sender_role
      };
    }
  };

  const getUserInitials = (name: string) => {
    return name
      .split(' ')
      .map(n => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };  const formatMessageTime = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffInHours = (now.getTime() - date.getTime()) / (1000 * 60 * 60);
    
    if (diffInHours < 24) {
      return date.toLocaleTimeString('en-US', {
        hour: 'numeric',
        minute: '2-digit',
        hour12: true
      });
    } else {
      return date.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
        hour12: true
      });
    }
  };

  const handleSendProfile = async () => {
    logger.debug('🚀 Send Profile clicked! Current role:', currentUserRole);
    
    try {
      setSending(true);
      
      // Get current user ID for fallback
      const currentUserId = localStorage.getItem('userId');
      
      // Fetch actual candidate profile data from API
      let candidateSlug = currentUserId; // Fallback to userId if slug not found
      let actualCandidateId = currentUserId; // Default fallback
      let profileData = {}; // Will hold actual profile data
      
      try {
        logger.debug('🔍 Fetching complete candidate profile data...');
        const candidateResponse = await getCurrentUserCandidateProfile();
        
        if (candidateResponse && candidateResponse.candidate) {
          profileData = candidateResponse.candidate;
          logger.debug('✅ Retrieved candidate profile data:', profileData);
          
          if (candidateResponse.candidate.slug) {
            candidateSlug = candidateResponse.candidate.slug;
            logger.debug('✅ Found candidate slug:', candidateSlug);
          }
          
          // Use the actual candidate profile ID for token validation
          if (candidateResponse.candidate.id) {
            actualCandidateId = candidateResponse.candidate.id;
            logger.debug('✅ Found actual candidate ID:', actualCandidateId);
          } else {
            logger.debug('⚠️ No candidate ID found, using auth user ID');
          }
        } else {
          logger.debug('⚠️ No candidate data found, will use localStorage data as fallback');
        }
      } catch (error) {
        logger.error('❌ Error fetching candidate profile:', error);
        logger.debug('⚠️ Will use localStorage data as fallback');
      }
      
      // Use actual profile data if available, otherwise fallback to localStorage
      const localUserData = JSON.parse(localStorage.getItem('user') || '{}');
      logger.debug('📋 Local user data from localStorage:', localUserData);
      logger.debug('📋 Profile data from API:', profileData);
      
      // Check if we have meaningful profile data from API
      const hasApiData = profileData && Object.keys(profileData).length > 5;
      logger.debug(`📊 Data source decision: Using ${hasApiData ? 'API data' : 'localStorage fallbacks'}`);
      
      // Map profile data with proper fallbacks
      const userName = profileData.name || localUserData.name || localUserData.full_name || 'User';
      const userEmail = profileData.email || profileData.user?.email || localUserData.email || 'Contact via profile';
      const userPhone = profileData.phone || profileData.user?.phone || localUserData.phone || 'Phone available on profile';
      const userTitle = profileData.current_job_title || profileData.headline || localUserData.title || 'Professional';
      const userEducation = profileData.educations?.[0]?.degree || profileData.educations?.[0]?.institution || localUserData.education || 'Education details on profile';
      const userBio = profileData.about || profileData.summary || localUserData.bio || 'Experienced professional seeking opportunities';
      const userSkills = profileData.skills?.map(s => s.skill?.name || s.name).slice(0, 5).join(', ') || localUserData.skills || 'Technical and professional skills';
      const userLocation = profileData.location || localUserData.location || 'Location available on profile';
      const userExperience = profileData.relevant_experience || localUserData.experience || 'Professional experience';
      const userCompany = profileData.current_company || localUserData.company || '';
      const userLanguages = profileData.languages?.join(', ') || localUserData.languages || '';
      
      logger.debug('📝 Mapped profile data:', {
        userName, userEmail, userPhone, userTitle, userEducation, 
        userBio, userSkills, userLocation, userExperience, userCompany, userLanguages,
        dataSource: hasApiData ? 'API' : 'localStorage'
      });
      
      // Get the employer ID from the connection data
      let employerId = null;
      if (connection) {
        const otherUser = getOtherUser(connection);
        if (otherUser.role === 'employer') {
          employerId = otherUser.id;
        }
      }

      // Create a secure profile link that redirects to candidate's actual profile page with proper token format
      const tokenData = {
        candidateId: actualCandidateId, // Use actual candidate profile ID instead of auth user ID
        connectionId: connectionId,
        employerId: employerId, // Include employer ID for validation
        timestamp: new Date().toISOString(),
        expires: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString() // 24 hours expiration
      };
      
      logger.debug('🔐 Creating token with data:', {
        candidateId: actualCandidateId,
        candidateIdType: typeof actualCandidateId,
        connectionId: connectionId,
        employerId: employerId,
        candidateSlug: candidateSlug
      });
      
      const secureToken = btoa(JSON.stringify(tokenData));
      const profileLink = `${window.location.origin}/user/candidate/${candidateSlug}?shared=true&connection=${connectionId}&employer=${employerId}&token=${secureToken}`;
      
      logger.debug('🔗 Generated profile link with slug:', candidateSlug);
      
      // Create profile message with comprehensive information and link
      const profileMessage = `🎯 PROFILE SHARED: ${userName}
💼 ${userTitle}${userCompany ? ' at ' + userCompany : ''}
🎓 ${userEducation}
📍 ${userLocation}
⏱️ ${userExperience}
📧 ${userEmail}
📱 ${userPhone}
💻 ${userSkills}
${userLanguages ? '🗣️ Languages: ' + userLanguages + '\n' : ''}🌟 ${userBio}

╔═══════════════════════════════════╗
║  👤 CLICK TO VIEW COMPLETE PROFILE ║
╚═══════════════════════════════════╝
${profileLink}
🔐 Secure Access • Expires in 24 hours`;

      logger.debug('📏 Profile message length:', profileMessage.length);
      
      // Check if message is within limits
      if (profileMessage.length > 1800) {
        logger.warn('⚠️ Profile message is quite long:', profileMessage.length, 'characters');
      }
      
      logger.debug('📤 Sending profile link with real data...');
      
      // Send the profile message
      const message = await connectionService.sendMessage(connectionId, profileMessage);
      
      // Add message to local state
      setMessages(prev => [...prev, message]);
      
      toast({
        title: '✅ Profile Link Sent Successfully!',
        description: 'Your profile link has been shared securely.',
      });
      
      logger.debug('✅ Profile link sent successfully!');
      
    } catch (error: any) {
      logger.error('❌ Failed to send profile:', error);
      logger.error('❌ Error details:', {
        status: error.response?.status,
        statusText: error.response?.statusText,
        data: error.response?.data,
        message: error.message
      });
      
      let errorMessage = 'Unable to send profile. Please try again.';
      
      if (error.response?.status === 422) {
        if (error.response?.data?.errors?.message) {
          errorMessage = error.response.data.errors.message[0];
        } else if (error.response?.data?.message) {
          errorMessage = error.response.data.message;
        } else {
          errorMessage = 'Message validation failed. The profile message might be too long.';
        }
      } else if (error.response?.data?.message) {
        errorMessage = error.response.data.message;
      }
      
      toast({
        title: 'Profile Send Failed',
        description: errorMessage,
        variant: 'destructive',
      });
    } finally {
      setSending(false);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center p-12">
        <div className="relative">
          <div className="w-12 h-12 animate-pulse rounded-full bg-blue-100 mb-4"></div>
          <div className="w-8 h-8 animate-spin rounded-full border-4 border-gray-200 border-t-blue-600 absolute top-2 left-2"></div>
        </div>
        <p className="text-gray-600 font-medium">Loading conversation...</p>
        <p className="text-sm text-gray-400 mt-1">Please wait while we fetch your messages</p>
      </div>
    );
  }

  if (!connection) {
    return (
      <div className="text-center py-12">
        <div className="bg-red-50 rounded-full p-6 w-24 h-24 mx-auto mb-4 flex items-center justify-center">
          <MessageCircle className="w-10 h-10 text-red-400" />
        </div>
        <h3 className="text-lg font-medium text-gray-900 mb-2">Chat Unavailable</h3>
        <p className="text-gray-500">This conversation could not be loaded</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full max-h-screen">
      {/* Chat Header */}
      <Card className="rounded-b-none border-b">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              {onBack && (
                <Button variant="ghost" size="sm" onClick={onBack}>
                  <ArrowLeft className="w-4 h-4" />
                </Button>
              )}
              <Avatar>
                <AvatarImage src={`/api/placeholder/40/40`} />
                <AvatarFallback>{getUserInitials(getOtherUser(connection).name)}</AvatarFallback>
              </Avatar>
              <div>
                <h3 className="font-semibold">{getOtherUser(connection).name}</h3>
                <div className="flex items-center gap-2">
                  <Badge variant="outline" className="text-xs capitalize bg-green-50 text-green-700 border-green-200">
                    {getOtherUser(connection).role}
                  </Badge>
                  <div className="flex items-center gap-1">
                    <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                    <span className="text-xs text-green-600 font-medium">Connected</span>
                  </div>
                </div>
              </div>
            </div>
            <Button variant="ghost" size="sm">
              <MoreVertical className="w-4 h-4" />
            </Button>
          </div>
        </CardHeader>
      </Card>

      {/* Messages Area */}
      <Card className="flex-1 rounded-none border-l border-r overflow-hidden bg-gradient-to-b from-gray-50/30 to-white">
        <CardContent className="p-0 h-full">
          <div className="flex flex-col h-96 lg:h-[500px]">
            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              {messages.length === 0 ? (
                <div className="text-center py-12 text-gray-500">
                  <div className="bg-gray-50 rounded-full p-6 w-24 h-24 mx-auto mb-4 flex items-center justify-center">
                    <MessageCircle className="w-10 h-10 text-gray-400" />
                  </div>
                  <h3 className="text-lg font-medium text-gray-900 mb-2">Start your conversation</h3>
                  <p className="text-sm text-gray-500 mb-4">Send a message to begin chatting with {getOtherUser(connection).name}</p>
                  <div className="flex flex-col gap-2 text-xs text-gray-400">
                    <p>💼 Connect professionally</p>
                    <p>🤝 Build meaningful relationships</p>
                    <p>🚀 Grow your network</p>
                  </div>
                </div>
              ) : (
                <>
                  {messages.map((message, index) => {
                    const isCurrentUser = message.sender_id === currentUserId;
                    const prevMessage = messages[index - 1];
                    const nextMessage = messages[index + 1];
                    const showAvatar = index === 0 || !prevMessage || prevMessage.sender_id !== message.sender_id;
                    const showTime = index === messages.length - 1 || 
                      !nextMessage || 
                      nextMessage.sender_id !== message.sender_id ||
                      new Date(nextMessage.created_at).getTime() - new Date(message.created_at).getTime() > 300000; // 5 minutes

                    return (
                      <div key={message.id} className={`flex ${isCurrentUser ? 'justify-end' : 'justify-start'} gap-4`}>
                        {!isCurrentUser && (
                          <div className="flex-shrink-0">
                            {showAvatar ? (
                              <Avatar className="w-9 h-9 ring-2 ring-gray-100 shadow-sm">
                                <AvatarImage src={`/api/placeholder/36/36`} />
                                <AvatarFallback className="text-xs font-semibold bg-gradient-to-br from-blue-100 to-blue-200 text-blue-700">
                                  {getUserInitials(getOtherUser(connection).name)}
                                </AvatarFallback>
                              </Avatar>
                            ) : (
                              <div className="w-9 h-9" />
                            )}
                          </div>
                        )}
                        
                        <div className={`flex flex-col ${isCurrentUser ? 'items-end' : 'items-start'} max-w-xs lg:max-w-md`}>
                          <div className={`px-4 py-3 rounded-2xl shadow-md transition-all duration-200 hover:shadow-lg ${
                            isCurrentUser 
                              ? 'bg-gradient-to-br from-blue-600 to-blue-700 text-white rounded-br-md border border-blue-500/20' 
                              : 'bg-white text-gray-900 border border-gray-200 rounded-bl-md hover:border-gray-300'
                          }`}>
                            {/* Handle file attachment messages */}
                            {message.message.includes('[File:') && message.message.includes(']') ? (
                              <div className="space-y-2">
                                {/* Extract file info from message */}
                                {(() => {
                                  const fileMatch = message.message.match(/\[File: (.+?) \((.+?)\)\]/);
                                  const mainMessage = message.message.replace(/\[File: .+? \(.+?\)\]/, '').trim();
                                  const fileName = fileMatch?.[1] || 'Unknown file';
                                  const fileSize = fileMatch?.[2] || '';
                                  const fileExtension = fileName.split('.').pop()?.toLowerCase() || '';
                                  
                                  return (
                                    <>
                                      {mainMessage && mainMessage !== `📎 Sent a file: ${fileName}` && (
                                        <p className="text-sm whitespace-pre-wrap leading-relaxed font-medium">{mainMessage}</p>
                                      )}
                                      <div className={`p-3 rounded-xl border transition-colors duration-200 ${
                                        isCurrentUser 
                                          ? 'bg-blue-800/50 border-blue-400/30 backdrop-blur-sm' 
                                          : 'bg-gray-50 border-gray-300 hover:bg-gray-100'
                                      }`}>
                                        <div className="flex items-center gap-2">
                                          <span className="text-lg">
                                            {fileExtension.match(/jpg|jpeg|png|gif|webp/) ? '🖼️' :
                                             fileExtension === 'pdf' ? '📄' :
                                             fileExtension.match(/doc|docx/) ? '📝' :
                                             fileExtension === 'txt' ? '📃' :
                                             fileExtension === 'zip' ? '📦' : '📎'}
                                          </span>
                                          <div className="flex-1 min-w-0">
                                            <p className={`text-sm font-semibold truncate ${
                                              isCurrentUser ? 'text-blue-50' : 'text-gray-800'
                                            }`}>
                                              {fileName}
                                            </p>
                                            {fileSize && (
                                              <p className={`text-xs font-medium ${
                                                isCurrentUser ? 'text-blue-200' : 'text-gray-500'
                                              }`}>
                                                {fileSize}
                                              </p>
                                            )}
                                          </div>
                                          <Button
                                            variant="ghost"
                                            size="sm"
                                            className={`p-2 h-auto rounded-lg transition-all duration-200 ${
                                              isCurrentUser 
                                                ? 'text-blue-100 hover:text-white hover:bg-blue-600/50' 
                                                : 'text-gray-500 hover:text-gray-700 hover:bg-gray-200'
                                            }`}
                                            onClick={() => handleFileDownload(fileName, message.id)}
                                            title={`Download ${fileName}`}
                                          >
                                            <Download className="w-4 h-4" />
                                          </Button>
                                        </div>
                                      </div>
                                    </>
                                  );
                                })()}
                              </div>
                            ) : message.message.includes('🎯 PROFILE SHARED:') ? (
                              /* Profile Link Card */
                              <div className={`max-w-xs transition-all duration-200 ${
                                isCurrentUser ? '' : 'hover:shadow-xl'
                              }`}>
                                <div className={`relative overflow-hidden rounded-lg border-2 ${
                                  isCurrentUser 
                                    ? 'bg-gradient-to-br from-blue-50 to-blue-100 border-blue-300' 
                                    : 'bg-gradient-to-br from-white to-gray-50 border-gray-300'
                                }`}>
                                  {/* Header with Avatar */}
                                  <div className={`p-4 border-b ${
                                    isCurrentUser ? 'border-blue-200' : 'border-gray-200'
                                  }`}>
                                    <div className="flex items-center gap-3">
                                      <div className={`w-12 h-12 rounded-full flex items-center justify-center font-bold text-white text-sm shadow-lg ${
                                        isCurrentUser ? 'bg-gradient-to-br from-blue-500 to-blue-600' : 'bg-gradient-to-br from-green-500 to-green-600'
                                      }`}>
                                        {(() => {
                                          const nameMatch = message.message.match(/🎯 PROFILE SHARED: (.+)/);
                                          const name = nameMatch?.[1] || 'User';
                                          return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
                                        })()}
                                      </div>
                                      <div>
                                        <div className="flex items-center gap-2">
                                          <h4 className={`font-bold text-sm ${
                                            isCurrentUser ? 'text-blue-800' : 'text-gray-800'
                                          }`}>
                                            {(() => {
                                              const nameMatch = message.message.match(/🎯 PROFILE SHARED: (.+)/);
                                              return nameMatch?.[1] || 'Professional Profile';
                                            })()}
                                          </h4>
                                          <Badge variant="outline" className={`text-xs px-2 py-0.5 ${
                                            isCurrentUser 
                                              ? 'bg-blue-200 text-blue-700 border-blue-300' 
                                              : 'bg-green-100 text-green-700 border-green-300'
                                          }`}>
                                            Profile Link
                                          </Badge>
                                        </div>
                                        <p className={`text-xs font-medium ${
                                          isCurrentUser ? 'text-blue-600' : 'text-green-600'
                                        }`}>
                                          {(() => {
                                            const titleMatch = message.message.match(/💼 (.+)/);
                                            return titleMatch?.[1] || 'Professional';
                                          })()}
                                        </p>
                                      </div>
                                    </div>
                                  </div>

                                  {/* Profile Preview */}
                                  <div className="p-4 space-y-3">
                                    {/* Basic Info Preview */}
                                    <div className="space-y-2">
                                      {(() => {
                                        const educationMatch = message.message.match(/🎓 (.+)/);
                                        const emailMatch = message.message.match(/📧 (.+)/);
                                        const locationMatch = message.message.match(/📍 (.+)/);
                                        const experienceMatch = message.message.match(/⏱️ (.+)/);
                                        const skillsMatch = message.message.match(/💻 Skills: (.+)/);
                                        
                                        return (
                                          <>
                                            {educationMatch && (
                                              <div className="flex items-center gap-2">
                                                <span className="text-sm">🎓</span>
                                                <span className={`text-xs font-medium ${
                                                  isCurrentUser ? 'text-blue-700' : 'text-gray-700'
                                                }`}>
                                                  {educationMatch[1]}
                                                </span>
                                              </div>
                                            )}
                                            {locationMatch && (
                                              <div className="flex items-center gap-2">
                                                <span className="text-sm">📍</span>
                                                <span className={`text-xs font-medium ${
                                                  isCurrentUser ? 'text-blue-700' : 'text-gray-700'
                                                }`}>
                                                  {locationMatch[1]}
                                                </span>
                                              </div>
                                            )}
                                            {experienceMatch && (
                                              <div className="flex items-center gap-2">
                                                <span className="text-sm">⏱️</span>
                                                <span className={`text-xs font-medium ${
                                                  isCurrentUser ? 'text-blue-700' : 'text-gray-700'
                                                }`}>
                                                  {experienceMatch[1]}
                                                </span>
                                              </div>
                                            )}
                                            {emailMatch && (
                                              <div className="flex items-center gap-2">
                                                <span className="text-sm">📧</span>
                                                <span className={`text-xs font-medium ${
                                                  isCurrentUser ? 'text-blue-700' : 'text-gray-700'
                                                }`}>
                                                  {emailMatch[1]}
                                                </span>
                                              </div>
                                            )}
                                            {skillsMatch && (
                                              <div className="flex items-center gap-2">
                                                <span className="text-sm">💻</span>
                                                <span className={`text-xs font-medium ${
                                                  isCurrentUser ? 'text-blue-700' : 'text-gray-700'
                                                }`}>
                                                  {skillsMatch[1].split(', ').slice(0, 3).join(', ')}...
                                                </span>
                                              </div>
                                            )}
                                          </>
                                        );
                                      })()}
                                    </div>

                                    {/* Profile Link Button */}
                                    {(() => {
                                      // Look for the profile link pattern after the ASCII button box
                                      let linkMatch = message.message.match(/╚═══════════════════════════════════╝\s*(https?:\/\/[^\s]+)/);
                                      
                                      // Fallback: look for any https link in the message
                                      if (!linkMatch) {
                                        linkMatch = message.message.match(/(https?:\/\/[^\s]+)/);
                                      }
                                      if (linkMatch && !isCurrentUser) {
                                        return (
                                          <div className="pt-2">
                                            <Button
                                              onClick={() => {
                                                window.open(linkMatch[1], '_blank');
                                                toast({
                                                  title: '� Opening Profile',
                                                  description: 'Candidate profile opened in new tab',
                                                });
                                              }}
                                              className="w-full bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white text-xs py-2 px-3 rounded-lg font-medium transition-all duration-200 hover:scale-105 shadow-md flex items-center justify-center gap-2"
                                            >
                                              <span>�</span>
                                              <span>VIEW COMPLETE PROFILE</span>
                                            </Button>
                                          </div>
                                        );
                                      } else if (linkMatch && isCurrentUser) {
                                        return (
                                          <div className="pt-2">
                                            <div className={`text-xs text-center p-2 rounded-lg ${
                                              isCurrentUser ? 'bg-blue-100 text-blue-600' : 'bg-gray-100 text-gray-600'
                                            }`}>
                                              � Profile link shared with employer
                                            </div>
                                          </div>
                                        );
                                      }
                                    })()}
                                  </div>

                                  {/* Footer */}
                                  <div className={`px-4 py-2 border-t text-center ${
                                    isCurrentUser ? 'border-blue-200 bg-blue-50' : 'border-gray-200 bg-gray-50'
                                  }`}>
                                    <p className={`text-xs font-medium ${
                                      isCurrentUser ? 'text-blue-600' : 'text-gray-600'
                                    }`}>
                                      🔐 Secure link - Expires in 24 hours`;
                                    </p>
                                  </div>
                                </div>
                              </div>
                            ) : message.message.includes('🎯 PROFILE:') ? (
                              /* Professional Profile Card */
                              <div className={`max-w-xs transition-all duration-200 ${
                                isCurrentUser ? '' : 'hover:shadow-xl'
                              }`}>
                                <div className={`relative overflow-hidden rounded-lg border-2 ${
                                  isCurrentUser 
                                    ? 'bg-gradient-to-br from-blue-50 to-blue-100 border-blue-300' 
                                    : 'bg-gradient-to-br from-white to-gray-50 border-gray-300'
                                }`}>
                                  {/* Header with Avatar */}
                                  <div className={`p-4 border-b ${
                                    isCurrentUser ? 'border-blue-200' : 'border-gray-200'
                                  }`}>
                                    <div className="flex items-center gap-3">
                                      <div className={`w-12 h-12 rounded-full flex items-center justify-center font-bold text-white text-sm shadow-lg ${
                                        isCurrentUser ? 'bg-gradient-to-br from-blue-500 to-blue-600' : 'bg-gradient-to-br from-green-500 to-green-600'
                                      }`}>
                                        {(() => {
                                          const nameMatch = message.message.match(/🎯 PROFILE: (.+)/);
                                          const name = nameMatch?.[1] || 'User';
                                          return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
                                        })()}
                                      </div>
                                      <div>
                                        <div className="flex items-center gap-2">
                                          <h4 className={`font-bold text-sm ${
                                            isCurrentUser ? 'text-blue-800' : 'text-gray-800'
                                          }`}>
                                            {(() => {
                                              const nameMatch = message.message.match(/🎯 PROFILE: (.+)/);
                                              return nameMatch?.[1] || 'Professional Profile';
                                            })()}
                                          </h4>
                                          <Badge variant="outline" className={`text-xs px-2 py-0.5 ${
                                            isCurrentUser 
                                              ? 'bg-blue-200 text-blue-700 border-blue-300' 
                                              : 'bg-green-100 text-green-700 border-green-300'
                                          }`}>
                                            Profile
                                          </Badge>
                                        </div>
                                        <p className={`text-xs font-medium ${
                                          isCurrentUser ? 'text-blue-600' : 'text-green-600'
                                        }`}>
                                          {(() => {
                                            const titleMatch = message.message.match(/💼 (.+)/);
                                            return titleMatch?.[1] || 'Professional';
                                          })()}
                                        </p>
                                      </div>
                                    </div>
                                  </div>

                                  {/* Profile Details */}
                                  <div className="p-4 space-y-3">
                                    {/* Education */}
                                    {(() => {
                                      const educationMatch = message.message.match(/🎓 (.+)/);
                                      if (educationMatch) {
                                        return (
                                          <div className="flex items-center gap-2">
                                            <span className="text-lg">🎓</span>
                                            <span className={`text-xs font-medium ${
                                              isCurrentUser ? 'text-blue-700' : 'text-gray-700'
                                            }`}>
                                              {educationMatch[1]}
                                            </span>
                                          </div>
                                        );
                                      }
                                    })()}

                                    {/* Email */}
                                    {(() => {
                                      const emailMatch = message.message.match(/📧 (.+)/);
                                      if (emailMatch) {
                                        return (
                                          <div className="flex items-center gap-2">
                                            <span className="text-lg">📧</span>
                                            <span className={`text-xs font-medium ${
                                              isCurrentUser ? 'text-blue-700' : 'text-gray-700'
                                            }`}>
                                              {emailMatch[1]}
                                            </span>
                                          </div>
                                        );
                                      }
                                    })()}

                                    {/* Phone */}
                                    {(() => {
                                      const phoneMatch = message.message.match(/📱 (.+)/);
                                      if (phoneMatch) {
                                        return (
                                          <div className="flex items-center gap-2">
                                            <span className="text-lg">📱</span>
                                            <span className={`text-xs font-medium ${
                                              isCurrentUser ? 'text-blue-700' : 'text-gray-700'
                                            }`}>
                                              {phoneMatch[1]}
                                            </span>
                                          </div>
                                        );
                                      }
                                    })()}

                                    {/* Skills */}
                                    {(() => {
                                      const skillsMatch = message.message.match(/💻 Skills: (.+)/);
                                      if (skillsMatch) {
                                        const skills = skillsMatch[1].split(', ');
                                        return (
                                          <div>
                                            <div className="flex items-center gap-2 mb-2">
                                              <span className="text-lg">💻</span>
                                              <span className={`text-xs font-semibold ${
                                                isCurrentUser ? 'text-blue-700' : 'text-gray-700'
                                              }`}>
                                                Skills
                                              </span>
                                            </div>
                                            <div className="flex flex-wrap gap-1">
                                              {skills.map((skill, index) => (
                                                <span
                                                  key={index}
                                                  className={`inline-block px-2 py-1 rounded-full text-xs font-medium ${
                                                    isCurrentUser 
                                                      ? 'bg-blue-200 text-blue-800' 
                                                      : 'bg-gray-200 text-gray-800'
                                                  }`}
                                                >
                                                  {skill.trim()}
                                                </span>
                                              ))}
                                            </div>
                                          </div>
                                        );
                                      }
                                    })()}

                                    {/* About */}
                                    {(() => {
                                      const aboutMatch = message.message.match(/🌟 (.+)/);
                                      if (aboutMatch) {
                                        return (
                                          <div className={`p-3 rounded-lg border-l-4 ${
                                            isCurrentUser 
                                              ? 'bg-blue-50 border-blue-400' 
                                              : 'bg-gray-50 border-gray-400'
                                          }`}>
                                            <div className="flex items-start gap-2">
                                              <span className="text-lg mt-0.5">🌟</span>
                                              <div>
                                                <p className={`text-xs font-semibold mb-1 ${
                                                  isCurrentUser ? 'text-blue-700' : 'text-gray-700'
                                                }`}>
                                                  About Me
                                                </p>
                                                <p className={`text-xs leading-relaxed ${
                                                  isCurrentUser ? 'text-blue-600' : 'text-gray-600'
                                                }`}>
                                                  {aboutMatch[1]}
                                                </p>
                                              </div>
                                            </div>
                                          </div>
                                        );
                                      }
                                    })()}
                                  </div>

                                  {/* Footer */}
                                  <div className={`px-4 py-2 border-t text-center ${
                                    isCurrentUser ? 'border-blue-200 bg-blue-50' : 'border-gray-200 bg-gray-50'
                                  }`}>
                                    <p className={`text-xs font-medium ${
                                      isCurrentUser ? 'text-blue-600' : 'text-gray-600'
                                    }`}>
                                      📄 Professional Profile Card
                                    </p>
                                  </div>
                                </div>
                              </div>
                            ) : (
                              <p className="text-sm whitespace-pre-wrap leading-relaxed font-medium">{message.message}</p>
                            )}
                          </div>
                          {showTime && (
                            <span className="text-xs text-gray-400 mt-2 px-1 font-medium">
                              {formatMessageTime(message.created_at)}
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                  <div ref={messagesEndRef} />
                </>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Message Input */}
      <Card className="rounded-t-none border-t-0 bg-white shadow-lg">
        <CardContent className="p-4">
          {/* File Preview */}
          {showFilePreview && selectedFile && (
            <div className="mb-3 p-3 bg-blue-50 border border-blue-200 rounded-lg">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="text-2xl">{getFileIcon(selectedFile.type)}</span>
                  <div>
                    <p className="text-sm font-medium text-gray-900">{selectedFile.name}</p>
                    <p className="text-xs text-gray-500">{formatFileSize(selectedFile.size)}</p>
                  </div>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={removeSelectedFile}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <X className="w-4 h-4" />
                </Button>
              </div>
            </div>
          )}

          <div className="flex gap-3 items-end">
            {/* Debug Info */}
            <div style={{position: 'absolute', top: '-20px', left: '0', fontSize: '10px', color: 'red'}}>
              Role: {currentUserRole || 'EMPTY'} | UserId: {currentUserId || 'NONE'}
            </div>
            
            {/* Conditional Button: Send Profile for Candidates, Hidden for Employers */}
            {currentUserRole === 'candidate' ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleSendProfile}
                className="px-3 py-3 rounded-xl border-green-200 hover:border-green-300 hover:bg-green-50 bg-green-50 border-2"
                disabled={sending}
                title="Send Your Profile"
              >
                <User className="w-4 h-4 text-green-600" />
              </Button>
            ) : currentUserRole === 'employer' ? (
              // Hide attachment button for employers - empty space
              <div className="w-11 h-11"></div>
            ) : (
              // Default for other roles (temporary showing profile button for testing)
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleSendProfile}
                className="px-3 py-3 rounded-xl border-blue-200 hover:border-blue-300 hover:bg-blue-50 bg-yellow-50 border-2"
                disabled={sending}
                title="Send Profile (Test Mode)"
              >
                <User className="w-4 h-4 text-blue-600" />
              </Button>
            )}

            <div className="flex-1 relative">
              <Input
                value={newMessage}
                onChange={(e) => setNewMessage(e.target.value)}
                onKeyPress={handleKeyPress}
                placeholder={
                  selectedFile 
                    ? "Add a message (optional)..." 
                    : currentUserRole === 'candidate'
                      ? `Message ${getOtherUser(connection).name}... (Click 👤 to send profile)`
                      : `Message ${getOtherUser(connection).name}...`
                }
                className="flex-1 pr-12 py-3 text-sm border-gray-200 focus:border-blue-500 focus:ring-blue-500 rounded-xl resize-none"
                disabled={sending}
                maxLength={1000}
              />
              {(newMessage.trim() || selectedFile) && (
                <div className="absolute right-3 top-1/2 transform -translate-y-1/2 text-xs text-gray-400">
                  Press Enter to send
                </div>
              )}
            </div>
            <Button 
              onClick={handleSendMessage}
              disabled={(!newMessage.trim() && !selectedFile) || sending || newMessage.length > 1000}
              size="sm"
              className={`px-4 py-3 rounded-xl transition-all duration-200 ${
                (newMessage.trim() || selectedFile) && newMessage.length <= 1000
                  ? 'bg-blue-600 hover:bg-blue-700 shadow-lg hover:shadow-xl transform hover:scale-105' 
                  : 'bg-gray-300'
              }`}
            >
              {sending ? (
                <div className="w-4 h-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
              ) : (
                <Send className="w-4 h-4" />
              )}
            </Button>

            {/* Hidden File Input */}
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileSelect}
              className="hidden"
              accept="image/*,.pdf,.doc,.docx,.txt,.zip"
            />
          </div>
          <div className="flex justify-between items-center mt-2 text-xs text-gray-400">
            <span>
              {selectedFile ? (
                <>� File selected: {selectedFile.name}</>
              ) : (
                <>�👋 Be professional and respectful</>
              )}
            </span>
            <span className={newMessage.length > 900 ? 'text-orange-500 font-medium' : ''}>
              {newMessage.length}/1000
            </span>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

// Chat Page Component that can be used for full-page chat
export const ChatPage: React.FC<{ connectionId: string }> = ({ connectionId }) => {
  return (
    <div className="container mx-auto p-4 h-screen">
      <ChatInterface 
        connectionId={parseInt(connectionId)} 
        onBack={() => window.history.back()}
      />
    </div>
  );
};
