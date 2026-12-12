// Job Services
export { JobService } from './jobService';
export { JobApplicationService } from './jobApplicationService';
export { JobCategoryService, JobUtilityService } from './jobCategoryService';

// Bulk Application Service (Issue #15 - Bulk Endpoint Optimization)
export {
  checkBulkApplicationStatus,
  enrichJobsWithApplicationStatus,
  isBulkEndpointAvailable
} from './bulkApplicationService';
export type {
  BulkApplicationStatusResponse,
  ApplicationStatusMap
} from './bulkApplicationService';

// Types
export type {
  JobListing,
  JobApplication,
  JobCategory,
  Company,
  Candidate,
  ApplicationQuestion,
  ApplicationAnswer,
  Interview,
  JobSearchFilters,
  JobSearchResult,
  JobRecommendation,
  JobAnalytics,
  ApplicationAnalytics,
  SavedJob,
  MatchingCandidate,
  JobLikeResponse,
  JobSaveResponse,
  JobActionResponse
//} from '../user/types/jobs';
} from '../../user/types/jobs';

// Application Service Types
export type {
  JobApplicationData,
  ApplicationFilters,
  BulkStatusUpdate
} from './jobApplicationService';
