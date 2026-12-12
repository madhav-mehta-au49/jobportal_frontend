'use client';

import React, { useState } from 'react';
import { logger } from '@/app/lib/logger';
import { FiX, FiMail, FiPhone, FiMapPin, FiCalendar, FiDollarSign, FiDownload, FiUser } from 'react-icons/fi';
import { JobApplication } from '@/app/user/types/jobs';
import resumeDownloadService from '@/services/resumeDownloadService';
import { toast } from 'react-hot-toast';
import DownloadConfirmationModal from '@/components/DownloadConfirmationModal';
import RechargeWalletModal from '@/components/RechargeWalletModal';
import { showInsufficientBalanceToast } from '@/components/InsufficientBalanceToast';
import { useWallet } from '@/hooks/useWallet';

interface ApplicationDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  application: JobApplication;
}

export default function ApplicationDetailModal({ isOpen, onClose, application }: ApplicationDetailModalProps) {
  const [isDownloadingResume, setIsDownloadingResume] = useState(false);
  
  // Download confirmation modal state
  const [showDownloadModal, setShowDownloadModal] = useState(false);
  const [downloadOptions, setDownloadOptions] = useState<any>(null);

  // Recharge wallet modal state
  const [showRechargeModal, setShowRechargeModal] = useState(false);
  const [requiredPoints, setRequiredPoints] = useState(0);

  // Get wallet data
  const { data: walletData, refetch: refetchWallet } = useWallet();

  if (!isOpen || !application) return null;

  // Format date nicely
  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  // Extract candidate and job information with safe access
  const candidate = application.candidate || {};
  const jobListing = application.job_listing || {};

  // Function to handle resume download with wallet integration
  const handleResumeDownload = async () => {
    const candidateId = (candidate as any)?.id || application.candidate_id;
    
    if (!candidateId || !application.resume_url) {
      logger.error('Missing candidate ID or resume URL');
      toast.error('Resume not available for download');
      return;
    }

    try {
      logger.debug('🔽 Starting wallet-integrated resume download for candidate:', candidateId);
      
      // First check download options with fresh data (force refresh to avoid cache issues)
      logger.debug('📊 Getting fresh download options for candidate:', candidateId);
      const options = await resumeDownloadService.getDownloadOptions(candidateId);
      logger.debug('📊 Download options received:', options.data);
      
      // Show toast message if already downloaded
      if (options.data.already_downloaded && options.data.toast_message) {
        toast.success(options.data.toast_message, { duration: 4000, icon: 'ℹ️' });
      }

      // Store options and show modal instead of window.confirm
      setDownloadOptions(options.data);
      setShowDownloadModal(true);

    } catch (error: any) {
      logger.error('💥 Resume download failed:', error);
      
      // Check if this is an insufficient balance error
      if (error.message && error.message.toLowerCase().includes('insufficient')) {
        const pointsNeeded = 0; // We don't have points info at this stage
        const currentBalance = walletData?.balance || 0;
        
        showInsufficientBalanceToast(
          () => {
            setRequiredPoints(pointsNeeded);
            setShowRechargeModal(true);
          },
          {
            pointsNeeded,
            currentBalance,
            duration: 8000,
          }
        );
      } else {
        toast.error(error.message || 'Failed to load download options. Please try again.');
      }
    }
  };

  // Function to handle recharge completion
  const handleRechargeComplete = async () => {
    // Refresh wallet data
    await refetchWallet();
    
    // Show success message
    toast.success('Wallet recharged successfully! You can now proceed with the download.', {
      duration: 4000,
      icon: '⚡',
    });
    
    // Retry the download
    setTimeout(() => {
      handleResumeDownload();
    }, 1000);
  };

  // Function to confirm and proceed with download
  const confirmDownload = async () => {
    const candidateId = (candidate as any)?.id || application.candidate_id;
    if (!candidateId) return;
    
    try {
      setIsDownloadingResume(true);
      setShowDownloadModal(false);
      
      // Proceed with download
      const result = await resumeDownloadService.downloadResume(candidateId, 'application');
      
      if (result.success && result.data) {
        // Show success message with appropriate icon
        if (result.data.is_free_reaccess) {
          toast.success(`Resume re-accessed - No additional charges`, {
            duration: 4000,
            icon: '🔄',
          });
        } else if (result.data.download_type === 'free') {
          toast.success(`Free download used (${result.data.remaining_free_downloads} remaining)`, {
            duration: 4000,
            icon: '🆓',
          });
        } else {
          toast.success(`Resume downloaded for ${result.data.points_deducted} points`, {
            duration: 4000,
            icon: '💎',
          });
        }

        // Download the actual file
        const candidateName = (candidate as any)?.name || application.first_name + ' ' + application.last_name || 'candidate';
        const filename = `${candidateName.replace(/[^a-zA-Z0-9]/g, '_')}_resume.pdf`;
        await resumeDownloadService.downloadFile(result.data.resume_url, filename);
        
        logger.debug('✅ Resume download completed successfully');
      } else {
        toast.error(result.message || 'Failed to download resume');
      }
      
    } catch (error: any) {
      logger.error('💥 Resume download failed:', error);
      
      // Check if this is an insufficient balance error
      if (error.message && error.message.toLowerCase().includes('insufficient')) {
        // Extract points needed from error message or use downloadOptions
        const pointsNeeded = downloadOptions?.points_required || 0;
        const currentBalance = walletData?.balance || 0;
        
        showInsufficientBalanceToast(
          () => {
            setRequiredPoints(pointsNeeded);
            setShowRechargeModal(true);
          },
          {
            pointsNeeded,
            currentBalance,
            duration: 8000,
          }
        );
      } else {
        toast.error(error.message || 'Failed to download resume. Please try again.');
      }
    } finally {
      setIsDownloadingResume(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-4xl max-h-[90vh] overflow-y-auto">
        <div className="flex justify-between items-center border-b border-gray-200 px-6 py-4">
          <h2 className="text-xl font-semibold text-gray-800">Application Details</h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-500 focus:outline-none"
          >
            <FiX className="h-6 w-6" />
          </button>
        </div>

        <div className="p-6 space-y-8">
          {/* Candidate Profile Header */}
          <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-lg p-6 border border-blue-200">
            <div className="flex items-center space-x-4">
              <div className="h-16 w-16 rounded-full bg-gray-300 flex items-center justify-center flex-shrink-0">
                {(candidate as any)?.profile_image || (candidate as any)?.profile_picture ? (
                  <img 
                    src={(candidate as any)?.profile_image || (candidate as any)?.profile_picture} 
                    alt={(candidate as any)?.name || 'Candidate'} 
                    className="h-16 w-16 rounded-full object-cover"
                  />
                ) : (
                  <FiUser className="h-8 w-8 text-gray-600" />
                )}
              </div>
              <div className="flex-1">
                <h2 className="text-xl font-bold text-gray-900">{(candidate as any)?.name || application.first_name + ' ' + application.last_name || 'Anonymous'}</h2>
                <p className="text-gray-600">{(candidate as any)?.headline || (candidate as any)?.current_job_title || application.current_job_title || 'Professional'}</p>
                <div className="flex items-center mt-2 text-sm text-gray-500">
                  <FiMapPin className="mr-1" />
                  <span>{(candidate as any)?.location || application.current_location || 'Location not specified'}</span>
                </div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Left Column - Personal & Contact Information */}
            <div className="space-y-6">
              {/* Contact Information */}
              <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
                <h3 className="text-lg font-semibold text-gray-800 mb-4 flex items-center">
                  <FiMail className="mr-2 text-blue-600" />
                  Contact Information
                </h3>
                
                <div className="space-y-3">
                  {((candidate as any)?.email || application.email) && (
                    <div className="flex items-center">
                      <FiMail className="text-gray-400 mr-3 flex-shrink-0" />
                      <span className="text-gray-700">{(candidate as any)?.email || application.email}</span>
                    </div>
                  )}

                  {((candidate as any)?.phone || application.phone) && (
                    <div className="flex items-center">
                      <FiPhone className="text-gray-400 mr-3 flex-shrink-0" />
                      <span className="text-gray-700">{(candidate as any)?.phone || application.phone}</span>
                    </div>
                  )}

                  {((candidate as any)?.linkedin_url || (candidate as any)?.linkedin_profile) && (
                    <div className="flex items-center">
                      <svg className="w-4 h-4 text-gray-400 mr-3 flex-shrink-0" fill="currentColor" viewBox="0 0 24 24">
                        <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/>
                      </svg>
                      <a href={(candidate as any)?.linkedin_url || (candidate as any)?.linkedin_profile} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:text-blue-800">LinkedIn Profile</a>
                    </div>
                  )}

                  {((candidate as any)?.portfolio_url || (candidate as any)?.website) && (
                    <div className="flex items-center">
                      <svg className="w-4 h-4 text-gray-400 mr-3 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 01-9 9m9-9a9 9 0 00-9-9m9 9H3m9 9v-9m0-9v9"/>
                      </svg>
                      <a href={(candidate as any)?.portfolio_url || (candidate as any)?.website} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:text-blue-800">Portfolio/Website</a>
                    </div>
                  )}
                </div>
              </div>

              {/* Professional Information */}
              <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
                <h3 className="text-lg font-semibold text-gray-800 mb-4 flex items-center">
                  <svg className="w-5 h-5 mr-2 text-green-600" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M6 6V5a3 3 0 013-3h2a3 3 0 013 3v1h2a2 2 0 012 2v3.57A22.952 22.952 0 0110 13a22.95 22.95 0 01-8-1.43V8a2 2 0 012-2h2zm2-1a1 1 0 011-1h2a1 1 0 011 1v1H8V5zm1 5a1 1 0 011-1h.01a1 1 0 110 2H10a1 1 0 01-1-1z" clipRule="evenodd" />
                    <path d="M2 13.692V16a2 2 0 002 2h12a2 2 0 002-2v-2.308A24.974 24.974 0 0110 15c-2.796 0-5.487-.46-8-1.308z" />
                  </svg>
                  Professional Information
                </h3>
                
                <div className="space-y-3">
                  {((candidate as any)?.current_job_title || application.current_job_title) && (
                    <div className="flex flex-col">
                      <span className="text-sm font-medium text-gray-500">Current Position</span>
                      <span className="text-gray-700">{(candidate as any)?.current_job_title || application.current_job_title}</span>
                    </div>
                  )}

                  {((candidate as any)?.current_company || application.current_company) && (
                    <div className="flex flex-col">
                      <span className="text-sm font-medium text-gray-500">Current Company</span>
                      <span className="text-gray-700">{(candidate as any)?.current_company || application.current_company}</span>
                    </div>
                  )}

                  {((candidate as any)?.current_salary || application.current_salary) && (
                    <div className="flex flex-col">
                      <span className="text-sm font-medium text-gray-500">Current Salary</span>
                      <span className="text-gray-700 flex items-center">
                        <FiDollarSign className="mr-1 text-green-600" />
                        ₹{((candidate as any)?.current_salary || application.current_salary).toLocaleString()}
                      </span>
                    </div>
                  )}

                  {((candidate as any)?.total_experience_years || (candidate as any)?.relevant_experience || application.total_experience) && (
                    <div className="flex flex-col">
                      <span className="text-sm font-medium text-gray-500">Total Experience</span>
                      <span className="text-gray-700">{(candidate as any)?.total_experience_years || (candidate as any)?.relevant_experience || application.total_experience} years</span>
                    </div>
                  )}

                  {((candidate as any)?.notice_period || application.notice_period) && (
                    <div className="flex flex-col">
                      <span className="text-sm font-medium text-gray-500">Notice Period</span>
                      <span className="text-gray-700">{(candidate as any)?.notice_period || application.notice_period}</span>
                    </div>
                  )}

                  {((candidate as any)?.willing_to_relocate !== undefined || application.willing_to_relocate !== undefined) && (
                    <div className="flex flex-col">
                      <span className="text-sm font-medium text-gray-500">Willing to Relocate</span>
                      <span className="text-gray-700">
                        {(candidate as any)?.willing_to_relocate !== undefined 
                          ? (typeof (candidate as any)?.willing_to_relocate === 'boolean' 
                             ? ((candidate as any)?.willing_to_relocate ? 'Yes' : 'No') 
                             : (candidate as any)?.willing_to_relocate)
                          : (typeof application.willing_to_relocate === 'boolean'
                             ? (application.willing_to_relocate ? 'Yes' : 'No')
                             : application.willing_to_relocate)
                        }
                      </span>
                    </div>
                  )}
                </div>
              </div>

              {/* Career Preferences */}
              <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
                <h3 className="text-lg font-semibold text-gray-800 mb-4 flex items-center">
                  <svg className="w-5 h-5 mr-2 text-purple-600" fill="currentColor" viewBox="0 0 20 20">
                    <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                  </svg>
                  Career Preferences
                </h3>
                
                <div className="space-y-3">
                  {((candidate as any)?.desired_job_title || (application as any)?.desired_job_title) && (
                    <div className="flex flex-col">
                      <span className="text-sm font-medium text-gray-500">Desired Job Title</span>
                      <span className="text-gray-700">{(candidate as any)?.desired_job_title || (application as any)?.desired_job_title}</span>
                    </div>
                  )}

                  {((candidate as any)?.desired_salary || (application as any)?.desired_salary || application.salary_expectation || (candidate as any)?.salary_expectation || application.expected_salary) && (
                    <div className="flex flex-col">
                      <span className="text-sm font-medium text-gray-500">Salary Expectation</span>
                      <span className="text-gray-700 flex items-center">
                        <FiDollarSign className="mr-1 text-green-600" />
                        {(candidate as any)?.desired_salary || (application as any)?.desired_salary || application.salary_expectation || (candidate as any)?.salary_expectation || application.expected_salary}
                      </span>
                    </div>
                  )}

                  {((candidate as any)?.desired_location || (application as any)?.desired_location) && (
                    <div className="flex flex-col">
                      <span className="text-sm font-medium text-gray-500">Preferred Location</span>
                      <span className="text-gray-700 flex items-center">
                        <FiMapPin className="mr-1 text-blue-600" />
                        {(candidate as any)?.desired_location || (application as any)?.desired_location}
                      </span>
                    </div>
                  )}
                  
                  {((candidate as any)?.work_type_preference || (candidate as any)?.preferred_work_type || application.work_type_preference || (application as any)?.preferred_work_type) && (
                    <div className="flex flex-col">
                      <span className="text-sm font-medium text-gray-500">Work Type Preference</span>
                      <span className="text-gray-700">
                        {(candidate as any)?.work_type_preference || (candidate as any)?.preferred_work_type || application.work_type_preference || (application as any)?.preferred_work_type}
                      </span>
                    </div>
                  )}

                  {((candidate as any)?.availability_date || application.availability_date) && (
                    <div className="flex flex-col">
                      <span className="text-sm font-medium text-gray-500">Available From</span>
                      <span className="text-gray-700 flex items-center">
                        <FiCalendar className="mr-1 text-purple-600" />
                        {formatDate((candidate as any)?.availability_date || application.availability_date || '')}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Right Column - Education, Skills & Experience */}
            <div className="space-y-6">
              {/* Education Section */}
              {(candidate as any)?.educations && Array.isArray((candidate as any).educations) && (candidate as any).educations.length > 0 && (
                <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
                  <h3 className="text-lg font-semibold text-gray-800 mb-4 flex items-center">
                    <svg className="w-5 h-5 mr-2 text-blue-600" fill="currentColor" viewBox="0 0 20 20">
                      <path d="M10.394 2.08a1 1 0 00-.788 0l-7 3a1 1 0 000 1.84L5.25 8.051a.999.999 0 01.356-.257l4-1.714a1 1 0 11.788 1.838L7.667 9.088l1.94.831a1 1 0 00.787 0l7-3a1 1 0 000-1.838l-7-3zM3.31 9.397L5 10.12v4.102a8.969 8.969 0 00-1.05-.174 1 1 0 01-.89-.89 11.115 11.115 0 01.25-3.762zM9.3 16.573A9.026 9.026 0 007 14.935v-3.957l1.818.78a3 3 0 002.364 0l5.508-2.361a11.026 11.026 0 01.25 3.762 1 1 0 01-.89.89 8.968 8.968 0 00-5.35 2.524 1 1 0 01-1.4 0zM6 18a1 1 0 001-1v-2.065a8.935 8.935 0 00-2-.712V17a1 1 0 001 1z"/>
                    </svg>
                    Education
                  </h3>
                  
                  <div className="space-y-3">
                    {(candidate as any).educations.map((edu: any, idx: number) => (
                      <div key={edu.id || `edu-${edu.institution}-${edu.degree}-${idx}`} className="bg-white p-3 rounded border-l-4 border-blue-500">
                        <div className="font-medium text-gray-900">{edu.institution}</div>
                        <div className="text-sm text-gray-600">{edu.degree}</div>
                        {edu.field_of_study && (
                          <div className="text-sm text-gray-500">{edu.field_of_study}</div>
                        )}
                        {(edu.start_date || edu.end_date) && (
                          <div className="text-xs text-gray-400 mt-1">
                            {edu.start_date && formatDate(edu.start_date)} - {edu.end_date ? formatDate(edu.end_date) : 'Present'}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Skills Section */}
              {(candidate as any)?.skills && Array.isArray((candidate as any).skills) && (candidate as any).skills.length > 0 && (
                <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
                  <h3 className="text-lg font-semibold text-gray-800 mb-4 flex items-center">
                    <svg className="w-5 h-5 mr-2 text-green-600" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M6.267 3.455a3.066 3.066 0 001.745-.723 3.066 3.066 0 013.976 0 3.066 3.066 0 001.745.723 3.066 3.066 0 012.812 2.812c.051.643.304 1.254.723 1.745a3.066 3.066 0 010 3.976 3.066 3.066 0 00-.723 1.745 3.066 3.066 0 01-2.812 2.812 3.066 3.066 0 00-1.745.723 3.066 3.066 0 01-3.976 0 3.066 3.066 0 00-1.745-.723 3.066 3.066 0 01-2.812-2.812 3.066 3.066 0 00-.723-1.745 3.066 3.066 0 010-3.976 3.066 3.066 0 00.723-1.745 3.066 3.066 0 012.812-2.812zm7.44 5.252a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                    </svg>
                    Skills & Expertise
                  </h3>
                  
                  <div className="flex flex-wrap gap-2">
                    {(() => {
                      // Remove duplicate skills by name
                      const uniqueSkills = (candidate as any).skills.reduce((acc: any[], skill: any) => {
                        const skillName = skill.skill?.name || skill.name;
                        if (skillName && !acc.find(s => (s.skill?.name || s.name) === skillName)) {
                          acc.push(skill);
                        }
                        return acc;
                      }, []);

                      return uniqueSkills.map((skillItem: any, idx: number) => (
                        <span 
                          key={skillItem.skill?.id || skillItem.id || `skill-${skillItem.skill?.name || skillItem.name}-${idx}`}
                          className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-green-100 text-green-800 border border-green-200"
                        >
                          {skillItem.skill?.name || skillItem.name}
                          {(skillItem.pivot?.endorsements || skillItem.endorsements) && (
                            <span className="ml-2 text-xs bg-green-200 text-green-700 px-2 py-0.5 rounded-full">
                              {skillItem.pivot?.endorsements || skillItem.endorsements}
                            </span>
                          )}
                        </span>
                      ));
                    })()}
                  </div>
                </div>
              )}

              {/* Work Experience Section */}
              {(candidate as any)?.experiences && Array.isArray((candidate as any).experiences) && (candidate as any).experiences.length > 0 && (
                <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
                  <h3 className="text-lg font-semibold text-gray-800 mb-4 flex items-center">
                    <svg className="w-5 h-5 mr-2 text-orange-600" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M6 6V5a3 3 0 013-3h2a3 3 0 013 3v1h2a2 2 0 012 2v3.57A22.952 22.952 0 0110 13a22.95 22.95 0 01-8-1.43V8a2 2 0 012-2h2zm2-1a1 1 0 011-1h2a1 1 0 011 1v1H8V5zm1 5a1 1 0 011-1h.01a1 1 0 110 2H10a1 1 0 01-1-1z" clipRule="evenodd" />
                      <path d="M2 13.692V16a2 2 0 002 2h12a2 2 0 002-2v-2.308A24.974 24.974 0 0110 15c-2.796 0-5.487-.46-8-1.308z" />
                    </svg>
                    Work Experience
                  </h3>
                  
                  <div className="space-y-3">
                    {(candidate as any).experiences.map((exp: any, idx: number) => (
                      <div key={exp.id || `exp-${exp.company}-${exp.job_title}-${idx}`} className="bg-white p-3 rounded border-l-4 border-green-500">
                        <div className="font-medium text-gray-900">{exp.title}</div>
                        <div className="text-sm text-gray-600">{exp.company}</div>
                        {exp.location && (
                          <div className="text-sm text-gray-500 flex items-center mt-1">
                            <FiMapPin className="mr-1 text-xs" />
                            {exp.location}
                          </div>
                        )}
                        {(exp.start_date || exp.end_date) && (
                          <div className="text-xs text-gray-400 mt-1">
                            {exp.start_date && formatDate(exp.start_date)} - {exp.is_current ? 'Present' : (exp.end_date ? formatDate(exp.end_date) : 'Present')}
                          </div>
                        )}
                        {exp.description && (
                          <div className="text-sm text-gray-600 mt-2">{exp.description}</div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Application Details Section */}
        <div className="border-t border-gray-200 pt-6">
          <div className="space-y-6">

            {/* Application Information */}
            <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
              <h3 className="text-lg font-semibold text-gray-800 mb-4 flex items-center">
                <svg className="w-5 h-5 mr-2 text-indigo-600" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M4 4a2 2 0 012-2h4.586A2 2 0 0112 2.586L15.414 6A2 2 0 0116 7.414V16a2 2 0 01-2 2H6a2 2 0 01-2-2V4zm2 6a1 1 0 011-1h6a1 1 0 110 2H7a1 1 0 01-1-1zm1 3a1 1 0 100 2h6a1 1 0 100-2H7z" clipRule="evenodd" />
                </svg>
                Job Application Details
              </h3>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                <div>
                  <h4 className="text-sm font-medium text-gray-500">Position Applied For</h4>
                  <p className="text-gray-800 font-medium">{(jobListing as any)?.title || 'Job Title'}</p>
                </div>
                <div>
                  <h4 className="text-sm font-medium text-gray-500">Applied On</h4>
                  <p className="text-gray-800">{formatDate(application.created_at || '')}</p>
                </div>
                <div>
                  <h4 className="text-sm font-medium text-gray-500">Application Status</h4>
                  <div className="mt-1">
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium
                      ${application.status === 'hired' && 'bg-green-100 text-green-800'}
                      ${application.status === 'rejected' && 'bg-red-100 text-red-800'}
                      ${application.status === 'interviewed' && 'bg-purple-100 text-purple-800'}
                      ${application.status === 'reviewing' && 'bg-blue-100 text-blue-800'}
                      ${application.status === 'pending' && 'bg-yellow-100 text-yellow-800'}
                    `}>
                      {application.status.charAt(0).toUpperCase() + application.status.slice(1)}
                    </span>
                  </div>
                </div>
                {application.status_updated_at && (
                  <div>
                    <h4 className="text-sm font-medium text-gray-500">Status Updated</h4>
                    <p className="text-gray-800">{formatDate(application.status_updated_at)}</p>
                  </div>
                )}
              </div>

              {/* Application specific fields */}
              {(application.key_strengths || application.motivation_letter) && (
                <div className="space-y-3 mt-4">
                  {application.key_strengths && (
                    <div>
                      <h4 className="text-sm font-medium text-gray-500 mb-2">Key Strengths</h4>
                      <div className="flex flex-wrap gap-2">
                        {(Array.isArray(application.key_strengths) ? application.key_strengths : 
                          typeof application.key_strengths === 'string' ? application.key_strengths.split(',') : []
                        ).map((strength: string, idx: number) => (
                          <span key={`strength-${strength.trim()}-${idx}`} className="inline-flex items-center px-2 py-1 rounded-md text-xs font-medium bg-indigo-100 text-indigo-800">
                            {strength.trim()}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {application.motivation_letter && (
                    <div>
                      <h4 className="text-sm font-medium text-gray-500 mb-2">Motivation Letter</h4>
                      <div className="p-3 bg-white border border-gray-200 rounded-md">
                        <div className="text-sm text-gray-700" style={{ whiteSpace: 'pre-wrap' }}>
                          {application.motivation_letter}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Documents */}
              {(application.resume_url || application.cover_letter_file_url) && (
                <div className="mt-4">
                  <h4 className="text-sm font-medium text-gray-500 mb-2">Documents</h4>
                  <div className="flex flex-wrap gap-2">
                    {application.resume_url && (
                      <button
                        onClick={handleResumeDownload}
                        disabled={isDownloadingResume}
                        className="flex items-center px-3 py-1 bg-blue-50 text-blue-700 rounded-md text-sm hover:bg-blue-100 disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        {isDownloadingResume ? (
                          <>
                            <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-blue-700 mr-2"></div>
                            Downloading...
                          </>
                        ) : (
                          <>
                            <FiDownload className="mr-2" /> Resume
                          </>
                        )}
                      </button>
                    )}
                    {application.cover_letter_file_url && (
                      <a
                        href={application.cover_letter_file_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center px-3 py-1 bg-green-50 text-green-700 rounded-md text-sm hover:bg-green-100"
                      >
                        <FiDownload className="mr-2" /> Cover Letter
                      </a>
                    )}
                  </div>
                </div>
              )}

              {/* Cover Letter Text */}
              {application.cover_letter && (
                <div className="mt-4">
                  <h4 className="text-sm font-medium text-gray-500 mb-2">Cover Letter</h4>
                  <div className="p-4 bg-white border border-gray-200 rounded-md">
                    <div className="prose max-w-none text-gray-700" style={{ whiteSpace: 'pre-wrap' }}>
                      {application.cover_letter}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Company Questions & Answers */}
            {application.answers && Array.isArray(application.answers) && application.answers.length > 0 && (
              <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
                <h3 className="text-lg font-semibold text-gray-800 mb-4 flex items-center">
                  <svg className="w-5 h-5 mr-2 text-yellow-600" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-8-3a1 1 0 00-.867.5 1 1 0 11-1.731-1A3 3 0 0113 8a3.001 3.001 0 01-2 2.83V11a1 1 0 11-2 0v-1a1 1 0 011-1 1 1 0 100-2zm0 8a1 1 0 100-2 1 1 0 000 2z" clipRule="evenodd" />
                  </svg>
                  Application Questions
                </h3>
                
                <div className="space-y-4">
                  {application.answers.map((answer: any, idx: number) => (
                    <div key={answer.question_id || answer.id || `answer-${idx}`} className="bg-white p-4 rounded-md border border-gray-200">
                      <div className="font-medium text-gray-900 mb-2">{answer.question_text}</div>
                      <div className="text-gray-700">{answer.answer}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Notes Section */}
            {application.notes && (
              <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
                <h3 className="text-lg font-semibold text-gray-800 mb-4 flex items-center">
                  <svg className="w-5 h-5 mr-2 text-gray-600" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M3 4a1 1 0 011-1h4a1 1 0 010 2H6.414l2.293 2.293a1 1 0 01-1.414 1.414L5 6.414V8a1 1 0 01-2 0V4zm9 1a1 1 0 010-2h4a1 1 0 011 1v4a1 1 0 01-2 0V6.414l-2.293 2.293a1 1 0 11-1.414-1.414L13.586 5H12zm-9 7a1 1 0 012 0v1.586l2.293-2.293a1 1 0 111.414 1.414L6.414 15H8a1 1 0 010 2H4a1 1 0 01-1-1v-4zm13-1a1 1 0 011 1v4a1 1 0 01-1 1h-4a1 1 0 010-2h1.586l-2.293-2.293a1 1 0 111.414-1.414L15 13.586V12a1 1 0 011-1z" clipRule="evenodd" />
                  </svg>
                  Internal Notes
                </h3>
                <div className="prose max-w-none text-gray-700" style={{ whiteSpace: 'pre-wrap' }}>
                  {application.notes}
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="bg-gray-50 px-6 py-4 border-t border-gray-200 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 text-gray-700 hover:text-gray-900 focus:outline-none"
          >
            Close
          </button>
        </div>
      </div>
      
      {/* Download Confirmation Modal */}
      {showDownloadModal && downloadOptions && (
        <DownloadConfirmationModal
          isOpen={showDownloadModal}
          onClose={() => setShowDownloadModal(false)}
          onConfirm={confirmDownload}
          candidateName={(candidate as any)?.name || application.first_name + ' ' + application.last_name || 'candidate'}
          downloadType={downloadOptions.download_type}
          pointsCost={downloadOptions.points_required}
          remainingFreeDownloads={downloadOptions.remaining_free_downloads}
          experienceLevel={(candidate as any)?.relevant_experience}
          isAlreadyDownloaded={downloadOptions.already_downloaded}
          toastMessage={downloadOptions.toast_message}
        />
      )}

      {/* Recharge Wallet Modal */}
      <RechargeWalletModal
        isOpen={showRechargeModal}
        onClose={() => setShowRechargeModal(false)}
        onRechargeComplete={handleRechargeComplete}
        minimumPoints={requiredPoints}
        title="Recharge Your Wallet"
        description="Add points to your wallet to download resumes and access premium features."
      />
    </div>
  );
}
