"use client";

import React, { useState, useEffect } from 'react';
import { logger } from '@/app/lib/logger';
import { useRouter } from 'next/navigation';
import {
  FiSearch,
  FiPlus,
  FiEdit2,
  FiTrash2,
  FiToggleLeft,
  FiToggleRight,
  FiRefreshCw,
  FiUsers,
  FiBriefcase,
  FiActivity,
  FiTrendingUp
} from 'react-icons/fi';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from '@/components/ui/table';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { useToast } from '../../components/Toast';
import { useAdminAuth } from '@/contexts/AdminAuthContext';
import {
  adminSkillService,
  type Skill,
  type SkillAnalytics,
  type CreateSkillData,
  type UpdateSkillData
} from '@/services/admin';

const AdminSkillsPage = () => {
  const router = useRouter();
  const { token, isAuthenticated, isLoading } = useAdminAuth();
  const [skills, setSkills] = useState<Skill[]>([]);
  const [analytics, setAnalytics] = useState<SkillAnalytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');
  const [sortBy, setSortBy] = useState('name');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalSkills, setTotalSkills] = useState(0);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [editingSkill, setEditingSkill] = useState<Skill | null>(null);
  const [newSkill, setNewSkill] = useState<CreateSkillData>({ name: '', status: true });
  
  const { addToast } = useToast();

  // Redirect to login if not authenticated
  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.push('/admin-auth/login');
    }
  }, [isLoading, isAuthenticated, router]);

  // Fetch skills data
  const fetchSkills = async () => {
    if (!token) {
      logger.debug('No token available for fetchSkills');
      return;
    }
    
    try {
      setLoading(true);
      logger.debug('Fetching skills with token:', !!token);
      
      const params = {
        page: currentPage,
        per_page: 20,
        sort_by: sortBy,
        sort_order: sortOrder,
        ...(searchTerm && { search: searchTerm }),
        ...(statusFilter !== 'all' && { status: statusFilter })
      };
      const response = await adminSkillService.getSkills(params);
      
      const skillsArray = Array.isArray(response.data)
      ? response.data
      : Array.isArray((response as any).data?.skills)
        ? (response as any).data.skills
        : [];
      logger.debug("Raw skills response:", response.data);

    setSkills(skillsArray);

    const totalPages = (response as any).pagination?.last_page || 1;
    setTotalPages(totalPages);
    const total = (response as any).pagination?.total || skillsArray.length;
    setTotalSkills(total);
    } catch (error) {
      logger.error('Error fetching skills:', error);
      addToast({
        type: 'error',
        title: 'Error',
        message: 'Failed to fetch skills data'
      });
    } finally {
      setLoading(false);
    }
  };

  // Fetch analytics data
  const fetchAnalytics = async () => {
    if (!token) return;
    
    try {
      const response = await adminSkillService.getSkillAnalytics();
      setAnalytics(response);
    } catch (error) {
      logger.error('Error fetching analytics:', error);
      addToast({
        type: 'error',
        title: 'Error',
        message: 'Failed to fetch analytics data'
      });
    }
  };

  // Create new skill
  const handleCreateSkill = async () => {
    try {
      await adminSkillService.createSkill(newSkill);
      addToast({
        type: 'success',
        title: 'Success',
        message: 'Skill created successfully'
      });
      setIsCreateModalOpen(false);
      setNewSkill({ name: '', status: true });
      fetchSkills();
    } catch (error) {
      logger.error('Error creating skill:', error);
      addToast({
        type: 'error',
        title: 'Error',
        message: error instanceof Error ? error.message : 'Failed to create skill'
      });
    }
  };

  useEffect(() => {
    if (token) {
      fetchSkills();
      fetchAnalytics();
    }
  }, [token, currentPage, sortBy, sortOrder, searchTerm, statusFilter]);

  // Show loading while checking authentication
  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-teal-600"></div>
      </div>
    );
  }

  // Don't render anything while redirecting
  if (!isAuthenticated) {
    return null;
  }

  return (
    <div className="container mx-auto p-6 space-y-6">
      {/* Page Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Skills Management</h1>
          <p className="text-gray-600 mt-1">Manage skills, trending scores, and analytics</p>
          <div className="mt-2">
            <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
              isAuthenticated 
                ? 'bg-green-100 text-green-800' 
                : 'bg-red-100 text-red-800'
            }`}>
              {isAuthenticated ? '✓ Admin Authenticated' : '✗ Not Authenticated'}
            </span>
          </div>
        </div>
        <div className="flex space-x-2">
          <Button
            onClick={() => {
              fetchSkills();
              fetchAnalytics();
            }}
            variant="outline"
            className="flex items-center space-x-2"
            disabled={!isAuthenticated}
          >
            <FiRefreshCw className="w-4 h-4" />
            <span>Refresh Data</span>
          </Button>
          <Button
            onClick={async () => {
              try {
                logger.debug('Testing API call with token:', !!token);
                const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';
                const response = await fetch(`${API_URL}/skills`, {
                  headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json',
                    'Accept': 'application/json'
                  }
                });
                logger.debug('API Test Response Status:', response.status);
                const data = await response.json();
                logger.debug('API Test Response Data:', data);
                addToast({
                  type: response.ok ? 'success' : 'error',
                  title: 'API Test',
                  message: `Status: ${response.status}`
                });
              } catch (error) {
                logger.error('API Test Error:', error);
                addToast({
                  type: 'error',
                  title: 'API Test Failed',
                  message: (error as any)?.message || 'Unknown error'
                });
              }
            }}
            variant="outline"
            className="flex items-center space-x-2"
          >
            <span>Test API</span>
          </Button>
          <Dialog open={isCreateModalOpen} onOpenChange={setIsCreateModalOpen}>
            <DialogTrigger asChild>
              <Button className="flex items-center space-x-2">
                <FiPlus className="w-4 h-4" />
                <span>Add Skill</span>
              </Button>
            </DialogTrigger>
            <DialogContent className="bg-white border-2 border-gray-300 shadow-2xl rounded-lg max-w-md z-[100]" 
                          style={{ backgroundColor: '#ffffff' }}>
              <DialogHeader className="pb-4">
                <DialogTitle className="text-xl font-bold text-gray-900">Create New Skill</DialogTitle>
              </DialogHeader>
              <div className="space-y-6 py-2">
                <div className="space-y-2">
                  <Label htmlFor="name" className="text-sm font-medium text-gray-700">Skill Name</Label>
                  <Input
                    id="name"
                    value={newSkill.name}
                    onChange={(e) => setNewSkill({ ...newSkill, name: e.target.value })}
                    placeholder="Enter skill name"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent"
                  />
                </div>
                <div className="flex items-center space-x-3 p-3 bg-gray-50 rounded-md">
                  <div className="flex items-center space-x-3">
                    <button
                      type="button"
                      onClick={() => setNewSkill({ ...newSkill, status: !newSkill.status })}
                      className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-teal-500 focus:ring-offset-2 ${
                        newSkill.status ? 'bg-teal-600' : 'bg-gray-300'
                      }`}
                    >
                      <span
                        className={`inline-block h-4 w-4 transform rounded-full bg-white shadow-lg transition-transform ${
                          newSkill.status ? 'translate-x-6' : 'translate-x-1'
                        }`}
                      />
                    </button>
                    <Label className="text-sm font-medium text-gray-700">
                      Status: <span className={`font-semibold ${newSkill.status ? 'text-teal-600' : 'text-gray-500'}`}>
                        {newSkill.status ? 'Active' : 'Inactive'}
                      </span>
                    </Label>
                  </div>
                </div>

                <div className="flex space-x-3 pt-4 border-t border-gray-200">
                  <Button 
                    onClick={handleCreateSkill} 
                    disabled={!newSkill.name}
                    className="flex-1 bg-teal-600 hover:bg-teal-700 text-white font-medium py-2 px-4 rounded-md disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Create Skill
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => setIsCreateModalOpen(false)}
                    className="flex-1 bg-white border border-gray-300 text-gray-700 hover:bg-gray-50 font-medium py-2 px-4 rounded-md"
                  >
                    Cancel
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* Analytics Dashboard */}
      {analytics && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Skills</CardTitle>
              <FiActivity className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{analytics.data.overview.total_skills}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Active Skills</CardTitle>
              <FiTrendingUp className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-green-600">{analytics.data.overview.active_skills}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Inactive Skills</CardTitle>
              <FiUsers className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-red-600">{analytics.data.overview.inactive_skills}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Top Trending</CardTitle>
              <FiBriefcase className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {analytics.data.top_trending[0]?.job_count || 0}
              </div>
              <p className="text-xs text-muted-foreground">
                {analytics.data.top_trending[0]?.name || 'No data'} ({analytics.data.top_trending[0]?.job_count || 0} jobs)
              </p>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Skills Table */}
      <Card>
        <CardHeader>
          <CardTitle>Skills ({skills.length})</CardTitle>
        </CardHeader>
        
        {/* Search and Filter Controls */}
        <div className="px-6 pb-4 border-b">
          <div className="flex flex-col sm:flex-row gap-4 items-center">
            {/* Search Bar */}
            <div className="flex-1 relative">
              <FiSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
              <Input
                placeholder="Search skills by name..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
            
            {/* Status Filter */}
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as 'all' | 'active' | 'inactive')}
              className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="all">All Status</option>
              <option value="active">Active Only</option>
              <option value="inactive">Inactive Only</option>
            </select>
            
            {/* Sort Options */}
            <select
              value={`${sortBy}_${sortOrder}`}
              onChange={(e) => {
                const [field, order] = e.target.value.split('_');
                if (field && order) {
                  setSortBy(field);
                  setSortOrder(order as 'asc' | 'desc');
                }
              }}
              className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="name_asc">Name A-Z</option>
              <option value="name_desc">Name Z-A</option>
              <option value="job_listings_count_desc">Most Jobs</option>
              <option value="job_listings_count_asc">Least Jobs</option>
              <option value="candidates_count_desc">Most Candidates</option>
              <option value="created_at_desc">Newest First</option>
              <option value="created_at_asc">Oldest First</option>
            </select>
            
            {/* Search Button */}
            <Button
              onClick={() => {
                setCurrentPage(1);
                fetchSkills();
              }}
              className="flex items-center space-x-2"
            >
              <FiSearch className="w-4 h-4" />
              <span>Search</span>
            </Button>
          </div>
        </div>
        
        <CardContent>
          {loading ? (
            <div className="flex justify-center items-center h-32">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Job Listings</TableHead>
                  <TableHead>Candidates</TableHead>
                  <TableHead>Last Updated</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {skills.map((skill) => (
                  <TableRow key={skill.id}>
                    <TableCell className="font-medium">{skill.name}</TableCell>
                    <TableCell>
                      <Badge variant={skill.status ? 'success' : 'secondary'}>
                        {skill.status ? 'Active' : 'Inactive'}
                      </Badge>
                    </TableCell>

                    <TableCell>
                      <span className={`${skill.job_listings_count > 0 ? 'font-semibold text-orange-600' : 'text-gray-500'}`}>
                        {skill.job_listings_count || 0}
                      </span>
                    </TableCell>
                    <TableCell>
                      <span className={`${skill.candidates_count > 0 ? 'font-semibold text-orange-600' : 'text-gray-500'}`}>
                        {skill.candidates_count || 0}
                      </span>
                    </TableCell>
                    <TableCell>
                      {skill.updated_at
                        ? new Date(skill.updated_at).toLocaleDateString()
                        : 'Never'
                      }
                    </TableCell>
                    <TableCell>
                      <div className="flex space-x-2">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={async () => {
                            try {
                              await adminSkillService.toggleSkillStatus(skill.id);
                              addToast({
                                type: 'success',
                                title: 'Success',
                                message: 'Skill status updated successfully'
                              });
                              fetchSkills();
                            } catch (error) {
                              logger.error('Error toggling skill status:', error);
                              addToast({
                                type: 'error',
                                title: 'Error',
                                message: 'Failed to update skill status'
                              });
                            }
                          }}
                        >
                          {skill.status ? <FiToggleRight /> : <FiToggleLeft />}
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            logger.debug('Edit button clicked for skill:', skill.name, 'Data:', skill);
                            setEditingSkill(skill);
                          }}
                        >
                          <FiEdit2 className="w-4 h-4" />
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={async () => {
                            logger.debug('Delete button clicked for skill:', skill.name, 'ID:', skill.id);
                            const hasJobs = skill.job_listings_count > 0;
                            const hasCandidates = skill.candidates_count > 0;
                            
                            let confirmMessage = `Are you sure you want to delete "${skill.name}"?`;
                            if (hasJobs || hasCandidates) {
                              confirmMessage += `\n\nWarning: This skill is currently used by:`;
                              if (hasJobs) confirmMessage += `\n- ${skill.job_listings_count} job listing(s)`;
                              if (hasCandidates) confirmMessage += `\n- ${skill.candidates_count} candidate(s)`;
                              confirmMessage += `\n\nThe deletion may fail if the skill is still in use.`;
                            }
                            
                            if (!confirm(confirmMessage)) {
                              logger.debug('Delete cancelled by user');
                              return;
                            }
                            try {
                              logger.debug('Delete - Token available:', !!token);
                              logger.debug('Calling deleteSkill API for ID:', skill.id);
                              await adminSkillService.deleteSkill(skill.id);
                              logger.debug('Delete successful, showing toast');
                              addToast({
                                type: 'success',
                                title: 'Success',
                                message: 'Skill deleted successfully'
                              });
                              logger.debug('Refreshing skills list');
                              fetchSkills();
                            } catch (error) {
                              logger.error('Error deleting skill:', error);
                              const axiosError = error as any;
                              logger.error('Error details:', axiosError.response?.data || axiosError.message);
                              logger.error('Status code:', axiosError.response?.status);
                              
                              // Handle specific case where skill is in use
                              if (axiosError.response?.status === 400 && axiosError.response?.data?.message?.includes('in use')) {
                                addToast({
                                  type: 'warning',
                                  title: 'Cannot Delete Skill',
                                  message: `Cannot delete "${skill.name}" because it's currently being used by candidates or job listings. Remove it from all jobs and candidates first.`
                                });
                              } else {
                                addToast({
                                  type: 'error',
                                  title: 'Error',
                                  message: `Failed to delete skill: ${axiosError.response?.data?.message || axiosError.message || 'Unknown error'}`
                                });
                              }
                            }
                          }}
                          className={`${
                            skill.job_listings_count > 0 || skill.candidates_count > 0
                              ? 'text-orange-500 hover:text-orange-700'
                              : 'text-red-600 hover:text-red-700'
                          }`}
                          title={
                            skill.job_listings_count > 0 || skill.candidates_count > 0
                              ? 'Warning: This skill is in use and may not be deletable'
                              : 'Delete this skill'
                          }
                        >
                          <FiTrash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="bg-white px-4 py-3 rounded-lg shadow-sm border mt-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center">
              <p className="text-sm text-gray-700">
                Showing <span className="font-medium">{((currentPage - 1) * 20) + 1}</span> to{' '}
                <span className="font-medium">{Math.min(currentPage * 20, totalSkills)}</span> of{' '}
                <span className="font-medium">{totalSkills}</span> results
              </p>
            </div>
            <div className="flex items-center space-x-2">
              <button
                onClick={() => setCurrentPage(1)}
                disabled={currentPage === 1}
                className="px-3 py-2 text-sm font-medium text-gray-500 bg-white border border-gray-300 rounded-md hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                First
              </button>
              <button
                onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                disabled={currentPage === 1}
                className="px-3 py-2 border border-gray-300 rounded-md text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Previous
              </button>
              
              {/* Page numbers */}
              <div className="flex space-x-1">
                {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                  let pageNumber;
                  if (totalPages <= 5) {
                    pageNumber = i + 1;
                  } else if (currentPage <= 3) {
                    pageNumber = i + 1;
                  } else if (currentPage >= totalPages - 2) {
                    pageNumber = totalPages - 4 + i;
                  } else {
                    pageNumber = currentPage - 2 + i;
                  }
                  
                  return (
                    <button
                      key={pageNumber}
                      onClick={() => setCurrentPage(pageNumber)}
                      className={`px-3 py-2 text-sm font-medium rounded-md ${
                        currentPage === pageNumber
                          ? 'bg-teal-600 text-white'
                          : 'text-gray-700 bg-white border border-gray-300 hover:bg-gray-50'
                      }`}
                    >
                      {pageNumber}
                    </button>
                  );
                })}
              </div>
              
              <button
                onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                disabled={currentPage === totalPages}
                className="px-3 py-2 border border-gray-300 rounded-md text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Next
              </button>
              <button
                onClick={() => setCurrentPage(totalPages)}
                disabled={currentPage === totalPages}
                className="px-3 py-2 text-sm font-medium text-gray-500 bg-white border border-gray-300 rounded-md hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Last
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Skill Modal */}
      {editingSkill && (
        <Dialog open={!!editingSkill} onOpenChange={() => setEditingSkill(null)}>
          <DialogContent className="bg-white border-2 border-gray-300 shadow-2xl rounded-lg max-w-md z-[100]" 
                         style={{ backgroundColor: '#ffffff' }}>
            <DialogHeader className="pb-4">
              <DialogTitle className="text-xl font-bold text-gray-900">Edit Skill</DialogTitle>
            </DialogHeader>
            <div className="space-y-6 py-2">
              <div className="space-y-2">
                <Label htmlFor="edit-name" className="text-sm font-medium text-gray-700">Skill Name</Label>
                <Input
                  id="edit-name"
                  defaultValue={editingSkill.name}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent"
                  onChange={(e) => {
                    setEditingSkill({ ...editingSkill, name: e.target.value });
                  }}
                />
              </div>

              <div className="flex items-center space-x-3 p-3 bg-gray-50 rounded-md">
                <div className="flex items-center space-x-3">
                  <button
                    type="button"
                    onClick={() => setEditingSkill({ ...editingSkill, status: !editingSkill.status })}
                    className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-teal-500 focus:ring-offset-2 ${
                      editingSkill.status ? 'bg-teal-600' : 'bg-gray-300'
                    }`}
                  >
                    <span
                      className={`inline-block h-4 w-4 transform rounded-full bg-white shadow-lg transition-transform ${
                        editingSkill.status ? 'translate-x-6' : 'translate-x-1'
                      }`}
                    />
                  </button>
                  <Label className="text-sm font-medium text-gray-700">
                    Status: <span className={`font-semibold ${editingSkill.status ? 'text-teal-600' : 'text-gray-500'}`}>
                      {editingSkill.status ? 'Active' : 'Inactive'}
                    </span>
                  </Label>
                </div>
              </div>

              <div className="flex space-x-3 pt-4 border-t border-gray-200">
                <Button 
                  onClick={async () => {
                    try {
                      await adminSkillService.updateSkill(editingSkill.id, {
                        name: editingSkill.name,
                        status: editingSkill.status
                      });
                      addToast({
                        type: 'success',
                        title: 'Success',
                        message: 'Skill updated successfully'
                      });
                      fetchSkills();
                      setEditingSkill(null);
                    } catch (error) {
                      logger.error('Error updating skill:', error);
                      const axiosError = error as any;
                      logger.error('Update error details:', axiosError.response?.data || axiosError.message);
                      logger.error('Update status code:', axiosError.response?.status);
                      addToast({
                        type: 'error',
                        title: 'Error',
                        message: `Failed to update skill: ${axiosError.response?.data?.message || axiosError.message || 'Unknown error'}`
                      });
                    }
                  }}
                  className="bg-teal-600 hover:bg-teal-700 text-white font-medium py-2 px-6 rounded-md flex-1"
                >
                  Save Changes
                </Button>
                <Button 
                  onClick={() => setEditingSkill(null)}
                  variant="outline"
                  className="font-medium py-2 px-6 rounded-md"
                >
                  Cancel
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
};

export default AdminSkillsPage;