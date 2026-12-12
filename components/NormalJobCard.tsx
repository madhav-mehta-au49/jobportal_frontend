import { JobListing } from "@/app/user/types/jobs";
import { formatImageUrl } from "@/app/utils/url-helpers";

interface Props {
  job: JobListing;
}

export const NormalJobCard: React.FC<Props> = ({ job }) => {
  return (
    <div className="bg-white border rounded-xl p-4 shadow-sm hover:shadow-md transition">
      <div className="flex items-start gap-3 mb-3">
        {job.company.logo_url && (
          <img 
            src={formatImageUrl(job.company.logo_url)} 
            alt={job.company.name} 
            className="w-10 h-10 object-contain rounded"
            onError={(e) => {
              const target = e.target as HTMLImageElement;
              target.src = '/fallback-logo.svg';
            }}
          />
        )}
        <div>
          <h4 className="text-lg font-medium">{job.title}</h4>
          <p className="text-sm text-gray-500">{job.company.name}</p>
        </div>
      </div>
      <div className="text-xs text-gray-600 space-x-3">
        <span>{job.location}</span>
        <span>{job.job_type}</span>
        <span>{job.experience_level}</span>
      </div>
      {job.salary_range && (
        <p className="text-sm text-green-700 mt-2 font-medium">{job.salary_range}</p>
      )}
    </div>
  );
};
