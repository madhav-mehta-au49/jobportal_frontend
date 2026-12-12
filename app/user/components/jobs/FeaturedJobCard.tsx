import { JobListing } from "@/app/user/types/jobs";
import { formatImageUrl } from "@/app/utils/url-helpers";

interface Props {
  job: JobListing;
}

export const FeaturedJobCard: React.FC<Props> = ({ job }) => {
  return (
    <div className="bg-gradient-to-br from-yellow-100 to-yellow-50 border-2 border-yellow-300 shadow-lg rounded-2xl p-5 hover:scale-[1.02] transition duration-300">
      <div className="flex items-center gap-4 mb-4">
        {job.company.logo_url && (
          <img 
            src={formatImageUrl(job.company.logo_url)} 
            alt={job.company.name} 
            className="w-12 h-12 rounded-full object-contain"
            onError={(e) => {
              const target = e.target as HTMLImageElement;
              target.src = '/fallback-logo.svg';
            }}
          />
        )}
        <div>
          <h3 className="text-xl font-semibold">{job.title}</h3>
          <p className="text-sm text-gray-600">{job.company.name}</p>
        </div>
      </div>
      <div className="flex flex-wrap gap-2 text-sm text-gray-700">
        <span className="bg-yellow-200 px-2 py-1 rounded-full">{job.location_type}</span>
        <span className="bg-yellow-200 px-2 py-1 rounded-full">{job.job_type}</span>
        <span className="bg-yellow-200 px-2 py-1 rounded-full">{job.experience_level}</span>
        {job.salary_range && (
          <span className="bg-green-100 text-green-800 px-2 py-1 rounded-full">{job.salary_range}</span>
        )}
      </div>
      <div className="mt-4 flex items-center justify-between">
        <span className="text-xs text-yellow-800 font-bold uppercase">Featured</span>
        {job.urgent && <span className="text-xs bg-red-200 text-red-800 px-2 py-1 rounded">Urgent</span>}
      </div>
    </div>
  );
};
