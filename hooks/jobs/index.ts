/**
 * Job Hooks - Barrel Export
 * 
 * Re-exports all job-related hooks for better tree-shaking and code organization.
 * Each hook can be imported individually, allowing bundlers to only include
 * what's actually used in the final bundle.
 * 
 * Usage:
 * ```typescript
 * // Import only what you need - unused hooks won't be bundled
 * import { useJobSearch } from '@/hooks/jobs';
 * import { useSavedJobs, useJobLikes } from '@/hooks/jobs';
 * ```
 * 
 * Available Hooks:
 * - useJobSearch: Search and paginate job listings
 * - useJob: Fetch individual job details
 * - useJobRecommendations: Get personalized job recommendations
 * - useSavedJobs: Manage saved/bookmarked jobs
 * - useJobLikes: Manage job likes/favorites
 * - useJobActions: Combined actions for job interactions
 */

// Re-export all hooks from the main useJobs file
// Bundlers like webpack/vite will tree-shake unused exports
export {
  useJobSearch,
  useJob,
  useJobRecommendations,
  useSavedJobs,
  useJobLikes,
  useJobActions,
  
  // Export types
  type UseJobSearchReturn,
  type UseJobReturn,
  type UseJobRecommendationsReturn,
  type UseSavedJobsReturn,
  type UseJobLikesReturn,
  type UseJobActionsReturn
} from '../useJobs';
