import { StatsService, type HomepageStats } from '@/app/services/stats/statsService';
import { logger } from '@/app/lib/logger';

interface StatsSectionServerProps {
  className?: string;
}

async function fetchStats(): Promise<HomepageStats> {
  try {
    const stats = await StatsService.getHomepageStats();
    return stats;
  } catch (error) {
    logger.error('Failed to fetch homepage stats:', error);
    // Return fallback stats
    return {
      total_jobs: 0,
      total_companies: 0,
      total_candidates: 0,
      success_rate: 0,
      featured_jobs_count: 0,
      applications_this_month: 0,
      new_jobs_this_week: 0,
      active_employers: 0,
    };
  }
}

export default async function StatsSectionServer({ className }: StatsSectionServerProps) {
  const stats = await fetchStats();

  return (
    <div id="stats-section" className={`bg-white border-b border-gray-200 ${className || ''}`}>
      <div className="container mx-auto px-4 py-6 sm:py-8">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 sm:gap-8">
          <div className="text-center">
            <p className="text-2xl sm:text-3xl font-bold text-teal-600 mb-1">
              {stats.total_jobs.toString()}
            </p>
            <p className="text-sm sm:text-base text-gray-600">Job Listings</p>
          </div>
          <div className="text-center">
            <p className="text-2xl sm:text-3xl font-bold text-teal-600 mb-1">
              {stats.total_companies.toString()}
            </p>
            <p className="text-sm sm:text-base text-gray-600">Companies</p>
          </div>
          <div className="text-center">
            <p className="text-2xl sm:text-3xl font-bold text-teal-600 mb-1">
              {stats.total_candidates.toString()}
            </p>
            <p className="text-sm sm:text-base text-gray-600">Candidates</p>
          </div>
        </div>
      </div>
    </div>
  );
}