/**
 * CRUD Service Factory
 * 
 * Generic factory for creating type-safe CRUD service functions.
 * Reduces code duplication across services with similar patterns.
 * 
 * Features:
 * - Generic CRUD operations (get, list, create, update, delete)
 * - Type-safe with TypeScript generics
 * - Consistent error handling
 * - Automatic response unwrapping
 * - Support for nested resources (e.g., /candidates/:id/experiences)
 * - Custom endpoint configuration
 * 
 * Usage:
 * ```typescript
 * // Simple resource
 * const jobService = createCrudService<Job>('/jobs');
 * await jobService.list();
 * await jobService.get(123);
 * 
 * // Nested resource
 * const experienceService = createCrudService<Experience>(
 *   '/candidates/:candidateId/experiences',
 *   { parentIdParam: 'candidateId' }
 * );
 * await experienceService.list({ candidateId: '123' });
 * ```
 */

import { apiClient } from './api';
import { AxiosRequestConfig } from 'axios';

export interface CrudServiceConfig {
  // Name of parent ID parameter for nested resources
  parentIdParam?: string;
  // Base URL override
  baseUrl?: string;
  // Response data path (default: 'data')
  dataPath?: string;
}

export interface ListParams {
  [key: string]: any;
  page?: number;
  per_page?: number;
  sort?: string;
}

export interface CrudService<T> {
  list: (params?: ListParams) => Promise<T[]>;
  get: (id: string | number, params?: any) => Promise<T>;
  create: (data: Partial<T>) => Promise<T>;
  update: (id: string | number, data: Partial<T>) => Promise<T>;
  delete: (id: string | number) => Promise<void>;
  // Custom endpoint support
  custom: <R = any>(path: string, method: 'GET' | 'POST' | 'PUT' | 'DELETE', data?: any) => Promise<R>;
}

/**
 * Extract data from response based on config
 */
function extractData(response: any, dataPath?: string): any {
  if (!dataPath) {
    return response.data?.data || response.data;
  }
  
  const parts = dataPath.split('.');
  let data = response.data;
  
  for (const part of parts) {
    data = data?.[part];
  }
  
  return data;
}

/**
 * Resolve endpoint with parameters
 */
function resolveEndpoint(endpoint: string, params?: any): string {
  if (!params) return endpoint;
  
  let resolved = endpoint;
  
  // Replace :paramName with actual values
  Object.keys(params).forEach(key => {
    resolved = resolved.replace(`:${key}`, String(params[key]));
  });
  
  return resolved;
}

/**
 * Create a CRUD service for a resource
 */
export function createCrudService<T>(
  endpoint: string,
  config: CrudServiceConfig = {}
): CrudService<T> {
  const { dataPath = 'data' } = config;
  
  return {
    /**
     * List all resources
     */
    async list(params: ListParams = {}): Promise<T[]> {
      const resolvedEndpoint = resolveEndpoint(endpoint, params);
      const response = await apiClient.get(resolvedEndpoint, { params });
      return extractData(response, dataPath);
    },

    /**
     * Get single resource by ID
     */
    async get(id: string | number, params?: any): Promise<T> {
      const resolvedEndpoint = resolveEndpoint(endpoint, params);
      const response = await apiClient.get(`${resolvedEndpoint}/${id}`);
      return extractData(response, dataPath);
    },

    /**
     * Create new resource
     */
    async create(data: Partial<T>): Promise<T> {
      const resolvedEndpoint = resolveEndpoint(endpoint, data);
      const response = await apiClient.post(resolvedEndpoint, data);
      return extractData(response, dataPath);
    },

    /**
     * Update existing resource
     */
    async update(id: string | number, data: Partial<T>): Promise<T> {
      const resolvedEndpoint = resolveEndpoint(endpoint, data);
      const response = await apiClient.put(`${resolvedEndpoint}/${id}`, data);
      return extractData(response, dataPath);
    },

    /**
     * Delete resource
     */
    async delete(id: string | number): Promise<void> {
      const resolvedEndpoint = resolveEndpoint(endpoint, { id });
      await apiClient.delete(`${resolvedEndpoint}/${id}`);
    },

    /**
     * Custom endpoint call
     */
    async custom<R = any>(
      path: string,
      method: 'GET' | 'POST' | 'PUT' | 'DELETE',
      data?: any
    ): Promise<R> {
      const resolvedEndpoint = resolveEndpoint(endpoint, data);
      const fullPath = `${resolvedEndpoint}${path}`;
      
      let response;
      switch (method) {
        case 'GET':
          response = await apiClient.get(fullPath, { params: data });
          break;
        case 'POST':
          response = await apiClient.post(fullPath, data);
          break;
        case 'PUT':
          response = await apiClient.put(fullPath, data);
          break;
        case 'DELETE':
          response = await apiClient.delete(fullPath);
          break;
      }
      
      return extractData(response, dataPath);
    }
  };
}

/**
 * Create a nested CRUD service (e.g., /candidates/:candidateId/experiences)
 */
export function createNestedCrudService<T>(
  baseEndpoint: string,
  nestedResource: string,
  config: CrudServiceConfig = {}
): {
  list: (parentId: string | number, params?: ListParams) => Promise<T[]>;
  get: (parentId: string | number, id: string | number) => Promise<T>;
  create: (parentId: string | number, data: Partial<T>) => Promise<T>;
  update: (parentId: string | number, id: string | number, data: Partial<T>) => Promise<T>;
  delete: (parentId: string | number, id: string | number) => Promise<void>;
} {
  const { dataPath = 'data' } = config;
  const endpoint = `${baseEndpoint}/:parentId/${nestedResource}`;
  
  return {
    async list(parentId: string | number, params: ListParams = {}): Promise<T[]> {
      const resolvedEndpoint = resolveEndpoint(endpoint, { parentId });
      const response = await apiClient.get(resolvedEndpoint, { params });
      return extractData(response, dataPath);
    },

    async get(parentId: string | number, id: string | number): Promise<T> {
      const resolvedEndpoint = resolveEndpoint(endpoint, { parentId });
      const response = await apiClient.get(`${resolvedEndpoint}/${id}`);
      return extractData(response, dataPath);
    },

    async create(parentId: string | number, data: Partial<T>): Promise<T> {
      const resolvedEndpoint = resolveEndpoint(endpoint, { parentId });
      const response = await apiClient.post(resolvedEndpoint, data);
      return extractData(response, dataPath);
    },

    async update(parentId: string | number, id: string | number, data: Partial<T>): Promise<T> {
      const resolvedEndpoint = resolveEndpoint(endpoint, { parentId });
      const response = await apiClient.put(`${resolvedEndpoint}/${id}`, data);
      return extractData(response, dataPath);
    },

    async delete(parentId: string | number, id: string | number): Promise<void> {
      const resolvedEndpoint = resolveEndpoint(endpoint, { parentId });
      await apiClient.delete(`${resolvedEndpoint}/${id}`);
    }
  };
}

/**
 * Create a service with common actions (like/save/follow)
 */
export function createActionService(
  endpoint: string,
  actions: string[]
): Record<string, (id: string | number, data?: any) => Promise<any>> {
  const service: Record<string, (id: string | number, data?: any) => Promise<any>> = {};
  
  actions.forEach(action => {
    service[action] = async (id: string | number, data?: any) => {
      const response = await apiClient.post(`${endpoint}/${id}/${action}`, data);
      return response.data?.data || response.data;
    };
  });
  
  return service;
}
