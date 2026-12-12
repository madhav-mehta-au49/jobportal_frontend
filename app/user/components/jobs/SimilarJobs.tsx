"use client";

import { useState, useEffect } from "react";
import { logger } from '@/app/lib/logger';
import Link from "next/link";
import Image from "next/image";
import { FiMapPin } from "react-icons/fi";
import { createJobUrl } from '@/app/utils/url-helpers';
import recommendationService, { SimilarJob as APISimilarJob } from '@/app/services/recommendations';
import { LoadingSpinner, CardSkeleton, ErrorFallback } from '@/app/components/ui/LoadingComponents';

interface SimilarJob {
  id: string;
  title: string;
  company: string;
  location: string;
  logoUrl: string;
  jobUrl: string;
  salary: string;
  postedDate: string;
}

interface SimilarJobsProps {
  jobId: string | number;
  limit?: number;
}

const SimilarJobs = ({ jobId, limit = 6 }: SimilarJobsProps) => {
  const [jobs, setJobs] = useState<SimilarJob[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [similarityFactors, setSimilarityFactors] = useState<string[]>([]);

  useEffect(() => {
    const fetchSimilarJobs = async () => {
      if (!jobId) return;
      
      setLoading(true);
      setError(null);
      
      try {
        const response = await recommendationService.getSimilarJobs(jobId, limit);
        
        if (response.status === 'success' && response.data.length > 0) {
          const transformedJobs = response.data.map(job => 
            recommendationService.transformSimilarJob(job)
          );
          setJobs(transformedJobs);
          
          // Process similarity factors - flatten the array of arrays and deduplicate
          const allFactors = (response.meta.similarity_factors || []).flat();
          const uniqueFactors = [...new Set(allFactors)];
          setSimilarityFactors(uniqueFactors);
        } else {
          // No similar jobs found
          setJobs([]);
          setSimilarityFactors([]);
        }
      } catch (err: any) {
        logger.error('Error fetching similar jobs:', err);
        setError(err.message || 'Failed to load similar jobs');
        setJobs([]);
      } finally {
        setLoading(false);
      }
    };

    fetchSimilarJobs();
  }, [jobId, limit]);

  const handleRetry = () => {
    recommendationService.clearCache();
    setLoading(true);
    setError(null);
    // Re-trigger the effect by updating a dependency
    setJobs([]);
  };

  if (loading) {
    return (
      <div>
        <h2 className="text-2xl font-bold text-gray-900 mb-6">Similar Jobs</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <CardSkeleton count={3} />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div>
        <h2 className="text-2xl font-bold text-gray-900 mb-6">Similar Jobs</h2>
        <ErrorFallback 
          message={error}
          onRetry={handleRetry}
        />
      </div>
    );
  }

  if (jobs.length === 0) {
    return (
      <div>
        <h2 className="text-2xl font-bold text-gray-900 mb-6">Similar Jobs</h2>
        <div className="text-center py-8">
          <div className="mb-4">
            <svg 
              className="mx-auto h-12 w-12 text-gray-400" 
              fill="none" 
              viewBox="0 0 24 24" 
              stroke="currentColor"
            >
              <path 
                strokeLinecap="round" 
                strokeLinejoin="round" 
                strokeWidth={2} 
                d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2-2v2m8 0V4a2 2 0 00-2-2H8a2 2 0 00-2 2v2m8 0H8m8 0l-1 12-4-4-4 4-1-12" 
              />
            </svg>
          </div>
          <p className="text-gray-600 mb-2">No similar jobs found</p>
          <p className="text-sm text-gray-500">Try browsing all jobs to find opportunities that match your interests.</p>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold text-gray-900">Similar Jobs</h2>
        {jobs.length > 0 && (
          <span className="text-sm text-gray-500">
            {jobs.length} {jobs.length === 1 ? 'job' : 'jobs'} found
          </span>
        )}
      </div>
      
      {/* Similarity factors */}
      {similarityFactors.length > 0 && (
        <div className="mb-6 p-4 bg-blue-50 rounded-lg">
          <p className="text-sm font-medium text-blue-900 mb-2">Similar because:</p>
          <div className="flex flex-wrap gap-2">
            {similarityFactors.slice(0, 3).map((factor, index) => (
              <span 
                key={index}
                className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800"
              >
                {factor}
              </span>
            ))}
          </div>
        </div>
      )}
      
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {jobs.map((job) => (
          <Link 
            key={job.id} 
            href={createJobUrl(job.id, job.title)}
            prefetch={false}
            className="block bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden hover:shadow-md transition-all duration-200 hover:border-teal-300 group"
          >
            {/* Job card content */}
            <div className="p-6">
              <div className="flex items-center mb-4">
                <div className="relative h-10 w-10 rounded-md overflow-hidden bg-gray-100 border border-gray-200 mr-3 flex-shrink-0">
                  <Image
                    src={job.logoUrl}
                    alt={`${job.company} logo`}
                    fill
                    className="object-contain"
                    onError={(e) => {
                      // Fallback to placeholder if image fails to load
                      const target = e.target as HTMLImageElement;
                      target.src = "https://via.placeholder.com/40";
                    }}
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <h3 className="font-medium text-gray-900 line-clamp-2 group-hover:text-teal-600 transition-colors">
                    {job.title}
                  </h3>
                  <p className="text-sm text-gray-500 truncate">{job.company}</p>
                </div>
              </div>
              
              <div className="flex items-center text-sm text-gray-500 mb-2">
                <FiMapPin className="mr-1 text-gray-400 flex-shrink-0" size={14} />
                <span className="truncate">{job.location}</span>
              </div>
              
              <p className="text-teal-600 font-medium mb-3 text-sm">{job.salary}</p>
              
              <div className="flex justify-between items-center">
                <span className="text-xs text-gray-500">{job.postedDate}</span>
                <span className="text-sm font-medium text-blue-600 group-hover:text-blue-700 transition-colors">
                  View Job →
                </span>
              </div>
            </div>
          </Link>
        ))}
      </div>
      
      {/* Show more link if there might be more jobs */}
      {jobs.length >= limit && (
        <div className="text-center mt-6">
          <Link
            href="/jobs"
            className="inline-flex items-center px-4 py-2 border border-teal-300 text-teal-700 rounded-md hover:bg-teal-50 transition-colors"
          >
            Browse All Jobs
          </Link>
        </div>
      )}
    </div>
  );
};

export default SimilarJobs;
