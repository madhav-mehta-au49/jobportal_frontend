import { logger } from '@/app/lib/logger';
// Remove axios import, use native fetch for ISR support
const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';

export interface SuccessStory {
  id: number;
  name: string;
  role: string;
  company: string;
  quote: string;
  image_url: string;
  is_active: boolean;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

/**
 * Field Mapping (Backend → Frontend Display):
 * - name → candidate name (story.name)
 * - role → job title (story.role)
 * - quote → testimonial content (story.quote)
 * - image_url → candidate image (story.image_url)
 */

export interface SuccessStoriesResponse {
  status: string;
  data: SuccessStory[];
}

export const successStoryService = {
  // Get all active success stories for public display
  async getActiveStories(limit?: number): Promise<SuccessStoriesResponse> {
    try {
      const params = limit ? `?limit=${limit}` : '';
      const response = await fetch(`${API_URL}/success-stories${params}`, {
        method: 'GET',
        headers: {
          'Accept': 'application/json',
          'Content-Type': 'application/json',
        },
        next: { revalidate: 1800 } // ISR: Revalidate every 30 minutes
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      return data;
    } catch (error) {
      logger.error('Error fetching success stories:', error);
      // Return empty array instead of throwing (consistent error handling)
      return {
        status: 'error',
        data: []
      };
    }
  },

  // Get a specific success story
  async getStory(id: number): Promise<{ status: string; data: SuccessStory }> {
    try {
      const response = await fetch(`${API_URL}/success-stories/${id}`, {
        method: 'GET',
        headers: {
          'Accept': 'application/json',
          'Content-Type': 'application/json',
        },
        next: { revalidate: 3600 } // ISR: Revalidate every 1 hour for individual stories
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      return data;
    } catch (error) {
      logger.error('Error fetching success story:', error);
      throw error; // Individual story can throw (not used in homepage)
    }
  }
};

export default successStoryService;
