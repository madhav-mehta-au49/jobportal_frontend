export interface JobAlert {
  id: number
  email: string
  job_listing_id: number
  is_active: boolean
  last_notified_at: string | null
  criteria: JobAlertCriteria | null
  created_at: string
  updated_at: string
  job_listing?: JobListing
}

export interface JobAlertCriteria {
  title_keywords: string[]
  location: string
  category_id: number
  experience_level: string
  location_type: string
}

export interface JobAlertResponse {
  status: string
  message: string
  data: JobAlert
}

export interface JobAlertListResponse {
  status: string
  data: JobAlert[]
}

// For import in other files
export interface JobListing {
  id: number
  title: string
  company?: {
    name: string
  }
  location: string
  location_type: string
  experience_level: string
  category_id: number
  salary_min?: number
  salary_max?: number
  description: string
  created_at: string
  updated_at: string
}