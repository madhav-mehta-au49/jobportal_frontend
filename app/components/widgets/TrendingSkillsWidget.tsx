"use client";

import React from 'react';
import { logger } from '@/app/lib/logger';
import { useRouter } from 'next/navigation';
import { FiTrendingUp, FiRefreshCw } from 'react-icons/fi';
import { useTrendingSkills } from '@/hooks/useTrendingSkills';
import { LoadingSpinner, SkeletonLoader } from '@/app/components/ui/LoadingComponents';

interface TrendingSkillsWidgetProps {
  limit?: number;
  showHeader?: boolean;
  headerColor?: 'blue' | 'teal' | 'purple';
  compact?: boolean;
  className?: string;
}

const TrendingSkillsWidget: React.FC<TrendingSkillsWidgetProps> = ({
  limit = 8,
  showHeader = true,
  headerColor = 'blue',
  compact = false,
  className = ''
}) => {
  const { skills, loading, error, retry } = useTrendingSkills(limit);
  const router = useRouter();

  const handleSkillClick = (skillName: string, jobCount?: number) => {
    // Navigate to jobs page with skill filter applied
    const searchParams = new URLSearchParams();
    searchParams.set('skills', skillName);
    
    logger.debug(`🔍 Searching jobs for skill: ${skillName} (${jobCount} jobs available)`);
    router.push(`/jobs?${searchParams.toString()}`);
  };

  const headerColors = {
    blue: 'from-blue-500 to-blue-600',
    teal: 'from-teal-500 to-teal-600',
    purple: 'from-purple-500 to-purple-600'
  };

  const skillColors = {
    blue: 'bg-blue-50 text-blue-700 hover:bg-blue-100',
    teal: 'bg-teal-50 text-teal-700 hover:bg-teal-100',
    purple: 'bg-purple-50 text-purple-700 hover:bg-purple-100'
  };

  if (loading) {
    return (
      <div className={`bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden ${className}`}>
        {showHeader && (
          <div className={`px-6 py-4 bg-gradient-to-r ${headerColors[headerColor]}`}>
            <div className="flex items-center">
              <FiTrendingUp className="text-white mr-2" />
              <h3 className="text-lg font-semibold text-white">Trending Skills</h3>
            </div>
          </div>
        )}
        <div className={compact ? "p-4" : "p-6"}>
          <SkeletonLoader lines={3} />
        </div>
      </div>
    );
  }

  if (error && skills.length === 0) {
    return (
      <div className={`bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden ${className}`}>
        {showHeader && (
          <div className={`px-6 py-4 bg-gradient-to-r ${headerColors[headerColor]}`}>
            <div className="flex items-center justify-between">
              <div className="flex items-center">
                <FiTrendingUp className="text-white mr-2" />
                <h3 className="text-lg font-semibold text-white">Trending Skills</h3>
              </div>
              <button
                onClick={retry}
                className="text-white hover:text-gray-200 transition-colors"
                title="Retry loading"
              >
                <FiRefreshCw size={16} />
              </button>
            </div>
          </div>
        )}
        <div className={compact ? "p-4" : "p-6"}>
          <div className="text-center text-gray-500">
            <p className="text-sm mb-2">Failed to load trending skills</p>
            <button
              onClick={retry}
              className="text-xs text-blue-600 hover:text-blue-800 underline"
            >
              Try again
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={`bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden ${className}`}>
      {showHeader && (
        <div className={`px-6 py-4 bg-gradient-to-r ${headerColors[headerColor]}`}>
          <div className="flex items-center justify-between">
            <div className="flex items-center">
              <FiTrendingUp className="text-white mr-2" />
              <h3 className="text-lg font-semibold text-white">Trending Skills</h3>
            </div>
            {error && (
              <span className="text-xs text-yellow-200" title="Using cached data">
                ⚠️
              </span>
            )}
          </div>
        </div>
      )}
      <div className={compact ? "p-4" : "p-6"}>
        {(() => {
          logger.debug('🎯 TrendingSkillsWidget render - Skills:', skills);
          logger.debug('🎯 TrendingSkillsWidget render - Skills length:', skills.length);
          logger.debug('🎯 TrendingSkillsWidget render - Loading:', loading);
          logger.debug('🎯 TrendingSkillsWidget render - Error:', error);
          return skills.length === 0;
        })() ? (
          <div className="text-center text-gray-500">
            <p className="text-sm">No trending skills available</p>
            <button 
              onClick={retry}
              className="mt-2 text-xs bg-blue-500 text-white px-3 py-1 rounded hover:bg-blue-600"
            >
              Retry Loading
            </button>
          </div>
        ) : (
          <>
            {compact ? (
              // Compact Tag Layout
              <div className="flex flex-wrap gap-2">
                {skills.map((skill) => (
                  <span
                    key={skill.id}
                    className={`inline-flex items-center px-3 py-1.5 rounded-full text-sm font-medium cursor-pointer transition-all hover:scale-105 hover:shadow-md ${
                      skillColors[headerColor]
                    }`}
                    title={`${skill.job_count} jobs available for ${skill.name}`}
                    onClick={() => handleSkillClick(skill.name, skill.job_count)}
                  >
                    <span>{skill.title}</span>
                    <span className="ml-2 text-xs font-semibold bg-white/20 px-1.5 py-0.5 rounded-full">
                      {skill.job_count}
                    </span>
                  </span>
                ))}
              </div>
            ) : (
              // Enhanced Card Layout
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {skills.map((skill, index) => (
                  <div
                    key={skill.id}
                    className={`group relative p-4 rounded-xl border border-gray-200 hover:shadow-lg transition-all cursor-pointer bg-gradient-to-r ${
                      headerColor === 'blue' 
                        ? 'hover:border-blue-300' + (index % 2 === 0 ? ' from-blue-50 to-white' : ' from-white to-blue-50')
                        : headerColor === 'teal'
                        ? 'hover:border-teal-300' + (index % 2 === 0 ? ' from-teal-50 to-white' : ' from-white to-teal-50')
                        : 'hover:border-purple-300' + (index % 2 === 0 ? ' from-purple-50 to-white' : ' from-white to-purple-50')
                    }`}
                    title={`Search ${skill.job_count} jobs requiring ${skill.name}`}
                    onClick={() => handleSkillClick(skill.name, skill.job_count)}
                  >
                    {/* Rank Badge */}
                    <div className="absolute top-2 right-2">
                      <span className={`text-xs font-bold px-2 py-1 rounded-full ${
                        headerColor === 'blue' ? 'bg-blue-100 text-blue-700' :
                        headerColor === 'teal' ? 'bg-teal-100 text-teal-700' :
                        'bg-purple-100 text-purple-700'
                      }`}>
                        #{index + 1}
                      </span>
                    </div>

                    {/* Skill Name */}
                    <div className="mb-2">
                      <h4 className="font-semibold text-gray-900 group-hover:text-blue-700 transition-colors">
                        {skill.title}
                      </h4>
                    </div>

                    {/* Job Count */}
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-2">
                        <div className={`w-2 h-2 rounded-full ${
                          skill.job_count >= 50 ? 'bg-green-500' : 
                          skill.job_count >= 20 ? 'bg-yellow-500' : 'bg-gray-400'
                        }`}></div>
                        <span className="text-sm text-gray-600">
                          <strong className="text-gray-900">{skill.job_count}</strong> jobs
                        </span>
                      </div>
                      
                      {/* Trend Indicator */}
                      <div className="text-right">
                        {skill.job_count >= 50 && (
                          <span className="inline-flex items-center text-xs text-green-600 bg-green-50 px-2 py-1 rounded-full">
                            🔥 Hot
                          </span>
                        )}
                        {skill.job_count >= 20 && skill.job_count < 50 && (
                          <span className="inline-flex items-center text-xs text-blue-600 bg-blue-50 px-2 py-1 rounded-full">
                            📈 Growing
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Click Indicator */}
                    <div className="absolute inset-0 bg-gradient-to-r from-transparent to-blue-500/5 opacity-0 group-hover:opacity-100 transition-opacity rounded-xl"></div>
                  </div>
                ))}
              </div>
            )}
            
            {/* Enhanced Footer */}
            <div className="mt-6 pt-4 border-t border-gray-100">
              <div className="flex items-center justify-between text-xs text-gray-500">
                <div className="flex items-center space-x-2">
                  <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                  <span>Live job market data</span>
                </div>
                <div className="text-right">
                  <div className="font-medium text-gray-700">Based on Active Jobs</div>
                  <div className="text-xs text-gray-400">Updated hourly</div>
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default TrendingSkillsWidget;