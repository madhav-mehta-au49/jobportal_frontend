/**
 * Admin Services - Skills Management & Report Management
 * Centralized service layer for admin operations
 * 
 * @author Tech Lead
 * @version 1.0.0
 */

import axios, { AxiosInstance } from 'axios';
import { handle401Error } from '../app/lib/authErrorHandler';

// Create dedicated admin API client
const createAdminAPI = (): AxiosInstance => {
  const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';
  
  const adminApiClient = axios.create({
    baseURL: API_BASE_URL,
    timeout: 30000,
    headers: {
      'Content-Type': 'application/json',
      'Accept': 'application/json',
    },
  });

  // Request interceptor for admin token
  adminApiClient.interceptors.request.use(
    (config: any) => {
      // Add admin token if available
      if (typeof window !== 'undefined') {
        const adminToken = localStorage.getItem('admin_token');
        if (adminToken) {
          config.headers.Authorization = `Bearer ${adminToken}`;
        }
      }

      // Log request in development
      if (process.env.NODE_ENV === 'development') {
        console.log(`🔧 Admin API Request: ${config.method?.toUpperCase()} ${config.url}`);
      }

      return config;
    },
    (error) => {
      console.error('❌ Admin API Request Error:', error);
      return Promise.reject(error);
    }
  );

  // Response interceptor
  adminApiClient.interceptors.response.use(
    (response) => {
      if (process.env.NODE_ENV === 'development') {
        console.log(`✅ Admin API Response: ${response.status} ${response.config.url}`);
      }
      return response;
    },
    (error) => {
      if (process.env.NODE_ENV === 'development') {
        console.error(`❌ Admin API Error: ${error.response?.status} ${error.config?.url}`, error.response?.data);
      }
      
      // Handle admin authentication errors with centralized handler
      if (error.response?.status === 401) {
        // Clear admin-specific data before centralized handler
        localStorage.removeItem('admin_token');
        localStorage.removeItem('admin_id');
        localStorage.removeItem('admin_name');
        localStorage.removeItem('admin_email');
        localStorage.removeItem('admin_role');
        localStorage.removeItem('admin_permissions');
        localStorage.removeItem('admin_last_login');
        
        // Use centralized handler for consistent behavior
        handle401Error('services/admin.ts');
      }
      
      return Promise.reject(error);
    }
  );

  return adminApiClient;
};

const adminApi = createAdminAPI();

// TypeScript Interfaces for Skills
export interface Skill {
  id: number;
  name: string;
  status: boolean;
  job_listings_count: number;
  candidates_count: number;
  created_at?: string;
  updated_at?: string;
}

// TypeScript Interfaces for Reports
export interface ReviewReport {
  id: number;
  reason: string;
  resolved: boolean;
  resolution_notes?: string;
  created_at: string;
  updated_at: string;
  review: {
    id: number;
    title?: string;
    content: string;
    rating: number;
    company: {
      id: number;
      name: string;
    };
  };
  user: {
    id: number;
    name: string;
  };
}

export interface ReportsResponse {
  status: string;
  data: {
    data: ReviewReport[];
    total: number;
    per_page: number;
    current_page: number;
    last_page: number;
    from: number | null;
    to: number | null;
  };
}

export interface ResolveReportData {
  resolution_notes: string;
  action: 'dismiss' | 'remove_review' | 'warn_user';
}

export interface CreateSkillData {
  name: string;
  status: boolean;
}

export interface UpdateSkillData extends Partial<CreateSkillData> {
  id?: number;
}

export interface SkillsResponse {
  status: string;
  data: Skill[];
  meta: {
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
    from: number | null;
    to: number | null;
  };
}

export interface SkillAnalytics {
  status: string;
  data: {
    overview: {
      total_skills: number;
      active_skills: number;
      inactive_skills: number;
    };
    top_trending: Array<{
      id: number;
      name: string;
      job_count: number;
    }>;
    recent_activity: Array<{
      skill_name: string;
      action: string;
      timestamp: string;
    }>;
  };
}



export interface SkillFilters {
  page?: number;
  per_page?: number;
  sort_by?: string;
  sort_order?: 'asc' | 'desc';
  search?: string;
  status?: 'all' | 'active' | 'inactive';
}

/**
 * Admin Skills Service Class
 * Handles all admin-level skills operations with error handling and logging
 */
class AdminSkillService {
  private readonly baseUrl = '/skills';
  private readonly adminPrefix = '/admin';

  /**
   * Get paginated skills list with filters
   */
  async getSkills(filters?: SkillFilters): Promise<SkillsResponse> {
    const params = new URLSearchParams();
    
    if (filters) {
      Object.entries(filters).forEach(([key, value]) => {
        if (value !== undefined && value !== null && value !== 'all' && value !== '') {
          params.append(key, value.toString());
        }
      });
    }

    const queryString = params.toString();
    const url = queryString ? `${this.baseUrl}?${queryString}` : this.baseUrl;
    
    const response = await adminApi.get(url);
    
    // Validate response structure
    if (!response.data || typeof response.data !== 'object') {
      throw new Error('Invalid response format');
    }
    
    return response.data;
  }

  /**
   * Get skills analytics dashboard data
   */
  async getSkillAnalytics(): Promise<SkillAnalytics> {
    const response = await adminApi.get(`${this.baseUrl}/analytics`);
    return response.data;
  }

  /**
   * Create a new skill
   */
  async createSkill(skillData: CreateSkillData): Promise<Skill> {
    const response = await adminApi.post(this.baseUrl, skillData);
    return response.data.data;
  }

  /**
   * Update an existing skill
   */
  async updateSkill(skillId: number, skillData: UpdateSkillData): Promise<Skill> {
    const response = await adminApi.put(`${this.baseUrl}/${skillId}`, skillData);
    return response.data.data;
  }

  /**
   * Delete a skill
   */
  async deleteSkill(skillId: number): Promise<void> {
    await adminApi.delete(`${this.baseUrl}/${skillId}`);
  }

  /**
   * Toggle skill status (active/inactive)
   */
  async toggleSkillStatus(skillId: number): Promise<Skill> {
    const response = await adminApi.patch(`${this.baseUrl}/${skillId}/toggle-status`);
    return response.data.data;
  }



  /**
   * Get single skill by ID
   */
  async getSkill(skillId: number): Promise<Skill> {
    const response = await adminApi.get(`${this.baseUrl}/${skillId}`);
    return response.data.data;
  }
}

/**
 * Admin Report Management Service
 * Handles review report operations for administrators
 */
class AdminReportService {
  private baseUrl = '/review-reports';

  /**
   * Get all review reports with filtering and pagination
   */
  async getReports(params?: {
    status?: 'pending' | 'resolved';
    page?: number;
    per_page?: number;
  }): Promise<ReportsResponse> {
    const queryParams = new URLSearchParams();
    
    if (params?.status) queryParams.append('status', params.status);
    if (params?.page) queryParams.append('page', params.page.toString());
    if (params?.per_page) queryParams.append('per_page', params.per_page.toString());

    const response = await adminApi.get(`${this.baseUrl}${queryParams.toString() ? `?${queryParams}` : ''}`);
    return response.data;
  }

  /**
   * Resolve a review report
   */
  async resolveReport(reportId: number, data: ResolveReportData): Promise<{
    status: string;
    message: string;
    data: ReviewReport;
  }> {
    const formData = new FormData();
    formData.append('action', data.action);
    formData.append('resolution_notes', data.resolution_notes || '');
    
    const response = await adminApi.post(`${this.baseUrl}/${reportId}/resolve`, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  }

  /**
   * Get single report by ID
   */
  async getReport(reportId: number): Promise<ReviewReport> {
    const response = await adminApi.get(`${this.baseUrl}/${reportId}`);
    return response.data.data;
  }
}

// Export singleton instances
export const adminSkillService = new AdminSkillService();
export const adminReportService = new AdminReportService();

/**
 * Admin Email Analytics Service
 */
export interface EmailDashboardSummary {
  total_sent: number;
  total_opened: number;
  total_clicked: number;
  total_bounced: number;
  total_complaints: number;
  open_rate: number;
  click_rate: number;
}

export interface EmailDailyTrend {
  date: string;
  sent: number;
  opened: number;
  clicked: number;
}

export interface EmailMailClassStats {
  mail_class: string;
  total: number;
  opened: number;
  clicked: number;
  open_rate: number;
}

export interface EmailDashboardData {
  summary: EmailDashboardSummary;
  daily_trend: EmailDailyTrend[];
  top_mail_classes: EmailMailClassStats[];
  period_days: number;
}

export interface EmailLogEntry {
  id: number;
  message_id: string;
  recipient_email: string;
  recipient_name: string | null;
  mail_class: string | null;
  subject: string | null;
  status: string;
  sent_at: string | null;
  delivered_at: string | null;
  first_opened_at: string | null;
  first_clicked_at: string | null;
  open_count: number;
  click_count: number;
  created_at: string;
}

export interface BounceEntry {
  id: number;
  email: string;
  bounce_type: string;
  bounce_sub_type: string | null;
  diagnostic_code: string | null;
  occurred_at: string;
}

export interface ComplaintEntry {
  id: number;
  email: string;
  feedback_type: string | null;
  occurred_at: string;
}

class AdminEmailAnalyticsService {
  private baseUrl = '/admin/email-analytics';

  async getDashboard(days: number = 30): Promise<EmailDashboardData> {
    const response = await adminApi.get(`${this.baseUrl}/dashboard?days=${days}`);
    return response.data.data;
  }

  async getLogs(params?: {
    page?: number;
    per_page?: number;
    mail_class?: string;
    status?: string;
    search?: string;
    days?: number;
  }): Promise<any> {
    const queryParams = new URLSearchParams();
    if (params?.page) queryParams.append('page', params.page.toString());
    if (params?.per_page) queryParams.append('per_page', params.per_page.toString());
    if (params?.mail_class) queryParams.append('mail_class', params.mail_class);
    if (params?.status) queryParams.append('status', params.status);
    if (params?.search) queryParams.append('search', params.search);
    if (params?.days) queryParams.append('days', params.days.toString());
    const response = await adminApi.get(`${this.baseUrl}/logs?${queryParams}`);
    return response.data.data;
  }

  async getBounces(params?: { page?: number; type?: string; search?: string }): Promise<any> {
    const queryParams = new URLSearchParams();
    if (params?.page) queryParams.append('page', params.page.toString());
    if (params?.type) queryParams.append('type', params.type);
    if (params?.search) queryParams.append('search', params.search);
    const response = await adminApi.get(`${this.baseUrl}/bounces?${queryParams}`);
    return response.data.data;
  }

  async getComplaints(params?: { page?: number; search?: string }): Promise<any> {
    const queryParams = new URLSearchParams();
    if (params?.page) queryParams.append('page', params.page.toString());
    if (params?.search) queryParams.append('search', params.search);
    const response = await adminApi.get(`${this.baseUrl}/complaints?${queryParams}`);
    return response.data.data;
  }
}

export const adminEmailAnalyticsService = new AdminEmailAnalyticsService();

// Export individual types for external use
export type {
  Skill as AdminSkill,
  CreateSkillData as AdminCreateSkillData,
  UpdateSkillData as AdminUpdateSkillData,
  SkillsResponse as AdminSkillsResponse,
  SkillAnalytics as AdminSkillAnalytics,
  SkillFilters as AdminSkillFilters,
  ReviewReport as AdminReviewReport,
  ReportsResponse as AdminReportsResponse,
  ResolveReportData as AdminResolveReportData
};