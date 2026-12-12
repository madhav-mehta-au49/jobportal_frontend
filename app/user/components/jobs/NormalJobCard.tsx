import { JobListing } from "@/app/user/types/jobs";
import { formatImageUrl } from "@/app/utils/url-helpers";
import CompanyLogo from '@/components/CompanyLogo';

// Helper function to format experience level for display
const formatExperienceLevel = (experienceLevel: string | null | undefined): string => {
  if (!experienceLevel) return '';
  
  const level = experienceLevel.toLowerCase().trim();
  
  // Handle fresher case
  if (level === 'fresher') {
    return 'Fresher';
  }
  
  // Handle years format (e.g., "3 years" or "5 years")
  if (level.includes('years')) {
    const match = level.match(/(\d+(?:\.\d+)?)\s*years?/);
    if (match) {
      const years = match[1];
      return `${years} years of experience`;
    }
  }
  
  // Handle numeric values without "years" (e.g., just "3")
  const numericMatch = level.match(/^(\d+(?:\.\d+)?)$/);
  if (numericMatch) {
    const years = numericMatch[1];
    return `${years} years of experience`;
  }
  
  // For any other case, capitalize and return as is
  return experienceLevel.charAt(0).toUpperCase() + experienceLevel.slice(1);
};

interface Props {
  job: JobListing;
}

export const NormalJobCard: React.FC<Props> = ({ job }) => {
  return (
    <div className="bg-white border rounded-xl p-3 sm:p-4 shadow-sm hover:shadow-md transition">
      <div className="flex items-start gap-2 sm:gap-3 mb-2 sm:mb-3">
        <CompanyLogo 
          logo_url={job.company.logo_url}
          company_name={job.company.name}
          size="md"
          className="flex-shrink-0"
        />
        <div className="min-w-0 flex-1">
          <h4 className="text-base sm:text-lg font-medium line-clamp-2">{job.title}</h4>
          <p className="text-xs sm:text-sm text-gray-500 line-clamp-1">{job.company.name}</p>
        </div>
      </div>
      <div className="text-xs text-gray-600 flex flex-wrap gap-2 sm:gap-3">
        <span className="line-clamp-1">{job.location}</span>
        <span className="line-clamp-1">{job.job_type}</span>
        <span className="line-clamp-1">{formatExperienceLevel(job.experience_level)}</span>
      </div>
      {job.salary_range && (
        <p className="text-xs sm:text-sm text-green-700 mt-2 font-medium line-clamp-1">{job.salary_range}</p>
      )}
    </div>
  );
};
