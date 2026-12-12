'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { logger } from '@/app/lib/logger';
import { useToast } from '@/app/components/Toast';
import { useAdminAuth } from '@/contexts/AdminAuthContext';
import { handle401Error } from '@/app/lib/authErrorHandler';
import { formatDate } from '@/utils/dateUtils';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { ArrowLeft, Send, Check, CheckCheck, X, ExternalLink } from 'lucide-react';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';

const STATUS_OPTIONS = ['open', 'pending', 'closed', 'resolved'] as const;
type ConversationStatus = (typeof STATUS_OPTIONS)[number];

const statusStyles: Record<ConversationStatus, string> = {
  open: 'bg-green-100 text-green-800',
  pending: 'bg-yellow-100 text-yellow-800',
  closed: 'bg-gray-100 text-gray-600',
  resolved: 'bg-blue-100 text-blue-800',
};

interface Conversation {
  id: number;
  contact_name: string;
  contact_phone: string;
  status: ConversationStatus;
  lead_id?: number | null;
}

interface Message {
  id: number;
  direction: 'inbound' | 'outbound';
  body: string;
  message_type: string;
  created_at: string;
  status?: string;
}

const DeliveryTicks = ({ status }: { status?: string }) => {
  if (status === 'failed') return <X className="h-3 w-3 text-red-400" />;
  if (status === 'delivered' || status === 'read') return <CheckCheck className="h-3 w-3" />;
  return <Check className="h-3 w-3" />;
};

const getInitials = (name: string) =>
  name
    .split(' ')
    .map((n) => n[0])
    .filter(Boolean)
    .join('')
    .toUpperCase()
    .slice(0, 2) || '?';

export default function ConversationDetailPage() {
  const router = useRouter();
  const params = useParams();
  const conversationId = params.id as string;
  const { token, isLoading: authLoading, isAuthenticated } = useAdminAuth();
  const { addToast } = useToast();

  const [conversation, setConversation] = useState<Conversation | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [statusUpdating, setStatusUpdating] = useState(false);
  const [selectedStatus, setSelectedStatus] = useState<ConversationStatus>('open');
  const [replyText, setReplyText] = useState('');

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const lastIdRef = useRef(0);

  useEffect(() => {
    const last = messages[messages.length - 1];
    if (last) {
      lastIdRef.current = last.id;
    }
  }, [messages]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const loadConversation = async () => {
    if (!token || !conversationId) return;
    setLoading(true);
    try {
      const response = await fetch(`${API_URL}/admin/conversations/${conversationId}`, {
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: 'application/json',
        },
      });
      if (response.status === 401) {
        handle401Error('admin/conversations/[id]');
        return;
      }
      const data = await response.json();
      if (response.ok && data.success) {
        setConversation(data.data.conversation);
        setSelectedStatus(data.data.conversation.status);
        setMessages(data.data.messages || []);
      } else {
        addToast({ type: 'error', title: 'Error', message: data.message || 'Failed to fetch conversation' });
      }
    } catch (error) {
      logger.error('Error fetching conversation:', error);
      addToast({ type: 'error', title: 'Error', message: 'Error fetching conversation' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (token) {
      loadConversation();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, conversationId]);

  const updateStatus = async () => {
    if (!token || !conversation || selectedStatus === conversation.status || statusUpdating) return;
    setStatusUpdating(true);
    try {
      const response = await fetch(`${API_URL}/admin/conversations/${conversationId}/status`, {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: 'application/json',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ status: selectedStatus }),
      });
      if (response.status === 401) {
        handle401Error('admin/conversations/[id]');
        return;
      }
      const data = await response.json();
      if (response.ok && data.success) {
        setConversation({ ...conversation, status: selectedStatus });
        addToast({ type: 'success', title: 'Status updated' });
      } else {
        addToast({ type: 'error', title: 'Error', message: data.message || 'Failed to update status' });
      }
    } catch (error) {
      logger.error('Error updating status:', error);
      addToast({ type: 'error', title: 'Error', message: 'Error updating status' });
    } finally {
      setStatusUpdating(false);
    }
  };

  const handleSend = async () => {
    const body = replyText.trim();
    if (!token || !body || sending) return;
    setSending(true);
    try {
      const response = await fetch(`${API_URL}/admin/conversations/${conversationId}/send`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: 'application/json',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ body }),
      });
      if (response.status === 401) {
        handle401Error('admin/conversations/[id]');
        return;
      }
      const data = await response.json();
      if (response.ok && data.success) {
        const message = data.data.message;
        setMessages((prev) => [...prev, message]);
        lastIdRef.current = message.id;
        setReplyText('');
      } else {
        addToast({ type: 'error', title: 'Send failed', message: data.message || 'Could not send message' });
      }
    } catch (error) {
      logger.error('Error sending message:', error);
      addToast({ type: 'error', title: 'Error', message: 'Could not send message' });
    } finally {
      setSending(false);
    }
  };

  // Poll for new messages every 2s, paused while the tab is hidden.
  useEffect(() => {
    if (!token || !conversationId) return;

    const poll = async () => {
      if (document.visibilityState !== 'visible' || !lastIdRef.current) return;
      try {
        const response = await fetch(
          `${API_URL}/admin/conversations/${conversationId}/messages?after=${lastIdRef.current}`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
              Accept: 'application/json',
            },
          }
        );
        if (response.status === 401) {
          handle401Error('admin/conversations/[id]');
          return;
        }
        const data = await response.json();
        if (response.ok && data.success && data.data.messages?.length) {
          setMessages((prev) => {
            const existing = new Set(prev.map((m) => m.id));
            const fresh = data.data.messages.filter((m: Message) => !existing.has(m.id));
            return fresh.length ? [...prev, ...fresh] : prev;
          });
        }
      } catch (error) {
        logger.error('Error polling messages:', error);
      }
    };

    const interval = setInterval(poll, 2000);
    return () => clearInterval(interval);
  }, [token, conversationId]);

  if (authLoading || loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="flex items-center justify-center p-8">
        <p className="text-gray-600">Redirecting to login...</p>
      </div>
    );
  }

  if (!conversation) {
    return (
      <div className="text-center py-8">
        <h3 className="mt-2 text-sm font-medium text-gray-900">Conversation not found</h3>
        <p className="mt-1 text-sm text-gray-500">The conversation you're looking for doesn't exist.</p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl">
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 mb-4">
        <div className="px-6 py-4 flex items-center justify-between flex-wrap gap-3">
          <div className="flex items-center">
            <button
              onClick={() => router.push('/admin/conversations')}
              className="mr-4 p-2 text-gray-400 hover:text-gray-600"
              title="Back to conversations"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <Avatar className="w-12 h-12 mr-3">
              <AvatarFallback className="bg-gradient-to-br from-teal-500 to-blue-600 text-white font-semibold">
                {getInitials(conversation.contact_name)}
              </AvatarFallback>
            </Avatar>
            <div>
              <h1 className="text-xl font-semibold text-gray-900">{conversation.contact_name}</h1>
              <p className="text-sm text-gray-600">{conversation.contact_phone}</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Badge className={statusStyles[conversation.status]}>{conversation.status}</Badge>
            {conversation.lead_id != null && (
              <Button variant="outline" size="sm" onClick={() => router.push('/admin/leads')}>
                <ExternalLink className="w-4 h-4 mr-1" />
                View Lead
              </Button>
            )}
          </div>
        </div>
        <div className="px-6 pb-4 flex items-center gap-2">
          <span className="text-sm font-medium text-gray-700">Status:</span>
          <select
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value as ConversationStatus)}
            className="h-9 rounded-md border border-gray-300 bg-white px-3 py-1.5 text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            {STATUS_OPTIONS.map((status) => (
              <option key={status} value={status}>
                {status}
              </option>
            ))}
          </select>
          <Button
            size="sm"
            onClick={updateStatus}
            disabled={statusUpdating || selectedStatus === conversation.status}
          >
            {statusUpdating ? 'Updating...' : 'Update'}
          </Button>
        </div>
      </div>

      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4 flex flex-col h-[60vh]">
        <div className="flex-1 overflow-y-auto space-y-3 pr-2">
          {messages.length === 0 ? (
            <div className="h-full flex items-center justify-center text-sm text-gray-500">
              No messages yet
            </div>
          ) : (
            messages.map((m) => {
              const isInbound = m.direction === 'inbound';
              return (
                <div key={m.id} className={`flex ${isInbound ? 'justify-start' : 'justify-end'}`}>
                  <div
                    className={`max-w-[75%] px-4 py-2 rounded-2xl ${
                      isInbound
                        ? 'bg-gray-100 text-gray-900 rounded-bl-sm'
                        : 'bg-teal-500 text-white rounded-br-sm'
                    }`}
                  >
                    <p className="text-sm leading-relaxed whitespace-pre-wrap break-words">{m.body}</p>
                    <div
                      className={`mt-1 flex items-center justify-end gap-1 text-xs ${
                        isInbound ? 'text-gray-500' : 'text-teal-100'
                      }`}
                    >
                      <span>{formatDate(m.created_at, { includeTime: true })}</span>
                      {!isInbound && <DeliveryTicks status={m.status} />}
                    </div>
                  </div>
                </div>
              );
            })
          )}
          <div ref={messagesEndRef} />
        </div>

        <div className="mt-4 pt-4 border-t border-gray-200">
          <Textarea
            value={replyText}
            onChange={(e) => setReplyText(e.target.value)}
            placeholder="Type a reply..."
            rows={2}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleSend();
              }
            }}
          />
          <div className="mt-2 flex justify-end">
            <Button onClick={handleSend} disabled={!replyText.trim() || sending}>
              <Send className="w-4 h-4 mr-2" />
              {sending ? 'Sending...' : 'Send'}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
