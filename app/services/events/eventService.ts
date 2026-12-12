/**
 * Event Service - Handles API calls for events
 */
import { createAxiosInstance } from '@/app/lib/authErrorHandler';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';

// Create axios instance using centralized factory (includes error handling interceptors)
const api = createAxiosInstance({
  baseURL: API_BASE_URL,
  contextName: 'app/services/events/eventService.ts',
});

interface Event {
  id: string;
  title: string;
  description?: string;
  event_date: string;
  location?: string;
  is_virtual: boolean;
  registration_link?: string;
  image_url?: string;
  is_featured: boolean;
  created_at?: string;
  updated_at?: string;
}

interface EventsResponse {
  data: Event[];
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
}

interface EventFilters {
  featured?: boolean;
  upcoming?: boolean;
  page?: number;
  per_page?: number;
}

export const eventService = {
  /**
   * Get a list of events with optional filters
   */
  async getEvents(filters: EventFilters = {}): Promise<EventsResponse> {
    const { data } = await api.get('/events', { params: filters });
    return data;
  },

  /**
   * Get a list of featured events
   */
  async getFeaturedEvents(): Promise<Event[]> {
    const { data } = await api.get('/events/featured');
    return data;
  },

  /**
   * Get a single event by ID
   */
  async getEvent(id: string): Promise<Event> {
    const { data } = await api.get(`/events/${id}`);
    return data;
  },

  /**
   * Create a new event
   */
  async createEvent(event: Omit<Event, 'id'>): Promise<Event> {
    const { data } = await api.post('/events', event);
    return data;
  },

  /**
   * Update an existing event
   */
  async updateEvent(id: string, event: Partial<Event>): Promise<Event> {
    const { data } = await api.put(`/events/${id}`, event);
    return data;
  },

  /**
   * Delete an event
   */
  async deleteEvent(id: string): Promise<void> {
    await api.delete(`/events/${id}`);
  }
};
