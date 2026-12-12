/**
 * Career Resource Service - Handles API calls for career resources
 */
import { createAxiosInstance } from '@/app/lib/authErrorHandler';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';

// Create axios instance using centralized factory (includes error handling interceptors)
const api = createAxiosInstance({
  baseURL: API_BASE_URL,
  contextName: 'app/services/resources/resourceService.ts',
});

interface CareerResource {
  id: string;
  title: string;
  description: string;
  content?: string;
  author?: string;
  image_url?: string;
  external_link?: string;
  is_featured: boolean;
  category?: string;
  created_at?: string;
  updated_at?: string;
}

interface ResourcesResponse {
  data: CareerResource[];
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
}

interface ResourceFilters {
  featured?: boolean;
  category?: string;
  page?: number;
  per_page?: number;
}

export const resourceService = {
  /**
   * Get a list of career resources with optional filters
   */
  async getResources(filters: ResourceFilters = {}): Promise<ResourcesResponse> {
    const { data } = await api.get('/resources', { params: filters });
    return data;
  },

  /**
   * Get a list of featured career resources
   */
  async getFeaturedResources(): Promise<CareerResource[]> {
    const { data } = await api.get('/resources/featured');
    return data;
  },

  /**
   * Get a single career resource by ID
   */
  async getResource(id: string): Promise<CareerResource> {
    const { data } = await api.get(`/resources/${id}`);
    return data;
  },
  
  /**
   * Get a single career resource by ID and slug
   */
  async getResourceBySlug(id: string, slug: string): Promise<CareerResource> {
    const { data } = await api.get(`/resources/articles/${id}/${slug}`);
    return data;
  },

  /**
   * Create a new career resource
   */
  async createResource(resource: Omit<CareerResource, 'id'>): Promise<CareerResource> {
    const { data } = await api.post('/resources', resource);
    return data;
  },

  /**
   * Update an existing career resource
   */
  async updateResource(id: string, resource: Partial<CareerResource>): Promise<CareerResource> {
    const { data } = await api.put(`/resources/${id}`, resource);
    return data;
  },

  /**
   * Delete a career resource
   */
  async deleteResource(id: string): Promise<void> {
    await api.delete(`/resources/${id}`);
  }
};
