"use client";

import { useState, useCallback } from 'react';
import { logger } from '@/app/lib/logger';
import { eventService } from '@/app/services/events/eventService';

export interface Event {
  id: string;
  title: string;
  description?: string;
  event_date: string;
  location?: string;
  is_virtual: boolean;
  registration_link?: string;
  image_url?: string;
  is_featured: boolean;
}

export interface EventsFilter {
  featured?: boolean;
  upcoming?: boolean;
  page?: number;
  per_page?: number;
}

export function useEvents() {
  const [events, setEvents] = useState<Event[]>([]);
  const [featuredEvents, setFeaturedEvents] = useState<Event[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [pagination, setPagination] = useState({
    currentPage: 1,
    totalPages: 1,
    totalItems: 0
  });

  const fetchEvents = useCallback(async (filters: EventsFilter = {}) => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await eventService.getEvents(filters);
      setEvents(response.data);
      setPagination({
        currentPage: response.current_page,
        totalPages: response.last_page,
        totalItems: response.total
      });
    } catch (err) {
      setError('Failed to fetch events');
      logger.error(err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const fetchFeaturedEvents = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await eventService.getFeaturedEvents();
      setFeaturedEvents(data);
    } catch (err) {
      setError('Failed to fetch featured events');
      logger.error(err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const getEvent = useCallback(async (id: string) => {
    setIsLoading(true);
    setError(null);
    try {
      return await eventService.getEvent(id);
    } catch (err) {
      setError('Failed to fetch event details');
      logger.error(err);
      return null;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const createEvent = useCallback(async (event: Omit<Event, 'id'>) => {
    setIsLoading(true);
    setError(null);
    try {
      const createdEvent = await eventService.createEvent(event);
      return createdEvent;
    } catch (err) {
      setError('Failed to create event');
      logger.error(err);
      return null;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const updateEvent = useCallback(async (id: string, event: Partial<Event>) => {
    setIsLoading(true);
    setError(null);
    try {
      const updatedEvent = await eventService.updateEvent(id, event);
      return updatedEvent;
    } catch (err) {
      setError('Failed to update event');
      logger.error(err);
      return null;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const deleteEvent = useCallback(async (id: string) => {
    setIsLoading(true);
    setError(null);
    try {
      await eventService.deleteEvent(id);
      return true;
    } catch (err) {
      setError('Failed to delete event');
      logger.error(err);
      return false;
    } finally {
      setIsLoading(false);
    }
  }, []);

  return {
    events,
    featuredEvents,
    isLoading,
    error,
    pagination,
    fetchEvents,
    fetchFeaturedEvents,
    getEvent,
    createEvent,
    updateEvent,
    deleteEvent
  };
}
