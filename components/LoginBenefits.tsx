'use client';

import React from 'react';
import { FiBriefcase, FiUsers, FiBell, FiStar, FiTrendingUp, FiShield } from 'react-icons/fi';

interface Benefit {
  icon: React.ReactNode;
  title: string;
  description: string;
}

const benefits: Benefit[] = [
  {
    icon: <FiBriefcase className="w-8 h-8" />,
    title: 'Access Thousands of Jobs',
    description: 'Browse and apply to thousands of job opportunities from top companies.',
  },
  {
    icon: <FiUsers className="w-8 h-8" />,
    title: 'Connect with Employers',
    description: 'Build meaningful connections with hiring managers and recruiters.',
  },
  {
    icon: <FiBell className="w-8 h-8" />,
    title: 'Real-time Notifications',
    description: 'Get instant alerts for new job matches and application updates.',
  },
  {
    icon: <FiStar className="w-8 h-8" />,
    title: 'Save Favorite Jobs',
    description: 'Bookmark jobs you love and apply to them later at your convenience.',
  },
  {
    icon: <FiTrendingUp className="w-8 h-8" />,
    title: 'Track Applications',
    description: 'Monitor your application status and get insights on your job search progress.',
  },
  {
    icon: <FiShield className="w-8 h-8" />,
    title: 'Secure & Private',
    description: 'Your data is protected with industry-standard security measures.',
  },
];

export default function LoginBenefits() {
  return (
    <section className="bg-gradient-to-br from-gray-50 to-gray-100 py-12 px-4">
      <div className="max-w-7xl mx-auto">
        <div className="text-center mb-10">
          <h2 className="text-3xl md:text-4xl font-bold text-gray-800 mb-4">
            Why Sign In to JobLumin?
          </h2>
          <p className="text-lg text-gray-600 max-w-2xl mx-auto">
            Unlock powerful features to accelerate your job search and connect with the right opportunities.
          </p>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {benefits.map((benefit, index) => (
            <div
              key={index}
              className="bg-white p-6 rounded-xl shadow-md hover:shadow-lg transition-shadow duration-300"
            >
              <div className="flex items-start space-x-4">
                <div className="flex-shrink-0 text-teal-500">
                  {benefit.icon}
                </div>
                <div>
                  <h3 className="text-xl font-semibold text-gray-800 mb-2">
                    {benefit.title}
                  </h3>
                  <p className="text-gray-600">
                    {benefit.description}
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
