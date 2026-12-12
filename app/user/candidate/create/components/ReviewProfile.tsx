import React from 'react';
import Image from 'next/image';
import { FaCheck, FaTimes, FaSpinner } from 'react-icons/fa';
import { ProfileData, Education, Skill } from '../type';

interface ReviewProfileProps {
  profileData: ProfileData;
  profilePicture: string | null;
  educations: Education[];
  skills: Skill[];
  setCurrentStep: React.Dispatch<React.SetStateAction<number>>;
  handleSubmit: () => void;
  isSubmitting: boolean;
  successMessage: string;
  errorMessage: string;
}

const ReviewProfile: React.FC<ReviewProfileProps> = ({
  profileData,
  profilePicture,
  educations,
  skills,
  setCurrentStep,
  handleSubmit,
  isSubmitting,
  successMessage,
  errorMessage
}) => {
  return (
    <div className="space-y-6 sm:space-y-8">
      <div className="text-center mb-4 sm:mb-6">
        <h2 className="text-lg sm:text-xl font-semibold text-gray-900 dark:text-white mb-2">Review Your Profile</h2>
        <p className="text-sm sm:text-base text-gray-600 dark:text-gray-400 px-4">
          Please review your information before submitting
        </p>
      </div>
      
      {/* Basic Information */}
      <div className="rounded-2xl sm:rounded-3xl shadow-2xl border border-blue-100 dark:border-gray-800 overflow-hidden bg-white/80 dark:bg-gray-900/80 mb-2">
        <div className="bg-gradient-to-r from-white/80 to-blue-50/80 dark:from-gray-900/80 dark:to-blue-900/80 px-4 sm:px-6 py-3 sm:py-4 flex flex-col sm:flex-row sm:justify-between sm:items-center gap-2 sm:gap-0 border-b border-blue-100 dark:border-blue-900">
          <h3 className="font-bold text-base sm:text-lg text-gray-900 dark:text-white tracking-tight">Basic Information</h3>
          <button
            type="button"
            onClick={() => setCurrentStep(1)}
            className="px-3 sm:px-4 py-1.5 sm:py-1 bg-gradient-to-r from-teal-600 to-blue-500 text-white rounded-lg hover:from-teal-700 hover:to-blue-700 text-xs sm:text-sm font-semibold shadow-md w-full sm:w-auto"
          >
            Edit
          </button>
        </div>
        <div className="p-4 sm:p-6 flex flex-col md:flex-row gap-4 sm:gap-8 bg-white/70 dark:bg-gray-800/70">
          {profilePicture && (
            <div className="flex-shrink-0 flex justify-center md:justify-start">
              <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-full overflow-hidden border-4 border-blue-100 dark:border-blue-900 shadow-lg">
                <Image
                  src={profilePicture}
                  alt="Profile"
                  width={112}
                  height={112}
                  className="object-cover w-full h-full"
                />
              </div>
            </div>
          )}
          <div className="flex-grow space-y-2">
            <h4 className="font-bold text-xl sm:text-2xl text-gray-900 dark:text-white mb-1 text-center md:text-left">{profileData.name}</h4>
            <p className="text-base sm:text-lg text-gray-700 dark:text-gray-300 font-medium text-center md:text-left">{profileData.headline}</p>
            <p className="text-sm sm:text-base text-blue-700 dark:text-blue-400 font-semibold mt-1 text-center md:text-left">{profileData.location}</p>
            <div className="mt-2 space-y-1 text-sm sm:text-base">
              <p><span className="font-semibold">Email:</span> {profileData.email}</p>
              {profileData.phone && <p><span className="font-semibold">Phone:</span> {profileData.phone}</p>}
              {profileData.linkedin_profile && <p><span className="font-semibold">LinkedIn:</span> {profileData.linkedin_profile}</p>}
            </div>
            
            {/* Current Professional Information */}
            {(profileData.current_job_title || profileData.current_company || profileData.current_salary) && (
              <div className="mt-3 sm:mt-4 p-3 sm:p-4 bg-blue-50/50 dark:bg-blue-900/20 rounded-lg border border-blue-100 dark:border-blue-800">
                <h5 className="font-semibold text-gray-900 dark:text-white text-sm sm:text-base mb-2">Current Professional Info</h5>
                <div className="space-y-1 text-xs sm:text-sm">
                  {profileData.current_job_title && <p><span className="font-medium">Job Title:</span> {profileData.current_job_title}</p>}
                  {profileData.current_company && <p><span className="font-medium">Company:</span> {profileData.current_company}</p>}
                  {profileData.current_salary && <p><span className="font-medium">Current Salary:</span> {profileData.current_salary}</p>}
                  {profileData.relevant_experience && <p><span className="font-medium">Total Experience:</span> {profileData.relevant_experience}</p>}
                  {profileData.notice_period && <p><span className="font-medium">Notice Period:</span> {profileData.notice_period}</p>}
                  {profileData.willing_to_relocate && <p><span className="font-medium">Willing to Relocate:</span> {profileData.willing_to_relocate}</p>}
                </div>
              </div>
            )}
            
            {/* Career Preferences */}
            {(profileData.desired_job_title || profileData.desired_salary || profileData.desired_location || profileData.work_type_preference) && (
              <div className="mt-3 sm:mt-4 p-3 sm:p-4 bg-green-50/50 dark:bg-green-900/20 rounded-lg border border-green-100 dark:border-green-800">
                <h5 className="font-semibold text-gray-900 dark:text-white text-sm sm:text-base mb-2">Career Preferences</h5>
                <div className="space-y-1 text-xs sm:text-sm">
                  {profileData.desired_job_title && <p><span className="font-medium">Preferred Job Title:</span> {profileData.desired_job_title}</p>}
                  {profileData.desired_salary && (
                    <p>
                      <span className="font-medium">Expected Salary:</span> {
                        profileData.desired_salary === '50+' 
                          ? '50 LPA+' 
                          : `${profileData.desired_salary} LPA`
                      }
                    </p>
                  )}
                  {profileData.desired_location && <p><span className="font-medium">Preferred Work Location:</span> {profileData.desired_location}</p>}
                  {profileData.work_type_preference && <p><span className="font-medium">Work Type:</span> {profileData.work_type_preference}</p>}
                </div>
              </div>
            )}
            
            {profileData.about && (
              <div className="mt-3 sm:mt-4">
                <h5 className="font-semibold text-gray-900 dark:text-white text-sm sm:text-base mb-1">About</h5>
                <p className="text-gray-700 dark:text-gray-300 text-sm sm:text-base mt-1">{profileData.about}</p>
              </div>
            )}
          </div>
        </div>
      </div>
      
      {/* Experience section removed */}
      
      {/* Education */}
      <div className="rounded-2xl sm:rounded-3xl shadow-2xl border border-blue-100 dark:border-gray-800 overflow-hidden bg-white/80 dark:bg-gray-900/80 mb-2">
        <div className="bg-gradient-to-r from-white/80 to-blue-50/80 dark:from-gray-900/80 dark:to-blue-900/80 px-4 sm:px-6 py-3 sm:py-4 flex flex-col sm:flex-row sm:justify-between sm:items-center gap-2 sm:gap-0 border-b border-blue-100 dark:border-blue-900">
          <h3 className="font-bold text-base sm:text-lg text-gray-900 dark:text-white tracking-tight">Education</h3>
          <button
            type="button"
            onClick={() => setCurrentStep(2)}
            className="px-3 sm:px-4 py-1.5 sm:py-1 bg-gradient-to-r from-teal-600 to-blue-500 text-white rounded-lg hover:from-teal-700 hover:to-blue-700 text-xs sm:text-sm font-semibold shadow-md w-full sm:w-auto"
          >
            Edit
          </button>
        </div>
        <div className="p-4 sm:p-6 bg-white/70 dark:bg-gray-800/70">
          {educations.length > 0 ? (
            <div className="space-y-4 sm:space-y-5">
              {educations.map((edu) => (
                <div key={edu.id} className="border-b border-blue-100 dark:border-blue-900 last:border-b-0 pb-3 sm:pb-4 last:pb-0">
                  <h4 className="font-bold text-base sm:text-lg text-gray-900 dark:text-white mb-1">{edu.institution}</h4>
                  <p className="text-sm sm:text-base text-gray-700 dark:text-gray-300 font-medium">
                    {edu.degree}
                  </p>
                  {edu.description && (
                    <p className="text-sm sm:text-base text-gray-700 dark:text-gray-300 mt-2">{edu.description}</p>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <p className="text-gray-500 dark:text-gray-400 text-center py-4 text-sm sm:text-base">No education added</p>
          )}
        </div>
      </div>
      
      {/* Skills */}
      <div className="border border-gray-200 dark:border-gray-700 rounded-2xl sm:rounded-3xl overflow-hidden shadow-2xl bg-white/80 dark:bg-gray-900/80">
        <div className="bg-gradient-to-r from-white/80 to-blue-50/80 dark:from-gray-900/80 dark:to-blue-900/80 px-4 sm:px-6 py-3 sm:py-4 flex flex-col sm:flex-row sm:justify-between sm:items-center gap-2 sm:gap-0 border-b border-blue-100 dark:border-blue-900">
          <h3 className="font-bold text-base sm:text-lg text-gray-900 dark:text-white tracking-tight">Skills</h3>
          <button
            type="button"
            onClick={() => setCurrentStep(3)}
            className="px-3 sm:px-4 py-1.5 sm:py-1 bg-gradient-to-r from-teal-600 to-blue-500 text-white rounded-lg hover:from-teal-700 hover:to-blue-700 text-xs sm:text-sm font-semibold shadow-md w-full sm:w-auto"
          >
            Edit
          </button>
        </div>
        <div className="p-4 sm:p-6 bg-white/70 dark:bg-gray-800/70">
          {skills.length > 0 ? (
            <div className="flex flex-wrap gap-2 sm:gap-3">
              {skills.map((skill) => (
                <span
                  key={skill.id}
                  className="bg-gradient-to-r from-teal-100/80 to-blue-100/80 dark:from-teal-900/80 dark:to-blue-900/80 text-teal-900 dark:text-teal-200 px-3 sm:px-4 py-1.5 sm:py-2 rounded-full text-xs sm:text-base font-medium shadow border border-blue-100 dark:border-blue-900"
                >
                  {skill.name}
                </span>
              ))}
            </div>
          ) : (
            <p className="text-gray-500 dark:text-gray-400 text-center py-4 text-sm sm:text-base">No skills added</p>
          )}
        </div>
      </div>
      
      {/* Submit Section */}
      <div className="mt-6 sm:mt-8 text-center px-4">
        {errorMessage && (
          <div className="mb-4 p-3 bg-red-100 text-red-700 rounded-lg text-sm sm:text-base">
            <FaTimes className="inline-block mr-2" />
            {errorMessage}
          </div>
        )}
        
        {successMessage && (
          <div className="mb-4 p-3 bg-green-100 text-green-700 rounded-lg text-sm sm:text-base">
            <FaCheck className="inline-block mr-2" />
            {successMessage}
          </div>
        )}
        
        <button
          type="button"
          onClick={handleSubmit}
          disabled={isSubmitting}
          className={`w-full sm:w-auto px-6 sm:px-8 py-3 sm:py-4 bg-gradient-to-r from-teal-600 to-blue-500 text-white rounded-lg sm:rounded-xl hover:from-teal-700 hover:to-blue-700 text-sm sm:text-base font-semibold shadow-lg transition-all ${
            isSubmitting ? 'opacity-70 cursor-not-allowed' : ''
          }`}
        >
          {isSubmitting ? (
            <>
              <FaSpinner className="inline-block mr-2 animate-spin" />
              Creating Profile...
            </>
          ) : (
            'Create Profile'
          )}
        </button>
      </div>
    </div>
  );
};

export default ReviewProfile;
