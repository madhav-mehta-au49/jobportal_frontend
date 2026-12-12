export interface College {
  id: number;
  name: string;
  short_name: string | null;
  city: string | null;
  state: string | null;
  country: string;
  website: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface CampusDrive {
  id: number;
  college_id: number;
  college?: College;
  company_name: string;
  drive_date: string | null;
  drive_end_date: string | null;
  roles_hiring: string[] | null;
  eligibility_criteria: string | null;
  package_details: string | null;
  registration_link: string | null;
  source_url: string | null;
  status: 'upcoming' | 'ongoing' | 'completed';
  discovered_at: string | null;
  is_subscribed?: boolean;
  subscription_id?: number | null;
  created_at: string;
  updated_at: string;
}

export interface DriveSubscription {
  id: number;
  user_id: number;
  campus_drive_id: number;
  campus_drive?: CampusDrive;
  is_active: boolean;
  notified_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface CampusFilters {
  college_id?: number;
  company_name?: string;
  status?: string;
  date_from?: string;
  date_to?: string;
  page?: number;
  per_page?: number;
}

export interface PaginatedResponse<T> {
  data: T[];
  meta: {
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
  };
}
