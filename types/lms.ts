/**
 * LMS TypeScript types — mirror of docs/lms-design/04-api-contracts.md (frozen).
 *
 * Money fields (`price`, `discounted_price`, `effective_price`, revenue/payout
 * amounts) are INTEGER PAISE. Render via `formatPrice()` from services/lms.ts.
 */

export interface PaginationMeta {
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
}

export interface Paginated<T> {
  data: T[];
  meta: PaginationMeta;
}

/** Normalized API error — Laravel `{message, errors?, code?}` envelope. */
export interface ApiError {
  message: string;
  errors?: Record<string, string[]>;
  code?: string;
  status?: number;
}

// ---------------------------------------------------------------------------
// Public catalog (P1-P7)
// ---------------------------------------------------------------------------

export type LmsCourseType = 'recorded' | 'live' | 'stream';
export type LmsCourseLevel = 'beginner' | 'intermediate' | 'advanced' | 'all';

export interface LmsCategoryRef {
  id: number;
  slug: string;
  name: string;
}

export interface LmsTeacherRef {
  id: number;
  name: string | null;
  avatar: string | null;
}

/** P1 course card (catalog + teacher profile + funnel). */
export interface LmsCourseCard {
  id: number;
  type: LmsCourseType;
  title: string;
  slug: string;
  thumbnail_url: string | null;
  price: number; // paise
  discounted_price: number | null; // paise
  is_free: boolean;
  effective_price?: number; // paise; present in some card shapes (funnel)
  level: string;
  language: string | null;
  avg_rating: number;
  rating_count: number;
  enrollment_count: number;
category: LmsCategoryRef | null;
teacher: LmsTeacherRef | null;
instructors?: Array<{ id: number; name: string | null; avatar: string | null }>;
is_featured: boolean;
}

/** Nested teacher inside P2 detail. */
export interface LmsCourseTeacher {
  id: number;
  name: string | null;
  avatar: string | null;
  bio: string | null;
  avg_rating: number;
  course_count: number;
}

export interface LmsCurriculumLesson {
  id: number;
  title: string;
  duration_seconds: number;
  is_free: boolean;
}

export interface LmsCurriculumSection {
  id: number;
  title: string;
  position: number;
  lessons: LmsCurriculumLesson[];
}

/** Public batch card (P2, live/stream courses). */
export interface LmsBatchCard {
  id: number;
  title: string;
  start_date: string | null;
  end_date: string | null;
  status: string;
  capacity: number;
  enrolled_count: number;
}

export interface LmsCourseFaq {
  question: string;
  answer: string;
}

/** P2 course detail — TOP-LEVEL object (no `data` wrapper). */
export interface LmsCourseDetail {
  id: number;
  type: LmsCourseType;
  title: string;
  slug: string;
  short_description: string | null;
  description: string | null;
outcomes: string[];
requirements: string[];
faqs: LmsCourseFaq[] | string[];
highlights?: string[];
refund_policy?: string | null;
job_assistance?: string | null;
kit_contents?: string[];
certification_details?: string[];
  price: number; // paise
  discounted_price: number | null; // paise
  is_free: boolean;
  effective_price: number; // paise
  discount_flag?: boolean;
  expiry_days?: number | null;
  sale_ends_at?: string | null;
  language: string | null;
  level: string;
  thumbnail_url: string | null;
  overview_video_url: string | null;
  avg_rating: number;
  rating_count: number;
  enrollment_count: number;
  category: LmsCategoryRef | null;
  teacher: LmsCourseTeacher | null;
  /** Additional instructors on multi-instructor courses. `id` is the teacher id. */
  instructors?: Array<{ id: number; name: string | null; avatar: string | null }>;
  curriculum: LmsCurriculumSection[];
  batches: LmsBatchCard[];
  is_enrolled: boolean;
  my_batch_id: number | null;
}

/** P3 category tree node (recursive children). */
export interface LmsCategory {
  id: number;
  name: string;
  slug: string;
  children: LmsCategory[];
}

/** P4 teacher directory item. */
export interface LmsTeacherPublic {
  id: number;
  name: string | null;
  avatar: string | null;
  bio_short: string | null;
  avg_rating: number;
  course_count: number;
  student_count: number;
}

/** P5 teacher profile (top-level object). */
export interface LmsTeacherProfile {
  id: number;
  name: string | null;
  avatar: string | null;
  bio: string | null;
  expertise: string[];
  qualifications: string | null;
  avg_rating: number;
  student_count: number;
  course_count: number;
  courses: LmsCourseCard[];
}

/** P6 review. */
export interface LmsReview {
  id: number;
  rating: number;
  review: string | null;
  user: {
    name: string | null;
    avatar: string | null;
  };
  created_at: string;
}

/**
 * Lesson — preview (P2/P7) + learn payload (S2). `locked`/`preview_url` are
 * set by P7; the extra fields come from the S2 accessPayload.
 */
export interface LmsLesson extends LmsCurriculumLesson {
  locked?: boolean;
  preview_url?: string | null;
  summary?: string | null;
  video_type?: 'youtube' | 'url' | null;
  youtube_video_id?: string | null;
  video_url?: string | null;
  status?: string | null;
}

/** P7 curriculum payload (top-level {course, sections}). */
export interface LmsCurriculumPayload {
  course: { id: number; title: string; slug: string };
  sections: Array<Omit<LmsCurriculumSection, 'lessons'> & { lessons: LmsLesson[] }>;
}

// ---------------------------------------------------------------------------
// Student (S1-S11)
// ---------------------------------------------------------------------------

/** S1 my-library enrollment. */
export interface LmsEnrollment {
  enrollment_id: number;
course: {
id: number;
type: LmsCourseType;
title: string;
slug: string;
thumbnail_url: string | null;
level?: string;
language?: string | null;
instructors?: Array<{ id: number; name: string | null; avatar: string | null }>;
} | null;
  batch: {
    id: number;
    title: string;
    status: string;
  } | null;
  status: string;
  progress_percent: number;
  last_watched_lesson: {
    id: number;
    title: string | null;
    last_watched_at: string;
  } | null;
}

/** S2 player payload. */
export interface LmsLearnPayload {
  course: { id: number; type: LmsCourseType; title: string; slug: string };
  enrollment: {
    id: number;
    status: string;
    progress_percent: number;
    completed_at: string | null;
  };
  curriculum: Array<Omit<LmsCurriculumSection, 'lessons'> & { lessons: LmsLesson[] }>;
  continue_lesson_id: number | null;
}

/** Live session (S6/student + teacher). */
export interface LmsSession {
  id: number;
  title: string;
  scheduled_at: string;
  duration_minutes: number;
  status: string; // scheduled | live | ended | cancelled
  session_kind: 'meet' | 'stream' | null;
  meet_link: string | null;
  watch_url: string | null;
  recording_url: string | null;
  stream_status: string | null;
}

/** S5 my live/stream enrollment with batch + sessions. */
export interface LmsStudentBatch {
  enrollment_id: number;
  course: {
    id: number;
    title: string;
    slug: string;
    type: LmsCourseType;
    thumbnail_url: string | null;
  };
  batch: {
    id: number;
    title: string;
    start_date: string | null;
    end_date: string | null;
    status: string;
  };
  next_session: LmsSession | null;
  sessions: LmsSession[];
}

/** S7 join-session result (top-level). */
export interface LmsJoinSessionResult {
  session: LmsSession;
  meet_link: string | null;
  watch_url: string | null;
  attended: boolean;
}

export interface LmsProgressBody {
  watched_seconds: number;
  duration_seconds: number;
}

export interface LmsProgressResult {
  completed: boolean;
  progress_percent: number;
}

export interface LmsReviewInput {
  rating: number;
  review?: string;
}

export interface LmsCheckoutBody {
  course_id: number;
  batch_id?: number | null;
  payment_method?: 'wallet' | 'gateway';
  coupon_code?: string;
}

export interface LmsCheckoutResult {
  enrollment: Record<string, unknown>;
  order_id: string | null;
  payment_session_id?: string | null;
  wallet_debited: boolean;
}

export interface LmsPurchaseHistory {
  id: number;
  course: {
    id: number;
    title: string;
    slug: string;
    thumbnail_url?: string | null;
    type: string;
  } | null;
  gross_amount: number;
  discount_amount: number;
  net_amount: number;
  payment_channel: 'wallet' | 'gateway';
  status: string;
  transaction_id?: string | null;
  purchased_at: string;
}

// ---------------------------------------------------------------------------
// Quiz (Q1-Q4 student)
// ---------------------------------------------------------------------------

export type LmsQuizType = 'single' | 'multiple' | 'true_false';
export type LmsQuizStatus = 'not_started' | 'in_progress' | 'passed';

export interface LmsQuizMeta {
  id: number;
  course_id: number;
  lesson_id: number | null;
  section_id: number | null;
  title: string;
  description: string | null;
  pass_percent: number;
  max_attempts: number;
  is_published: boolean;
  created_at: string;
  updated_at: string;
}

/** Q1 quiz list item. */
export interface LmsQuiz {
  quiz: LmsQuizMeta;
  status: LmsQuizStatus;
  attempts_left: number;
}

/** Q2 start payload — options deliberately carry NO is_correct (R15). */
export interface LmsQuizOption {
  id: number;
  option_text: string;
  position: number;
}

export interface LmsQuizQuestion {
  id: number;
  type: LmsQuizType;
  question: string;
  position: number;
  options: LmsQuizOption[];
}

export interface LmsQuizAttempt {
  id: number;
  quiz_id: number;
  enrollment_id: number;
  user_id: number;
  score: number;
  total_questions: number;
  score_percent: number;
  passed: boolean;
  started_at: string | null;
  submitted_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface LmsQuizStartResult {
  attempt: LmsQuizAttempt;
  questions: LmsQuizQuestion[];
}

export interface LmsQuizFeedback {
  question_id: number;
  correct: boolean;
  explanation: string | null;
}

export interface LmsQuizSubmitResult {
  attempt: LmsQuizAttempt;
  score: number;
  total_questions: number;
  score_percent: number;
  passed: boolean;
  feedback: LmsQuizFeedback[];
  attempts_left: number;
}

export interface LmsQuizSubmitBody {
  attempt_id: number;
  answers: Array<{ question_id: number; option_ids: number[] }>;
}

// ---------------------------------------------------------------------------
// Certificate (C1-C4)
// ---------------------------------------------------------------------------

export interface LmsCertificate {
  id: number;
  enrollment_id: number;
  user_id: number;
  course_id: number;
  certificate_number: string;
  verify_token: string;
  issued_at: string | null;
  download_count: number;
  revoked: boolean;
  revoked_reason: string | null;
  created_at: string;
  updated_at: string;
  course?: { id: number; title: string; slug?: string };
}

/** C3 public verification result. */
export interface LmsCertificateVerifyResult {
  valid: boolean;
  revoked: boolean;
  certificate_number: string;
  course_title: string | null;
  student_name: string | null;
  issued_at: string | null;
  revoked_reason: string | null;
}

// ---------------------------------------------------------------------------
// Teacher (T1-T17)
// ---------------------------------------------------------------------------

/**
 * T12/T13 anonymized student. `id` is a hashed enrollment id (sha1 substring),
 * NOT a numeric user id. Deliberately has NO email/phone/address — compile-time
 * privacy guard (NFR-1). Any future field must be added to the backend DTO.
 */
export interface LmsTeacherStudent {
  id: string;
  name: string | null;
  avatar_url: string | null;
  progress_percent: number;
  last_active_at: string | null;
  attended_sessions: number;
  completed: boolean;
}

export interface LmsTeacherApplication {
  id: number;
  status: string; // pending | approved | rejected | suspended
  rejection_reason: string | null;
  bio: string | null;
  expertise: string[] | null;
  qualifications: string | null;
  youtube_channel_id: string | null;
  applied_at: string | null;
  approved_at: string | null;
}

export interface LmsTeacherDashboard {
  total_courses: number;
  published: number;
  pending: number;
  students: number;
  revenue_total: number; // paise
  revenue_pending: number; // paise
  avg_rating: number;
  recent_enrollments: Array<{
    id: string;
    name: string | null;
    avatar: string | null;
    course_title: string | null;
    progress_percent: number;
  }>;
}

export interface LmsSection {
  id: number;
  course_id: number;
  title: string;
  position: number;
  instructor_id?: number | null;
  created_at: string;
  updated_at: string;
  lessons?: LmsLesson[];
}

export interface LmsBatch {
  id: number;
  course_id: number;
  teacher_id?: number;
  title: string;
  start_date: string | null;
  end_date: string | null;
  status: string;
  capacity: number;
  enrolled_count: number;
  created_at: string;
  updated_at: string;
}

/** T4/T5 course (teacher-owned, includes moderation status). */
export interface LmsTeacherCourse {
  id: number;
  type: LmsCourseType;
  title: string;
  slug: string;
  short_description: string | null;
  description?: string | null;
  status: string; // draft | pending | approved | rejected | archived
  rejection_reason?: string | null;
price: number; // paise
discounted_price: number | null; // paise
discount_flag?: boolean;
is_free: boolean;
thumbnail_url: string | null;
overview_video_url?: string | null;
publish_date?: string | null;
enable_drip_content?: boolean;
expiry_days?: number | null;
outcomes?: string[];
requirements?: string[];
faqs?: Array<{ question: string; answer: string }>;
meta_title?: string | null;
meta_description?: string | null;
meta_keywords?: string | null;
is_top_course?: boolean;
level: string;
language: string | null;
category_id: number | null;
avg_rating: number;
rating_count: number;
enrollment_count: number;
is_featured: boolean;
created_at: string;
sections_count?: number;
lessons_count?: number;
batches_count?: number;
}

/** T5 detail (full model with curriculum + batches loaded). */
export interface LmsTeacherCourseFull extends LmsTeacherCourse {
  sections?: LmsSection[];
  batches?: LmsBatch[];
}

export interface LmsTeacherCourseInput {
type?: LmsCourseType;
title?: string;
short_description?: string;
description?: string;
category_id?: number | null;
level?: string;
language?: string;
price?: number;
is_free?: boolean;
discount_flag?: boolean;
discounted_price?: number;
thumbnail_url?: string;
overview_video_url?: string;
expiry_days?: number;
publish_date?: string;
enable_drip_content?: boolean;
outcomes?: string[];
requirements?: string[];
faqs?: Array<{ question: string; answer: string }>;
meta_title?: string;
meta_description?: string;
meta_keywords?: string;
/** Teacher's proposed revenue share % �?" admin decides the
requested_revenue_percent?: number;
/** Send `{status: 'pending'}` to submit for review (T5). */
status?: 'pending';
}

export interface LmsLessonInput {
  section_id?: number;
  title?: string;
  summary?: string;
  video_type?: 'youtube' | 'url';
  youtube_video_id?: string;
  video_url?: string;
  is_free?: boolean;
}

/** Admin curriculum lesson row (adds the owning section for grouping). */
export interface AdminLesson extends LmsLesson {
  section_id?: number;
}

/** Admin curriculum lesson create/update payload. */
export interface AdminLessonInput {
  title: string;
  section_id: number;
  video_type?: 'youtube' | 'url';
  video_url?: string;
  youtube_video_id?: string;
  duration_seconds?: number;
  is_free?: boolean;
}

export interface LmsBatchInput {
  title: string;
  start_date?: string;
  end_date?: string;
  capacity?: number;
  status?: string;
}

export interface LmsSessionInput {
  title: string;
  scheduled_at: string;
  duration_minutes?: number;
  meet_link?: string;
  session_kind?: 'meet' | 'stream';
  status?: string;
}

/** ST1 stream creation result. */
export interface LmsStreamSessionResult {
  stream_key: string;
  watch_url: string;
  broadcast_id: string;
  session: LmsSession;
}

export interface LmsAnalytics {
  views: { total: number; by_day: Array<{ date: string; views: number }> };
  enrollments: { total: number; by_day: Array<{ date: string; enrollments: number }> };
  revenue: { total: number; by_day: Array<{ date: string; revenue: number }> };
  completion_rate: number;
  avg_rating: number;
  top_lessons: Array<{
    id: number;
    title: string;
    duration_seconds: number;
    views: number;
    total_watch_seconds: number;
  }>;
}

export interface LmsPayout {
  id: number;
  period_start: string | null;
  period_end: string | null;
  gross_amount: number; // paise
  platform_fee: number; // paise
  net_amount: number; // paise
  status: string; // pending | approved | processing | paid | failed
  payment_method: string | null;
  reference: string | null;
  notes: string | null;
  processed_at: string | null;
  created_at: string | null;
  items_count?: number;
  teacher?: { id: number; name: string | null; email?: string | null };
}

/** T14 payout summary. */
export interface LmsTeacherPayouts {
  available_balance: number; // paise
  payouts: LmsPayout[];
}

export interface LmsAnnouncement {
  id: number;
  course_id: number;
  teacher_id?: number;
  title: string;
  body: string | null;
  created_at: string;
  updated_at: string;
}

export interface LmsAnnouncementInput {
  title: string;
  body?: string;
}

export interface LmsQuizInput {
  title?: string;
  description?: string;
  lesson_id?: number | null;
  section_id?: number | null;
  pass_percent?: number;
  max_attempts?: number;
  is_published?: boolean;
}

export interface LmsQuizOptionInput {
  option_text: string;
  is_correct?: boolean;
  position?: number;
}

export interface LmsQuizQuestionInput {
  type?: LmsQuizType;
  question?: string;
  explanation?: string;
  options?: LmsQuizOptionInput[];
}

export interface LmsTeacherApplyInput {
  bio?: string;
  expertise?: string[];
  qualifications?: string;
  payout_details?: Record<string, unknown>;
  youtube_channel_id?: string;
  email?: string; // required: email the OTP was sent to (OTP gate, T1)
  otp?: string; // required: verified email OTP (T1)
}

/** WAL3 teacher wallet. */
export interface LmsTeacherWallet {
  balance_points: number;
  point_to_rupee: number;
  available_balance: number; // paise
  transactions: LmsWalletTransaction[];
}

export interface LmsWalletTransaction {
  id: number;
  user_id: number;
  type?: string;
  source: string;
  points?: number;
  balance?: number;
  note?: string | null;
  created_at: string;
  updated_at?: string;
}

// ---------------------------------------------------------------------------
// Admin (A1-A13) — routes live under /api/lms/admin/*
// ---------------------------------------------------------------------------

export interface AdminLmsTeacher {
  id: number;
  user: {
    id: number;
    name: string | null;
    email: string | null;
    phone?: string | null;
    avatar?: string | null;
  } | null;
  bio: string | null;
  expertise: string[] | null;
  qualifications: string | null;
  status: string;
  revenue_percent: number | null;
  rejection_reason: string | null;
  course_count: number;
  /** Total students enrolled across the teacher's courses (optional). */
  students_count?: number;
  approved_at: string | null;
  created_at: string | null;
}

/** Admin teacher create payload (A-teacher form). */
export interface AdminTeacherInput {
  name: string;
  email: string;
  password?: string;
  phone?: string;
  address?: string;
  facebook_link?: string;
  twitter_link?: string;
  linkedin_link?: string;
  bio?: string;
  expertise?: string[];
  qualifications?: string;
  payout_details?: Record<string, string> | null;
  revenue_percent?: number | null;
}

/** Admin teacher detail (payout config + payout history). */
export interface AdminTeacherDetail extends AdminLmsTeacher {
  payout_details?: Record<string, string> | null;
  payouts?: {
    payouts: LmsPayout[];
    totals?: { pending?: number; paid?: number };
  };
}

export interface AdminLmsStudent {
  id: number;
  name: string;
  email: string;
  phone?: string | null;
  enrolled_courses_count: number;
  created_at: string;
}

/** Admin student create payload (A-student form). */
export interface AdminStudentInput {
  name: string;
  email: string;
  password?: string;
  phone?: string;
}

export interface AdminLmsCourse {
  id: number;
  type: LmsCourseType;
  title: string;
  slug: string;
  short_description: string | null;
  status: string;
  rejection_reason: string | null;
  price: number; // paise
  discounted_price: number | null; // paise
  is_free: boolean;
  effective_price: number; // paise
  level: string;
  language: string | null;
  is_featured: boolean;
  thumbnail_url: string | null;
  enrollment_count: number;
  category: LmsCategoryRef | null;
  teacher: { id: number; name: string | null; email?: string | null; status?: string } | null;
  created_at: string | null;
  publish_date: string | null;
}

/** Admin course create/update payload (A-course form). */
export interface AdminCourseInput {
  type: LmsCourseType;
  title: string;
  short_description?: string;
  description?: string;
  category_id?: number | null;
  level?: LmsCourseLevel;
  language?: string;
  is_free?: boolean;
  price?: number | null;
  discount_flag?: boolean;
  discounted_price?: number | null;
  thumbnail_url?: string | null;
  overview_video_url?: string | null;
  status?: 'draft' | 'pending' | 'approved' | 'rejected' | 'archived';
  outcomes?: string[];
  requirements?: string[];
  faqs?: { question?: string; answer?: string }[] | string[];
  enable_drip_content?: boolean;
  expiry_days?: number | null;
  publish_date?: string | null;
  meta_title?: string | null;
  meta_description?: string | null;
  meta_keywords?: string | null;
  is_featured?: boolean;
  is_top_course?: boolean;
  /** Additional instructor teacher_ids to assign to this course (multi-instructor). */
  instructor_ids?: number[];
  /** Per-instructor revenue share % keyed by teacher_id. */
  instructor_shares?: Record<number, number>;
  /** Revenue share % proposed by the teacher (instructor request). */
  requested_revenue_percent?: number | null;
  /** Admin-approved final revenue share % for the course. */
  revenue_percent?: number | null;
}

/** Admin course detail for the edit form (input fields + identity/meta). */
export interface AdminLmsCourseDetail extends AdminCourseInput {
  id: number;
  slug: string;
  teacher?: LmsTeacherRef | null;
  category?: LmsCategoryRef | null;
  enrollment_count?: number;
  created_at?: string;
  updated_at?: string;
  /** Assigned instructors (multi-instructor courses). */
  instructors?: Array<{
    id: number;
    teacher_id: number;
    name: string | null;
    revenue_share_percent: number | null;
  }>;
}

export interface AdminLmsPayment {
  id: number;
  user: { id: number; name: string | null; email: string | null } | null;
  course: { id: number; title: string; slug: string } | null;
  teacher: { id: number; name: string | null } | null;
  order: { order_id: string; status: string; amount: number } | null;
  gross_amount: number; // paise
  discount_amount: number; // paise
  tax_amount: number; // paise
  net_amount: number; // paise
  admin_revenue: number; // paise
  teacher_revenue: number; // paise
  teacher_share_percent: number;
  status: string;
  created_at: string | null;
}

export interface AdminLmsPayoutsResponse extends Paginated<LmsPayout> {
  totals: { count: number; amount: number };
}

export interface AdminLmsCategory {
  id: number;
  name: string;
  slug: string;
  icon?: string | null;
  sort_order?: number;
  is_active?: boolean;
  courses_count?: number;
  children: AdminLmsCategory[];
}

export interface AdminLmsCategoryInput {
  name: string;
  parent_id?: number | null;
  slug?: string;
  icon?: string;
  sort_order?: number;
  is_active?: boolean;
}

export type AdminLmsSettings = Record<string, string | number | boolean>;

export interface AdminLmsAnalytics {
  total_revenue: number; // paise
  enrollments: number;
  top_courses: Array<{
    id: number;
    title: string;
    slug: string;
    enrollment_count: number;
    avg_rating: number;
    rating_count: number;
  }>;
  teacher_leaderboard: Array<{ teacher_id: number; teacher_name: string; total_revenue: number }>;
}

export interface LmsAdminApproveTeacherBody {
  revenue_percent?: number;
}

export interface LmsAdminRejectBody {
  reason: string;
}

export interface LmsAdminFeatureCourseBody {
  is_featured: boolean;
}

/** Body for approving a course — final admin-approved revenue share % (0-100). */
export interface LmsAdminApproveCourseBody {
  revenue_percent?: number;
}

export interface LmsAdminProcessPayoutBody {
  reference: string;
}

export interface LmsAdminFailPayoutBody {
  notes?: string;
}

export interface LmsAdminCreatePayoutsBody {
  teacher_id: number;
  period_start: string;
  period_end: string;
}

export interface LmsCoupon {
  id: number;
  code: string;
  discount_percentage: number;
  max_uses: number;
  used_count: number;
  expires_at: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface AdminLmsCouponInput {
  code: string;
  discount_percentage: number;
  max_uses?: number;
  expires_at?: string | null;
  is_active?: boolean;
}

export interface AdminLmsEnrollment {
  id: number;
  user: { id: number; name: string; email: string } | null;
  course: { id: number; title: string; slug: string } | null;
  batch: { id: number; title: string } | null;
  source: string;
  status: string;
  expires_at: string | null;
  created_at: string;
}

export interface AdminEnrollInput {
  user_ids: number[];
  course_ids: number[];
}

// ---------------------------------------------------------------------------
// Funnels (F1-F10)
// ---------------------------------------------------------------------------

export interface LmsFunnel {
  id: number;
  slug: string;
  name: string;
  type: string;
  config: Record<string, unknown>;
  course: LmsCourseCard | { id: number; title: string; slug: string } | null;
  service: { id: number; type: string | null } | null;
  lead_form: Record<string, unknown>;
  view_template: string | null;
  meta_title: string | null;
  meta_description: string | null;
}

export interface AdminLmsFunnel extends LmsFunnel {
  is_enabled: boolean;
  leads_count: number;
  events_count: number;
  created_at: string | null;
}

export interface LmsFunnelLead {
  id: number;
  funnel_id: number;
  first_name: string;
  last_name: string | null;
  phone: string | null;
  email: string | null;
  user: { id: number; name: string | null; email?: string | null } | null;
  data: Record<string, unknown> | null;
  status: 'new' | 'contacted' | 'converted' | 'closed';
  utm_source: string | null;
  utm_medium: string | null;
  utm_campaign: string | null;
  created_at: string | null;
}

export interface LmsFunnelLeadInput {
  first_name: string;
  last_name?: string;
  phone?: string;
  email?: string;
  data?: Record<string, unknown>;
  utm_source?: string;
  utm_medium?: string;
  utm_campaign?: string;
}

export interface LmsFunnelDirectoryItem {
  id: number;
  slug: string;
  name: string;
  type: string;
  meta_title: string | null;
  meta_description: string | null;
  pricing: unknown;
}

export interface LmsFunnelInput {
  slug?: string;
  name?: string;
  type?: string;
  course_id?: number | null;
  service_id?: number | null;
  service_type?: string | null;
  config?: Record<string, unknown>;
  is_enabled?: boolean;
  view_template?: string | null;
  meta_title?: string | null;
  meta_description?: string | null;
}

export interface LmsFunnelPurchaseResult {
  enrollment: Record<string, unknown>;
  course: LmsCourseCard;
  lead_id: number | null;
}

/** Catalog filter/sort query params (P1). */
export interface LmsCourseFilters {
  type?: LmsCourseType | '';
  category?: string;
  category_id?: number;
  level?: string;
  price?: 'free' | 'paid' | '';
  language?: string;
  q?: string;
  sort?: 'newest' | 'price_asc' | 'price_desc' | 'popular' | 'rating';
  page?: number;
  per_page?: number;
}
