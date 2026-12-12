import { fetchWithAuth } from '@/app/lib/api';
import { API_BASE, API_ENDPOINTS } from '@/config/api';
import { CampusDrive, College, DriveSubscription, CampusFilters, PaginatedResponse } from '@/types/campus';

/**
 * Get auth headers for non-standard requests
 */
function getAuthHeaders(): HeadersInit {
  if (typeof window === 'undefined') return {};
  const token = localStorage.getItem('auth_token');
  return token ? {
    'Authorization': `Bearer ${token}`,
    'Content-Type': 'application/json',
    'Accept': 'application/json',
  } : {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
  };
}

/**
 * Fetch campus drives with optional filters.
 */
export async function fetchCampusDrives(
  filters: CampusFilters = {}
): Promise<PaginatedResponse<CampusDrive>> {
  try {
    const params = new URLSearchParams();
    if (filters.college_id) params.set('college_id', String(filters.college_id));
    if (filters.company_name) params.set('company_name', filters.company_name);
    if (filters.status) params.set('status', filters.status);
    if (filters.date_from) params.set('date_from', filters.date_from);
    if (filters.date_to) params.set('date_to', filters.date_to);
    if (filters.page) params.set('page', String(filters.page));
    if (filters.per_page) params.set('per_page', String(filters.per_page || 20));

    const url = `${API_BASE}${API_ENDPOINTS.CAMPUS.DRIVES}?${params}`;
    const response = await fetch(url, { headers: getAuthHeaders() });

    if (!response.ok) {
      throw new Error(`Failed to fetch campus drives: ${response.status}`);
    }

    return await response.json();
  } catch (error) {
    console.error('Error fetching campus drives:', error);
    return { data: [], meta: { current_page: 1, last_page: 1, per_page: 20, total: 0 } };
  }
}

/**
 * Fetch a single campus drive by ID.
 */
export async function fetchCampusDrive(id: number): Promise<CampusDrive | null> {
  try {
    const response = await fetch(`${API_BASE}${API_ENDPOINTS.CAMPUS.DRIVE(id)}`, {
      headers: getAuthHeaders(),
    });
    if (!response.ok) throw new Error('Drive not found');
    const data = await response.json();
    return data.data || data;
  } catch (error) {
    console.error('Error fetching campus drive:', error);
    return null;
  }
}

/**
 * Subscribe to alerts for a campus drive.
 */
export async function subscribeToDrive(driveId: number): Promise<boolean> {
  try {
    const response = await fetch(`${API_BASE}${API_ENDPOINTS.CAMPUS.SUBSCRIBE(driveId)}`, {
      method: 'POST',
      headers: getAuthHeaders(),
    });
    return response.ok;
  } catch (error) {
    console.error('Error subscribing to drive:', error);
    return false;
  }
}

/**
 * Unsubscribe from alerts for a campus drive.
 */
export async function unsubscribeFromDrive(driveId: number): Promise<boolean> {
  try {
    const response = await fetch(`${API_BASE}${API_ENDPOINTS.CAMPUS.SUBSCRIBE(driveId)}`, {
      method: 'DELETE',
      headers: getAuthHeaders(),
    });
    return response.ok;
  } catch (error) {
    console.error('Error unsubscribing from drive:', error);
    return false;
  }
}

/**
 * Get current user's subscriptions.
 */
export async function fetchMySubscriptions(
  page = 1,
  perPage = 20
): Promise<PaginatedResponse<DriveSubscription>> {
  try {
    const response = await fetch(
      `${API_BASE}${API_ENDPOINTS.CAMPUS.SUBSCRIPTIONS}?page=${page}&per_page=${perPage}`,
      { headers: getAuthHeaders() }
    );
    if (!response.ok) throw new Error('Failed to fetch subscriptions');
    return await response.json();
  } catch (error) {
    console.error('Error fetching subscriptions:', error);
    return { data: [], meta: { current_page: 1, last_page: 1, per_page: perPage, total: 0 } };
  }
}

/**
 * Autocomplete colleges.
 */
export async function fetchColleges(query = ''): Promise<College[]> {
  try {
    const response = await fetch(`${API_BASE}${API_ENDPOINTS.CAMPUS.COLLEGES}?q=${encodeURIComponent(query)}`, {
      headers: getAuthHeaders(),
    });
    if (!response.ok) throw new Error('Failed to fetch colleges');
    const data = await response.json();
    return data.data || data;
  } catch (error) {
    console.error('Error fetching colleges:', error);
    return [];
  }
}

/**
 * Admin: Fetch campus dashboard stats.
 */
export async function fetchAdminCampusStats(): Promise<any> {
  try {
    const response = await fetchWithAuth('/admin/campus/stats');
    if (!response.ok) throw new Error('Failed to fetch stats');
    const data = await response.json();
    return data.data || data;
  } catch (error) {
    console.error('Error fetching admin campus stats:', error);
    return { total_drives: 0, active_drives: 0, total_subscribers: 0, total_colleges: 0 };
  }
}

/**
 * Admin: Create a campus drive.
 */
export async function createCampusDrive(data: any): Promise<boolean> {
  try {
    const response = await fetchWithAuth('/admin/campus/drives', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    return response.ok;
  } catch (error) {
    console.error('Error creating campus drive:', error);
    return false;
  }
}

/**
 * Admin: Update a campus drive.
 */
export async function updateCampusDrive(id: number, data: any): Promise<boolean> {
  try {
    const response = await fetchWithAuth(`/admin/campus/drives/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    return response.ok;
  } catch (error) {
    console.error('Error updating campus drive:', error);
    return false;
  }
}

/**
 * Admin: Delete a campus drive.
 */
export async function deleteCampusDrive(id: number): Promise<boolean> {
  try {
    const response = await fetchWithAuth(`/admin/campus/drives/${id}`, {
      method: 'DELETE',
    });
    return response.ok;
  } catch (error) {
    console.error('Error deleting campus drive:', error);
    return false;
  }
}

/**
 * Admin: Fetch all colleges.
 */
export async function fetchAdminColleges(query = ''): Promise<College[]> {
  try {
    const url = query
      ? `${API_BASE}${API_ENDPOINTS.CAMPUS.ADMIN_COLLEGES}?q=${encodeURIComponent(query)}`
      : `${API_BASE}${API_ENDPOINTS.CAMPUS.ADMIN_COLLEGES}`;
    const response = await fetch(url, { headers: getAuthHeaders() });
    if (!response.ok) throw new Error('Failed to fetch colleges');
    const data = await response.json();
    return data.data || data;
  } catch (error) {
    console.error('Error fetching admin colleges:', error);
    return [];
  }
}

/**
 * Admin: Create a college.
 */
export async function createCollege(data: Partial<College>): Promise<boolean> {
  try {
    const response = await fetchWithAuth('/admin/campus/colleges', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    return response.ok;
  } catch (error) {
    console.error('Error creating college:', error);
    return false;
  }
}

/**
 * Admin: Update a college.
 */
export async function updateCollege(id: number, data: Partial<College>): Promise<boolean> {
  try {
    const response = await fetchWithAuth(`/admin/campus/colleges/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    return response.ok;
  } catch (error) {
    console.error('Error updating college:', error);
    return false;
  }
}
