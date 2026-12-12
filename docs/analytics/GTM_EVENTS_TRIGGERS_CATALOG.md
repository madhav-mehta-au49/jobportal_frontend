# GTM Comprehensive Events & Triggers Catalog

## 📋 Complete Event Taxonomy

Based on analysis of your JobLumin platform, here's a comprehensive catalog of all events, triggers, and variables that should be tracked in Google Tag Manager.

---

## 🎯 Event Categories Overview

### 1. User Lifecycle Events (22 events)
### 2. Job Discovery & Application Events (28 events)
### 3. Company & Employer Events (15 events)
### 4. Candidate Profile Events (12 events)
### 5. Payment & Monetization Events (18 events)
### 6. Content & Engagement Events (20 events)
### 7. Dashboard & Navigation Events (14 events)
### 8. Notification & Communication Events (10 events)
### 9. Wallet & Credits Events (12 events)
### 10. Social & Sharing Events (8 events)
### 11. Technical & Error Events (10 events)
### 12. Admin & Management Events (8 events)

**Total: 177 Trackable Events**

---

## 1️⃣ User Lifecycle Events

### Authentication & Registration

| Event Name | GTM Event | Trigger | Parameters | Priority |
|------------|-----------|---------|------------|----------|
| **User Registration Started** | `user_registration_started` | Custom Event | `registration_method`, `user_type`, `source` | High |
| **User Registration Completed** | `sign_up` | Custom Event | `method`, `user_type`, `registration_source` | Critical |
| **Registration Step Completed** | `signup_step_completed` | Custom Event | `step_number`, `step_name`, `user_type` | Medium |
| **Role Selected** | `role_selected` | Custom Event | `selected_role`, `page` | High |
| **Social Signup Clicked** | `social_signup_clicked` | Custom Event | `provider`, `user_type` | High |
| **Login Form Started** | `login_form_started` | Custom Event | `page`, `user_type` | Medium |
| **Login Attempted** | `login_attempt` | Custom Event | `method`, `user_type` | High |
| **Login Success** | `login` | Custom Event | `method`, `user_id`, `user_type` | Critical |
| **Login Failed** | `login_failed` | Custom Event | `method`, `error_reason`, `attempt_count` | High |
| **Social Login Clicked** | `social_login_clicked` | Custom Event | `provider`, `page` | High |
| **Forgot Password Clicked** | `forgot_password_clicked` | Custom Event | `page`, `user_type` | Medium |
| **Password Reset Requested** | `password_reset_requested` | Custom Event | `method` | High |
| **Password Reset Completed** | `password_reset_completed` | Custom Event | `success` | High |
| **User Logout** | `user_logout` | Custom Event | `user_id`, `session_duration` | Medium |
| **Email Verified** | `email_verified` | Custom Event | `user_id`, `user_type` | High |
| **Phone Verified** | `phone_verified` | Custom Event | `user_id`, `user_type` | Medium |

### Profile Management

| Event Name | GTM Event | Trigger | Parameters | Priority |
|------------|-----------|---------|------------|----------|
| **Profile Creation Started** | `profile_creation_started` | Custom Event | `user_type`, `profile_type` | High |
| **Profile Created** | `profile_created` | Custom Event | `user_id`, `profile_type`, `completeness` | High |
| **Profile Updated** | `profile_updated` | Custom Event | `user_id`, `updated_fields`, `profile_completeness` | Medium |
| **Profile Completeness Improved** | `profile_completeness_improved` | Custom Event | `old_percentage`, `new_percentage`, `added_section` | Medium |
| **Resume Uploaded** | `resume_uploaded` | Custom Event | `file_size`, `file_type`, `upload_method` | High |
| **Profile Picture Uploaded** | `profile_picture_uploaded` | Custom Event | `user_id`, `image_size` | Low |

---

## 2️⃣ Job Discovery & Application Events

### Job Search & Discovery

| Event Name | GTM Event | Trigger | Parameters | Priority |
|------------|-----------|---------|------------|----------|
| **Job Search Performed** | `search` | Custom Event | `search_term`, `search_location`, `search_type`, `results_count` | Critical |
| **Hero Search Initiated** | `hero_search_initiated` | Custom Event | `search_term`, `location`, `page` | High |
| **Job Filter Applied** | `job_filter_applied` | Custom Event | `filter_type`, `filter_value`, `results_count` | High |
| **Job Sort Changed** | `job_sort_changed` | Custom Event | `sort_type`, `previous_sort` | Medium |
| **Job Category Clicked** | `job_category_clicked` | Custom Event | `category_name`, `category_slug`, `page` | High |
| **Featured Jobs Viewed** | `featured_jobs_viewed` | Custom Event | `job_count`, `page` | Medium |
| **Job List Loaded** | `job_list_loaded` | Custom Event | `job_count`, `page_number`, `filters_applied` | Low |
| **Job Pagination** | `job_pagination` | Custom Event | `page_number`, `total_pages` | Low |

### Job Interaction

| Event Name | GTM Event | Trigger | Parameters | Priority |
|------------|-----------|---------|------------|----------|
| **Job Card Clicked** | `job_card_clicked` | Click | `job_id`, `job_title`, `company_name`, `list_position` | High |
| **Job Detail Viewed** | `job_view` | Custom Event | `job_id`, `job_title`, `company_name`, `category`, `location`, `salary_range` | Critical |
| **Job Saved** | `job_save` | Custom Event | `job_id`, `job_title`, `company_name`, `save_location` | High |
| **Job Unsaved** | `job_unsaved` | Custom Event | `job_id`, `job_title`, `company_name` | Medium |
| **Job Shared** | `job_share` | Custom Event | `job_id`, `job_title`, `share_method`, `platform` | High |
| **Similar Jobs Clicked** | `similar_jobs_clicked` | Custom Event | `source_job_id`, `target_job_id` | Medium |
| **Job Alert Created** | `job_alert_created` | Custom Event | `alert_criteria`, `frequency` | High |
| **Apply Button Clicked** | `job_apply_clicked` | Click | `job_id`, `job_title`, `company_name`, `button_location` | Critical |

### Application Process

| Event Name | GTM Event | Trigger | Parameters | Priority |
|------------|-----------|---------|------------|----------|
| **Application Form Opened** | `application_form_opened` | Custom Event | `job_id`, `job_title`, `application_type` | Critical |
| **Application Started** | `application_started` | Custom Event | `job_id`, `application_method`, `page` | Critical |
| **Application Step Completed** | `application_step_completed` | Custom Event | `job_id`, `step_number`, `step_name` | High |
| **Resume Selected** | `resume_selected` | Custom Event | `job_id`, `resume_type`, `file_name` | High |
| **Cover Letter Added** | `cover_letter_added` | Custom Event | `job_id`, `letter_length` | Medium |
| **Application Submitted** | `job_apply` | Custom Event | `job_id`, `job_title`, `company_name`, `application_method`, `resume_uploaded`, `cover_letter_included` | Critical |
| **Application Draft Saved** | `application_draft_saved` | Custom Event | `job_id`, `completion_percentage` | Medium |
| **Application Abandoned** | Custom Event | Timer | `job_id`, `abandoned_at_step`, `time_spent` | High |
| **Application Status Checked** | `application_status_checked` | Custom Event | `job_id`, `current_status` | Medium |
| **Application Withdrawn** | `application_withdrawn` | Custom Event | `job_id`, `application_id`, `reason` | Medium |

### Saved Jobs

| Event Name | GTM Event | Trigger | Parameters | Priority |
|------------|-----------|---------|------------|----------|
| **Saved Jobs Page Viewed** | `page_view` | Page View | `page_path: /saved-jobs` | Medium |
| **Saved Job Removed** | `saved_job_removed` | Custom Event | `job_id`, `job_title` | Medium |
| **Saved Job Applied** | `saved_job_applied` | Custom Event | `job_id`, `days_since_saved` | High |
| **Saved Jobs Organized** | `saved_jobs_organized` | Custom Event | `organization_type`, `folder_name` | Low |

---

## 3️⃣ Company & Employer Events

### Company Discovery

| Event Name | GTM Event | Trigger | Parameters | Priority |
|------------|-----------|---------|------------|----------|
| **Company Search Performed** | `company_search` | Custom Event | `search_term`, `results_count` | High |
| **Company Filter Applied** | `company_filter_applied` | Custom Event | `filter_type`, `filter_value` | Medium |
| **Company Card Clicked** | `company_card_clicked` | Click | `company_id`, `company_name`, `list_position` | High |
| **Company Profile Viewed** | `company_profile_viewed` | Page View | `company_id`, `company_name`, `industry`, `size` | Critical |
| **Company Followed** | `company_followed` | Custom Event | `company_id`, `company_name`, `follow_source` | High |
| **Company Unfollowed** | `company_unfollowed` | Custom Event | `company_id`, `company_name` | Medium |
| **Company Jobs Browsed** | `company_jobs_browsed` | Custom Event | `company_id`, `job_count_viewed` | Medium |
| **Company Reviews Viewed** | `company_reviews_viewed` | Custom Event | `company_id`, `review_count` | Low |
| **Company Contacted** | `company_contacted` | Custom Event | `company_id`, `contact_method`, `message_type` | High |

### Employer Actions

| Event Name | GTM Event | Trigger | Parameters | Priority |
|------------|-----------|---------|------------|----------|
| **Job Posted** | `job_posted` | Custom Event | `job_id`, `job_title`, `company_id`, `job_type`, `posting_package` | Critical |
| **Job Updated** | `job_updated` | Custom Event | `job_id`, `updated_fields` | Medium |
| **Job Deleted** | `job_deleted` | Custom Event | `job_id`, `reason` | Medium |
| **Candidate Search Performed** | `candidate_search` | Custom Event | `search_criteria`, `results_count` | High |
| **Candidate Profile Viewed** | `candidate_profile_viewed` | Custom Event | `candidate_id`, `source` | High |
| **Candidate Contacted** | `candidate_contacted` | Custom Event | `candidate_id`, `contact_method`, `job_id` | Critical |
| **Candidate Shortlisted** | `candidate_shortlisted` | Custom Event | `candidate_id`, `job_id`, `list_name` | High |

---

## 4️⃣ Candidate Profile Events

| Event Name | GTM Event | Trigger | Parameters | Priority |
|------------|-----------|---------|------------|----------|
| **Profile Viewed** | `profile_view` | Page View | `profile_id`, `profile_type`, `viewer_type` | High |
| **Profile Section Expanded** | `profile_section_expanded` | Click | `section_name`, `profile_id` | Low |
| **Experience Added** | `experience_added` | Custom Event | `profile_id`, `job_title`, `company` | High |
| **Education Added** | `education_added` | Custom Event | `profile_id`, `degree`, `institution` | High |
| **Skills Added** | `skills_added` | Custom Event | `profile_id`, `skill_count`, `skills_list` | Medium |
| **Certification Added** | `certification_added` | Custom Event | `profile_id`, `certification_name` | Medium |
| **Portfolio Item Added** | `portfolio_added` | Custom Event | `profile_id`, `item_type`, `item_url` | Medium |
| **Profile Visibility Changed** | `profile_visibility_changed` | Custom Event | `profile_id`, `old_visibility`, `new_visibility` | Medium |
| **Profile Exported** | `profile_exported` | Custom Event | `profile_id`, `export_format` | Low |
| **Profile Preview Clicked** | `profile_preview_clicked` | Click | `profile_id`, `preview_type` | Low |
| **Career Goals Updated** | `career_goals_updated` | Custom Event | `profile_id`, `goals_count` | Low |
| **Availability Updated** | `availability_updated` | Custom Event | `profile_id`, `availability_status`, `start_date` | Medium |

---

## 5️⃣ Payment & Monetization Events

### Payment Flow

| Event Name | GTM Event | Trigger | Parameters | Priority |
|------------|-----------|---------|------------|----------|
| **Payment Page Viewed** | `page_view` | Page View | `page_path: /payment` | High |
| **Payment Initiated** | `begin_checkout` | Custom Event | `product_type`, `amount`, `currency`, `plan_name` | Critical |
| **Payment Method Selected** | `payment_method_selected` | Custom Event | `payment_method`, `amount` | High |
| **Payment Details Entered** | `add_payment_info` | Custom Event | `payment_method`, `transaction_id` | High |
| **Payment Submitted** | `payment_submitted` | Custom Event | `transaction_id`, `amount`, `payment_method` | Critical |
| **Payment Completed** | `purchase` | Custom Event | `transaction_id`, `value`, `currency`, `items`, `payment_method` | Critical |
| **Payment Failed** | `payment_failed` | Custom Event | `transaction_id`, `error_reason`, `amount`, `payment_method` | Critical |
| **Payment Abandoned** | Custom Event | Timer | `transaction_id`, `amount`, `abandoned_at_step` | High |
| **Payment Retry** | `payment_retry` | Custom Event | `transaction_id`, `retry_count`, `previous_error` | High |
| **Invoice Downloaded** | `invoice_downloaded` | Custom Event | `transaction_id`, `invoice_id` | Low |

### Subscription & Premium Features

| Event Name | GTM Event | Trigger | Parameters | Priority |
|------------|-----------|---------|------------|----------|
| **Subscription Started** | `subscription_started` | Custom Event | `plan_name`, `plan_price`, `billing_frequency` | Critical |
| **Subscription Upgraded** | `subscription_upgraded` | Custom Event | `old_plan`, `new_plan`, `price_difference` | High |
| **Subscription Downgraded** | `subscription_downgraded` | Custom Event | `old_plan`, `new_plan` | Medium |
| **Subscription Cancelled** | `subscription_cancelled` | Custom Event | `plan_name`, `cancellation_reason`, `subscription_duration` | High |
| **Premium Feature Used** | `premium_feature_used` | Custom Event | `feature_name`, `feature_type`, `user_plan` | High |
| **Upgrade Prompt Shown** | `upgrade_prompt_shown` | Custom Event | `feature_blocked`, `current_plan`, `page` | Medium |
| **Upgrade Prompt Clicked** | `upgrade_prompt_clicked` | Custom Event | `feature_blocked`, `prompt_location` | High |
| **Free Trial Started** | `free_trial_started` | Custom Event | `plan_name`, `trial_duration` | High |

---

## 6️⃣ Content & Engagement Events

### Blog & Content

| Event Name | GTM Event | Trigger | Parameters | Priority |
|------------|-----------|---------|------------|----------|
| **Blog Page Viewed** | `page_view` | Page View | `page_path: /blog/*` | Medium |
| **Blog Article Clicked** | `blog_article_clicked` | Click | `article_id`, `article_title`, `category`, `list_position` | High |
| **Blog Article Viewed** | `blog_article_viewed` | Custom Event | `article_id`, `article_title`, `category`, `author` | High |
| **Blog Article Read** | `blog_article_read` | Custom Event | `article_id`, `read_percentage`, `time_on_page` | Medium |
| **Blog Article Shared** | `share` | Custom Event | `article_id`, `article_title`, `share_platform` | High |
| **Blog Category Filtered** | `blog_category_filtered` | Custom Event | `category_name`, `article_count` | Low |
| **Blog Search** | `blog_search` | Custom Event | `search_term`, `results_count` | Medium |
| **Article Comment Added** | `comment_added` | Custom Event | `article_id`, `comment_length` | Medium |
| **Newsletter Signup** | `newsletter_signup` | Custom Event | `signup_location`, `email` | High |

### Form Interactions

| Event Name | GTM Event | Trigger | Parameters | Priority |
|------------|-----------|---------|------------|----------|
| **Contact Form Started** | `form_start` | Custom Event | `form_name: contact`, `page` | High |
| **Contact Form Submitted** | `form_submit` | Custom Event | `form_name: contact`, `category`, `success` | Critical |
| **Contact Form Error** | `form_error` | Custom Event | `form_name: contact`, `error_field`, `error_message` | High |
| **Form Field Focused** | `form_field_focused` | Focus | `form_name`, `field_name` | Low |
| **Form Validation Error** | `form_validation_error` | Custom Event | `form_name`, `error_count`, `error_fields` | Medium |
| **Feedback Form Submitted** | `feedback_submitted` | Custom Event | `feedback_type`, `rating`, `page` | High |

### Engagement & Interaction

| Event Name | GTM Event | Trigger | Parameters | Priority |
|------------|-----------|---------|------------|----------|
| **CTA Button Clicked** | `cta_clicked` | Click | `button_text`, `button_action`, `page`, `section` | High |
| **Video Played** | `video_start` | Custom Event | `video_title`, `video_id`, `video_duration` | Medium |
| **Video Completed** | `video_complete` | Custom Event | `video_title`, `video_id`, `watch_time` | Medium |
| **Testimonial Viewed** | `testimonial_viewed` | Scroll | `testimonial_id`, `page` | Low |
| **FAQ Expanded** | `faq_expanded` | Click | `faq_question`, `faq_id`, `page` | Low |

---

## 7️⃣ Dashboard & Navigation Events

### Dashboard Activity

| Event Name | GTM Event | Trigger | Parameters | Priority |
|------------|-----------|---------|------------|----------|
| **Dashboard Viewed** | `page_view` | Page View | `dashboard_type`, `user_type` | High |
| **Dashboard Widget Clicked** | `dashboard_widget_clicked` | Click | `widget_name`, `widget_type`, `dashboard_type` | Medium |
| **Dashboard Action Taken** | `dashboard_action` | Custom Event | `action_type`, `widget_name` | High |
| **Quick Action Used** | `quick_action_used` | Click | `action_name`, `dashboard_type` | Medium |
| **Dashboard Stats Viewed** | `stats_viewed` | Custom Event | `stat_type`, `stat_value` | Low |
| **Dashboard Filter Applied** | `dashboard_filter_applied` | Custom Event | `filter_type`, `filter_value` | Low |
| **Dashboard Refreshed** | `dashboard_refreshed` | Custom Event | `dashboard_type` | Low |

### Navigation

| Event Name | GTM Event | Trigger | Parameters | Priority |
|------------|-----------|---------|------------|----------|
| **Navigation Menu Opened** | `menu_opened` | Click | `menu_type`, `page` | Low |
| **Navigation Menu Item Clicked** | `navigation_click` | Click | `menu_item`, `menu_section`, `destination` | Medium |
| **Breadcrumb Clicked** | `breadcrumb_clicked` | Click | `breadcrumb_level`, `destination` | Low |
| **Footer Link Clicked** | `footer_link_clicked` | Click | `link_text`, `link_category` | Low |
| **Search Icon Clicked** | `search_icon_clicked` | Click | `location`, `page` | Medium |
| **Back to Top Clicked** | `back_to_top_clicked` | Click | `scroll_depth` | Low |
| **External Link Clicked** | `outbound_link_click` | Click | `link_url`, `link_text`, `page` | Medium |

---

## 8️⃣ Notification & Communication Events

| Event Name | GTM Event | Trigger | Parameters | Priority |
|------------|-----------|---------|------------|----------|
| **Notifications Page Viewed** | `page_view` | Page View | `page_path: /notifications` | Medium |
| **Notification Received** | `notification_received` | Custom Event | `notification_type`, `notification_id` | High |
| **Notification Clicked** | `notification_clicked` | Click | `notification_type`, `notification_id`, `action_taken` | High |
| **Notification Dismissed** | `notification_dismissed` | Custom Event | `notification_type`, `notification_id` | Low |
| **Notification Settings Updated** | `notification_settings_updated` | Custom Event | `setting_type`, `enabled` | Medium |
| **Message Sent** | `message_sent` | Custom Event | `recipient_type`, `message_type`, `chat_id` | High |
| **Message Received** | `message_received` | Custom Event | `sender_type`, `message_type` | Medium |
| **Chat Opened** | `chat_opened` | Custom Event | `chat_type`, `recipient_id` | Medium |
| **Chat Closed** | `chat_closed` | Custom Event | `chat_duration`, `messages_sent` | Low |
| **Email Preference Updated** | `email_preference_updated` | Custom Event | `preference_type`, `enabled` | Medium |

---

## 9️⃣ Wallet & Credits Events

| Event Name | GTM Event | Trigger | Parameters | Priority |
|------------|-----------|---------|------------|----------|
| **Wallet Page Viewed** | `page_view` | Page View | `page_path: /wallet`, `user_type` | High |
| **Wallet Balance Checked** | `wallet_balance_checked` | Custom Event | `current_balance`, `user_type` | Medium |
| **Credits Purchase Initiated** | `credits_purchase_initiated` | Custom Event | `plan_id`, `credits_amount`, `price` | Critical |
| **Credits Purchased** | `credits_purchased` | Custom Event | `plan_id`, `credits_amount`, `transaction_id`, `price` | Critical |
| **Credits Used** | `credits_used` | Custom Event | `credits_amount`, `usage_type`, `item_id` | High |
| **Credits Expired** | `credits_expired` | Custom Event | `expired_credits`, `user_id` | Medium |
| **Recharge Modal Opened** | `recharge_modal_opened` | Custom Event | `trigger_location`, `current_balance` | High |
| **Recharge Plan Selected** | `recharge_plan_selected` | Custom Event | `plan_id`, `plan_name`, `credits_amount`, `price` | High |
| **Wallet History Viewed** | `wallet_history_viewed` | Custom Event | `transaction_count`, `date_range` | Low |
| **Transaction Details Viewed** | `transaction_details_viewed` | Custom Event | `transaction_id`, `transaction_type` | Low |
| **Invoice Generated** | `invoice_generated` | Custom Event | `transaction_id`, `invoice_format` | Medium |
| **Auto-Recharge Enabled** | `auto_recharge_enabled` | Custom Event | `threshold_amount`, `recharge_plan` | Medium |

---

## 🔟 Social & Sharing Events

| Event Name | GTM Event | Trigger | Parameters | Priority |
|------------|-----------|---------|------------|----------|
| **Social Share Clicked** | `share` | Click | `content_type`, `content_id`, `platform` | High |
| **Social Profile Linked** | `social_profile_linked` | Custom Event | `platform`, `user_id` | Medium |
| **Referral Link Generated** | `referral_link_generated` | Custom Event | `user_id`, `referral_code` | High |
| **Referral Link Shared** | `referral_shared` | Custom Event | `platform`, `referral_code` | High |
| **Referral Converted** | `referral_converted` | Custom Event | `referrer_id`, `referee_id`, `reward_earned` | Critical |
| **Follow Button Clicked** | `follow_clicked` | Click | `target_type`, `target_id` | Medium |
| **Connection Request Sent** | `connection_request_sent` | Custom Event | `target_user_id`, `user_type` | High |
| **Connection Request Accepted** | `connection_accepted` | Custom Event | `requester_id`, `accepter_id` | High |

---

## 1️⃣1️⃣ Technical & Error Events

| Event Name | GTM Event | Trigger | Parameters | Priority |
|------------|-----------|---------|------------|----------|
| **Error Occurred** | `error` | Custom Event | `error_type`, `error_message`, `error_location`, `error_code` | Critical |
| **JavaScript Error** | `javascript_error` | Error | `error_message`, `file_name`, `line_number` | Critical |
| **API Error** | `api_error` | Custom Event | `endpoint`, `status_code`, `error_message` | Critical |
| **404 Error** | `page_not_found` | Page View | `requested_url`, `referrer` | High |
| **Form Submission Error** | `form_submission_error` | Custom Event | `form_name`, `error_type`, `error_details` | High |
| **File Upload Error** | `file_upload_error` | Custom Event | `file_type`, `file_size`, `error_reason` | Medium |
| **Session Timeout** | `session_timeout` | Custom Event | `session_duration`, `page` | Medium |
| **Connection Lost** | `connection_lost` | Custom Event | `page`, `action_in_progress` | Medium |
| **Page Load Slow** | `page_load_slow` | Custom Event | `page_url`, `load_time`, `page_size` | Low |
| **Feature Not Available** | `feature_unavailable` | Custom Event | `feature_name`, `user_plan`, `page` | Medium |

---

## 1️⃣2️⃣ Admin & Management Events

| Event Name | GTM Event | Trigger | Parameters | Priority |
|------------|-----------|---------|------------|----------|
| **Admin Login** | `admin_login` | Custom Event | `admin_id`, `admin_role` | Critical |
| **Admin Dashboard Viewed** | `page_view` | Page View | `page_path: /admin/*` | Medium |
| **Job Approved** | `job_approved` | Custom Event | `job_id`, `admin_id` | High |
| **Job Rejected** | `job_rejected` | Custom Event | `job_id`, `rejection_reason`, `admin_id` | High |
| **User Account Moderated** | `user_moderated` | Custom Event | `user_id`, `moderation_action`, `reason` | High |
| **Content Moderated** | `content_moderated` | Custom Event | `content_type`, `content_id`, `action` | High |
| **Settings Updated** | `settings_updated` | Custom Event | `setting_category`, `changed_fields` | Medium |
| **Bulk Action Performed** | `bulk_action_performed` | Custom Event | `action_type`, `item_count`, `target_type` | High |

---

## 🎯 GTM Container Configuration Guide

### Essential Data Layer Variables (45 variables)

#### User Variables
```javascript
- userId (user_id)
- userType (user_type)
- userRole (user_role)
- userEmail (user_email)
- userName (user_name)
- accountCreatedDate (account_created)
- subscriptionTier (subscription_tier)
- profileCompleteness (profile_completeness)
```

#### Job Variables
```javascript
- jobId (job_id)
- jobTitle (job_title)
- jobCategory (job_category)
- jobType (job_type)
- companyId (company_id)
- companyName (company_name)
- jobLocation (location)
- salaryRange (salary_range)
- experienceRequired (experience_required)
- jobPostedDate (posted_date)
```

#### Transaction Variables
```javascript
- transactionId (transaction_id)
- transactionValue (value)
- transactionCurrency (currency)
- paymentMethod (payment_method)
- productType (product_type)
- planName (plan_name)
```

#### Application Variables
```javascript
- applicationId (application_id)
- applicationStatus (application_status)
- applicationMethod (application_method)
- resumeUploaded (resume_uploaded)
- coverLetterIncluded (cover_letter_included)
```

#### Page Variables
```javascript
- pagePath (page_path)
- pageTitle (page_title)
- pageCategory (page_category)
- pageType (page_type)
- contentId (content_id)
```

#### Engagement Variables
```javascript
- scrollDepth (scroll_depth_threshold)
- timeOnPage (time_on_page)
- sessionDuration (session_duration)
- clickedElement (element_name)
- formName (form_name)
```

#### Search Variables
```javascript
- searchTerm (search_term)
- searchType (search_type)
- searchLocation (search_location)
- resultsCount (results_count)
- filterApplied (filter_type)
```

---

### Priority Triggers to Create

#### 1. Page View Triggers (10)
- All Pages
- Homepage
- Job Detail Pages
- Job Listing Pages
- Profile Pages
- Dashboard Pages
- Payment Pages
- Blog Pages
- Company Pages
- Admin Pages

#### 2. Click Triggers (20)
- All Links
- CTA Buttons
- Job Cards
- Company Cards
- Navigation Menu
- Apply Buttons
- Share Buttons
- Filter Buttons
- Save Buttons
- Social Login Buttons

#### 3. Custom Event Triggers (30)
- user_registration
- login
- sign_up
- job_view
- job_search
- job_apply
- job_save
- purchase
- begin_checkout
- form_submit
- application_started
- application_submitted
- payment_completed
- payment_failed
- credits_purchased
- subscription_started
- company_followed
- profile_updated
- notification_clicked
- message_sent
- etc.

#### 4. Timer Triggers (5)
- 10 seconds on page
- 30 seconds on page
- 60 seconds on page
- Form abandonment (2 minutes)
- Payment abandonment (5 minutes)

#### 5. Scroll Triggers (5)
- 25% scroll depth
- 50% scroll depth
- 75% scroll depth
- 90% scroll depth
- 100% scroll depth (bottom reached)

#### 6. Form Triggers (5)
- Form submission (all forms)
- Form start (any field focus)
- Form completion (all required filled)
- Form error
- Form validation

---

### Recommended Tag Configuration

#### 1. Core Tracking Tags
- **GA4 Configuration Tag** (fires on All Pages)
- **GA4 Event Tags** (30+ event tags for different actions)
- **Facebook Pixel Base Code** (fires on All Pages)
- **Facebook Pixel Events** (20+ event tags)

#### 2. Conversion Tags
- Purchase Tracking
- Lead Generation
- Application Submitted
- Registration Complete
- Subscription Started

#### 3. Remarketing Tags
- Job Viewers
- Application Starters
- Cart Abandoners
- High-Value Users
- Churned Users

#### 4. Custom Tags
- Scroll Depth Tracking
- Video Tracking
- File Download Tracking
- Outbound Link Tracking
- Error Tracking

---

## 📊 Enhanced Ecommerce Implementation

### Product Impressions (Job Listings)
```javascript
dataLayer.push({
  event: 'view_item_list',
  ecommerce: {
    items: [{
      item_id: 'job_123',
      item_name: 'Software Engineer',
      item_category: 'Technology',
      item_variant: 'Full-time',
      price: 0, // Jobs are free to view
      item_brand: 'Company Name',
      item_list_name: 'Search Results',
      index: 1
    }]
  }
});
```

### Product Detail View (Job Detail)
```javascript
dataLayer.push({
  event: 'view_item',
  ecommerce: {
    items: [{
      item_id: 'job_123',
      item_name: 'Software Engineer',
      item_category: 'Technology',
      item_variant: 'Full-time',
      item_brand: 'Company Name',
      price: 0
    }]
  }
});
```

### Add to Cart (Save Job)
```javascript
dataLayer.push({
  event: 'add_to_cart',
  ecommerce: {
    items: [{
      item_id: 'job_123',
      item_name: 'Software Engineer',
      item_category: 'Technology',
      quantity: 1
    }]
  }
});
```

### Checkout (Application Started)
```javascript
dataLayer.push({
  event: 'begin_checkout',
  ecommerce: {
    items: [{
      item_id: 'job_123',
      item_name: 'Software Engineer'
    }]
  }
});
```

### Purchase (Application Submitted)
```javascript
dataLayer.push({
  event: 'purchase',
  ecommerce: {
    transaction_id: 'app_456',
    value: 0, // Applications are free
    currency: 'INR',
    items: [{
      item_id: 'job_123',
      item_name: 'Software Engineer',
      item_category: 'Technology'
    }]
  }
});
```

### Actual Purchase (Credits/Premium)
```javascript
dataLayer.push({
  event: 'purchase',
  ecommerce: {
    transaction_id: 'txn_789',
    value: 499,
    currency: 'INR',
    tax: 89.82,
    items: [{
      item_id: 'plan_premium',
      item_name: 'Premium Plan',
      item_category: 'subscription',
      price: 499,
      quantity: 1
    }]
  }
});
```

---

## 🎯 User Journey Tracking

### Funnel 1: Job Application Journey
1. Homepage Visit
2. Job Search
3. Job List View
4. Job Detail View
5. Apply Button Click
6. Application Form Start
7. Application Submit
8. Application Success

### Funnel 2: Registration Journey
1. Homepage Visit
2. Signup Button Click
3. Role Selection
4. Form Started
5. Form Submitted
6. Email Verification
7. Profile Creation
8. Profile Complete

### Funnel 3: Payment Journey
1. Premium Feature Click
2. Pricing Page View
3. Plan Selected
4. Checkout Started
5. Payment Method Selected
6. Payment Details Entered
7. Payment Submitted
8. Payment Success

---

## 🚀 Implementation Priority

### Phase 1: Critical Events (Week 1)
- ✅ Page views
- ✅ User registration & login
- ✅ Job search & view
- ✅ Job application
- ✅ Purchase/Payment

### Phase 2: High Priority (Week 2)
- Job save/share
- Profile updates
- Company interactions
- Form submissions
- Navigation tracking

### Phase 3: Medium Priority (Week 3)
- Dashboard interactions
- Notifications
- Wallet/Credits
- Content engagement
- Social sharing

### Phase 4: Low Priority (Week 4)
- Scroll depth
- Video tracking
- Advanced engagement
- Admin events
- Micro-interactions

---

## 📈 Success Metrics to Track

### Business Metrics
- Registration conversion rate
- Job application rate
- Payment conversion rate
- User retention rate
- Feature adoption rate

### User Behavior
- Pages per session
- Session duration
- Bounce rate
- Exit pages
- User flow paths

### Content Performance
- Most viewed jobs
- Most searched keywords
- Popular categories
- Top companies
- Trending content

### Technical Performance
- Page load time
- Error rates
- API response time
- Form completion rate
- Mobile vs Desktop usage

---

## 📚 Documentation & Maintenance

### Event Documentation Template
```markdown
Event Name: [event_name]
Trigger: [when it fires]
Parameters:
  - param1: description
  - param2: description
Business Value: [why we track this]
Implementation: [code example]
Testing: [how to verify]
```

### Monthly Review Checklist
- [ ] Review event firing accuracy
- [ ] Check for duplicate events
- [ ] Verify data quality
- [ ] Update documentation
- [ ] Optimize slow tags
- [ ] Remove unused tags
- [ ] Test new features
- [ ] Update team training

---

## 🎓 Best Practices

1. **Event Naming**: Use snake_case, be descriptive, follow conventions
2. **Parameter Naming**: Consistent naming across events
3. **Data Layer**: Push before user action completes
4. **Testing**: Always test in Preview mode first
5. **Privacy**: Never send PII without hashing
6. **Performance**: Lazy load non-critical tags
7. **Documentation**: Document every custom event
8. **Versioning**: Use GTM versions for rollbacks
9. **Monitoring**: Set up alerts for tag failures
10. **Team Training**: Ensure marketing team understands GTM

---

## 🔗 Quick Links

- [GTM Container](https://tagmanager.google.com/)
- [GA4 Property](https://analytics.google.com/)
- [Implementation Guide](./GTM_IMPLEMENTATION_PLAN.md)
- [Usage Examples](./GTM_USAGE_EXAMPLES.md)
- [Test Page](/gtm-test)

---

**Total Events Catalog: 177 events across 12 categories**

This comprehensive catalog ensures you capture every meaningful user interaction on your JobLumin platform. Prioritize implementation based on business value and technical complexity.
