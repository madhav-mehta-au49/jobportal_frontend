'use client';

import React from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Search, MessageCircle, Plus, MoreHorizontal, Settings, Users } from 'lucide-react';
import OnlineStatusIndicator from '@/components/OnlineStatusIndicator';
import useUserStatus from '@/hooks/useUserStatus';

export interface ChatContact {
  id: number;
  name: string;
  profileImage?: string;
  isOnline: boolean;
  lastMessage?: string;
  lastMessageTime?: string;
  unreadCount?: number;
  designation?: string;
  company?: string;
  role: 'candidate' | 'employer';
}

interface ChatSidebarProps {
  contacts: ChatContact[];
  activeTab: 'focused' | 'other';
  onTabChange: (tab: 'focused' | 'other') => void;
  onContactSelect: (contact: ChatContact) => void;
  selectedContactId?: number;
  searchTerm: string;
  onSearchChange: (term: string) => void;
  isCollapsed?: boolean;
  onToggleCollapse?: () => void;
  currentUserRole?: string;
  loading?: boolean;
  isRefreshing?: boolean;
}

const ChatSidebar: React.FC<ChatSidebarProps> = ({
  contacts,
  activeTab,
  onTabChange,
  onContactSelect,
  selectedContactId,
  searchTerm,
  onSearchChange,
  isCollapsed = false,
  onToggleCollapse,
  currentUserRole,
  loading = false,
  isRefreshing = false
}) => {
  // Get user IDs for status tracking
  const userIds = contacts.map(contact => contact.id);
  const { isUserOnline, getUserLastSeen } = useUserStatus(userIds);
  const getUserInitials = (name: string): string => {
    return name.split(' ').map((n: string) => n[0]).join('').toUpperCase().slice(0, 2);
  };

  const formatTime = (timestamp?: string): string => {
    if (!timestamp) return '';
    const date = new Date(timestamp);
    const now = new Date();
    const diffInMinutes = (now.getTime() - date.getTime()) / (1000 * 60);

    if (diffInMinutes < 1) return 'now';
    if (diffInMinutes < 60) return `${Math.floor(diffInMinutes)}m`;
    if (diffInMinutes < 1440) return `${Math.floor(diffInMinutes / 60)}h`;
    if (diffInMinutes < 10080) return `${Math.floor(diffInMinutes / 1440)}d`;
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  };

  const getFilteredContacts = () => {
    const filtered = contacts.filter(contact =>
      contact.name.toLowerCase().includes(searchTerm.toLowerCase())
    );

    if (activeTab === 'focused') {
      return filtered.filter(contact => 
        contact.lastMessage || (contact.unreadCount && contact.unreadCount > 0)
      );
    }
    
    return filtered;
  };

  const filteredContacts = getFilteredContacts();
  const focusedCount = contacts.filter(c => c.lastMessage || (c.unreadCount && c.unreadCount > 0)).length;
  const totalUnread = contacts.reduce((total, c) => total + (c.unreadCount || 0), 0);

  if (isCollapsed) {
    return (
      <div className="w-16 bg-white border-r border-gray-200 flex flex-col items-center py-4">
        <Button
          onClick={onToggleCollapse}
          variant="ghost"
          size="sm"
          className="p-2 rounded-full hover:bg-gray-100"
          title="Expand messaging"
        >
          <MessageCircle className="w-5 h-5 text-gray-600" />
        </Button>
        {totalUnread > 0 && (
          <div className="mt-2 bg-red-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center font-bold">
            {Math.min(totalUnread, 9)}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="w-80 bg-white border-r border-gray-200 flex flex-col h-full">
      {/* Header */}
      <div className="p-4 border-b border-gray-200">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center space-x-2">
            <h1 className="text-lg font-semibold text-gray-900">Messaging</h1>
            {totalUnread > 0 && (
              <div className="bg-red-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center font-bold">
                {totalUnread > 99 ? '99+' : totalUnread}
              </div>
            )}
            {/* Auto-refresh indicator */}
            {isRefreshing && (
              <div className="w-2 h-2 bg-blue-400 rounded-full animate-pulse" />
            )}
          </div>
          <div className="flex items-center space-x-1">
            <Button
              variant="ghost"
              size="sm"
              className="p-2 h-auto hover:bg-gray-100 rounded-full"
              title="New message"
            >
              <Plus className="w-4 h-4 text-gray-600" />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className="p-2 h-auto hover:bg-gray-100 rounded-full"
              title="More options"
            >
              <MoreHorizontal className="w-4 h-4 text-gray-600" />
            </Button>
            {onToggleCollapse && (
              <Button
                onClick={onToggleCollapse}
                variant="ghost"
                size="sm"
                className="p-2 h-auto hover:bg-gray-100 rounded-full"
                title="Collapse messaging"
              >
                <Settings className="w-4 h-4 text-gray-600" />
              </Button>
            )}
          </div>
        </div>
        
        {/* Search */}
        <div className="relative">
          <Search className="w-4 h-4 absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
          <Input
            type="text"
            placeholder="Search messages"
            value={searchTerm}
            onChange={(e) => onSearchChange(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-gray-50 text-sm rounded-full focus:bg-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500 border-gray-200"
          />
        </div>
      </div>

      {/* Tabs */}
      <div className="border-b border-gray-200">
        <div className="flex">
          <button
            onClick={() => onTabChange('focused')}
            className={`flex-1 px-4 py-3 text-sm font-medium border-b-2 transition-all ${
              activeTab === 'focused'
                ? 'border-blue-600 text-blue-600 bg-blue-50'
                : 'border-transparent text-gray-600 hover:text-gray-900'
            }`}
          >
            <div className="flex items-center justify-center space-x-2">
              <span>Focused</span>
              {focusedCount > 0 && (
                <span className={`text-xs px-1.5 py-0.5 rounded-full ${
                  activeTab === 'focused'
                    ? 'bg-blue-100 text-blue-700'
                    : 'bg-gray-100 text-gray-600'
                }`}>
                  {focusedCount}
                </span>
              )}
            </div>
          </button>
          <button
            onClick={() => onTabChange('other')}
            className={`flex-1 px-4 py-3 text-sm font-medium border-b-2 transition-all ${
              activeTab === 'other'
                ? 'border-blue-600 text-blue-600 bg-blue-50'
                : 'border-transparent text-gray-600 hover:text-gray-900'
            }`}
          >
            <div className="flex items-center justify-center space-x-2">
              <span>Other</span>
              <span className={`text-xs px-1.5 py-0.5 rounded-full ${
                activeTab === 'other'
                  ? 'bg-blue-100 text-blue-700'
                  : 'bg-gray-100 text-gray-600'
              }`}>
                {contacts.length - focusedCount}
              </span>
            </div>
          </button>
        </div>
      </div>

      {/* Contact List */}
      <div className="flex-1 overflow-y-auto">
        {filteredContacts.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full p-8 text-gray-500">
            <MessageCircle className="w-12 h-12 mb-4 text-gray-300" />
            <h3 className="text-lg font-medium mb-2">
              {activeTab === 'focused' ? 'No focused conversations' : 'No conversations'}
            </h3>
            <p className="text-sm text-center">
              {activeTab === 'focused' 
                ? 'Messages you mark as important will appear here'
                : 'Your conversations will appear here'
              }
            </p>
          </div>
        ) : (
          filteredContacts.map((contact) => (
            <div
              key={contact.id}
              onClick={() => onContactSelect(contact)}
              className={`p-4 hover:bg-gray-50 cursor-pointer border-b border-gray-100 transition-colors ${
                selectedContactId === contact.id ? 'bg-blue-50 border-l-4 border-l-blue-600' : ''
              }`}
            >
              <div className="flex items-center space-x-3">
                <div className="relative">
                  <Avatar className="w-12 h-12">
                    <AvatarImage src={contact.profileImage || ""} alt={contact.name} />
                    <AvatarFallback className="bg-blue-500 text-white font-semibold">
                      {getUserInitials(contact.name)}
                    </AvatarFallback>
                  </Avatar>
                  {/* Dynamic online status indicator */}
                  <div className="absolute -bottom-1 -right-1">
                    <OnlineStatusIndicator 
                      isOnline={isUserOnline(contact.id)}
                      size="md"
                      className="border-2 border-white"
                    />
                  </div>
                </div>
                
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between">
                    <div className="min-w-0 flex-1">
                      <h4 className="font-semibold text-gray-900 truncate text-sm">{contact.name}</h4>
                      <p className="text-xs text-gray-500 truncate">
                        {contact.designation && contact.company 
                          ? `${contact.designation} at ${contact.company}`
                          : contact.role === 'employer' 
                            ? 'Employer'
                            : 'Job Seeker'
                        }
                      </p>
                    </div>
                    <div className="flex flex-col items-end space-y-1">
                      {contact.lastMessageTime && (
                        <span className="text-xs text-gray-500">
                          {formatTime(contact.lastMessageTime)}
                        </span>
                      )}
                      {(contact.unreadCount || 0) > 0 && (
                        <div className="bg-blue-600 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center font-medium">
                          {contact.unreadCount! > 99 ? '99+' : contact.unreadCount}
                        </div>
                      )}
                    </div>
                  </div>
                  {contact.lastMessage && (
                    <div className="mt-1">
                      <p className="text-xs text-gray-500 truncate">
                        {contact.lastMessage.length > 50 ? contact.lastMessage.substring(0, 47) + '...' : contact.lastMessage}
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default ChatSidebar;