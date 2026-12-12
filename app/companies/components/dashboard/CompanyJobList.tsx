'use client';

import React, { useState, useEffect, useRef } from 'react';
import { logger } from '@/app/lib/logger';
import { createPortal } from 'react-dom';
import { JobListing } from '@/app/user/types/jobs';
import { JobService } from '@/app/services/jobs';
import { FiEdit, FiTrash2, FiEye, FiUsers, FiClock, FiMoreVertical, FiStar, FiPauseCircle, FiPlayCircle } from 'react-icons/fi';
import Link from 'next/link';
import JobEditForm from './JobEditForm';
import BulkJobActions from './BulkJobActions';
import RequestToFeatureButton from '@/app/user/components/jobs/RequestToFeatureButton';

interface CompanyJobListProps {
    jobs: JobListing[];
    onJobUpdated: (job: JobListing) => void;
    onJobDeleted: (jobId: number) => void;
    onJobsUpdated?: (jobs: JobListing[]) => void;
    compact?: boolean;
    companyId?: number | null;
}

const CompanyJobList: React.FC<CompanyJobListProps> = ({
    jobs,
    onJobUpdated,
    onJobDeleted,
    onJobsUpdated,
    compact = false,
    companyId
}) => {
    const [loadingActions, setLoadingActions] = useState<{ [key: number]: string }>({});
    const [showMenu, setShowMenu] = useState<number | null>(null);
    const [editingJob, setEditingJob] = useState<JobListing | null>(null);
    const [selectedJobs, setSelectedJobs] = useState<number[]>([]);
    const [dropdownPosition, setDropdownPosition] = useState<{ 
        top: number; 
        left: number; 
        right?: number;
        jobId: number;
    } | null>(null);
    const dropdownRef = useRef<HTMLDivElement>(null);

    // Handle click outside to close dropdown
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
                setShowMenu(null);
                setDropdownPosition(null);
            }
        };

        const handleEscapeKey = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                setShowMenu(null);
                setDropdownPosition(null);
            }
        };

        const handleScroll = () => {
            if (showMenu !== null) {
                setShowMenu(null);
                setDropdownPosition(null);
            }
        };

        if (showMenu !== null) {
            document.addEventListener('mousedown', handleClickOutside);
            document.addEventListener('keydown', handleEscapeKey);
            window.addEventListener('scroll', handleScroll, true);
        }

        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
            document.removeEventListener('keydown', handleEscapeKey);
            window.removeEventListener('scroll', handleScroll, true);
        };
    }, [showMenu]);

    // Debug dropdown position changes
    useEffect(() => {
        if (dropdownPosition) {
            logger.debug('Dropdown position updated:', dropdownPosition);
        }
    }, [dropdownPosition]);

    const handleSelectAll = (checked: boolean) => {
        if (checked) {
            setSelectedJobs(jobs.map(job => job.id));
        } else {
            setSelectedJobs([]);
        }
    };

    const handleSelectJob = (jobId: number, checked: boolean) => {
        if (checked) {
            setSelectedJobs(prev => [...prev, jobId]);
        } else {
            setSelectedJobs(prev => prev.filter(id => id !== jobId));
        }
    };    const handleBulkJobsUpdated = (updatedJobs: JobListing[]) => {
        if (onJobsUpdated) {
            onJobsUpdated(updatedJobs);
        }
        setSelectedJobs([]);
    };

    const handleBulkSelectionCleared = () => {
        setSelectedJobs([]);
    };

    const handleActionButtonClick = (jobId: number, event: React.MouseEvent) => {
        if (showMenu === jobId) {
            setShowMenu(null);
            setDropdownPosition(null);
            return;
        }

        // Get button position relative to viewport
        const buttonElement = event.currentTarget as HTMLElement;
        const rect = buttonElement.getBoundingClientRect();
        const viewportHeight = window.innerHeight;
        const viewportWidth = window.innerWidth;
        const dropdownWidth = 224; // w-56 = 14rem = 224px
        const dropdownHeight = 320; // Approximate height of dropdown menu
        
        // Calculate position - much closer to button
        let top = rect.bottom + 2; // Only 2px gap below button (was 8px)
        let left = rect.right - dropdownWidth + 8; // Slight overlap with button for better alignment
        
        logger.debug('Button rect:', rect);
        logger.debug('Calculated position:', { top, left });
        
        // Check if dropdown would go below viewport
        if (top + dropdownHeight > viewportHeight) {
            top = rect.top - dropdownHeight - 2; // Position above button with only 2px gap
            logger.debug('Positioned above, new top:', top);
        }
        
        // Check if dropdown would go outside left edge of viewport
        if (left < 8) {
            left = 8; // Minimum 8px from left edge
        }
        
        // Check if dropdown would go outside right edge of viewport
        if (left + dropdownWidth > viewportWidth - 8) {
            left = viewportWidth - dropdownWidth - 8; // Maximum 8px from right edge
        }
        
        setDropdownPosition({ top, left, jobId });
        setShowMenu(jobId);
    };

    const selectedJobObjects = jobs.filter(job => selectedJobs.includes(job.id));

    const handleDeleteJob = async (jobId: number) => {
        if (!confirm('Are you sure you want to delete this job? This action cannot be undone.')) {
            return;
        }

        try {
            setLoadingActions(prev => ({ ...prev, [jobId]: 'deleting' }));
            await JobService.deleteJob(jobId);
            onJobDeleted(jobId);
        } catch (error) {
            logger.error('Error deleting job:', error);
            alert('Failed to delete job. Please try again.');
        } finally {
            setLoadingActions(prev => {
                const newState = { ...prev };
                delete newState[jobId];
                return newState;
            });
        }
    };    const handleToggleStatus = async (job: JobListing) => {
        try {
            setLoadingActions(prev => ({ ...prev, [job.id]: 'updating' }));
            // Primary toggle: active <-> paused
            // Secondary options available through bulk actions
            const newStatus = job.status === 'active' ? 'paused' : 'active';
            const updatedJob = await JobService.updateJob(job.id, { status: newStatus });
            onJobUpdated(updatedJob);
        } catch (error) {
            logger.error('Error updating job status:', error);
            alert('Failed to update job status. Please try again.');
        } finally {
            setLoadingActions(prev => {
                const newState = { ...prev };
                delete newState[job.id];
                return newState;
            });
        }
    };const getStatusColor = (status: string) => {
        switch (status) {
            case 'active':
                return 'bg-green-100 text-green-800';
            case 'published':
                return 'bg-blue-100 text-blue-800';
            case 'paused':
                return 'bg-yellow-100 text-yellow-800';
            case 'closed':
                return 'bg-red-100 text-red-800';
            case 'expired':
                return 'bg-orange-100 text-orange-800';
            case 'draft':
                return 'bg-gray-100 text-gray-800';
            default:
                return 'bg-gray-100 text-gray-800';
        }
    };

    const formatDate = (dateString: string) => {
        return new Date(dateString).toLocaleDateString();
    };

    // Helper: is job currently featured (matches backend logic)
    const isJobCurrentlyFeatured = (job: JobListing) => {
        if (!job.featured || job.status !== 'published') return false;
        const now = new Date();
        const start = job.featured_start_date ? new Date(job.featured_start_date) : null;
        const end = job.featured_end_date ? new Date(job.featured_end_date) : null;
        if (start && now < start) return false;
        if (end && now > end) return false;
        return true;
    };

    const handleRequestFeature = async (jobId: number, jobSlug: string) => {
        try {
            setLoadingActions(prev => ({ ...prev, [jobId]: 'requesting' }));
            const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';
            const headers: Record<string, string> = {
                'Content-Type': 'application/json',
                'Accept': 'application/json',
            };
            const res = await fetch(`${API_BASE}/employer/jobs/${jobId}/request-feature`, {
                method: 'POST',
                headers,
                credentials: 'include', // Include httpOnly cookies
            });
            if (!res.ok) throw new Error('Failed to request feature');
            const updatedJobData = await res.json();
            if (updatedJobData && typeof updatedJobData === 'object') {
                onJobUpdated({ ...updatedJobData, is_featured_request: true } as JobListing);
            }
        } catch (error) {
            logger.error('Error requesting feature:', error);
            alert('Failed to request feature. Please try again.');
        } finally {
            setLoadingActions(prev => {
                const newState = { ...prev };
                delete newState[jobId];
                return newState;
            });
        }
    };

    if (compact) {
        return (
            <div className="space-y-4">
                {jobs.slice(0, 3).map((job) => (
                    <div key={job.id} className="p-4 border border-gray-200 rounded-lg">
                        <div className="flex justify-between items-start">
                            <div>
                                <h4 className="font-medium text-gray-900">{job.title}</h4>
                                <p className="text-sm text-gray-500">{job.location} • {job.job_type}</p>
                                <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getStatusColor(job.status)}`}>
                                    {job.status}
                                </span>
                            </div>
                            <div className="text-right">
                                <div className="flex items-center space-x-2">
                                    <FiUsers className="w-4 h-4 text-gray-400" />
                                    <span className="text-sm text-gray-600">{job.applicants_count || 0}</span>
                                </div>
                            </div>
                        </div>
                    </div>
                ))}
            </div>
        );
    }

    return (
        <>
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-x-auto">
                <div className="overflow-x-auto scrollbar-thin scrollbar-thumb-gray-300 scrollbar-track-gray-100">
                    <table className="min-w-full divide-y divide-gray-200 text-xs sm:text-sm">
                        <thead className="bg-gray-50">
                            <tr>
                                <th className="px-2 sm:px-6 py-3 text-left">
                                    <input
                                        type="checkbox"
                                        checked={selectedJobs.length === jobs.length && jobs.length > 0}
                                        onChange={(e) => handleSelectAll(e.target.checked)}
                                        className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                                    />
                                </th>
                                <th className="px-2 sm:px-6 py-3 text-left text-[10px] sm:text-xs font-medium text-gray-500 uppercase tracking-wider">
                                    Job Title
                                </th>
                                <th className="px-2 sm:px-6 py-3 text-left text-[10px] sm:text-xs font-medium text-gray-500 uppercase tracking-wider">
                                    Status
                                </th>
                                <th className="px-2 sm:px-6 py-3 text-left text-[10px] sm:text-xs font-medium text-gray-500 uppercase tracking-wider">
                                    Applications
                                </th>
                                <th className="px-2 sm:px-6 py-3 text-left text-[10px] sm:text-xs font-medium text-gray-500 uppercase tracking-wider">
                                    Views
                                </th>
                                <th className="px-2 sm:px-6 py-3 text-left text-[10px] sm:text-xs font-medium text-gray-500 uppercase tracking-wider">
                                    Posted
                                </th>
                                <th className="px-2 sm:px-6 py-3 text-left text-[10px] sm:text-xs font-medium text-gray-500 uppercase tracking-wider">
                                    Actions
                                </th>
                            </tr>
                        </thead>
                        <tbody className="bg-white divide-y divide-gray-200">
                            {jobs.map((job) => (
                                <tr key={job.id} className="hover:bg-gray-50">
                                    <td className="px-2 sm:px-6 py-3 whitespace-nowrap">
                                        <input
                                            type="checkbox"
                                            checked={selectedJobs.includes(job.id)}
                                            onChange={(e) => handleSelectJob(job.id, e.target.checked)}
                                            className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                                        />
                                    </td>
                                    <td className="px-2 sm:px-6 py-3 whitespace-nowrap max-w-[120px] sm:max-w-none truncate">
                                        <div>
                                            <Link href={`/jobs/${job.id}/${job.title.toLowerCase().replace(/\s+/g, '-')}`} prefetch={false}> 
                                                <div className="text-sm font-medium text-gray-900 hover:text-teal-600 cursor-pointer flex items-center gap-2">
                                                    {job.title}
                                                    {isJobCurrentlyFeatured(job) && (
                                                        <span className="ml-2 bg-yellow-100 text-yellow-800 text-xs font-semibold px-2 py-0.5 rounded-full">Featured</span>
                                                    )}
                                                    {!isJobCurrentlyFeatured(job) && job.is_featured_request && (
                                                        <span className="ml-2 bg-yellow-200 text-yellow-900 text-xs font-semibold px-2 py-0.5 rounded-full">Feature Requested</span>
                                                    )}
                                                </div>
                                            </Link>
                                            <div className="text-sm text-gray-500 flex items-center gap-2">
                                                {job.location} • {job.job_type}
                                                {/* Expiration date for featured jobs */}
                                                {isJobCurrentlyFeatured(job) && job.featured_end_date && (
                                                    <span className="ml-2 bg-blue-50 text-blue-700 text-xs font-medium px-2 py-0.5 rounded-full">
                                                        Expires: {formatDate(job.featured_end_date)}
                                                    </span>
                                                )}
                                            </div>
                                        </div>
                                    </td>
                                    <td className="px-2 sm:px-6 py-3 whitespace-nowrap">
                                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getStatusColor(job.status)}`}>
                                            {job.status}
                                        </span>
                                    </td>
                                    <td className="px-2 sm:px-6 py-3 whitespace-nowrap">
                                        <div className="flex items-center">
                                            <FiUsers className="w-4 h-4 text-gray-400 mr-2" />
                                            <span className="text-sm text-gray-900">
                                                {job.applicants_count || 0}
                                            </span>
                                        </div>
                                    </td>
                                    <td className="px-2 sm:px-6 py-3 whitespace-nowrap">
                                        <div className="flex items-center">
                                            <FiEye className="w-4 h-4 text-gray-400 mr-2" />
                                            <span className="text-sm text-gray-900">
                                                {job.views_count || 0}
                                            </span>
                                        </div>
                                    </td>
                                    <td className="px-2 sm:px-6 py-3 whitespace-nowrap text-[10px] sm:text-sm text-gray-500">
                                        <div className="flex items-center">
                                            <FiClock className="w-4 h-4 text-gray-400 mr-2" />
                                            {formatDate(job.created_at)}
                                        </div>
                                    </td>
                                    <td className="px-2 sm:px-6 py-3 whitespace-nowrap text-right text-xs sm:text-sm font-medium">
                                        <div className="relative" ref={showMenu === job.id ? dropdownRef : undefined}>
                                            <button
                                                onClick={(e) => handleActionButtonClick(job.id, e)}
                                                className="inline-flex items-center p-2 text-gray-400 bg-transparent border-0 rounded-lg hover:bg-gray-100 hover:text-gray-900 focus:ring-gray-100"
                                                disabled={!!loadingActions[job.id]}
                                            >
                                                {loadingActions[job.id] ? (
                                                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-gray-600"></div>
                                                ) : (
                                                    <FiMoreVertical className="w-4 h-4" />
                                                )}
                                            </button>

                                            {/* Dropdown will be rendered via portal */}
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>

            {editingJob && (
                <JobEditForm
                    job={editingJob}
                    onJobUpdated={(updatedJob) => {
                        onJobUpdated(updatedJob);
                        setEditingJob(null);
                    }}
                    onClose={() => setEditingJob(null)}
                />
            )}            <BulkJobActions
                selectedJobs={selectedJobObjects}
                onJobsUpdated={handleBulkJobsUpdated}
                onSelectionCleared={handleBulkSelectionCleared}
                companyId={companyId}
            />

            {/* Portal-based dropdown that appears outside the table */}
            {showMenu !== null && dropdownPosition && typeof window !== 'undefined' && createPortal(
                <div 
                    ref={dropdownRef}
                    className="fixed w-56 bg-white rounded-lg shadow-xl border border-gray-200 z-[9999]"
                    style={{
                        top: dropdownPosition.top + 'px',
                        left: dropdownPosition.left + 'px',
                    }}
                >
                    <div className="py-1">
                        {(() => {
                            const job = jobs.find(j => j.id === dropdownPosition.jobId);
                            if (!job) return null;
                            
                            return (
                                <>
                                    <Link
                                        href={`/jobs/${job.id}/${job.title.toLowerCase().replace(/\s+/g, '-')}`}
                                        prefetch={false}
                                        className="flex items-center px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                                        onClick={() => {
                                            setShowMenu(null);
                                            setDropdownPosition(null);
                                        }}
                                    >
                                        <FiEye className="w-4 h-4 mr-2" />
                                        View Job
                                    </Link>
                                    <button
                                        onClick={() => {
                                            setEditingJob(job);
                                            setShowMenu(null);
                                            setDropdownPosition(null);
                                        }}
                                        className="flex items-center w-full px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                                    >
                                        <FiEdit className="w-4 h-4 mr-2" />
                                        Edit Job
                                    </button>
                                    <button
                                        onClick={() => {
                                            handleToggleStatus(job);
                                            setShowMenu(null);
                                            setDropdownPosition(null);
                                        }}
                                        className="flex items-center w-full px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                                    >
                                        {job.status === 'active' ? (
                                            <>
                                                <FiPauseCircle className="w-4 h-4 mr-2" />
                                                Pause Job
                                            </>
                                        ) : (
                                            <>
                                                <FiPlayCircle className="w-4 h-4 mr-2" />
                                                Activate Job
                                            </>
                                        )}
                                    </button>
                                    {/* Request to Feature Button */}
                                    {(!isJobCurrentlyFeatured(job) && !job.is_featured_request) ? (
                                        <button
                                            onClick={() => {
                                                handleRequestFeature(job.id, job.title.toLowerCase().replace(/\s+/g, '-'));
                                                setShowMenu(null);
                                                setDropdownPosition(null);
                                            }}
                                            className="flex items-center w-full px-4 py-2 text-sm text-yellow-700 hover:bg-yellow-50"
                                        >
                                            <FiStar className="w-4 h-4 mr-2" />
                                            Request to Feature
                                        </button>
                                    ) : (
                                        <button
                                            disabled
                                            className="flex items-center w-full px-4 py-2 text-sm text-yellow-900 bg-yellow-200 cursor-not-allowed"
                                        >
                                            <FiStar className="w-4 h-4 mr-2" />
                                            Feature Requested
                                        </button>
                                    )}
                                    <button
                                        onClick={() => {
                                            handleDeleteJob(job.id);
                                            setShowMenu(null);
                                            setDropdownPosition(null);
                                        }}
                                        className="flex items-center w-full px-4 py-2 text-sm text-red-700 hover:bg-red-50"
                                    >
                                        <FiTrash2 className="w-4 h-4 mr-2" />
                                        Delete Job
                                    </button>
                                </>
                            );
                        })()}
                    </div>
                </div>,
                document.body
            )}
        </>
    );
};

export default CompanyJobList;
