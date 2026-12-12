'use client';

import React from 'react';
import {
  FaEnvelope,
  FaPhoneAlt,
  FaMapMarkerAlt,
  FaLinkedin,
  FaCheckCircle
} from 'react-icons/fa';
import { FiLock, FiUnlock } from 'react-icons/fi';

interface User {
  email?: string;
  phone?: string;
}

export interface ContactInformationProps {
  candidateData: {
    name: string;
    headline?: string;
    email?: string;
    phone?: string;
    location?: string;
    linkedin_profile?: string;
    user?: User;
  };
  isProfileOwner: boolean;
  isContactUnlocked: boolean;
  unlockCost: number;
  onViewDetailsClick: () => void;
}

export const ContactInformationSection: React.FC<ContactInformationProps> = ({
  candidateData,
  isProfileOwner,
  isContactUnlocked,
  unlockCost,
  onViewDetailsClick
}) => {
  return (
    <div className="mb-8">
      <div className="flex items-center mb-6">
        <div className="bg-blue-100 dark:bg-blue-900 p-3 rounded-lg mr-4">
          <FaEnvelope className="text-blue-600 dark:text-blue-400 text-xl" />
        </div>
        <div>
          <h3 className="text-xl font-semibold text-gray-900 dark:text-white">Contact Information</h3>
          <p className="text-gray-600 dark:text-gray-400">How to reach this candidate</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {/* Full Name */}
        <div className="bg-gray-50 dark:bg-gray-700 p-4 rounded-lg">
          <span className="text-sm font-medium text-gray-500 dark:text-gray-400 block mb-1">Full Name</span>
          <p className="text-lg text-gray-900 dark:text-white font-semibold">{candidateData.name}</p>
        </div>

        {/* Your Role / Title */}
        {candidateData.headline && (
          <div className="bg-gray-50 dark:bg-gray-700 p-4 rounded-lg">
            <span className="text-sm font-medium text-gray-500 dark:text-gray-400 block mb-1">Your Role / Title</span>
            <p className="text-lg text-gray-900 dark:text-white font-semibold">{candidateData.headline}</p>
          </div>
        )}

        {/* Email - Only show if profile owner OR contact is unlocked */}
        {(candidateData.email || candidateData.user?.email) && (isProfileOwner || isContactUnlocked) && (
          <div className="bg-gray-50 dark:bg-gray-700 p-4 rounded-lg">
            <span className="text-sm font-medium text-gray-500 dark:text-gray-400 block mb-1">Email Address</span>
            <a
              href={`mailto:${candidateData.email || candidateData.user?.email}`}
              className="text-lg text-blue-600 dark:text-blue-400 font-semibold hover:underline"
            >
              {candidateData.email || candidateData.user?.email}
            </a>
          </div>
        )}

        {/* Phone - Only show if profile owner OR contact is unlocked */}
        {(candidateData.phone || candidateData.user?.phone) && (isProfileOwner || isContactUnlocked) && (
          <div className="bg-gray-50 dark:bg-gray-700 p-4 rounded-lg">
            <span className="text-sm font-medium text-gray-500 dark:text-gray-400 block mb-1">Mobile Number</span>
            <a
              href={`tel:${candidateData.phone || candidateData.user?.phone}`}
              className="text-lg text-green-600 dark:text-green-400 font-semibold hover:underline"
            >
              {candidateData.phone || candidateData.user?.phone}
            </a>
          </div>
        )}

        {/* Location */}
        {candidateData.location && (
          <div className="bg-gray-50 dark:bg-gray-700 p-4 rounded-lg">
            <span className="text-sm font-medium text-gray-500 dark:text-gray-400 block mb-1">Location</span>
            <p className="text-lg text-gray-900 dark:text-white font-semibold flex items-center">
              <FaMapMarkerAlt className="mr-2 text-gray-500" />
              {candidateData.location}
            </p>
          </div>
        )}

        {/* LinkedIn Profile */}
        {candidateData.linkedin_profile && (
          <div className="bg-gray-50 dark:bg-gray-700 p-4 rounded-lg">
            <span className="text-sm font-medium text-gray-500 dark:text-gray-400 block mb-1">LinkedIn Profile</span>
            <a
              href={candidateData.linkedin_profile}
              target="_blank"
              rel="noopener noreferrer"
              className="text-lg text-blue-700 dark:text-blue-300 font-semibold hover:underline flex items-center"
            >
              <FaLinkedin className="mr-2" />
              View LinkedIn
            </a>
          </div>
        )}
      </div>

      {/* View Details Button - Show only for non-owners who haven't unlocked */}
      {!isProfileOwner && !isContactUnlocked && (
        <div className="mt-6 p-6 bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-900/20 dark:to-indigo-900/20 rounded-lg border-2 border-blue-200 dark:border-blue-800">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex-1">
              <h4 className="text-lg font-semibold text-gray-900 dark:text-white mb-2 flex items-center">
                <FiLock className="mr-2 text-blue-600" />
                Contact Information Locked
              </h4>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Unlock to view email, phone number, and download resume
              </p>
            </div>
            <button
              onClick={onViewDetailsClick}
              className="px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg shadow-lg transition-all transform hover:scale-105 flex items-center gap-2 whitespace-nowrap"
            >
              <FiUnlock className="text-xl" />
              View Details ({unlockCost} pts)
            </button>
          </div>
        </div>
      )}

      {/* Success message after unlock */}
      {!isProfileOwner && isContactUnlocked && (
        <div className="mt-6 p-4 bg-green-50 dark:bg-green-900/20 rounded-lg border border-green-200 dark:border-green-800">
          <div className="flex items-center text-green-700 dark:text-green-400">
            <FaCheckCircle className="mr-2" />
            <span className="font-medium">Contact details unlocked! You can now view all information.</span>
          </div>
        </div>
      )}
    </div>
  );
};
