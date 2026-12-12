'use client';

import React, { useState, useEffect } from 'react';
import { logger } from '@/app/lib/logger';
import Link from 'next/link';
import {
  AlertTriangleIcon,
  ExternalLinkIcon,
  InfoIcon,
  LockIcon,
  MailIcon,
  PhoneIcon,
  BriefcaseIcon,
  MapPinIcon,
  GraduationCapIcon,
  ClockIcon
} from 'lucide-react';
import type { FooterSection } from '../app/user/types/footer';
import { COMPANY_PHONE_DISPLAY, COMPANY_PHONE_E164, COMPANY_EMAIL, COMPANY_NAME, COMPANY_ADDRESS_LINES } from '../config/site';
import { getCurrentYear } from '../utils/dateUtils';
import { JobCategoryService } from '../app/services/jobs/jobCategoryService';

interface JobCategory {
  id: number;
  name: string;
  slug: string;
  jobs_count?: number;
}

const footerSections: FooterSection[] = [
  {
    title: "About Company",
    links: [
      { label: "About Us", href: "/about", icon: <InfoIcon className="h-4 w-4" /> },
      { label: "Platform Info", href: "/info", icon: <InfoIcon className="h-4 w-4" /> },
      { label: "Contact Us", href: "/contact", icon: <MailIcon className="h-4 w-4" /> },
    ],
  },
  {
    title: "For Job Seekers",
    links: [
      { label: "Browse Jobs", href: "/jobs", icon: <ExternalLinkIcon className="h-4 w-4" /> },
      { label: "Companies", href: "/companies", icon: <ExternalLinkIcon className="h-4 w-4" /> },
      { label: "Blog", href: "/blog", icon: <ExternalLinkIcon className="h-4 w-4" /> },
      { label: "Become an instructor", href: "/teacher/application", icon: <GraduationCapIcon className="h-4 w-4" /> },
    ],
  },
  {
    title: "Legal",
    links: [
      { label: "Privacy Policy", href: "/privacy-policy", icon: <LockIcon className="h-4 w-4" /> },
      { label: "Terms & Conditions", href: "/terms", icon: <LockIcon className="h-4 w-4" /> },
    ],
  },
];

// Popular cities for job search
const popularCities = [
  { name: "Mumbai", slug: "mumbai" },
  { name: "Delhi", slug: "delhi" },
  { name: "Bangalore", slug: "bangalore" },
  { name: "Chennai", slug: "chennai" },
  { name: "Hyderabad", slug: "hyderabad" },
  { name: "Pune", slug: "pune" },
  { name: "Kolkata", slug: "kolkata" },
  { name: "Ahmedabad", slug: "ahmedabad" },
];

// Job types and experience levels
const jobTypes = [
  { name: "Full-time Jobs", filter: "job_type=full-time" },
  { name: "Part-time Jobs", filter: "job_type=part-time" },
  { name: "Contract Jobs", filter: "job_type=contract" },
  { name: "Internships", filter: "job_type=internship" },
  { name: "Remote Jobs", filter: "location_type=remote" },
  { name: "Hybrid Jobs", filter: "location_type=hybrid" },
  { name: "Onsite Jobs", filter: "location_type=onsite" },
];

const experienceLevels = [
  { name: "Fresher Jobs", filter: "experience_level=fresher" },
  { name: "Entry Level (0-1 years)", filter: "experience_level=0-1" },
  { name: "Junior Level (1-3 years)", filter: "experience_level=1-3" },
  { name: "Mid Level (3-5 years)", filter: "experience_level=3-5" },
  { name: "Senior Level (5-10 years)", filter: "experience_level=5-10" },
  { name: "Expert Level (10+ years)", filter: "experience_level=10+" },
];

const Footer: React.FC = () => {
  const [categories, setCategories] = useState<JobCategory[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const categoriesData = await JobCategoryService.getCategoriesWithCounts();
        // Get top 5 categories with highest job counts
        const topCategories = categoriesData
          .filter(cat => cat.jobs_count && cat.jobs_count > 0)
          .sort((a, b) => (b.jobs_count || 0) - (a.jobs_count || 0))
          .slice(0, 5);
        setCategories(topCategories);
      } catch (error) {
        logger.error('Error fetching categories for footer:', error);
        setCategories([]);
      } finally {
        setLoading(false);
      }
    };

    fetchCategories();
  }, []);

  return (
    <footer className="bg-gray-900 text-gray-300">
      <div className="max-w-7xl mx-auto px-4 py-8 sm:py-12 sm:px-6 lg:px-8">

        {/* Main Footer Content */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-6 sm:gap-8 mb-12">

          {/* Original Sections */}
          {footerSections.map((section) => (
            <div key={section.title} className="xl:col-span-1">
              <h3 className="text-white text-base sm:text-lg font-semibold mb-4 pb-2 border-b border-gray-700 relative">
                {section.title}
                <div className="absolute bottom-0 left-0 w-8 h-0.5 bg-teal-500"></div>
              </h3>
              <ul className="space-y-2.5">
                {section.links.map((link) => (
                  <li key={link.label}>
                    <Link
                      href={link.href}
                      className="flex items-center gap-2 text-gray-400 hover:text-teal-400 hover:translate-x-1 transition-all duration-200 text-sm group"
                    >
                      <span className="text-teal-500 group-hover:text-teal-400">{link.icon}</span>
                      <span>{link.label}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}

          {/* Job Categories Section */}
          <div className="xl:col-span-1">
            <h3 className="text-white text-base sm:text-lg font-semibold mb-4 pb-2 border-b border-gray-700 relative flex items-center gap-2">
              <BriefcaseIcon className="h-4 w-4 text-teal-500" />
              Job Categories
              <div className="absolute bottom-0 left-0 w-8 h-0.5 bg-teal-500"></div>
            </h3>
            <ul className="space-y-2.5">
              {loading ? (
                // Loading skeleton
                [...Array(5)].map((_, idx) => (
                  <li key={idx} className="animate-pulse">
                    <div className="h-4 bg-gray-700 rounded w-3/4"></div>
                  </li>
                ))
              ) : (
                categories.map((category) => (
                  <li key={category.id}>
                    <Link
                      href={`/jobs?category=${category.slug}`}
                      className="text-gray-400 hover:text-teal-400 hover:translate-x-1 transition-all duration-200 text-sm block group"
                    >
                      <span className="group-hover:text-white">{category.name}</span>
                      <span className="ml-2 text-xs text-gray-500 bg-gray-800 px-2 py-0.5 rounded-full">
                        {category.jobs_count}
                      </span>
                    </Link>
                  </li>
                ))
              )}
            </ul>
          </div>

          {/* Jobs by Location */}
          <div className="xl:col-span-1">
            <h3 className="text-white text-base sm:text-lg font-semibold mb-4 pb-2 border-b border-gray-700 relative flex items-center gap-2">
              <MapPinIcon className="h-4 w-4 text-teal-500" />
              <span className="whitespace-nowrap">Jobs by Location</span>
              <div className="absolute bottom-0 left-0 w-8 h-0.5 bg-teal-500"></div>
            </h3>
            <ul className="space-y-2.5">
              {popularCities.slice(0, 6).map((city) => (
                <li key={city.slug}>
                  <Link
                    href={`/jobs?location=${encodeURIComponent(city.name)}`}
                    className="text-gray-400 hover:text-teal-400 hover:translate-x-1 transition-all duration-200 text-sm group"
                  >
                    <span className="group-hover:text-white">Jobs in {city.name}</span>
                  </Link>
                </li>
              ))}
              <li>
                <Link
                  href="/jobs?location_type=remote"
                  className="text-gray-400 hover:text-teal-400 hover:translate-x-1 transition-all duration-200 text-sm group"
                >
                  <span className="group-hover:text-white">Remote Jobs</span>
                </Link>
              </li>
            </ul>
          </div>

          {/* Jobs by Experience */}
          <div className="xl:col-span-1">
            <h3 className="text-white text-base sm:text-lg font-semibold mb-4 pb-2 border-b border-gray-700 relative flex items-center gap-2">
              <GraduationCapIcon className="h-4 w-4 text-teal-500" />
              <span className="whitespace-nowrap">Jobs by Experience</span>
              <div className="absolute bottom-0 left-0 w-8 h-0.5 bg-teal-500"></div>
            </h3>
            <ul className="space-y-2.5">
              {experienceLevels.map((level) => (
                <li key={level.filter}>
                  <Link
                    href={`/jobs?${level.filter}`}
                    className="text-gray-400 hover:text-teal-400 hover:translate-x-1 transition-all duration-200 text-sm group"
                  >
                    <span className="group-hover:text-white">{level.name}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Additional Job Types Row */}
        <div className="border-t border-gray-800 pt-8 mb-8">
          <h3 className="text-white text-base sm:text-lg font-semibold mb-6 pb-2 border-b border-gray-700 relative flex items-center gap-2 max-w-fit">
            <ClockIcon className="h-4 w-4 text-teal-500" />
            Browse Jobs by Type
            <div className="absolute bottom-0 left-0 w-8 h-0.5 bg-teal-500"></div>
          </h3>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-7 gap-3 lg:gap-4">
            {jobTypes.map((type) => (
              <Link
                key={type.filter}
                href={`/jobs?${type.filter}`}
                className="text-gray-400 hover:text-teal-400 hover:translate-x-1 transition-all duration-200 text-sm py-2 px-3 rounded-md hover:bg-gray-800 group text-center"
              >
                <span className="group-hover:text-white">{type.name}</span>
              </Link>
            ))}
          </div>
        </div>

        {/* Company Info and Contact Section */}
        <div className="pt-8 border-t border-gray-800">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 lg:gap-12">

            {/* Company Logo and Description */}
            <div className="lg:col-span-1">
              <Link
                href="/"
                className="flex items-center gap-2 mb-4 hover:opacity-80 transition-opacity duration-200 cursor-pointer group"
              >
                <h2 className="text-xl sm:text-2xl font-extrabold text-white group-hover:text-teal-400 transition-colors duration-200">
                  Job<span className="text-teal-400">Portal</span>
                </h2>
              </Link>
              <p className="text-gray-300 mt-3 text-sm sm:text-base leading-relaxed">
                Find your dream job or ideal candidate with our job portal.
                Connect with top employers and talented professionals.
              </p>
              <div className="mt-4 flex gap-4">
                <div className="w-12 h-1 bg-teal-500 rounded-full"></div>
                <div className="w-8 h-1 bg-teal-400 rounded-full"></div>
                <div className="w-4 h-1 bg-teal-300 rounded-full"></div>
              </div>
            </div>

            {/* Contact Information */}
            <div className="lg:col-span-1">
              <h3 className="text-white text-lg font-semibold mb-4 pb-2 border-b border-gray-700 relative">
                Contact Information
                <div className="absolute bottom-0 left-0 w-8 h-0.5 bg-teal-500"></div>
              </h3>
              <div className="space-y-3">
                <div className="flex items-center gap-3 text-sm sm:text-base group">
                  <PhoneIcon className="h-5 w-5 text-teal-500 group-hover:text-teal-400 transition-colors flex-shrink-0" />
                  <a href={`tel:${COMPANY_PHONE_E164}`} className="text-gray-300 hover:text-teal-400 transition-colors">
                    {COMPANY_PHONE_DISPLAY}
                  </a>
                </div>
                <div className="flex items-center gap-3 text-sm sm:text-base group">
                  <MailIcon className="h-5 w-5 text-teal-500 group-hover:text-teal-400 transition-colors flex-shrink-0" />
                  <a href={`mailto:${COMPANY_EMAIL}`} className="text-gray-300 hover:text-teal-400 transition-colors break-all">
                    {COMPANY_EMAIL}
                  </a>
                </div>
              </div>
            </div>

            {/* Office Address */}
            <div className="lg:col-span-1">
              <h3 className="text-white text-lg font-semibold mb-4 pb-2 border-b border-gray-700 relative">
                Office Address
                <div className="absolute bottom-0 left-0 w-8 h-0.5 bg-teal-500"></div>
              </h3>
              <div className="text-sm sm:text-base text-gray-300 leading-relaxed">
                <p className="font-medium text-white mb-2">Registered Office:</p>
                {COMPANY_ADDRESS_LINES.map((line) => (
                  <p key={line}>{line}</p>
                ))}
              </div>
            </div>
          </div>

          {/* Bottom Section */}
          <div className="mt-8 pt-6 border-t border-gray-800">
            <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6">

              {/* Copyright */}
              <div className="flex-1">
                <p className="text-sm text-gray-400 mb-2">
                  © {getCurrentYear()} {COMPANY_NAME} All rights reserved.
                </p>
                <p className="text-xs text-gray-500">
                  Connecting talent with opportunities across India and beyond.
                </p>
                <div className="flex items-center gap-4 mt-3">
                  <Link 
                    href="/privacy-policy" 
                    className="text-xs text-teal-400 hover:text-teal-300 underline transition-colors"
                  >
                    Privacy Policy
                  </Link>
                  <span className="text-gray-700">|</span>
                  <Link 
                    href="/terms" 
                    className="text-xs text-teal-400 hover:text-teal-300 underline transition-colors"
                  >
                    Terms & Conditions
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
