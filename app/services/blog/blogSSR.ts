/**
 * Blog SSR Service
 * 
 * Server-side data fetching service for blog pages with:
 * - Request timeout handling (8s)
 * - ISR cache configuration
 * - Consistent error handling
 * - Type-safe responses
 * 
 * Architecture Note:
 * - Uses native fetch() for SSR/ISR (Next.js pattern)
 * - Client-side services use Axios (api.ts, jobService.ts)
 * - Follows same pattern as other SSR pages (j/[code], c/[code])
 */

import { logger } from '@/app/lib/logger';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';
const DEFAULT_TIMEOUT = 8000; // 8 seconds

interface FetchOptions {
  revalidate?: number;
  tags?: string[];
}

// API Response Types
interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
}

interface BlogCategoryResponse {
  category: {
    id: number;
    name: string;
    slug: string;
    description?: string;
    blog_count?: number;
  };
  blogs: any[];
  pagination: {
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
  };
}

/**
 * Create fetch with timeout
 */
function fetchWithTimeout(url: string, options: RequestInit & { next?: any }, timeout: number = DEFAULT_TIMEOUT): Promise<Response> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeout);

  return fetch(url, {
    ...options,
    signal: controller.signal,
  }).finally(() => {
    clearTimeout(timeoutId);
  });
}

/**
 * Fetch blog author data
 */
export async function fetchBlogAuthor(slug: string, options?: FetchOptions) {
  try {
    const response = await fetchWithTimeout(
      `${API_URL}/blog/author/${slug}`,
      {
        next: {
          revalidate: options?.revalidate ?? 1800,
          tags: options?.tags ?? ['blog-authors', `blog-author-${slug}`]
        }
      }
    );

    if (!response.ok) {
      if (response.status === 404) {
        return null;
      }
      throw new Error(`Failed to fetch author data: ${response.status}`);
    }

    return await response.json();
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') {
      throw new Error('Request timeout: Author data took too long to fetch');
    }
    throw error;
  }
}

/**
 * Fetch blog tag data
 */
export async function fetchBlogTag(slug: string, options?: FetchOptions) {
  try {
    const response = await fetchWithTimeout(
      `${API_URL}/blog/tag/${slug}`,
      {
        next: {
          revalidate: options?.revalidate ?? 1800,
          tags: options?.tags ?? ['blog-tags', `blog-tag-${slug}`]
        }
      }
    );

    if (!response.ok) {
      if (response.status === 404) {
        return null;
      }
      throw new Error(`Failed to fetch tag data: ${response.status}`);
    }

    return await response.json();
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') {
      throw new Error('Request timeout: Tag data took too long to fetch');
    }
    throw error;
  }
}

/**
 * Fetch blog category data
 */
export async function fetchBlogCategory(slug: string, options?: FetchOptions) {
  try {
    const response = await fetchWithTimeout(
      `${API_URL}/blog/category/${slug}`,
      {
        next: {
          revalidate: options?.revalidate ?? 3600,
          tags: options?.tags ?? ['blog-categories', `blog-category-${slug}`]
        }
      }
    );

    if (!response.ok) {
      if (response.status === 404) {
        return null;
      }
      throw new Error(`Failed to fetch category data: ${response.status}`);
    }

    const apiResponse = await response.json() as ApiResponse<BlogCategoryResponse>;
    
    // Handle Laravel API response structure
    if (!apiResponse.success || !apiResponse.data) {
      throw new Error('Invalid API response structure');
    }

    return apiResponse.data;
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') {
      throw new Error('Request timeout: Category data took too long to fetch');
    }
    throw error;
  }
}

/**
 * Fetch blog authors list
 */
export async function fetchBlogAuthors(options?: FetchOptions & { perPage?: number }) {
  try {
    const perPage = options?.perPage ?? 50;
    const response = await fetchWithTimeout(
      `${API_URL}/blog/authors?per_page=${perPage}`,
      {
        next: {
          revalidate: options?.revalidate ?? 3600,
          tags: options?.tags ?? ['blog-authors']
        }
      }
    );

    if (!response.ok) {
      return [];
    }

    const data = await response.json() as { data?: any[] };
    return data.data || [];
  } catch (error) {
    console.error('Error fetching blog authors:', error);
    return [];
  }
}

/**
 * Fetch blog tags list
 */
export async function fetchBlogTags(options?: FetchOptions & { perPage?: number }) {
  try {
    const perPage = options?.perPage ?? 50;
    const response = await fetchWithTimeout(
      `${API_URL}/blog/tags?per_page=${perPage}`,
      {
        next: {
          revalidate: options?.revalidate ?? 3600,
          tags: options?.tags ?? ['blog-tags']
        }
      }
    );

    if (!response.ok) {
      return [];
    }

    const data = await response.json() as { data?: any[] };
    return data.data || [];
  } catch (error) {
    console.error('Error fetching blog tags:', error);
    return [];
  }
}

/**
 * Fetch blog categories list
 */
export async function fetchBlogCategories(options?: FetchOptions) {
  try {
    const response = await fetchWithTimeout(
      `${API_URL}/blog/categories`,
      {
        next: {
          revalidate: options?.revalidate ?? 3600,
          tags: options?.tags ?? ['blog-categories']
        }
      }
    );

    if (!response.ok) {
      return [];
    }

    const apiResponse = await response.json() as { data?: any[] } | any[];
    const categories = (apiResponse as any)?.data || (apiResponse as any[]) || [];
    
    return categories.slice(0, 10);
  } catch (error) {
    console.error('Error fetching blog categories:', error);
    return [];
  }
}
