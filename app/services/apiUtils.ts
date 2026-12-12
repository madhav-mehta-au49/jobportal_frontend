/**
 * Common API Utilities
 * 
 * Shared utility functions for API operations.
 * Reduces duplication across services.
 * 
 * Features:
 * - Pagination helpers
 * - Query parameter builders
 * - Response transformers
 * - Common filters
 * - Sort utilities
 */

export interface PaginationParams {
  page?: number;
  per_page?: number;
  limit?: number;
}

export interface SortParams {
  sort?: string;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface FilterParams {
  search?: string;
  status?: string;
  dateFrom?: string;
  dateTo?: string;
  [key: string]: any;
}

export interface PaginatedResponse<T> {
  data: T[];
  pagination: {
    current_page: number;
    per_page: number;
    total: number;
    last_page: number;
    from?: number;
    to?: number;
  };
}

/**
 * Build query parameters object
 */
export function buildQueryParams(
  params?: PaginationParams & SortParams & FilterParams
): Record<string, any> {
  if (!params) return {};
  
  const queryParams: Record<string, any> = {};
  
  // Pagination
  if (params.page) queryParams.page = params.page;
  if (params.per_page) queryParams.per_page = params.per_page;
  if (params.limit) queryParams.limit = params.limit;
  
  // Sorting
  if (params.sort) queryParams.sort = params.sort;
  if (params.sortBy) queryParams.sortBy = params.sortBy;
  if (params.sortOrder) queryParams.sortOrder = params.sortOrder;
  
  // Filtering
  if (params.search) queryParams.search = params.search;
  if (params.status) queryParams.status = params.status;
  if (params.dateFrom) queryParams.dateFrom = params.dateFrom;
  if (params.dateTo) queryParams.dateTo = params.dateTo;
  
  // Additional params
  Object.keys(params).forEach(key => {
    if (
      !['page', 'per_page', 'limit', 'sort', 'sortBy', 'sortOrder', 'search', 'status', 'dateFrom', 'dateTo'].includes(key) &&
      params[key] !== undefined &&
      params[key] !== null
    ) {
      queryParams[key] = params[key];
    }
  });
  
  return queryParams;
}

/**
 * Transform paginated API response to standard format
 */
export function transformPaginatedResponse<T>(response: any): PaginatedResponse<T> {
  // Handle Laravel pagination format
  if (response.data && Array.isArray(response.data)) {
    return {
      data: response.data,
      pagination: {
        current_page: response.current_page || response.page || 1,
        per_page: response.per_page || response.limit || 10,
        total: response.total || response.count || 0,
        last_page: response.last_page || response.pages || 1,
        from: response.from,
        to: response.to
      }
    };
  }
  
  // Handle simple array response
  if (Array.isArray(response)) {
    return {
      data: response as T[],
      pagination: {
        current_page: 1,
        per_page: response.length,
        total: response.length,
        last_page: 1
      }
    };
  }
  
  // Return as-is if format is unknown
  return response as PaginatedResponse<T>;
}

/**
 * Build search query string
 */
export function buildSearchQuery(
  searchTerm: string,
  fields: string[]
): string {
  if (!searchTerm || !fields.length) return '';
  
  return fields
    .map(field => `${field}:*${searchTerm}*`)
    .join(',');
}

/**
 * Build date range filter
 */
export function buildDateRangeFilter(
  startDate?: string | Date,
  endDate?: string | Date
): { start_date?: string; end_date?: string } {
  const filter: { start_date?: string; end_date?: string } = {};
  
  if (startDate) {
    filter.start_date = typeof startDate === 'string' 
      ? startDate 
      : startDate.toISOString().split('T')[0];
  }
  
  if (endDate) {
    filter.end_date = typeof endDate === 'string'
      ? endDate
      : endDate.toISOString().split('T')[0];
  }
  
  return filter;
}

/**
 * Extract IDs from array of objects
 */
export function extractIds<T extends { id: string | number }>(
  items: T[]
): Array<string | number> {
  return items.map(item => item.id);
}

/**
 * Group items by a property
 */
export function groupBy<T>(
  items: T[],
  key: keyof T
): Record<string, T[]> {
  return items.reduce((groups, item) => {
    const groupKey = String(item[key]);
    if (!groups[groupKey]) {
      groups[groupKey] = [];
    }
    groups[groupKey].push(item);
    return groups;
  }, {} as Record<string, T[]>);
}

/**
 * Convert object to FormData (for file uploads)
 */
export function toFormData(
  data: Record<string, any>,
  formData: FormData = new FormData(),
  parentKey?: string
): FormData {
  Object.keys(data).forEach(key => {
    const value = data[key];
    const formKey = parentKey ? `${parentKey}[${key}]` : key;
    
    if (value === null || value === undefined) {
      return;
    }
    
    if (value instanceof File) {
      formData.append(formKey, value);
    } else if (value instanceof Blob) {
      formData.append(formKey, value);
    } else if (Array.isArray(value)) {
      value.forEach((item, index) => {
        if (item === null || item === undefined) {
          return;
        }
        if (typeof item === 'object' && !(item instanceof File) && !(item instanceof Blob)) {
          toFormData(item, formData, `${formKey}[${index}]`);
        } else if (item instanceof File || item instanceof Blob) {
          formData.append(`${formKey}[${index}]`, item);
        } else {
          formData.append(`${formKey}[${index}]`, String(item));
        }
      });
    } else if (typeof value === 'object') {
      toFormData(value, formData, formKey);
    } else {
      formData.append(formKey, String(value));
    }
  });
  
  return formData;
}

/**
 * Debounce function for API calls
 */
export function debounce<T extends (...args: any[]) => any>(
  func: T,
  delay: number
): (...args: Parameters<T>) => void {
  let timeoutId: NodeJS.Timeout;
  
  return (...args: Parameters<T>) => {
    clearTimeout(timeoutId);
    timeoutId = setTimeout(() => func(...args), delay);
  };
}

/**
 * Retry failed API request
 */
export async function retryRequest<T>(
  request: () => Promise<T>,
  maxRetries: number = 3,
  delay: number = 1000
): Promise<T> {
  let lastError: Error;
  
  for (let i = 0; i < maxRetries; i++) {
    try {
      return await request();
    } catch (error) {
      lastError = error as Error;
      
      // Don't retry on client errors (4xx)
      if ((error as any).response?.status >= 400 && (error as any).response?.status < 500) {
        throw error;
      }
      
      // Wait before retrying
      if (i < maxRetries - 1) {
        await new Promise(resolve => setTimeout(resolve, delay * (i + 1)));
      }
    }
  }
  
  throw lastError!;
}

/**
 * Batch API requests with concurrency limit
 */
export async function batchRequests<T, R>(
  items: T[],
  requestFn: (item: T) => Promise<R>,
  concurrency: number = 5
): Promise<R[]> {
  const results: R[] = [];
  const chunks: T[][] = [];
  
  // Split items into chunks
  for (let i = 0; i < items.length; i += concurrency) {
    chunks.push(items.slice(i, i + concurrency));
  }
  
  // Process chunks sequentially, items within chunk in parallel
  for (const chunk of chunks) {
    const chunkResults = await Promise.all(chunk.map(requestFn));
    results.push(...chunkResults);
  }
  
  return results;
}

/**
 * Convert camelCase to snake_case for API
 */
export function toSnakeCase(obj: Record<string, any>): Record<string, any> {
  const result: Record<string, any> = {};
  
  Object.keys(obj).forEach(key => {
    const snakeKey = key.replace(/([A-Z])/g, '_$1').toLowerCase();
    result[snakeKey] = obj[key];
  });
  
  return result;
}

/**
 * Convert snake_case to camelCase from API
 */
export function toCamelCase(obj: Record<string, any>): Record<string, any> {
  const result: Record<string, any> = {};
  
  Object.keys(obj).forEach(key => {
    const camelKey = key.replace(/_([a-z])/g, (_, letter) => letter.toUpperCase());
    result[camelKey] = obj[key];
  });
  
  return result;
}
