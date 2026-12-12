'use client';

import React, { useState, useEffect } from 'react';
import { logger } from '@/app/lib/logger';
import { useRouter, useParams } from 'next/navigation';
import { 
  FaArrowLeft, 
  FaEdit, 
  FaTrash, 
  FaBuilding,
  FaBriefcase,
  FaEnvelope,
  FaPhone,
  FaMapMarkerAlt,
  FaLinkedin,
  FaGlobe,
  FaCalendarAlt,
  FaUsers,
  FaIndustry,
  FaTwitter,
  FaFacebook,
  FaInstagram,
  FaExternalLinkAlt,
  FaBell,
  FaBellSlash
} from 'react-icons/fa';
import { toast } from 'react-hot-toast';
import { useAdminAuth } from '@/contexts/AdminAuthContext';
import Image from 'next/image';

interface Company {
  id: number;
  name: string;
  slug: string;
  email: string;
  phone?: string;
  website?: string;
  industry: string;
  headquarters: string;
  founded: number;
  size: string;
  employees: number;
  description: string;
  logo_url?: string;
  cover_image_url?: string;
  followers_count: number;
  jobs_count: number;
  email_notifications_enabled?: boolean;
  verified: boolean;
  created_at: string;
  updated_at: string;
  employers?: any[];
  locations?: any[];
  specialties?: any[];
  social_links?: any[];
}

export default function ViewCompanyPage() {
  const router = useRouter();
  const params = useParams();
  const slug = params?.slug as string;
  const { token } = useAdminAuth();
  
  const [isLoading, setIsLoading] = useState(true);
  const [company, setCompany] = useState<Company | null>(null);

  useEffect(() => {
    if (slug && token) {
      loadCompany();
    }
  }, [slug, token]);

  const loadCompany = async () => {
    try {
      setIsLoading(true);
      const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';
      
      const response = await fetch(`${API_URL}/admin/companies/${slug}`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
          'Accept': 'application/json',
        },
      });

      if (!response.ok) {
        throw new Error('Failed to load company');
      }

      const data = await response.json();
      const companyData = data.company || data.data || data;
      
      logger.debug('Company data:', companyData);
      setCompany(companyData);

    } catch (error) {
      logger.error('Error loading company:', error);
      toast.error('Failed to load company data');
      router.push('/admin/companies');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!company) return;
    
    if (!confirm(`Are you sure you want to delete "${company.name}"? This action cannot be undone.`)) {
      return;
    }

    try {
      const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';
      
      const response = await fetch(`${API_URL}/admin/companies/${company.id}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
          'Accept': 'application/json',
        },
      });

      if (response.ok) {
        toast.success('Company deleted successfully');
        router.push('/admin/companies');
      } else {
        const errorData = await response.json();
        toast.error(errorData.message || 'Failed to delete company');
      }
    } catch (error) {
      logger.error('Error deleting company:', error);
      toast.error('Failed to delete company');
    }
  };

  const handleToggleEmailNotifications = async () => {
    if (!company) return;
    
    try {
      const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';
      const response = await fetch(`${API_URL}/admin/companies/${company.id}/toggle-email-notifications`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      if (response.ok) {
        const result = await response.json();
        toast.success(result.message || 'Email notifications updated successfully');
        loadCompany(); // Refresh company data
      } else {
        const errorData = await response.json();
        toast.error(errorData.message || 'Failed to update email notifications');
      }
    } catch (error) {
      logger.error('Error toggling email notifications:', error);
      toast.error('Failed to update email notifications');
    }
  };

  const getSocialIcon = (platform: string) => {
    switch (platform.toLowerCase()) {
      case 'linkedin':
        return <FaLinkedin className="h-4 w-4" />;
      case 'twitter':
        return <FaTwitter className="h-4 w-4" />;
      case 'facebook':
        return <FaFacebook className="h-4 w-4" />;
      case 'instagram':
        return <FaInstagram className="h-4 w-4" />;
      default:
        return <FaGlobe className="h-4 w-4" />;
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-teal-600"></div>
      </div>
    );
  }

  if (!company) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <h2 className="text-xl font-semibold text-gray-900">Company not found</h2>
          <p className="text-gray-600 mt-2">The company you're looking for doesn't exist.</p>
          <button
            onClick={() => router.push('/admin/companies')}
            className="mt-4 bg-teal-600 text-white px-4 py-2 rounded-md hover:bg-teal-700"
          >
            Back to Companies
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center">
              <button
                onClick={() => router.back()}
                className="mr-4 p-2 text-gray-500 hover:text-gray-700"
              >
                <FaArrowLeft className="h-5 w-5" />
              </button>
              <div className="flex items-center">
                <FaBuilding className="h-6 w-6 text-teal-600 mr-2" />
                <h1 className="text-xl font-semibold text-gray-900">Company Details</h1>
              </div>
            </div>
            <div className="flex items-center space-x-3">
              <button
                onClick={handleToggleEmailNotifications}
                className={`flex items-center px-3 py-2 rounded-md text-sm font-medium ${
                  company.email_notifications_enabled
                    ? 'bg-green-100 text-green-800 hover:bg-green-200'
                    : 'bg-gray-100 text-gray-800 hover:bg-gray-200'
                }`}
                title={`Email notifications ${company.email_notifications_enabled ? 'enabled' : 'disabled'}`}
              >
                {company.email_notifications_enabled ? (
                  <FaBell className="h-4 w-4 mr-1" />
                ) : (
                  <FaBellSlash className="h-4 w-4 mr-1" />
                )}
                {company.email_notifications_enabled ? 'Notifications On' : 'Notifications Off'}
              </button>
              <button
                onClick={() => router.push(`/admin/companies/${company.slug || company.id}/edit`)}
                className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 flex items-center"
              >
                <FaEdit className="h-4 w-4 mr-2" />
                Edit
              </button>
              <button
                onClick={handleDelete}
                className="bg-red-600 text-white px-4 py-2 rounded-md hover:bg-red-700 flex items-center"
              >
                <FaTrash className="h-4 w-4 mr-2" />
                Delete
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Left Column - Main Info */}
          <div className="lg:col-span-2 space-y-6">
            {/* Company Header */}
            <div className="bg-white rounded-lg shadow-sm border p-6">
              <div className="flex items-start space-x-4">
                <div className="flex-shrink-0">
                  {company.logo_url ? (
                    <Image
                      src={company.logo_url}
                      alt={company.name}
                      width={80}
                      height={80}
                      className="w-20 h-20 rounded-lg object-cover border"
                    />
                  ) : (
                    <div className="w-20 h-20 bg-gray-200 rounded-lg flex items-center justify-center">
                      <FaBuilding className="h-8 w-8 text-gray-400" />
                    </div>
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center">
                    <h1 className="text-2xl font-bold text-gray-900">{company.name}</h1>
                    {company.verified && (
                      <span className="ml-2 px-2 py-1 bg-green-100 text-green-800 text-xs rounded-full">
                        Verified
                      </span>
                    )}
                  </div>
                  <p className="text-lg text-gray-600 mt-1">{company.industry}</p>
                  <div className="flex items-center mt-2 space-x-4 text-sm text-gray-500">
                    <span className="flex items-center">
                      <FaMapMarkerAlt className="h-4 w-4 mr-1" />
                      {company.headquarters}
                    </span>
                    <span className="flex items-center">
                      <FaUsers className="h-4 w-4 mr-1" />
                      {company.size}
                    </span>
                    <span className="flex items-center">
                      <FaCalendarAlt className="h-4 w-4 mr-1" />
                      Founded {company.founded}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* About */}
            <div className="bg-white rounded-lg shadow-sm border p-6">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">About Company</h2>
              <p className="text-gray-700 leading-relaxed">{company.description}</p>
            </div>

            {/* Specialties */}
            {company.specialties && company.specialties.length > 0 && (
              <div className="bg-white rounded-lg shadow-sm border p-6">
                <h2 className="text-lg font-semibold text-gray-900 mb-4">Specialties</h2>
                <div className="flex flex-wrap gap-2">
                  {company.specialties.map((specialty: any, index: number) => (
                    <span
                      key={index}
                      className="px-3 py-1 bg-teal-100 text-teal-800 rounded-full text-sm"
                    >
                      {specialty.specialty || specialty.name || specialty}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Locations */}
            {company.locations && company.locations.length > 0 && (
              <div className="bg-white rounded-lg shadow-sm border p-6">
                <h2 className="text-lg font-semibold text-gray-900 mb-4">Office Locations</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {company.locations.map((location: any, index: number) => (
                    <div key={index} className="flex items-center p-3 bg-gray-50 rounded-md">
                      <FaMapMarkerAlt className="h-4 w-4 text-gray-500 mr-2" />
                      <div>
                        <p className="font-medium text-gray-900">{location.city}, {location.country}</p>
                        {location.is_primary && (
                          <span className="text-xs text-teal-600">Primary Location</span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Employers */}
            {company.employers && company.employers.length > 0 && (
              <div className="bg-white rounded-lg shadow-sm border p-6">
                <h2 className="text-lg font-semibold text-gray-900 mb-4">Company Representatives</h2>
                <div className="space-y-3">
                  {company.employers.map((employer: any, index: number) => (
                    <div key={index} className="flex items-center p-3 bg-gray-50 rounded-md">
                      <div className="w-10 h-10 bg-gray-300 rounded-full flex items-center justify-center mr-3">
                        <FaUsers className="h-5 w-5 text-gray-600" />
                      </div>
                      <div>
                        <p className="font-medium text-gray-900">{employer.name}</p>
                        <p className="text-sm text-gray-600">{employer.email}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Right Column - Contact Info & Stats */}
          <div className="space-y-6">
            {/* Contact Information */}
            <div className="bg-white rounded-lg shadow-sm border p-6">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">Contact Information</h2>
              
              <div className="space-y-3">
                <div className="flex items-center">
                  <FaEnvelope className="h-4 w-4 text-gray-500 mr-3" />
                  <div>
                    <span className="text-sm text-gray-500">Email</span>
                    <p className="text-gray-900">{company.email}</p>
                  </div>
                </div>

                {company.phone && (
                  <div className="flex items-center">
                    <FaPhone className="h-4 w-4 text-gray-500 mr-3" />
                    <div>
                      <span className="text-sm text-gray-500">Phone</span>
                      <p className="text-gray-900">{company.phone}</p>
                    </div>
                  </div>
                )}

                {company.website && (
                  <div className="flex items-center">
                    <FaGlobe className="h-4 w-4 text-gray-500 mr-3" />
                    <div>
                      <span className="text-sm text-gray-500">Website</span>
                      <a
                        href={company.website}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-teal-600 hover:text-teal-800 flex items-center"
                      >
                        {company.website.replace(/^https?:\/\//, '')}
                        <FaExternalLinkAlt className="h-3 w-3 ml-1" />
                      </a>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Company Stats */}
            <div className="bg-white rounded-lg shadow-sm border p-6">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">Company Statistics</h2>
              
              <div className="grid grid-cols-2 gap-4">
                <div className="text-center p-3 bg-gray-50 rounded-md">
                  <p className="text-2xl font-bold text-teal-600">{company.employees || 0}</p>
                  <p className="text-sm text-gray-600">Employees</p>
                </div>
                <div className="text-center p-3 bg-gray-50 rounded-md">
                  <p className="text-2xl font-bold text-blue-600">{company.jobs_count || 0}</p>
                  <p className="text-sm text-gray-600">Job Listings</p>
                </div>
                <div className="text-center p-3 bg-gray-50 rounded-md">
                  <p className="text-2xl font-bold text-green-600">{company.followers_count || 0}</p>
                  <p className="text-sm text-gray-600">Followers</p>
                </div>
                <div className="text-center p-3 bg-gray-50 rounded-md">
                  <p className="text-2xl font-bold text-purple-600">{new Date().getFullYear() - company.founded}</p>
                  <p className="text-sm text-gray-600">Years</p>
                </div>
              </div>
            </div>

            {/* Social Links */}
            {company.social_links && company.social_links.length > 0 && (
              <div className="bg-white rounded-lg shadow-sm border p-6">
                <h2 className="text-lg font-semibold text-gray-900 mb-4">Social Media</h2>
                <div className="space-y-3">
                  {company.social_links.map((link: any, index: number) => (
                    <a
                      key={index}
                      href={link.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center p-2 text-gray-700 hover:text-teal-600 hover:bg-gray-50 rounded-md transition-colors"
                    >
                      {getSocialIcon(link.platform)}
                      <span className="ml-3 capitalize">{link.platform}</span>
                      <FaExternalLinkAlt className="h-3 w-3 ml-auto" />
                    </a>
                  ))}
                </div>
              </div>
            )}

            {/* Email Notifications Status */}
            <div className="bg-white rounded-lg shadow-sm border p-6">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">Notification Settings</h2>
              <div className="flex items-center justify-between p-3 bg-gray-50 rounded-md">
                <div className="flex items-center">
                  {company.email_notifications_enabled ? (
                    <FaBell className="h-5 w-5 text-green-600 mr-3" />
                  ) : (
                    <FaBellSlash className="h-5 w-5 text-gray-400 mr-3" />
                  )}
                  <div>
                    <p className="font-medium text-gray-900">Email Notifications</p>
                    <p className="text-sm text-gray-600">
                      {company.email_notifications_enabled ? 'Enabled' : 'Disabled'}
                    </p>
                  </div>
                </div>
                <button
                  onClick={handleToggleEmailNotifications}
                  className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-teal-500 focus:ring-offset-2 ${
                    company.email_notifications_enabled ? 'bg-teal-600' : 'bg-gray-200'
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                      company.email_notifications_enabled ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>
            </div>

            {/* Company Metadata */}
            <div className="bg-white rounded-lg shadow-sm border p-6">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">System Information</h2>
              <div className="space-y-3 text-sm">
                <div>
                  <span className="text-gray-500">Company ID:</span>
                  <p className="text-gray-900 font-mono">{company.id}</p>
                </div>
                <div>
                  <span className="text-gray-500">Created:</span>
                  <p className="text-gray-900">{new Date(company.created_at).toLocaleDateString()}</p>
                </div>
                <div>
                  <span className="text-gray-500">Last Updated:</span>
                  <p className="text-gray-900">{new Date(company.updated_at).toLocaleDateString()}</p>
                </div>
                <div>
                  <span className="text-gray-500">Slug:</span>
                  <p className="text-gray-900 font-mono">{company.slug}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
