/**
 * LMS API module (plan 08.3) — single services/lms.ts exporting typed
 * functions per contract section (P/S/T/Q/C/ST/WAL/F/A).
 *
 * Authenticates via the Laravel `joblumin_session` cookie (`withCredentials`).
 * Admin endpoints use the `auth:admin` guard, so we attach the admin bearer
 * token from localStorage for `/lms/admin/*` URLs (mirrors services/admin.ts).
 *
 * Errors reject with a normalized {@link ApiError} ({message, errors?, code?}).
 */
import axios, { AxiosInstance } from 'axios';
import { handle401Error } from '../app/lib/authErrorHandler';
import type {
  AdminCourseInput,
  AdminEnrollInput,
  AdminLesson,
  AdminLessonInput,
  AdminLmsAnalytics,
  AdminLmsCategory,
  AdminLmsCategoryInput,
  AdminLmsCouponInput,
  AdminLmsCourse,
  AdminLmsCourseDetail,
  AdminLmsEnrollment,
  AdminLmsPayoutsResponse,
  AdminLmsPayment,
  AdminLmsSettings,
  AdminLmsStudent,
  AdminLmsTeacher,
  AdminLmsFunnel,
  AdminStudentInput,
  AdminTeacherDetail,
  AdminTeacherInput,
  ApiError,
  LmsAdminApproveTeacherBody,
  LmsAdminApproveCourseBody,
  LmsAdminCreatePayoutsBody,
  LmsAdminFailPayoutBody,
  LmsAdminFeatureCourseBody,
  LmsAdminProcessPayoutBody,
  LmsAdminRejectBody,
  LmsAnalytics,
  LmsAnnouncement,
  LmsAnnouncementInput,
  LmsBatch,
  LmsBatchCard,
  LmsBatchInput,
  LmsCategory,
  LmsCertificate,
  LmsCertificateVerifyResult,
  LmsCheckoutBody,
  LmsCheckoutResult,
  LmsCoupon,
  LmsCourseCard,
  LmsCourseDetail,
  LmsCourseFilters,
  LmsCurriculumPayload,
  LmsEnrollment,
  LmsFunnel,
  LmsFunnelDirectoryItem,
  LmsFunnelInput,
  LmsFunnelLead,
  LmsFunnelLeadInput,
  LmsFunnelPurchaseResult,
  LmsJoinSessionResult,
  LmsLearnPayload,
  LmsLesson,
  LmsLessonInput,
  LmsPayout,
  LmsProgressBody,
  LmsProgressResult,
  LmsQuiz,
  LmsQuizAttempt,
  LmsQuizInput,
  LmsQuizMeta,
  LmsQuizOption,
  LmsQuizOptionInput,
  LmsQuizQuestion,
  LmsQuizQuestionInput,
  LmsQuizStartResult,
  LmsQuizSubmitBody,
  LmsQuizSubmitResult,
  LmsReview,
  LmsReviewInput,
  LmsSection,
  LmsSession,
  LmsSessionInput,
  LmsStreamSessionResult,
  LmsStudentBatch,
  LmsTeacherApplication,
  LmsTeacherApplyInput,
  LmsTeacherCourse,
  LmsTeacherCourseFull,
  LmsTeacherCourseInput,
  LmsTeacherDashboard,
  LmsTeacherPayouts,
  LmsTeacherProfile,
  LmsTeacherPublic,
  LmsTeacherStudent,
  LmsTeacherWallet,
  Paginated,
} from '../types/lms';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';

const createLmsApi = (): AxiosInstance => {
  const client = axios.create({
    baseURL: API_BASE_URL,
    timeout: 30000,
    withCredentials: true,
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
  });

client.interceptors.request.use(
(config) => {
// Admin guard (`auth:admin`) authenticates via bearer token, not session.
if (typeof window !== 'undefined' && config.url?.includes('/lms/admin/')) {
const adminToken = localStorage.getItem('admin_token');
if (adminToken) {
config.headers.Authorization = `Bearer ${adminToken}`;
}
}

// FormData must go out as multipart/form-data — let axios set the boundary.
if (typeof FormData !== 'undefined' && config.data instanceof FormData) {
delete config.headers['Content-Type'];
}

if (process.env.NODE_ENV === 'development') {
console.log(`dYs? LMS API Request: ${config.method?.toUpperCase()} ${config.url}`);
}

return config;
},
(error) => Promise.reject(error)
);

  client.interceptors.response.use(
    (response) => {
      if (process.env.NODE_ENV === 'development') {
        console.log(`✅ LMS API Response: ${response.status} ${response.config.url}`);
      }
      return response;
    },
    (error) => {
      const status = error.response?.status;

      if (process.env.NODE_ENV === 'development') {
        console.error(`❌ LMS API Error: ${status} ${error.config?.url}`, error.response?.data);
      }

      if (status === 401) {
        handle401Error('services/lms.ts');
      }

      return Promise.reject(normalizeError(error));
    }
  );

  return client;
};

const lmsApi = createLmsApi();

/** Normalize any thrown error into the {@link ApiError} shape. */
function normalizeError(error: unknown): ApiError {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data as Partial<ApiError> | undefined;
    return {
      message:
        typeof data?.message === 'string' && data.message
          ? data.message
          : error.message || 'Request failed',
      errors: data && typeof data.errors === 'object' ? (data.errors as Record<string, string[]>) : undefined,
      code: typeof data?.code === 'string' ? data.code : undefined,
      status: error.response?.status,
    };
  }

  return {
    message: error instanceof Error ? error.message : 'Request failed',
  };
}

/** Unwrap `{data: X}` envelopes; pass through top-level payloads untouched. */
const unwrap = <T,>(payload: { data?: T } | T): T => {
  if (payload && typeof payload === 'object' && 'data' in payload) {
    return (payload as { data: T }).data;
  }
  return payload as T;
};

/**
 * Build clean query params, dropping empty/undefined values.
 */
function buildParams(filters?: Record<string, unknown>): Record<string, unknown> {
  if (!filters) return {};
  const params: Record<string, unknown> = {};
  Object.entries(filters).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      params[key] = value;
    }
  });
  return params;
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** Integer paise → INR string ('₹1,999'), ₹0 → 'Free'. */
export function formatPrice(paise: number | null | undefined): string {
  const amount = Number(paise) || 0;
  if (amount <= 0) return 'Free';
  const rupees = Math.round(amount / 100);
  return `₹${new Intl.NumberFormat('en-IN').format(rupees)}`;
}

/** Wallet points → '1,234 pts'. */
export function formatPoints(points: number | null | undefined): string {
  const value = Number(points) || 0;
  return `${new Intl.NumberFormat('en-IN').format(value)} pts`;
}

// ---------------------------------------------------------------------------
// Public catalog (P1-P7, C3)
// ---------------------------------------------------------------------------

export const catalogApi = {
  async getCourses(filters?: LmsCourseFilters): Promise<Paginated<LmsCourseCard>> {
    const res = await lmsApi.get('/lms/courses', { params: buildParams(filters as Record<string, unknown>) });
    return res.data;
  },

  async getCourseDetail(slug: string): Promise<LmsCourseDetail> {
    const res = await lmsApi.get(`/lms/courses/${slug}`);
    return res.data;
  },

  async getCategories(): Promise<LmsCategory[]> {
    const res = await lmsApi.get('/lms/categories');
    return unwrap<LmsCategory[]>(res.data);
  },

  async getSiteSettings(): Promise<{ courses_banner_url: string }> {
    const res = await lmsApi.get('/lms/site-settings');
    return unwrap<{ courses_banner_url: string }>(res.data);
  },

  async getTeachers(): Promise<Paginated<LmsTeacherPublic>> {
    const res = await lmsApi.get('/lms/teachers');
    return res.data;
  },

  async getTeacher(id: number): Promise<LmsTeacherProfile> {
    const res = await lmsApi.get(`/lms/teachers/${id}`);
    return res.data;
  },

  async getReviews(slug: string): Promise<Paginated<LmsReview>> {
    const res = await lmsApi.get(`/lms/courses/${slug}/reviews`);
    return res.data;
  },

  async getCurriculum(slug: string): Promise<LmsCurriculumPayload> {
    const res = await lmsApi.get(`/lms/courses/${slug}/curriculum`);
    return res.data;
  },

  async verifyCertificate(certificateNumber: string): Promise<LmsCertificateVerifyResult> {
    const res = await lmsApi.get(`/lms/certificates/${certificateNumber}/verify`);
    return res.data;
  },
};

// ---------------------------------------------------------------------------
// Student (S1-S11, Q1-Q4, C1-C4)
// ---------------------------------------------------------------------------

export const studentApi = {
async getMyCourses(): Promise<LmsEnrollment[]> {
const res = await lmsApi.get('/lms/me/courses');
return unwrap<LmsEnrollment[]>(res.data);
},
async getMyPurchases(): Promise<LmsPurchaseHistory[]> {
const res = await lmsApi.get('/lms/me/purchases');
return unwrap<LmsPurchaseHistory[]>(res.data);
},

  async getLearnPayload(courseId: number): Promise<LmsLearnPayload> {
    const res = await lmsApi.get(`/lms/me/courses/${courseId}/learn`);
    return res.data;
  },

  async postProgress(lessonId: number, body: LmsProgressBody): Promise<LmsProgressResult> {
    const res = await lmsApi.post(`/lms/me/lessons/${lessonId}/progress`, body);
    return res.data;
  },

  async postComplete(lessonId: number): Promise<LmsProgressResult> {
    const res = await lmsApi.post(`/lms/me/lessons/${lessonId}/complete`);
    return res.data;
  },

  async getMyBatches(): Promise<LmsStudentBatch[]> {
    const res = await lmsApi.get('/lms/me/batches');
    return unwrap<LmsStudentBatch[]>(res.data);
  },

  async getBatchSessions(batchId: number): Promise<LmsSession[]> {
    const res = await lmsApi.get(`/lms/me/batches/${batchId}/sessions`);
    return unwrap<LmsSession[]>(res.data);
  },

  async joinSession(batchId: number, sessionId: number): Promise<LmsJoinSessionResult> {
    const res = await lmsApi.post(`/lms/me/batches/${batchId}/sessions/${sessionId}/attend`);
    return res.data;
  },

  async postReview(slug: string, body: LmsReviewInput): Promise<LmsReview> {
    const res = await lmsApi.post(`/lms/courses/${slug}/reviews`, body);
    return unwrap<LmsReview>(res.data);
  },

  async checkout(body: LmsCheckoutBody): Promise<LmsCheckoutResult> {
    const res = await lmsApi.post('/lms/checkout', body);
    return unwrap<LmsCheckoutResult>(res.data);
  },

  async getQuizzes(courseId: number): Promise<LmsQuiz[]> {
    const res = await lmsApi.get(`/lms/me/courses/${courseId}/quizzes`);
    return unwrap<LmsQuiz[]>(res.data);
  },

  async startQuiz(quizId: number): Promise<LmsQuizStartResult> {
    const res = await lmsApi.post(`/lms/me/quizzes/${quizId}/start`);
    return res.data;
  },

  async submitQuiz(quizId: number, body: LmsQuizSubmitBody): Promise<LmsQuizSubmitResult> {
    const res = await lmsApi.post(`/lms/me/quizzes/${quizId}/submit`, body);
    return res.data;
  },

  async getQuizAttempts(quizId: number): Promise<Paginated<LmsQuizAttempt>> {
    const res = await lmsApi.get(`/lms/me/quizzes/${quizId}/attempts`);
    return res.data;
  },

  async getMyCertificates(): Promise<LmsCertificate[]> {
    const res = await lmsApi.get('/lms/me/certificates');
    return unwrap<LmsCertificate[]>(res.data);
  },

  async issueCertificate(courseId: number): Promise<LmsCertificate> {
    const res = await lmsApi.post(`/lms/me/courses/${courseId}/certificate`);
    return unwrap<LmsCertificate>(res.data);
  },

  /** C4 — returns the raw PDF blob. */
  async getCertificateDownload(certId: number): Promise<Blob> {
    const res = await lmsApi.get(`/lms/me/certificates/${certId}/download`, { responseType: 'blob' });
    return res.data;
  },
};

// ---------------------------------------------------------------------------
// Teacher (T1-T17, Q5-Q6, ST1-ST5, WAL3)
// ---------------------------------------------------------------------------

export const teacherApi = {
  async applyTeacher(body: LmsTeacherApplyInput): Promise<Record<string, unknown>> {
    const res = await lmsApi.post('/lms/teacher/register', body);
    return unwrap<Record<string, unknown>>(res.data);
  },

  /** Send an email OTP to the given email (defaults to the authenticated user's email; teacher register gate, T1). */
  async sendOtp(email?: string): Promise<Record<string, unknown>> {
    const res = await lmsApi.post('/lms/teacher/send-otp', email ? { email } : undefined);
    return unwrap<Record<string, unknown>>(res.data);
  },

  /** Resend the teacher-register email OTP (with a 1-min guard). */
  async resendOtp(email?: string): Promise<Record<string, unknown>> {
    const res = await lmsApi.post('/lms/teacher/resend-otp', email ? { email } : undefined);
    return unwrap<Record<string, unknown>>(res.data);
  },

  async getApplication(): Promise<LmsTeacherApplication | null> {
    const res = await lmsApi.get('/lms/teacher/application');
    return unwrap<LmsTeacherApplication | null>(res.data);
  },

  async uploadImage(file: File): Promise<string> {
    const fd = new FormData();
    fd.append('image', file);
    fd.append('type', 'general');
    const res = await lmsApi.post('/lms/teacher/upload', fd);
    const data = unwrap<{ url: string }>(res.data);
    return data.url;
  },

  async getTeacherDashboard(): Promise<LmsTeacherDashboard> {
    const res = await lmsApi.get('/lms/teacher/dashboard');
    return unwrap<LmsTeacherDashboard>(res.data);
  },

  async getTeacherCourses(): Promise<LmsTeacherCourse[]> {
    const res = await lmsApi.get('/lms/teacher/courses');
    return unwrap<LmsTeacherCourse[]>(res.data);
  },

  async createCourse(body: LmsTeacherCourseInput): Promise<LmsTeacherCourse> {
    const res = await lmsApi.post('/lms/teacher/courses', body);
    return unwrap<LmsTeacherCourse>(res.data);
  },

  async getTeacherCourse(id: number): Promise<LmsTeacherCourseFull> {
    const res = await lmsApi.get(`/lms/teacher/courses/${id}`);
    return unwrap<LmsTeacherCourseFull>(res.data);
  },

  async updateCourse(id: number, body: LmsTeacherCourseInput): Promise<LmsTeacherCourse> {
    const res = await lmsApi.put(`/lms/teacher/courses/${id}`, body);
    return unwrap<LmsTeacherCourse>(res.data);
  },

  async deleteCourse(id: number): Promise<{ id: number; status: string }> {
    const res = await lmsApi.delete(`/lms/teacher/courses/${id}`);
    return unwrap<{ id: number; status: string }>(res.data);
  },

  // --- Sections (T6) ---

  async getSections(courseId: number): Promise<LmsSection[]> {
    const res = await lmsApi.get(`/lms/teacher/courses/${courseId}/sections`);
    return unwrap<LmsSection[]>(res.data);
  },

  async createSection(courseId: number, body: { title: string }): Promise<LmsSection> {
    const res = await lmsApi.post(`/lms/teacher/courses/${courseId}/sections`, body);
    return unwrap<LmsSection>(res.data);
  },

  async updateSection(courseId: number, sectionId: number, body: { title: string }): Promise<LmsSection> {
    const res = await lmsApi.put(`/lms/teacher/courses/${courseId}/sections/${sectionId}`, body);
    return unwrap<LmsSection>(res.data);
  },

  async deleteSection(courseId: number, sectionId: number): Promise<{ id: number; deleted: boolean }> {
    const res = await lmsApi.delete(`/lms/teacher/courses/${courseId}/sections/${sectionId}`);
    return unwrap<{ id: number; deleted: boolean }>(res.data);
  },

  // --- Lessons (T7-T8) ---

  async getLessons(courseId: number): Promise<LmsSection['lessons']> {
    const res = await lmsApi.get(`/lms/teacher/courses/${courseId}/lessons`);
    return unwrap<LmsSection['lessons']>(res.data);
  },

  async createLesson(courseId: number, body: LmsLessonInput): Promise<LmsLesson> {
    const res = await lmsApi.post(`/lms/teacher/courses/${courseId}/lessons`, body);
    return unwrap<LmsLesson>(res.data);
  },

  async updateLesson(courseId: number, lessonId: number, body: LmsLessonInput): Promise<LmsLesson> {
    const res = await lmsApi.put(`/lms/teacher/courses/${courseId}/lessons/${lessonId}`, body);
    return unwrap<LmsLesson>(res.data);
  },

  async deleteLesson(courseId: number, lessonId: number): Promise<{ id: number; deleted: boolean }> {
    const res = await lmsApi.delete(`/lms/teacher/courses/${courseId}/lessons/${lessonId}`);
    return unwrap<{ id: number; deleted: boolean }>(res.data);
  },

  async validateVideo(courseId: number, lessonId: number): Promise<Record<string, unknown>> {
    const res = await lmsApi.post(`/lms/teacher/courses/${courseId}/lessons/${lessonId}/validate-video`);
    return unwrap<Record<string, unknown>>(res.data);
  },

  // --- Batches (T9) ---

  async getBatches(courseId: number): Promise<LmsBatch[]> {
    const res = await lmsApi.get(`/lms/teacher/courses/${courseId}/batches`);
    return unwrap<LmsBatch[]>(res.data);
  },

  async createBatch(courseId: number, body: LmsBatchInput): Promise<LmsBatch> {
    const res = await lmsApi.post(`/lms/teacher/courses/${courseId}/batches`, body);
    return unwrap<LmsBatch>(res.data);
  },

  async updateBatch(courseId: number, batchId: number, body: LmsBatchInput): Promise<LmsBatch> {
    const res = await lmsApi.put(`/lms/teacher/courses/${courseId}/batches/${batchId}`, body);
    return unwrap<LmsBatch>(res.data);
  },

  async deleteBatch(courseId: number, batchId: number): Promise<{ id: number; deleted: boolean }> {
    const res = await lmsApi.delete(`/lms/teacher/courses/${courseId}/batches/${batchId}`);
    return unwrap<{ id: number; deleted: boolean }>(res.data);
  },

  // --- Sessions (T10, ST1) ---

  async getTeacherSessions(batchId: number): Promise<LmsSession[]> {
    const res = await lmsApi.get(`/lms/teacher/batches/${batchId}/sessions`);
    return unwrap<LmsSession[]>(res.data);
  },

  async createSession(batchId: number, body: LmsSessionInput): Promise<LmsSession | LmsStreamSessionResult> {
    const res = await lmsApi.post(`/lms/teacher/batches/${batchId}/sessions`, body);
    return unwrap<LmsSession | LmsStreamSessionResult>(res.data);
  },

  async updateSession(batchId: number, sessionId: number, body: LmsSessionInput): Promise<LmsSession> {
    const res = await lmsApi.put(`/lms/teacher/batches/${batchId}/sessions/${sessionId}`, body);
    return unwrap<LmsSession>(res.data);
  },

  async deleteSession(batchId: number, sessionId: number): Promise<{ id: number; deleted: boolean }> {
    const res = await lmsApi.delete(`/lms/teacher/batches/${batchId}/sessions/${sessionId}`);
    return unwrap<{ id: number; deleted: boolean }>(res.data);
  },

  // --- Analytics / students / payouts (T11-T14) ---

  async getAnalytics(courseId: number): Promise<LmsAnalytics> {
    const res = await lmsApi.get(`/lms/teacher/courses/${courseId}/analytics`);
    return unwrap<LmsAnalytics>(res.data);
  },

  async getStudents(courseId: number): Promise<LmsTeacherStudent[]> {
    const res = await lmsApi.get(`/lms/teacher/courses/${courseId}/students`);
    return unwrap<LmsTeacherStudent[]>(res.data);
  },

  async getBatchStudents(batchId: number): Promise<LmsTeacherStudent[]> {
    const res = await lmsApi.get(`/lms/teacher/batches/${batchId}/students`);
    return unwrap<LmsTeacherStudent[]>(res.data);
  },

  async getPayouts(): Promise<LmsTeacherPayouts> {
    const res = await lmsApi.get('/lms/teacher/payouts');
    return unwrap<LmsTeacherPayouts>(res.data);
  },

  // --- Announcements (T15) ---

  async getAnnouncements(courseId: number): Promise<LmsAnnouncement[]> {
    const res = await lmsApi.get(`/lms/teacher/courses/${courseId}/announcements`);
    return unwrap<LmsAnnouncement[]>(res.data);
  },

  async createAnnouncement(courseId: number, body: LmsAnnouncementInput): Promise<LmsAnnouncement> {
    const res = await lmsApi.post(`/lms/teacher/courses/${courseId}/announcements`, body);
    return unwrap<LmsAnnouncement>(res.data);
  },

  async updateAnnouncement(
    courseId: number,
    id: number,
    body: LmsAnnouncementInput
  ): Promise<LmsAnnouncement> {
    const res = await lmsApi.put(`/lms/teacher/courses/${courseId}/announcements/${id}`, body);
    return unwrap<LmsAnnouncement>(res.data);
  },

  async deleteAnnouncement(courseId: number, id: number): Promise<{ id: number; deleted: boolean }> {
    const res = await lmsApi.delete(`/lms/teacher/courses/${courseId}/announcements/${id}`);
    return unwrap<{ id: number; deleted: boolean }>(res.data);
  },

  // --- Quiz builder (Q5-Q6) ---

  async getTeacherQuizzes(courseId: number): Promise<Array<LmsQuizMeta & { questions?: LmsQuizQuestion[] }>> {
    const res = await lmsApi.get(`/lms/teacher/courses/${courseId}/quizzes`);
    return unwrap(res.data);
  },

  async createTeacherQuiz(courseId: number, body: LmsQuizInput): Promise<LmsQuizMeta> {
    const res = await lmsApi.post(`/lms/teacher/courses/${courseId}/quizzes`, body);
    return unwrap<LmsQuizMeta>(res.data);
  },

  async getTeacherQuiz(courseId: number, quizId: number): Promise<LmsQuizMeta & { questions?: LmsQuizQuestion[] }> {
    const res = await lmsApi.get(`/lms/teacher/courses/${courseId}/quizzes/${quizId}`);
    return unwrap(res.data);
  },

  async updateTeacherQuiz(courseId: number, quizId: number, body: LmsQuizInput): Promise<LmsQuizMeta> {
    const res = await lmsApi.put(`/lms/teacher/courses/${courseId}/quizzes/${quizId}`, body);
    return unwrap<LmsQuizMeta>(res.data);
  },

  async deleteTeacherQuiz(courseId: number, quizId: number): Promise<{ id: number; deleted: boolean }> {
    const res = await lmsApi.delete(`/lms/teacher/courses/${courseId}/quizzes/${quizId}`);
    return unwrap<{ id: number; deleted: boolean }>(res.data);
  },

  async getQuizQuestions(courseId: number, quizId: number): Promise<LmsQuizQuestion[]> {
    const res = await lmsApi.get(`/lms/teacher/courses/${courseId}/quizzes/${quizId}/questions`);
    return unwrap<LmsQuizQuestion[]>(res.data);
  },

  async createQuizQuestion(
    courseId: number,
    quizId: number,
    body: LmsQuizQuestionInput
  ): Promise<LmsQuizQuestion> {
    const res = await lmsApi.post(`/lms/teacher/courses/${courseId}/quizzes/${quizId}/questions`, body);
    return unwrap<LmsQuizQuestion>(res.data);
  },

  async updateQuizQuestion(
    courseId: number,
    quizId: number,
    questionId: number,
    body: LmsQuizQuestionInput
  ): Promise<LmsQuizQuestion> {
    const res = await lmsApi.put(
      `/lms/teacher/courses/${courseId}/quizzes/${quizId}/questions/${questionId}`,
      body
    );
    return unwrap<LmsQuizQuestion>(res.data);
  },

  async deleteQuizQuestion(
    courseId: number,
    quizId: number,
    questionId: number
  ): Promise<{ id: number; deleted: boolean }> {
    const res = await lmsApi.delete(
      `/lms/teacher/courses/${courseId}/quizzes/${quizId}/questions/${questionId}`
    );
    return unwrap<{ id: number; deleted: boolean }>(res.data);
  },

  async getQuizOptions(courseId: number, quizId: number, questionId: number): Promise<LmsQuizOption[]> {
    const res = await lmsApi.get(
      `/lms/teacher/courses/${courseId}/quizzes/${quizId}/questions/${questionId}/options`
    );
    return unwrap<LmsQuizOption[]>(res.data);
  },

  async createQuizOption(
    courseId: number,
    quizId: number,
    questionId: number,
    body: LmsQuizOptionInput
  ): Promise<LmsQuizOption> {
    const res = await lmsApi.post(
      `/lms/teacher/courses/${courseId}/quizzes/${quizId}/questions/${questionId}/options`,
      body
    );
    return unwrap<LmsQuizOption>(res.data);
  },

  async updateQuizOption(
    courseId: number,
    quizId: number,
    questionId: number,
    optionId: number,
    body: LmsQuizOptionInput
  ): Promise<LmsQuizOption> {
    const res = await lmsApi.put(
      `/lms/teacher/courses/${courseId}/quizzes/${quizId}/questions/${questionId}/options/${optionId}`,
      body
    );
    return unwrap<LmsQuizOption>(res.data);
  },

  async deleteQuizOption(
    courseId: number,
    quizId: number,
    questionId: number,
    optionId: number
  ): Promise<{ id: number; deleted: boolean }> {
    const res = await lmsApi.delete(
      `/lms/teacher/courses/${courseId}/quizzes/${quizId}/questions/${questionId}/options/${optionId}`
    );
    return unwrap<{ id: number; deleted: boolean }>(res.data);
  },

  async publishTeacherQuiz(courseId: number, quizId: number, body: { is_published: boolean }): Promise<LmsQuizMeta> {
    const res = await lmsApi.post(`/lms/teacher/courses/${courseId}/quizzes/${quizId}/publish`, body);
    return unwrap<LmsQuizMeta>(res.data);
  },

  // --- Wallet (WAL3) ---

  async getTeacherWallet(): Promise<LmsTeacherWallet> {
    const res = await lmsApi.get('/lms/teacher/wallet');
    return unwrap<LmsTeacherWallet>(res.data);
  },
};

// ---------------------------------------------------------------------------
// Admin (A1-A13) — under /api/lms/admin/*
// ---------------------------------------------------------------------------

export const adminLmsApi = {
  async adminTeachers(
    statusOrQuery?: string | { status?: string }
  ): Promise<Paginated<AdminLmsTeacher>> {
    const params =
      typeof statusOrQuery === 'string'
        ? buildParams({ status: statusOrQuery })
        : buildParams(statusOrQuery as Record<string, unknown>);
    const res = await lmsApi.get('/lms/admin/teachers', { params });
    return res.data;
  },

  async adminApproveTeacher(id: number, body?: LmsAdminApproveTeacherBody): Promise<Record<string, unknown>> {
    const res = await lmsApi.post(`/lms/admin/teachers/${id}/approve`, body);
    return unwrap<Record<string, unknown>>(res.data);
  },

  async adminRejectTeacher(id: number, body: LmsAdminRejectBody): Promise<Record<string, unknown>> {
    const res = await lmsApi.post(`/lms/admin/teachers/${id}/reject`, body);
    return unwrap<Record<string, unknown>>(res.data);
  },

  async adminSuspendTeacher(id: number): Promise<Record<string, unknown>> {
    const res = await lmsApi.post(`/lms/admin/teachers/${id}/suspend`);
    return unwrap<Record<string, unknown>>(res.data);
  },

  async adminUnsuspendTeacher(id: number): Promise<Record<string, unknown>> {
    const res = await lmsApi.post(`/lms/admin/teachers/${id}/unsuspend`);
    return unwrap<Record<string, unknown>>(res.data);
  },

  async adminStoreTeacher(input: AdminTeacherInput): Promise<AdminLmsTeacher> {
    const res = await lmsApi.post('/lms/admin/teachers', input);
    return unwrap<AdminLmsTeacher>(res.data);
  },

  async adminUpdateTeacher(id: number, input: Partial<AdminTeacherInput>): Promise<AdminLmsTeacher> {
    const res = await lmsApi.put(`/lms/admin/teachers/${id}`, input);
    return unwrap<AdminLmsTeacher>(res.data);
  },

  async adminTeacherDetail(id: number): Promise<AdminTeacherDetail> {
    const res = await lmsApi.get(`/lms/admin/teachers/${id}`);
    return unwrap<AdminTeacherDetail>(res.data);
  },

  async adminTeacherPayouts(id: number): Promise<{
    payouts: LmsPayout[];
    totals?: { pending?: number; paid?: number };
  }> {
    const res = await lmsApi.get(`/lms/admin/teachers/${id}/payouts`);
    return unwrap(res.data);
  },

  async adminStudents(params?: { q?: string; page?: number; per_page?: number }): Promise<Paginated<AdminLmsStudent>> {
    const res = await lmsApi.get('/lms/admin/students', {
      params: buildParams(params as Record<string, unknown>),
    });
    return res.data;
  },

  async adminStoreStudent(input: AdminStudentInput): Promise<AdminLmsStudent> {
    const res = await lmsApi.post('/lms/admin/students', input);
    return unwrap<AdminLmsStudent>(res.data);
  },

  async adminUpdateStudent(id: number, input: Partial<AdminStudentInput>): Promise<AdminLmsStudent> {
    const res = await lmsApi.put(`/lms/admin/students/${id}`, input);
    return unwrap<AdminLmsStudent>(res.data);
  },

  async adminDestroyStudent(id: number): Promise<{ id: number }> {
    const res = await lmsApi.delete(`/lms/admin/students/${id}`);
    return unwrap<{ id: number }>(res.data);
  },

  /**
   * A5 — list admin courses (moderation queue). Backend returns `{data, meta}`
   * which is passed through as {@link Paginated}. Accepts a legacy `status`
   * string (backward compatible) or a full query-filters object.
   */
  async adminCourses(
    statusOrQuery?:
      | string
      | {
          status?: string;
          category_id?: number | string;
          price?: 'free' | 'paid';
          q?: string;
          page?: number;
          per_page?: number;
        }
  ): Promise<Paginated<AdminLmsCourse>> {
    const params =
      typeof statusOrQuery === 'string'
        ? buildParams({ status: statusOrQuery })
        : buildParams(statusOrQuery as Record<string, unknown>);
    const res = await lmsApi.get('/lms/admin/courses', { params });
    return res.data;
  },

  /**
   * A5 — create a course as admin (no teacher). POST /lms/admin/courses.
   */
  async adminStoreCourse(input: AdminCourseInput): Promise<AdminLmsCourse> {
    const res = await lmsApi.post('/lms/admin/courses', input);
    return unwrap<AdminLmsCourse>(res.data);
  },

  /**
   * A5 — update an existing course. PUT /lms/admin/courses/{id}.
   * Pricing/curriculum are locked on approved courses by the backend.
   */
  async adminUpdateCourse(id: number, input: AdminCourseInput): Promise<AdminLmsCourse> {
    const res = await lmsApi.put(`/lms/admin/courses/${id}`, input);
    return unwrap<AdminLmsCourse>(res.data);
  },

  /**
   * A5 — duplicate a course (sections/lessons copied) into a fresh draft.
   */
  async adminDuplicateCourse(id: number): Promise<AdminLmsCourse> {
    const res = await lmsApi.post(`/lms/admin/courses/${id}/duplicate`);
    return unwrap<AdminLmsCourse>(res.data);
  },

  /**
   * A5 — admin course detail: row + full editable fields + curriculum.
   */
  async adminGetCourse(id: number): Promise<AdminLmsCourseDetail> {
    const res = await lmsApi.get(`/lms/admin/courses/${id}`);
    return unwrap<AdminLmsCourseDetail>(res.data);
  },

  // --- Curriculum: sections (A-course) ---

  async adminCourseSections(courseId: number): Promise<LmsSection[]> {
    const res = await lmsApi.get(`/lms/admin/courses/${courseId}/sections`);
    return unwrap<LmsSection[]>(res.data);
  },

  async adminStoreSection(courseId: number, body: { title: string }): Promise<LmsSection> {
    const res = await lmsApi.post(`/lms/admin/courses/${courseId}/sections`, body);
    return unwrap<LmsSection>(res.data);
  },

  async adminUpdateSection(courseId: number, sectionId: number, body: { title: string; instructor_id?: number | null }): Promise<LmsSection> {
    const res = await lmsApi.put(`/lms/admin/courses/${courseId}/sections/${sectionId}`, body);
    return unwrap<LmsSection>(res.data);
  },

  async adminDestroySection(courseId: number, sectionId: number): Promise<{ id: number }> {
    const res = await lmsApi.delete(`/lms/admin/courses/${courseId}/sections/${sectionId}`);
    return unwrap<{ id: number }>(res.data);
  },

  // --- Curriculum: lessons (A-course) ---

  async adminCourseLessons(courseId: number): Promise<AdminLesson[]> {
    const res = await lmsApi.get(`/lms/admin/courses/${courseId}/lessons`);
    return unwrap<AdminLesson[]>(res.data);
  },

  async adminStoreLesson(courseId: number, body: AdminLessonInput): Promise<AdminLesson> {
    const res = await lmsApi.post(`/lms/admin/courses/${courseId}/lessons`, body);
    return unwrap<AdminLesson>(res.data);
  },

  async adminUpdateLesson(courseId: number, lessonId: number, body: AdminLessonInput): Promise<AdminLesson> {
    const res = await lmsApi.put(`/lms/admin/courses/${courseId}/lessons/${lessonId}`, body);
    return unwrap<AdminLesson>(res.data);
  },

  async adminDestroyLesson(courseId: number, lessonId: number): Promise<{ id: number }> {
    const res = await lmsApi.delete(`/lms/admin/courses/${courseId}/lessons/${lessonId}`);
    return unwrap<{ id: number }>(res.data);
  },

  async adminApproveCourse(id: number, body?: LmsAdminApproveCourseBody): Promise<AdminLmsCourse> {
    const res = await lmsApi.post(`/lms/admin/courses/${id}/approve`, body);
    return unwrap<AdminLmsCourse>(res.data);
  },

  async adminRejectCourse(id: number, body: LmsAdminRejectBody): Promise<AdminLmsCourse> {
    const res = await lmsApi.post(`/lms/admin/courses/${id}/reject`, body);
    return unwrap<AdminLmsCourse>(res.data);
  },

  async adminArchiveCourse(id: number): Promise<AdminLmsCourse> {
    const res = await lmsApi.post(`/lms/admin/courses/${id}/archive`);
    return unwrap<AdminLmsCourse>(res.data);
  },

  async adminFeatureCourse(id: number, body: LmsAdminFeatureCourseBody): Promise<AdminLmsCourse> {
    const res = await lmsApi.post(`/lms/admin/courses/${id}/feature`, body);
    return unwrap<AdminLmsCourse>(res.data);
  },

  async adminPayments(filters?: {
    course_id?: number;
    teacher_id?: number;
    status?: string;
    page?: number;
    per_page?: number;
  }): Promise<Paginated<AdminLmsPayment>> {
    const res = await lmsApi.get('/lms/admin/payments', { params: buildParams(filters as Record<string, unknown>) });
    return res.data;
  },

  async adminPayouts(status?: string): Promise<AdminLmsPayoutsResponse> {
    const res = await lmsApi.get('/lms/admin/payouts', { params: buildParams({ status }) });
    return res.data;
  },

  async adminApprovePayout(id: number): Promise<LmsPayout> {
    const res = await lmsApi.post(`/lms/admin/payouts/${id}/approve`);
    return unwrap<LmsPayout>(res.data);
  },

  async adminProcessPayout(id: number, body: LmsAdminProcessPayoutBody): Promise<LmsPayout> {
    const res = await lmsApi.post(`/lms/admin/payouts/${id}/process`, body);
    return unwrap<LmsPayout>(res.data);
  },

  async adminFailPayout(id: number, body?: LmsAdminFailPayoutBody): Promise<LmsPayout> {
    const res = await lmsApi.post(`/lms/admin/payouts/${id}/fail`, body);
    return unwrap<LmsPayout>(res.data);
  },

async adminCreatePayouts(body: LmsAdminCreatePayoutsBody): Promise<LmsPayout> {
const res = await lmsApi.post('/lms/admin/payouts/create', body);
return unwrap<LmsPayout>(res.data);
},

async uploadImage(file: File): Promise<string> {
const fd = new FormData();
fd.append('image', file);
fd.append('type', 'general');
const res = await lmsApi.post('/lms/admin/upload', fd);
const data = unwrap<{ url: string }>(res.data);
return data.url;
},

  async adminAnalytics(): Promise<AdminLmsAnalytics> {
    const res = await lmsApi.get('/lms/admin/analytics');
    return unwrap<AdminLmsAnalytics>(res.data);
  },

  async adminCategories(): Promise<AdminLmsCategory[]> {
    const res = await lmsApi.get('/lms/admin/categories');
    return unwrap<AdminLmsCategory[]>(res.data);
  },

  async adminStoreCategory(body: AdminLmsCategoryInput): Promise<AdminLmsCategory> {
    const res = await lmsApi.post('/lms/admin/categories', body);
    return unwrap<AdminLmsCategory>(res.data);
  },

  async adminUpdateCategory(id: number, body: AdminLmsCategoryInput): Promise<AdminLmsCategory> {
    const res = await lmsApi.put(`/lms/admin/categories/${id}`, body);
    return unwrap<AdminLmsCategory>(res.data);
  },

  async adminDestroyCategory(id: number): Promise<{ id: number }> {
    const res = await lmsApi.delete(`/lms/admin/categories/${id}`);
    return unwrap<{ id: number }>(res.data);
  },

  async adminSettings(): Promise<AdminLmsSettings> {
    const res = await lmsApi.get('/lms/admin/settings');
    return unwrap<AdminLmsSettings>(res.data);
  },

async adminUpdateSettings(body: AdminLmsSettings): Promise<AdminLmsSettings> {
    // The API validates dotted keys as nested input ({ lms: { ... } }),
    // so convert flat 'lms.foo.bar' keys into nested objects.
    const nested: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(body)) {
      const parts = key.split('.');
      let node: Record<string, unknown> = nested;
      for (let i = 0; i < parts.length - 1; i += 1) {
        const part = parts[i];
        if (typeof node[part] !== 'object' || node[part] === null) node[part] = {};
        node = node[part] as Record<string, unknown>;
      }
      node[parts[parts.length - 1]] = value;
    }
    const res = await lmsApi.put('/lms/admin/settings', nested);
    return unwrap<AdminLmsSettings>(res.data);
  },

  async adminFunnels(enabled?: boolean): Promise<Paginated<AdminLmsFunnel>> {
    const res = await lmsApi.get('/lms/admin/funnels', {
      params: buildParams({ enabled: enabled === undefined ? undefined : enabled }),
    });
    return res.data;
  },

  async adminStoreFunnel(body: LmsFunnelInput): Promise<AdminLmsFunnel> {
    const res = await lmsApi.post('/lms/admin/funnels', body);
    return unwrap<AdminLmsFunnel>(res.data);
  },

  async adminUpdateFunnel(id: number, body: LmsFunnelInput): Promise<AdminLmsFunnel> {
    const res = await lmsApi.put(`/lms/admin/funnels/${id}`, body);
    return unwrap<AdminLmsFunnel>(res.data);
  },

  async adminDestroyFunnel(id: number): Promise<AdminLmsFunnel> {
    const res = await lmsApi.delete(`/lms/admin/funnels/${id}`);
    return unwrap<AdminLmsFunnel>(res.data);
  },

  async adminFunnelLeads(id: number, params?: { status?: string; q?: string; page?: number }): Promise<Paginated<LmsFunnelLead>> {
    const res = await lmsApi.get(`/lms/admin/funnels/${id}/leads`, {
      params: buildParams(params as Record<string, unknown>),
    });
    return res.data;
  },

  async adminUpdateLead(id: number, body: { status: LmsFunnelLead['status'] }): Promise<LmsFunnelLead> {
    const res = await lmsApi.put(`/lms/admin/leads/${id}`, body);
    return unwrap<LmsFunnelLead>(res.data);
  },

  async adminFunnelAnalytics(id: number): Promise<{
    totals: { views: number; leads: number; conversions: number };
    conversion_rate: number;
    by_date: Array<{ date: string; views: number; leads: number; conversions: number }>;
    lead_status: Record<string, number>;
  }> {
    const res = await lmsApi.get(`/lms/admin/funnels/${id}/analytics`);
    return unwrap(res.data);
  },

  // --- Coupons (A-coupon) ---

  async adminCoupons(params?: { q?: string; page?: number; per_page?: number }): Promise<Paginated<LmsCoupon>> {
    const res = await lmsApi.get('/lms/admin/coupons', {
      params: buildParams(params as Record<string, unknown>),
    });
    return res.data;
  },

  async adminStoreCoupon(input: AdminLmsCouponInput): Promise<LmsCoupon> {
    const res = await lmsApi.post('/lms/admin/coupons', input);
    return unwrap<LmsCoupon>(res.data);
  },

  async adminUpdateCoupon(id: number, input: AdminLmsCouponInput): Promise<LmsCoupon> {
    const res = await lmsApi.put(`/lms/admin/coupons/${id}`, input);
    return unwrap<LmsCoupon>(res.data);
  },

  async adminDestroyCoupon(id: number): Promise<{ id: number }> {
    const res = await lmsApi.delete(`/lms/admin/coupons/${id}`);
    return unwrap<{ id: number }>(res.data);
  },

  // --- Enrollments (manual enroll + history) ---

  async adminEnrollments(params?: {
    from?: string;
    to?: string;
    q?: string;
    page?: number;
    per_page?: number;
  }): Promise<Paginated<AdminLmsEnrollment>> {
    const res = await lmsApi.get('/lms/admin/enrollments', {
      params: buildParams(params as Record<string, unknown>),
    });
    return res.data;
  },

  async adminStoreEnrollment(input: AdminEnrollInput): Promise<AdminLmsEnrollment> {
    const res = await lmsApi.post('/lms/admin/enrollments', input);
    return unwrap<AdminLmsEnrollment>(res.data);
  },

  async adminDestroyEnrollment(id: number): Promise<{ message: string }> {
    const res = await lmsApi.delete(`/lms/admin/enrollments/${id}`);
    return unwrap<{ message: string }>(res.data);
  },

  /** Stream a CSV of the given enrollment ids as a blob. */
  async adminExportEnrollments(ids: number[]): Promise<Blob> {
    const res = await lmsApi.post(
      '/lms/admin/enrollments/export',
      { enrol_ids: ids },
      { responseType: 'blob' }
    );
    return res.data;
  },
};

// ---------------------------------------------------------------------------
// Funnels public (F1-F2, F9-F10, WAL4)
// ---------------------------------------------------------------------------

export const funnelApi = {
  async getFunnel(slug: string): Promise<LmsFunnel> {
    const res = await lmsApi.get(`/lms/funnels/${slug}`);
    return unwrap<LmsFunnel>(res.data);
  },

  async submitFunnelLead(slug: string, body: LmsFunnelLeadInput): Promise<LmsFunnelLead> {
    const res = await lmsApi.post(`/lms/funnels/${slug}/lead`, body);
    return unwrap<LmsFunnelLead>(res.data);
  },

  /** F9 — returns nothing on success (204). */
  async trackFunnel(slug: string, event: 'view' | 'lead' | 'conversion', data?: Record<string, unknown>): Promise<void> {
    await lmsApi.post(`/lms/funnels/${slug}/track`, { event, data });
  },

  async getFunnels(): Promise<LmsFunnelDirectoryItem[]> {
    const res = await lmsApi.get('/lms/funnels');
    return unwrap<LmsFunnelDirectoryItem[]>(res.data);
  },

  async purchaseFunnel(slug: string, body: { lead_id?: number }): Promise<LmsFunnelPurchaseResult> {
    const res = await lmsApi.post(`/lms/funnels/${slug}/purchase`, body);
    return unwrap<LmsFunnelPurchaseResult>(res.data);
  },
};

// Re-export for convenience + typing.
export type {
  LmsBatchCard,
  LmsCourseCard,
  LmsCourseDetail,
  LmsQuizOption,
  LmsQuizQuestion,
  LmsQuizMeta,
};
