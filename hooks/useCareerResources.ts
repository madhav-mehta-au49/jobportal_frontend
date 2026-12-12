"use client";

import { useState, useCallback } from 'react';
import { logger } from '@/app/lib/logger';
import { resourceService } from '@/app/services/resources/resourceService';

export interface CareerResource {
  id: string;
  title: string;
  description: string;
  content?: string;
  author?: string;
  image_url?: string;
  external_link?: string;
  is_featured: boolean;
  category?: string;
}

export interface ResourceFilter {
  featured?: boolean;
  category?: string;
  page?: number;
  per_page?: number;
}

export function useCareerResources() {
  const [resources, setResources] = useState<CareerResource[]>([]);
  const [featuredResources, setFeaturedResources] = useState<CareerResource[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [pagination, setPagination] = useState({
    currentPage: 1,
    totalPages: 1,
    totalItems: 0
  });

  const fetchResources = useCallback(async (filters: ResourceFilter = {}) => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await resourceService.getResources(filters);
      setResources(response.data);
      setPagination({
        currentPage: response.current_page,
        totalPages: response.last_page,
        totalItems: response.total
      });
    } catch (err) {
      setError('Failed to fetch career resources');
      logger.error(err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const fetchFeaturedResources = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await resourceService.getFeaturedResources();
      setFeaturedResources(data);
    } catch (err) {
      setError('Failed to fetch featured resources');
      logger.error(err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const getResource = useCallback(async (id: string) => {
    setIsLoading(true);
    setError(null);
    try {
      return await resourceService.getResource(id);
    } catch (err) {
      setError('Failed to fetch resource details');
      logger.error(err);
      return null;
    } finally {
      setIsLoading(false);
    }
  }, []);
  
  const getResourceBySlug = useCallback(async (id: string, slug: string) => {
    setIsLoading(true);
    setError(null);
    try {
      return await resourceService.getResourceBySlug(id, slug);
    } catch (err) {
      setError('Failed to fetch resource details');
      logger.error(err);
      return null;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const createResource = useCallback(async (resource: Omit<CareerResource, 'id'>) => {
    setIsLoading(true);
    setError(null);
    try {
      const createdResource = await resourceService.createResource(resource);
      return createdResource;
    } catch (err) {
      setError('Failed to create resource');
      logger.error(err);
      return null;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const updateResource = useCallback(async (id: string, resource: Partial<CareerResource>) => {
    setIsLoading(true);
    setError(null);
    try {
      const updatedResource = await resourceService.updateResource(id, resource);
      return updatedResource;
    } catch (err) {
      setError('Failed to update resource');
      logger.error(err);
      return null;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const deleteResource = useCallback(async (id: string) => {
    setIsLoading(true);
    setError(null);
    try {
      await resourceService.deleteResource(id);
      return true;
    } catch (err) {
      setError('Failed to delete resource');
      logger.error(err);
      return false;
    } finally {
      setIsLoading(false);
    }
  }, []);

  return {
    resources,
    featuredResources,
    isLoading,
    error,
    pagination,
    fetchResources,
    fetchFeaturedResources,
    getResource,
    getResourceBySlug,
    createResource,
    updateResource,
    deleteResource
  };
}
