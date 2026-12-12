'use client';

import { useState, useEffect, useCallback } from 'react';
import { format } from 'date-fns';
import { logger } from '@/app/lib/logger';
import { api } from '@/app/services/api';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Calendar,
  CheckCircle,
  Clock,
  Eye,
  Filter,
  Link,
  RefreshCw,
  Save,
  User,
  XCircle
} from 'lucide-react';
import { useToast } from '@/app/components/Toast';
import { useAdminAuth } from '@/contexts/AdminAuthContext';

interface Appointment {
  id: number;
  user_id: number;
  scheduled_at: string;
  duration_minutes: number;
  meeting_link?: string;
  google_event_id?: string | null;
  status: 'scheduled' | 'confirmed' | 'completed' | 'cancelled';
  timezone: string;
  user: {
    id: number;
    name: string;
    email: string;
  };
  career_plan_purchase: {
    id: number;
    career_plan: {
      id: number;
      title: string;
    };
  };
  hr_user: {
    id: number;
    name: string;
    email: string;
  } | null;
}

const STATUS_FILTERS = ['all', 'scheduled', 'confirmed', 'completed', 'cancelled'] as const;

export default function AdminCareerPlanAppointmentsPage() {
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<(typeof STATUS_FILTERS)[number]>('all');
  const [selectedAppointment, setSelectedAppointment] = useState<Appointment | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [hrUserId, setHrUserId] = useState('');
  const [scheduledAt, setScheduledAt] = useState('');
  const [meetingLink, setMeetingLink] = useState('');
  const [processing, setProcessing] = useState(false);
  const [calStatus, setCalStatus] = useState<{ connected: boolean; email: string }>({ connected: false, email: '' });
  const [statusLoading, setStatusLoading] = useState(true);
  const { addToast } = useToast();
  const { token, isLoading: authLoading, isAuthenticated } = useAdminAuth();

  const getCalendarStatus = useCallback(async () => {
    if (!token) return;
    try {
      setStatusLoading(true);
      const response = await api.get('/auth/google-calendar/status', {
        headers: { 'Authorization': `Bearer ${token}` },
      });
      const payload = response.data?.data ?? response.data ?? {};
      setCalStatus({
        connected: !!payload.connected,
        email: payload.email || '',
      });
      logger.debug('🔗 Google Calendar status:', payload);
    } catch (error: any) {
      logger.error('❌ Failed to fetch Google Calendar status:', error);
      setCalStatus({ connected: false, email: '' });
    } finally {
      setStatusLoading(false);
    }
  }, [token]);

  useEffect(() => {
    if (token) {
      getCalendarStatus();
    }
  }, [token, getCalendarStatus]);

  const handleConnectCalendar = async () => {
    if (!token) return;
    setStatusLoading(true);
    try {
      const response = await api.get('/auth/google-calendar/connect', {
        headers: { 'Authorization': `Bearer ${token}` },
      });
      const payload = response.data?.data ?? response.data ?? {};
      const url = payload.url;
      if (!url) {
        throw new Error('Could not build the Google sign-in link.');
      }
      window.location.href = url;
    } catch (error: any) {
      logger.error('❌ Failed to connect Google Calendar:', error);
      addToast({
        type: 'error',
        title: 'Error',
        message: error.response?.data?.message || error.message || 'Failed to connect Google Calendar',
      });
    } finally {
      setStatusLoading(false);
    }
  };

  const handleDisconnectCalendar = async () => {
    if (!token) return;
    try {
      await api.post('/auth/google-calendar/disconnect', {}, {
        headers: { 'Authorization': `Bearer ${token}` },
      });
      addToast({
        type: 'success',
        title: 'Disconnected',
        message: 'Google Calendar disconnected successfully',
      });
    } catch (error: any) {
      logger.error('❌ Failed to disconnect Google Calendar:', error);
      addToast({
        type: 'error',
        title: 'Error',
        message: error.message || 'Failed to disconnect Google Calendar',
      });
    } finally {
      getCalendarStatus();
    }
  };

  useEffect(() => {
    if (token) {
      fetchAppointments();
    }
  }, [filter, token]);

  const fetchAppointments = async () => {
    if (!token) {
      logger.debug('❌ No token available');
      return;
    }

    try {
      setLoading(true);

      const params = filter !== 'all' ? `?status=${filter}` : '';
      const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';
      const url = `${API_URL}/admin/career-plan-appointments${params}`;

      logger.debug('🔍 Fetching career plan appointments:', {
        url,
        hasToken: !!token,
        tokenLength: token?.length,
      });

      const response = await fetch(url, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Accept': 'application/json',
          'Content-Type': 'application/json',
        },
      });

      const data: any = await response.json();
      logger.debug('📦 Response data:', data);

      if (response.ok && data.success) {
        setAppointments(data.data.data || []);
        logger.debug('✅ Fetched', (data.data.data || []).length, 'appointments');
      } else {
        const errorMessage = data.message || `HTTP ${response.status}: ${response.statusText}`;
        logger.error('❌ API Error:', errorMessage);
        throw new Error(errorMessage);
      }
    } catch (error: any) {
      logger.error('💥 Error fetching appointments:', error);
      addToast({
        type: 'error',
        title: 'Error',
        message: error.message || 'Failed to fetch appointments',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleUpdate = async () => {
    if (!selectedAppointment || !token) {
      addToast({
        type: 'error',
        title: 'Authentication Required',
        message: 'Please log in to access admin panel',
      });
      return;
    }

    const body: Record<string, string | number> = {};
    if (hrUserId.trim() !== '') {
      const id = Number(hrUserId);
      if (isNaN(id) || id <= 0) {
        addToast({
          type: 'error',
          title: 'Invalid HR',
          message: 'HR user ID must be a valid user id number',
        });
        return;
      }
      body.hr_user_id = id;
    }
    if (scheduledAt.trim() !== '') {
      body.scheduled_at = scheduledAt.replace('T', ' ') + ':00';
    }
    if (meetingLink.trim() !== '') {
      body.meeting_link = meetingLink.trim();
    }

    if (Object.keys(body).length === 0) {
      addToast({
        type: 'error',
        title: 'No Changes',
        message: 'Update an HR, slot, or meeting link before saving',
      });
      return;
    }

    try {
      setProcessing(true);
      const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';

      const response = await fetch(`${API_URL}/admin/career-plan-appointments/${selectedAppointment.id}`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Accept': 'application/json',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(body),
      });

      const data: any = await response.json();

      if (response.ok && data.success) {
        addToast({
          type: 'success',
          title: 'Updated',
          message: data.message || 'Appointment updated successfully',
        });
        setShowModal(false);
        fetchAppointments();
      } else {
        throw new Error(data.message || 'Failed to update appointment');
      }
    } catch (error: any) {
      addToast({
        type: 'error',
        title: 'Error',
        message: error.message || 'Failed to update appointment',
      });
    } finally {
      setProcessing(false);
    }
  };

  const handleMarkAsUsed = async () => {
    if (!selectedAppointment || !token) return;

    if (!confirm('Mark this appointment as used? This will consume the career plan session.')) {
      return;
    }

    try {
      setProcessing(true);
      const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';

      const response = await fetch(`${API_URL}/admin/career-plan-appointments/${selectedAppointment.id}`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Accept': 'application/json',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ status: 'completed' }),
      });

      const data: any = await response.json();

      if (response.ok && data.success) {
        addToast({
          type: 'success',
          title: 'Marked as Used',
          message: 'Appointment completed and session consumed',
        });
        setShowModal(false);
        fetchAppointments();
      } else {
        throw new Error(data.message || 'Failed to mark appointment as used');
      }
    } catch (error: any) {
      addToast({
        type: 'error',
        title: 'Error',
        message: error.message || 'Failed to mark appointment as used',
      });
    } finally {
      setProcessing(false);
    }
  };

  const openModal = (appointment: Appointment) => {
    setSelectedAppointment(appointment);
    setHrUserId(appointment.hr_user ? String(appointment.hr_user.id) : '');
    setScheduledAt(toDateTimeLocal(appointment.scheduled_at));
    setMeetingLink(appointment.meeting_link || '');
    setShowModal(true);
  };

  const toDateTimeLocal = (dateString: string) => {
    const d = new Date(dateString);
    if (isNaN(d.getTime())) return '';
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'scheduled':
        return <Badge className="bg-blue-100 text-blue-800"><Clock className="h-3 w-3 mr-1" />Scheduled</Badge>;
      case 'confirmed':
        return <Badge className="bg-green-100 text-green-800"><CheckCircle className="h-3 w-3 mr-1" />Confirmed</Badge>;
      case 'completed':
        return <Badge className="bg-gray-100 text-gray-800"><CheckCircle className="h-3 w-3 mr-1" />Completed</Badge>;
      case 'cancelled':
        return <Badge className="bg-red-100 text-red-800"><XCircle className="h-3 w-3 mr-1" />Cancelled</Badge>;
      default:
        return <Badge>{status}</Badge>;
    }
  };

  const canEdit = (status: string) => status === 'scheduled' || status === 'confirmed';

  if (authLoading || loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading...</p>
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
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Career Plan Appointments</h1>
          <p className="text-gray-600">Manage career plan sessions and assign HR consultants</p>
        </div>

        {/* Google Calendar Connection */}
        <Card className="mb-6 border-teal-200">
          <CardContent className="flex items-center justify-between p-4">
            <div className="flex items-center space-x-4">
              <div className="h-10 w-10 rounded-full bg-teal-100 flex items-center justify-center">
                <Calendar className="h-5 w-5 text-teal-700" />
              </div>
              <div>
                <p className="font-semibold text-gray-900">Google Calendar</p>
                {calStatus.connected ? (
                  <p className="text-sm text-gray-600">
                    ✅ Connected to Google Calendar{calStatus.email ? ` · ${calStatus.email}` : ''}
                  </p>
                ) : (
                  <p className="text-sm text-gray-600">
                    {statusLoading
                      ? 'Checking connection...'
                      : 'Connect the calendar account to auto-generate Google Meet links for appointments.'}
                  </p>
                )}
              </div>
            </div>
            {calStatus.connected ? (
              <Button
                variant="outline"
                size="sm"
                onClick={handleDisconnectCalendar}
                disabled={statusLoading}
                className="border-teal-300 text-teal-700 hover:bg-teal-50"
              >
                Disconnect
              </Button>
            ) : (
              <Button
                size="sm"
                onClick={handleConnectCalendar}
                disabled={statusLoading}
                className="bg-teal-600 hover:bg-teal-700"
              >
                Connect Google Calendar
              </Button>
            )}
          </CardContent>
        </Card>

        {/* Filters */}
        <div className="bg-white p-4 rounded-lg shadow mb-6">
          <div className="flex items-center space-x-4">
            <div className="flex items-center space-x-2">
              <Filter className="h-4 w-4 text-gray-500" />
              <Label className="text-sm font-medium">Filter by status:</Label>
            </div>
            <div className="flex space-x-2">
              {STATUS_FILTERS.map((status) => (
                <Button
                  key={status}
                  variant={filter === status ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setFilter(status)}
                  className="capitalize"
                >
                  {status}
                </Button>
              ))}
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={fetchAppointments}
              className="ml-auto"
            >
              <RefreshCw className="h-4 w-4 mr-2" />
              Refresh
            </Button>
          </div>
        </div>

        {/* Appointments Table */}
        <Card>
          <CardHeader>
            <CardTitle>Appointments ({appointments.length})</CardTitle>
          </CardHeader>
          <CardContent>
            {appointments.length === 0 ? (
              <div className="text-center py-8">
                <p className="text-gray-500">No appointments found</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full table-auto">
                  <thead>
                    <tr className="border-b">
                      <th className="text-left p-2">User</th>
                      <th className="text-left p-2">Plan</th>
                      <th className="text-left p-2">HR</th>
                      <th className="text-left p-2">Slot</th>
                      <th className="text-left p-2">Duration</th>
                      <th className="text-left p-2">Status</th>
                      <th className="text-left p-2">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {appointments.map((appointment) => (
                      <tr key={appointment.id} className="border-b hover:bg-gray-50">
                        <td className="p-2">
                          <div>
                            <p className="font-medium">{appointment.user.name}</p>
                            <p className="text-sm text-gray-500">{appointment.user.email}</p>
                          </div>
                        </td>
                        <td className="p-2">
                          <p className="font-medium">{appointment.career_plan_purchase?.career_plan?.title || 'Career Plan'}</p>
                        </td>
                        <td className="p-2">
                          {appointment.hr_user ? (
                            <div>
                              <p className="font-medium">{appointment.hr_user.name}</p>
                              <p className="text-sm text-gray-500">{appointment.hr_user.email}</p>
                            </div>
                          ) : (
                            <span className="text-sm text-gray-400">Unassigned</span>
                          )}
                        </td>
                        <td className="p-2">
                          <span className="text-sm">{format(new Date(appointment.scheduled_at), 'MMM d, yyyy h:mm a')}</span>
                        </td>
                        <td className="p-2">
                          <span className="text-sm">{appointment.duration_minutes} min</span>
                        </td>
                        <td className="p-2">
                          {getStatusBadge(appointment.status)}
                        </td>
                        <td className="p-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => openModal(appointment)}
                          >
                            <Eye className="h-4 w-4 mr-1" />
                            View
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Modal for viewing and editing appointments */}
        {showModal && selectedAppointment && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white p-6 rounded-lg max-w-lg w-full mx-4 max-h-[90vh] overflow-y-auto">
              <h3 className="text-xl font-bold mb-4">Appointment Details</h3>

              <div className="space-y-4 mb-6">
                <div>
                  <Label className="text-sm font-medium text-gray-600">User</Label>
                  <p className="font-medium">{selectedAppointment.user.name}</p>
                  <p className="text-sm text-gray-500">{selectedAppointment.user.email}</p>
                </div>

                <div>
                  <Label className="text-sm font-medium text-gray-600">Plan</Label>
                  <p className="font-medium">{selectedAppointment.career_plan_purchase?.career_plan?.title || 'Career Plan'}</p>
                </div>

                <div>
                  <Label className="text-sm font-medium text-gray-600">Status</Label>
                  <div className="mt-1">{getStatusBadge(selectedAppointment.status)}</div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label className="text-sm font-medium text-gray-600">Scheduled At</Label>
                    <p className="font-medium">{format(new Date(selectedAppointment.scheduled_at), 'MMM d, yyyy h:mm a')}</p>
                  </div>
                  <div>
                    <Label className="text-sm font-medium text-gray-600">Duration</Label>
                    <p className="font-medium">{selectedAppointment.duration_minutes} minutes</p>
                  </div>
                </div>

                <div>
                  <Label className="text-sm font-medium text-gray-600">HR Consultant</Label>
                  {selectedAppointment.hr_user ? (
                    <p className="font-medium">{selectedAppointment.hr_user.name} ({selectedAppointment.hr_user.email})</p>
                  ) : (
                    <p className="text-sm text-gray-400">Unassigned</p>
                  )}
                </div>

                {selectedAppointment.meeting_link && (
                  <div>
                    <Label className="text-sm font-medium text-gray-600">Meeting Link</Label>
                    <p className="flex items-center gap-4">
                      <a
                        href={selectedAppointment.meeting_link}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-blue-600 hover:text-blue-800 flex items-center"
                      >
                        <Link className="h-3 w-3 mr-1" />
                        Google Meet
                      </a>
                    </p>
                  </div>
                )}

                {selectedAppointment.google_event_id && (
                  <div>
                    <Badge className="bg-purple-100 text-purple-800">
                      <Calendar className="h-3 w-3 mr-1" />
                      Auto-scheduled (Google Calendar)
                    </Badge>
                  </div>
                )}

                {canEdit(selectedAppointment.status) && (
                  <>
                    <div className="border-t pt-4 space-y-4">
                      <div>
                        <Label htmlFor="hr-user-id" className="text-sm font-medium">
                          Assign HR (User ID)
                        </Label>
                        <div className="relative mt-1">
                          <User className="h-4 w-4 text-gray-400 absolute left-3 top-3" />
                          <Input
                            id="hr-user-id"
                            type="number"
                            value={hrUserId}
                            onChange={(e) => setHrUserId(e.target.value)}
                            placeholder="Enter HR user id"
                            className="pl-9"
                          />
                        </div>
                        <p className="text-xs text-gray-500 mt-1">Enter the numeric user id of the HR consultant</p>
                      </div>

                      <div>
                        <Label htmlFor="scheduled-at" className="text-sm font-medium">
                          Edit Slot
                        </Label>
                        <div className="relative mt-1">
                          <Calendar className="h-4 w-4 text-gray-400 absolute left-3 top-3" />
                          <Input
                            id="scheduled-at"
                            type="datetime-local"
                            value={scheduledAt}
                            onChange={(e) => setScheduledAt(e.target.value)}
                            className="pl-9"
                          />
                        </div>
                      </div>

                      <div>
                        <Label htmlFor="meeting-link" className="text-sm font-medium">
                          Meeting Link
                        </Label>
                        <div className="relative mt-1">
                          <Link className="h-4 w-4 text-gray-400 absolute left-3 top-3" />
                          <Input
                            id="meeting-link"
                            type="url"
                            value={meetingLink}
                            onChange={(e) => setMeetingLink(e.target.value)}
                            placeholder="https://meet.example.com/..."
                            className="pl-9"
                          />
                        </div>
                      </div>
                    </div>
                  </>
                )}
              </div>

              <div className="flex space-x-3">
                <Button
                  variant="outline"
                  onClick={() => setShowModal(false)}
                  className="flex-1"
                >
                  Close
                </Button>

                {canEdit(selectedAppointment.status) && (
                  <>
                    <Button
                      variant="outline"
                      onClick={handleUpdate}
                      disabled={processing}
                      className="flex-1 border-blue-300 text-blue-600 hover:bg-blue-50"
                    >
                      <Save className="h-4 w-4 mr-2" />
                      Save Changes
                    </Button>
                    <Button
                      onClick={handleMarkAsUsed}
                      disabled={processing}
                      className="flex-1 bg-green-600 hover:bg-green-700"
                    >
                      <CheckCircle className="h-4 w-4 mr-2" />
                      Mark as Used
                    </Button>
                  </>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
