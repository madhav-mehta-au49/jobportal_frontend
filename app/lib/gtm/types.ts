/**
 * Google Tag Manager TypeScript type definitions
 * Defines interfaces for GTM data layer events and structures
 */

export interface GTMEvent {
  event: string;
  [key: string]: any;
}

export interface GTMPageView {
  event: 'page_view';
  page_path: string;
  page_title: string;
  page_location: string;
  page_referrer?: string;
}

export interface GTMUserData {
  event: 'user_identified';
  user_id: string;
  user_type?: 'candidate' | 'employer' | 'admin' | 'company';
  user_email?: string;
  user_name?: string;
}

export interface GTMJobEvent {
  event: 'job_view' | 'job_search' | 'job_apply' | 'job_save' | 'job_share';
  job_id?: string;
  job_title?: string;
  job_category?: string;
  company_id?: string;
  company_name?: string;
  location?: string;
  salary_range?: string;
}

export interface GTMEcommerceItem {
  item_id: string;
  item_name: string;
  item_category?: string;
  item_variant?: string;
  price: number;
  quantity?: number;
}

export interface GTMPurchaseEvent {
  event: 'purchase';
  transaction_id: string;
  value: number;
  currency: string;
  tax?: number;
  shipping?: number;
  items: GTMEcommerceItem[];
}

export interface GTMSearchEvent {
  event: 'search';
  search_term: string;
  search_type?: string;
  search_category?: string;
  search_location?: string;
  results_count?: number;
}

export interface GTMFormEvent {
  event: 'form_start' | 'form_submit' | 'form_error';
  form_name: string;
  form_type?: string;
  form_id?: string;
  error_message?: string;
}

export interface GTMConsentEvent {
  event: 'consent_update';
  consent_type: 'analytics' | 'marketing' | 'preferences';
  consent_status: 'granted' | 'denied';
}

declare global {
  interface Window {
    dataLayer: any[];
  }
}

export interface GTMConfig {
  gtmId: string;
  enabled: boolean;
  debug: boolean;
  serverContainer?: string;
}
