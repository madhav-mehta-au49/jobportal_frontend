import React from 'react';
import { FiDownload, FiClock } from 'react-icons/fi';
import ExperienceBadge from './ExperienceBadge';

// Simple relative time formatting
const getRelativeTime = (date: string) => {
  const now = new Date();
  const downloadDate = new Date(date);
  const diffInMs = now.getTime() - downloadDate.getTime();
  const diffInHours = Math.floor(diffInMs / (1000 * 60 * 60));
  const diffInDays = Math.floor(diffInHours / 24);

  if (diffInDays === 0) {
    if (diffInHours === 0) {
      const diffInMins = Math.floor(diffInMs / (1000 * 60));
      return diffInMins <= 1 ? 'Just now' : `${diffInMins} minutes ago`;
    }
    return `${diffInHours} hour${diffInHours > 1 ? 's' : ''} ago`;
  } else if (diffInDays === 1) {
    return 'Yesterday';
  } else if (diffInDays < 7) {
    return `${diffInDays} days ago`;
  } else {
    return downloadDate.toLocaleDateString();
  }
};

interface DownloadRecord {
  id: number;
  candidate_id: number;
  candidate_name: string;
  candidate_email?: string;
  experience_level: string;
  experience_years?: number;
  download_type: 'free' | 'paid';
  points_deducted: number;
  downloaded_at: string;
  file_url?: string;
  is_accessible: boolean;
}

interface RecentDownloadsProps {
  downloads: DownloadRecord[];
  onReDownload?: (candidateId: number, candidateName: string) => void;
}

export default function RecentDownloads({ downloads, onReDownload }: RecentDownloadsProps) {
  if (downloads.length === 0) {
    return (
      <div className="text-center py-8 sm:py-12 text-gray-500">
        <FiDownload className="mx-auto h-12 w-12 sm:h-16 sm:w-16 text-gray-300 mb-3 sm:mb-4" />
        <h3 className="text-base sm:text-lg font-medium text-gray-400 mb-2">No Downloads Yet</h3>
        <p className="text-xs sm:text-sm">Downloaded candidate resumes will appear here</p>
        <p className="text-xs mt-1">You can download up to 5 resumes for free each day</p>
      </div>
    );
  }

  return (
    <div className="space-y-3 sm:space-y-4">
      <div className="flex items-center justify-between">
        <h4 className="text-base sm:text-lg font-semibold text-gray-900 flex items-center">
          <FiDownload className="mr-1 sm:mr-2 text-teal-600 w-4 h-4 sm:w-5 sm:h-5" />
          <span className="hidden sm:inline">Recent Downloads ({downloads.length})</span>
          <span className="sm:hidden">Downloads ({downloads.length})</span>
        </h4>
      </div>

      <div className="space-y-2 sm:space-y-3">
        {downloads.map((download) => (
          <div key={download.id} className="bg-white border border-gray-200 rounded-lg p-3 sm:p-4 hover:shadow-sm transition-shadow">
            {/* Mobile Layout */}
            <div className="block sm:hidden">
              <div className="flex items-center space-x-3">
                <div className="flex-shrink-0">
                  <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full flex items-center justify-center">
                    <span className="text-white font-semibold text-sm">
                      {download.candidate_name.charAt(0).toUpperCase()}
                    </span>
                  </div>
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center space-x-2 mb-1">
                        <h4 className="text-sm font-medium text-gray-900 truncate">
                          {download.candidate_name}
                        </h4>
                        <ExperienceBadge 
                          experience={download.experience_years ? `${download.experience_years} years` : download.experience_level} 
                          className="text-xs flex-shrink-0"
                        />
                      </div>
                      <div className="flex items-center space-x-2">
                        <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${
                          download.download_type === 'free' 
                            ? 'bg-green-100 text-green-800' 
                            : 'bg-blue-100 text-blue-800'
                        }`}>
                          {download.download_type === 'free' ? '🆓 Free' : `💎 ${download.points_deducted}pts`}
                        </span>
                        <span className="text-xs text-gray-500 flex items-center">
                          <FiClock className="mr-1 w-3 h-3" />
                          {getRelativeTime(download.downloaded_at)}
                        </span>
                      </div>
                      <p className="text-xs text-gray-400 mt-1">
                        {new Date(download.downloaded_at).toLocaleDateString()} • {new Date(download.downloaded_at).toLocaleTimeString([], { 
                          hour: '2-digit', 
                          minute: '2-digit' 
                        })}
                      </p>
                    </div>
                    {download.is_accessible && onReDownload && (
                      <button
                        onClick={() => onReDownload(download.candidate_id, download.candidate_name)}
                        className="inline-flex items-center p-2 border border-teal-600 text-xs font-medium rounded-md text-teal-600 bg-white hover:bg-teal-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-teal-500 transition-colors ml-3 flex-shrink-0"
                        title="Re-download this resume"
                      >
                        <FiDownload className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Desktop Layout */}
            <div className="hidden sm:flex sm:items-center sm:justify-between">
              <div className="flex items-center space-x-3 flex-1 min-w-0">
                <div className="flex-shrink-0">
                  <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full flex items-center justify-center">
                    <span className="text-white font-semibold text-lg">
                      {download.candidate_name.charAt(0).toUpperCase()}
                    </span>
                  </div>
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center space-x-2 mb-1">
                    <p className="text-sm font-medium text-gray-900 truncate">
                      {download.candidate_name}
                    </p>
                    <ExperienceBadge 
                      experience={download.experience_years ? `${download.experience_years} years` : download.experience_level} 
                      className="text-xs"
                    />
                  </div>
                  {download.candidate_email && (
                    <p className="text-xs text-gray-500 truncate mb-1">
                      {download.candidate_email}
                    </p>
                  )}
                  <div className="flex items-center space-x-2">
                    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${
                      download.download_type === 'free' 
                        ? 'bg-green-100 text-green-800' 
                        : 'bg-blue-100 text-blue-800'
                    }`}>
                      {download.download_type === 'free' ? '🆓 Free Download' : `💎 ${download.points_deducted} Points`}
                    </span>
                    <span className="text-xs text-gray-500 flex items-center">
                      <FiClock className="mr-1 w-3 h-3" />
                      {getRelativeTime(download.downloaded_at)}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex items-center space-x-3">
                <div className="text-right">
                  <p className="text-xs text-gray-500">
                    {new Date(download.downloaded_at).toLocaleDateString()}
                  </p>
                  <p className="text-xs text-gray-400">
                    {new Date(download.downloaded_at).toLocaleTimeString([], { 
                      hour: '2-digit', 
                      minute: '2-digit' 
                    })}
                  </p>
                </div>
                {download.is_accessible && onReDownload && (
                  <button
                    onClick={() => onReDownload(download.candidate_id, download.candidate_name)}
                    className="inline-flex items-center px-3 py-1.5 border border-teal-600 text-xs font-medium rounded-md text-teal-600 bg-white hover:bg-teal-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-teal-500 transition-colors"
                    title="Re-download this resume"
                  >
                    <FiDownload className="w-3 h-3 mr-1" />
                    Re-download
                  </button>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>

      {downloads.length >= 10 && (
        <div className="text-center pt-3 sm:pt-4 border-t border-gray-200">
          <p className="text-xs sm:text-sm text-gray-500">
            <span className="hidden sm:inline">Showing recent 10 downloads • </span>
            <span className="sm:hidden">Recent 10 • </span>
            <button className="ml-1 text-teal-600 hover:text-teal-800 font-medium">
              View all downloads
            </button>
          </p>
        </div>
      )}
    </div>
  );
}
