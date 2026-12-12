'use client';

import { useState, useEffect } from 'react';
import { logger } from '@/app/lib/logger';
import { useParams, useRouter } from 'next/navigation';
import { useAdminAuth } from '@/contexts/AdminAuthContext';
import {
  FaTags,
  FaEdit,
  FaArrowLeft,
  FaToggleOn,
  FaToggleOff,
  FaUsers,
  FaCalendarAlt,
  FaInfoCircle,
  FaBriefcase,
  FaUserTie
} from 'react-icons/fa';
import { toast } from 'react-hot-toast';

interface Skill {
  id: number;
  name: string;
  slug: string;
  description?: string;
  category?: string;
  level?: string;
  is_active: boolean | number | string;
  jobs_count?: number;
  candidates_count?: number;
  created_at: string;
  updated_at: string;
}

export default function SkillViewPage() {
  const { id } = useParams();
  const router = useRouter();
  const { token } = useAdminAuth();
  const [skill, setSkill] = useState<Skill | null>(null);
  const [loading, setLoading] = useState(true);

  const safeDateFormat = (dateString: string | null | undefined) => {
    if (!dateString) return 'N/A';
    try {
      return new Date(dateString).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
      });
    } catch {
      return 'Invalid Date';
    }
  };

  const fetchSkill = async () => {
    if (!token || !id) return;

    try {
      setLoading(true);
      const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';
      
      const response = await fetch(`${API_URL}/admin/skills/${id}`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
          'Accept': 'application/json',
        },
      });

      if (response.ok) {
        const data: any = await response.json();
        logger.debug('Skill API Response:', data); // Debug log
        setSkill(data.data || data.skill || data);
      } else {
        toast.error('Failed to load skill details');
        router.push('/admin/skills');
      }
    } catch (error) {
      logger.error('Error fetching skill:', error);
      toast.error('Failed to load skill details');
      router.push('/admin/skills');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSkill();
  }, [id, token]);

  if (loading) {
    return (
      <div className="bg-white rounded-lg shadow-sm border border-gray-200">
        <div className="flex items-center justify-center p-8">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
        </div>
      </div>
    );
  }

  if (!skill) {
    return (
      <div className="bg-white rounded-lg shadow-sm border border-gray-200">
        <div className="text-center p-8">
          <FaTags className="mx-auto h-12 w-12 text-gray-400" />
          <h3 className="mt-2 text-sm font-medium text-gray-900">Skill not found</h3>
          <p className="mt-1 text-sm text-gray-500">The skill you're looking for doesn't exist.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200">
      {/* Header */}
      <div className="px-6 py-4 border-b border-gray-200">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <button
              onClick={() => router.back()}
              className="inline-flex items-center px-3 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50"
            >
              <FaArrowLeft className="w-4 h-4 mr-2" />
              Back
            </button>
            <div>
              <h1 className="text-xl font-semibold text-gray-900">Skill Details</h1>
              <p className="text-sm text-gray-600 mt-1">View skill information</p>
            </div>
          </div>
          <div className="flex items-center space-x-3">
            <button
              onClick={() => router.push(`/admin/skills/edit/${skill.id}`)}
              className="inline-flex items-center px-4 py-2 text-sm font-medium text-white bg-blue-600 border border-transparent rounded-md hover:bg-blue-700"
            >
              <FaEdit className="w-4 h-4 mr-2" />
              Edit Skill
            </button>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="p-6">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main Details */}
          <div className="lg:col-span-2 space-y-6">
            {/* Basic Information */}
            <div className="bg-gray-50 rounded-lg p-6">
              <div className="flex items-center space-x-3 mb-4">
                <div className="h-12 w-12 rounded-full bg-blue-100 flex items-center justify-center">
                  <FaTags className="h-6 w-6 text-blue-600" />
                </div>
                <div>
                  <h2 className="text-lg font-medium text-gray-900">{skill.name}</h2>
                  <p className="text-sm text-gray-600">{skill.slug}</p>
                </div>
              </div>

              {skill.description && (
                <div className="mb-4">
                  <h3 className="text-sm font-medium text-gray-700 mb-2">Description</h3>
                  <p className="text-sm text-gray-600">{skill.description}</p>
                </div>
              )}
            </div>

            {/* Additional Details */}
            <div className="bg-gray-50 rounded-lg p-6">
              <h3 className="text-lg font-medium text-gray-900 mb-4 flex items-center">
                <FaInfoCircle className="h-5 w-5 mr-2 text-gray-600" />
                Additional Information
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <h4 className="text-sm font-medium text-gray-700">Status</h4>
                  <div className="mt-1">
                    <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${
                      (skill.is_active === true || skill.is_active === 1 || skill.is_active === '1') ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                    }`}>
                      {(skill.is_active === true || skill.is_active === 1 || skill.is_active === '1') ? (
                        <>
                          <FaToggleOn className="h-4 w-4 mr-1" />
                          Active
                        </>
                      ) : (
                        <>
                          <FaToggleOff className="h-4 w-4 mr-1" />
                          Inactive
                        </>
                      )}
                    </span>
                  </div>
                </div>
                <div>
                  <h4 className="text-sm font-medium text-gray-700">Job Listings</h4>
                  <div className="mt-1 flex items-center">
                    <FaBriefcase className="h-4 w-4 mr-2 text-gray-400" />
                    <span className="text-sm text-gray-900">{skill.jobs_count || 0}</span>
                  </div>
                </div>
                <div>
                  <h4 className="text-sm font-medium text-gray-700">Candidates</h4>
                  <div className="mt-1 flex items-center">
                    <FaUserTie className="h-4 w-4 mr-2 text-gray-400" />
                    <span className="text-sm text-gray-900">{skill.candidates_count || 0}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Dates */}
            <div className="bg-gray-50 rounded-lg p-6">
              <h3 className="text-lg font-medium text-gray-900 mb-4 flex items-center">
                <FaCalendarAlt className="h-5 w-5 mr-2 text-gray-600" />
                Dates
              </h3>
              <div className="space-y-4">
                <div>
                  <h4 className="text-sm font-medium text-gray-700">Created</h4>
                  <p className="text-sm text-gray-900 mt-1">{safeDateFormat(skill.created_at)}</p>
                </div>
                <div>
                  <h4 className="text-sm font-medium text-gray-700">Last Updated</h4>
                  <p className="text-sm text-gray-900 mt-1">{safeDateFormat(skill.updated_at)}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}