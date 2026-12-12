'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import {
  FaCommentDots,
  FaEnvelopeOpen,
  FaClock,
  FaCheckCircle,
  FaBell,
} from 'react-icons/fa';
import { logger } from '@/app/lib/logger';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { useToast } from '@/app/components/Toast';
import { useAdminAuth } from '@/contexts/AdminAuthContext';
import { handle401Error } from '@/app/lib/authErrorHandler';

interface Conversation {
  id: number;
  contact_name: string;
  contact_phone: string;
  last_message: string | null;
  last_message_at: string | null;
  status: 'open' | 'pending' | 'closed' | string;
  unread_count: number;
  lead_id: number | null;
}

interface ConversationsStats {
  total: number;
  open: number;
  pending: number;
  closed: number;
  unread: number;
}

const DEFAULT_STATS: ConversationsStats = { total: 0, open: 0, pending: 0, closed: 0, unread: 0 };

const getInitial = (name: string): string => {
  const trimmed = name.trim();
  return trimmed ? trimmed[0]!.toUpperCase() : '?';
};

const formatTime = (timestamp?: string | null): string => {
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

const truncate = (text: string, max = 80): string =>
  text.length > max ? `${text.slice(0, max - 1)}…` : text;

const statusConfig: Record<string, { label: string; className: string }> = {
  open: { label: 'Open', className: 'bg-green-100 text-green-800' },
  pending: { label: 'Pending', className: 'bg-amber-100 text-amber-800' },
  closed: { label: 'Closed', className: 'bg-slate-100 text-slate-600' },
};

const statusBadge = (status: string) => {
  const config = statusConfig[status] || { label: status, className: 'bg-gray-100 text-gray-600' };
  return <Badge className={`capitalize ${config.className}`}>{config.label}</Badge>;
};

const statCards = [
  { label: 'Total', key: 'total', gradient: 'from-blue-600 to-indigo-600', iconBg: 'from-blue-500 to-indigo-600', icon: FaCommentDots },
  { label: 'Open', key: 'open', gradient: 'from-green-600 to-emerald-600', iconBg: 'from-green-500 to-emerald-600', icon: FaEnvelopeOpen },
  { label: 'Pending', key: 'pending', gradient: 'from-amber-600 to-orange-600', iconBg: 'from-amber-500 to-orange-600', icon: FaClock },
  { label: 'Closed', key: 'closed', gradient: 'from-slate-600 to-slate-800', iconBg: 'from-slate-500 to-slate-700', icon: FaCheckCircle },
  { label: 'Unread', key: 'unread', gradient: 'from-red-600 to-rose-600', iconBg: 'from-red-500 to-rose-600', icon: FaBell },
] as const;

export default function AdminConversationsPage() {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [stats, setStats] = useState<ConversationsStats>(DEFAULT_STATS);
  const [loading, setLoading] = useState(true);
  const { addToast } = useToast();
  const { token, isLoading: authLoading, isAuthenticated } = useAdminAuth();

  const fetchConversations = useCallback(async () => {
    if (!token) return;

    try {
      setLoading(true);
      const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';
      const url = `${API_URL}/admin/conversations`;

      logger.debug('🔍 Fetching admin conversations:', { url, hasToken: !!token });

      const response = await fetch(url, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Accept': 'application/json',
          'Content-Type': 'application/json',
        },
      });

      if (response.status === 401) {
        handle401Error('app/admin/conversations/page.tsx');
        return;
      }

      const data = (await response.json()) as { success?: boolean; message?: string; data?: { conversations?: Conversation[] | { data?: Conversation[] }; stats?: Partial<ConversationsStats> } };
      logger.debug('📦 Conversations response:', data);

      if (response.ok && data.success) {
        const payload = data.data || {};
        const rawConversations = payload.conversations || [];
        setConversations(Array.isArray(rawConversations) ? rawConversations : rawConversations.data || []);
        setStats(payload.stats || DEFAULT_STATS);
      } else {
        throw new Error(data.message || `HTTP ${response.status}: ${response.statusText}`);
      }
    } catch (error: any) {
      logger.error('💥 Error fetching conversations:', error);
      addToast({
        type: 'error',
        title: 'Error',
        message: error.message || 'Failed to fetch conversations',
      });
    } finally {
      setLoading(false);
    }
  }, [token, addToast]);

  useEffect(() => {
    if (token) fetchConversations();
  }, [token, fetchConversations]);

  if (authLoading || loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading conversations...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <p className="text-gray-600">Redirecting to login...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Conversations</h1>
          <p className="text-gray-600">Manage all lead conversations</p>
        </div>

        {/* Stat cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-6 mb-8">
          {statCards.map(({ label, key, gradient, iconBg, icon: Icon }) => (
            <div key={key} className="bg-white/70 backdrop-blur-xl rounded-3xl border border-white/20 p-6 hover:shadow-2xl transition-all duration-300 transform hover:scale-105 group">
              <div className="flex items-center justify-between">
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-bold text-gray-600 truncate uppercase tracking-wider">{label}</p>
                  <p className={`text-3xl font-bold bg-gradient-to-r ${gradient} bg-clip-text text-transparent mt-2`}>
                    {stats[key] ?? 0}
                  </p>
                </div>
                <div className="ml-4 flex-shrink-0">
                  <div className={`w-14 h-14 bg-gradient-to-br ${iconBg} rounded-2xl flex items-center justify-center group-hover:shadow-lg transition-all duration-300 shadow-lg`}>
                    <Icon className="w-7 h-7 text-white" />
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Conversation list */}
        {conversations.length === 0 ? (
          <div className="bg-white rounded-2xl border border-gray-200 p-12 text-center">
            <FaCommentDots className="w-12 h-12 text-gray-300 mx-auto mb-4" />
            <p className="text-gray-500">No conversations yet</p>
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-gray-200 divide-y divide-gray-100 overflow-hidden">
            {conversations.map((conversation) => (
              <Link
                key={conversation.id}
                href={`/admin/conversations/${conversation.id}`}
                className="flex items-center px-6 py-4 hover:bg-gray-50 transition-colors"
              >
                <Avatar className="h-12 w-12 mr-4 flex-shrink-0 bg-blue-100">
                  <AvatarFallback className="bg-gradient-to-br from-blue-500 to-indigo-600 text-white font-semibold">
                    {getInitial(conversation.contact_name)}
                  </AvatarFallback>
                </Avatar>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <p className="font-semibold text-gray-900 truncate">{conversation.contact_name}</p>
                    <span className="text-xs text-gray-400 ml-4 flex-shrink-0">
                      {formatTime(conversation.last_message_at)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between mt-1">
                    <p className="text-sm text-gray-500 truncate">
                      {conversation.last_message ? truncate(conversation.last_message) : 'No messages yet'}
                    </p>
                    <div className="flex items-center gap-2 ml-4 flex-shrink-0">
                      {statusBadge(conversation.status)}
                      {conversation.unread_count > 0 && (
                        <span className="bg-red-500 text-white text-xs font-bold rounded-full min-w-5 h-5 flex items-center justify-center px-1">
                          {Math.min(conversation.unread_count, 9)}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
