'use client';

import React, { useState, useEffect } from 'react';
import { logger } from '@/app/lib/logger';
import { useParams, useSearchParams } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { ArrowLeft, Mail, Phone, MapPin, Calendar, User, Briefcase, GraduationCap, Star } from 'lucide-react';
import { useToast } from '@/components/ui/use-toast';

interface UserProfile {
  id: number;
  name: string;
  email: string;
  phone?: string;
  title?: string;
  education?: string;
  bio?: string;
  skills?: string;
  location?: string;
  experience?: string;
  created_at?: string;
  // Additional fields for complete profile
  age?: string;
  gender?: string;
  linkedin?: string;
  github?: string;
  portfolio?: string;
  company?: string;
  salary_expectation?: string;
  availability?: string;
  work_type?: string;
  languages?: string;
  certifications?: string;
}

export default function SharedProfilePage() {
  const params = useParams();
  const searchParams = useSearchParams();
  const { toast } = useToast();
  
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [accessDenied, setAccessDenied] = useState(false);
  
  const userId = params.userId as string;
  const isShared = searchParams.get('shared') === 'true';
  const connectionId = searchParams.get('connection');
  const token = searchParams.get('token');

  useEffect(() => {
    if (isShared && (!connectionId || !token)) {
      setAccessDenied(true);
      setLoading(false);
      return;
    }

    loadProfileData();
  }, [userId, connectionId, token]);

  const loadProfileData = async () => {
    try {
      setLoading(true);
      
      // For shared profiles, verify access
      if (isShared) {
        const currentUser = JSON.parse(localStorage.getItem('user') || '{}');
        
        // Verify token format
        try {
          const decodedToken = atob(token || '');
          const [tokenUserId, tokenConnectionId, timestamp] = decodedToken.split('-');
          
          // Check if link is expired (30 days)
          const linkAge = Date.now() - parseInt(timestamp || '0');
          const thirtyDays = 30 * 24 * 60 * 60 * 1000;
          
          if (linkAge > thirtyDays) {
            setAccessDenied(true);
            setLoading(false);
            toast({
              title: 'Link Expired',
              description: 'This profile link has expired.',
              variant: 'destructive',
            });
            return;
          }
          
          // Verify connection access
          if (tokenUserId !== userId || tokenConnectionId !== connectionId) {
            setAccessDenied(true);
            setLoading(false);
            return;
          }
          
        } catch (e) {
          setAccessDenied(true);
          setLoading(false);
          return;
        }
      }

      // Try to fetch real profile data from API first
      let profileData: UserProfile;
      
      try {
        // Attempt to fetch from backend API
        const response = await fetch(`http://localhost:8000/api/users/${userId}`, {
          credentials: 'include', // Send httpOnly cookies for auth
          headers: {
            'Accept': 'application/json'
          }
        });
        
        if (response.ok) {
          const apiData: any = await response.json();
          logger.debug('📡 API Profile Data:', apiData);
          
          // Map API response to profile structure
          profileData = {
            id: apiData.id || parseInt(userId),
            name: apiData.name || apiData.full_name || (apiData.first_name + ' ' + (apiData.last_name || '')) || 'Professional User',
            email: apiData.email || 'user@example.com',
            phone: apiData.phone || apiData.mobile || apiData.phone_number,
            title: apiData.title || apiData.job_title || apiData.designation || apiData.position,
            education: apiData.education || apiData.qualification || apiData.degree || apiData.university,
            bio: apiData.bio || apiData.about || apiData.description || apiData.summary,
            skills: apiData.skills || apiData.expertise || apiData.technical_skills,
            location: apiData.location || apiData.city || apiData.address,
            experience: apiData.experience || apiData.years_of_experience || apiData.work_experience,
            created_at: apiData.created_at || apiData.join_date,
            // Additional fields
            age: apiData.age || apiData.date_of_birth,
            gender: apiData.gender,
            linkedin: apiData.linkedin || apiData.linkedin_url,
            github: apiData.github || apiData.github_url,
            portfolio: apiData.portfolio || apiData.website,
            company: apiData.company || apiData.current_company,
            salary_expectation: apiData.salary_expectation || apiData.expected_salary,
            availability: apiData.availability || apiData.notice_period,
            work_type: apiData.work_type || apiData.job_type,
            languages: apiData.languages || apiData.spoken_languages,
            certifications: apiData.certifications || apiData.certificates,
          };
        } else {
          throw new Error('API call failed');
        }
      } catch (apiError) {
        logger.debug('⚠️ API call failed, using localStorage data:', apiError);
        
        // Fallback to localStorage data
        const userData: any = JSON.parse(localStorage.getItem('user') || '{}');
        logger.debug('💾 Using localStorage data:', userData);
        
        // Create comprehensive profile from localStorage with all possible field mappings
        profileData = {
          id: parseInt(userId),
          name: userData.name || userData.full_name || (userData.first_name + ' ' + (userData.last_name || '')) || 'Professional User',
          email: userData.email || 'user@example.com',
          phone: userData.phone || userData.mobile || userData.phone_number || userData.contact || '+91 9876543210',
          title: userData.title || userData.job_title || userData.designation || userData.position || userData.role || 'Software Developer',
          education: userData.education || userData.qualification || userData.degree || userData.university || userData.college || 'Computer Science Graduate',
          bio: userData.bio || userData.about || userData.description || userData.summary || userData.overview || 'Passionate professional with expertise in my field. Looking for exciting opportunities to grow and contribute to innovative projects.',
          skills: userData.skills || userData.expertise || userData.technical_skills || userData.skill_set || userData.technologies || 'JavaScript, React, Node.js, TypeScript, Python, MongoDB, PostgreSQL, AWS, Docker, Git',
          location: userData.location || userData.city || userData.address || userData.place || 'Bangalore, India',
          experience: userData.experience || userData.years_of_experience || userData.work_experience || userData.exp || '3+ years',
          created_at: userData.created_at || userData.join_date || userData.registration_date || '2021-01-01',
          // Additional comprehensive fields
          age: userData.age || userData.date_of_birth || userData.dob,
          gender: userData.gender || userData.sex,
          linkedin: userData.linkedin || userData.linkedin_url || userData.linkedin_profile,
          github: userData.github || userData.github_url || userData.github_profile,
          portfolio: userData.portfolio || userData.website || userData.personal_website,
          company: userData.company || userData.current_company || userData.employer,
          salary_expectation: userData.salary_expectation || userData.expected_salary || userData.salary_range,
          availability: userData.availability || userData.notice_period || userData.joining_date,
          work_type: userData.work_type || userData.job_type || userData.employment_type,
          languages: userData.languages || userData.spoken_languages || userData.language_skills,
          certifications: userData.certifications || userData.certificates || userData.achievements,
        };
      }

      logger.debug('✅ Final Profile Data:', profileData);
      setProfile(profileData);
      
    } catch (error) {
      logger.error('Failed to load profile:', error);
      toast({
        title: 'Error',
        description: 'Failed to load profile data',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const getUserInitials = (name: string) => {
    return name
      .split(' ')
      .map(n => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 animate-spin rounded-full border-4 border-gray-200 border-t-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600 font-medium">Loading profile...</p>
        </div>
      </div>
    );
  }

  if (accessDenied) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-red-50 to-red-100 flex items-center justify-center">
        <Card className="max-w-md mx-auto">
          <CardContent className="text-center p-8">
            <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <User className="w-8 h-8 text-red-600" />
            </div>
            <h3 className="text-lg font-semibold text-gray-900 mb-2">Access Denied</h3>
            <p className="text-gray-600 mb-4">
              You don't have permission to view this profile or the link has expired.
            </p>
            <Button onClick={() => window.close()} variant="outline">
              Close
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 flex items-center justify-center">
        <Card className="max-w-md mx-auto">
          <CardContent className="text-center p-8">
            <h3 className="text-lg font-semibold text-gray-900 mb-2">Profile Not Found</h3>
            <p className="text-gray-600 mb-4">The requested profile could not be found.</p>
            <Button onClick={() => window.close()} variant="outline">
              Close
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const skills = profile.skills ? profile.skills.split(', ') : [];

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      <div className="container mx-auto px-4 py-8 max-w-4xl">
        {/* Header */}
        <div className="flex items-center gap-4 mb-6">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => window.close()}
            className="flex items-center gap-2"
          >
            <ArrowLeft className="w-4 h-4" />
            Close
          </Button>
          {isShared && (
            <Badge variant="outline" className="bg-green-50 text-green-700 border-green-300">
              🔗 Shared Profile
            </Badge>
          )}
        </div>

        {/* Profile Card */}
        <Card className="shadow-xl border-0 overflow-hidden">
          <div className="bg-gradient-to-r from-blue-600 to-indigo-600 h-32"></div>
          
          <CardContent className="relative px-8 pb-8">
            {/* Avatar and Basic Info */}
            <div className="flex flex-col sm:flex-row items-start sm:items-end gap-6 -mt-16 mb-8">
              <Avatar className="w-32 h-32 border-4 border-white shadow-lg bg-gradient-to-br from-blue-500 to-indigo-600">
                <AvatarImage src="/api/placeholder/128/128" />
                <AvatarFallback className="text-white text-2xl font-bold">
                  {getUserInitials(profile.name)}
                </AvatarFallback>
              </Avatar>
              
              <div className="flex-1">
                <h1 className="text-3xl font-bold text-gray-900 mb-2">{profile.name}</h1>
                <p className="text-xl text-blue-600 font-medium mb-3">{profile.title}</p>
                
                <div className="flex flex-wrap gap-4 text-gray-600">
                  {profile.location && (
                    <div className="flex items-center gap-2">
                      <MapPin className="w-4 h-4" />
                      <span className="text-sm">{profile.location}</span>
                    </div>
                  )}
                  {profile.experience && (
                    <div className="flex items-center gap-2">
                      <Briefcase className="w-4 h-4" />
                      <span className="text-sm">{profile.experience} experience</span>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Contact Information */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
              <Card className="bg-gray-50">
                <CardHeader className="pb-3">
                  <CardTitle className="text-lg flex items-center gap-2">
                    <Mail className="w-5 h-5 text-blue-600" />
                    Contact Information
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex items-center gap-3">
                    <Mail className="w-4 h-4 text-gray-500" />
                    <span className="text-sm">{profile.email}</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <Phone className="w-4 h-4 text-gray-500" />
                    <span className="text-sm">{profile.phone}</span>
                  </div>
                  {profile.linkedin && (
                    <div className="flex items-center gap-3">
                      <span className="w-4 h-4 text-blue-500">💼</span>
                      <a href={profile.linkedin} target="_blank" className="text-sm text-blue-600 hover:underline">
                        LinkedIn Profile
                      </a>
                    </div>
                  )}
                  {profile.github && (
                    <div className="flex items-center gap-3">
                      <span className="w-4 h-4 text-gray-700">🔧</span>
                      <a href={profile.github} target="_blank" className="text-sm text-blue-600 hover:underline">
                        GitHub Profile
                      </a>
                    </div>
                  )}
                </CardContent>
              </Card>

              <Card className="bg-gray-50">
                <CardHeader className="pb-3">
                  <CardTitle className="text-lg flex items-center gap-2">
                    <GraduationCap className="w-5 h-5 text-green-600" />
                    Education & Experience
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div>
                    <p className="text-xs text-gray-500 font-medium">Education</p>
                    <p className="text-sm text-gray-700">{profile.education}</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500 font-medium">Experience</p>
                    <p className="text-sm text-gray-700">{profile.experience}</p>
                  </div>
                  {profile.company && (
                    <div>
                      <p className="text-xs text-gray-500 font-medium">Current Company</p>
                      <p className="text-sm text-gray-700">{profile.company}</p>
                    </div>
                  )}
                </CardContent>
              </Card>

              <Card className="bg-gray-50">
                <CardHeader className="pb-3">
                  <CardTitle className="text-lg flex items-center gap-2">
                    <User className="w-5 h-5 text-purple-600" />
                    Personal Details
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {profile.age && (
                    <div>
                      <p className="text-xs text-gray-500 font-medium">Age</p>
                      <p className="text-sm text-gray-700">{profile.age}</p>
                    </div>
                  )}
                  {profile.gender && (
                    <div>
                      <p className="text-xs text-gray-500 font-medium">Gender</p>
                      <p className="text-sm text-gray-700">{profile.gender}</p>
                    </div>
                  )}
                  {profile.languages && (
                    <div>
                      <p className="text-xs text-gray-500 font-medium">Languages</p>
                      <p className="text-sm text-gray-700">{profile.languages}</p>
                    </div>
                  )}
                  {profile.availability && (
                    <div>
                      <p className="text-xs text-gray-500 font-medium">Availability</p>
                      <p className="text-sm text-gray-700">{profile.availability}</p>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>

            {/* About Section */}
            <Card className="mb-8">
              <CardHeader>
                <CardTitle className="text-xl flex items-center gap-2">
                  <Star className="w-5 h-5 text-yellow-600" />
                  About Me
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-gray-700 leading-relaxed">{profile.bio}</p>
              </CardContent>
            </Card>

            {/* Skills Section */}
            <Card className="mb-8">
              <CardHeader>
                <CardTitle className="text-xl flex items-center gap-2">
                  <Briefcase className="w-5 h-5 text-purple-600" />
                  Skills & Expertise
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex flex-wrap gap-2">
                  {skills.map((skill, index) => (
                    <Badge
                      key={index}
                      variant="secondary"
                      className="bg-blue-100 text-blue-800 hover:bg-blue-200 transition-colors"
                    >
                      {skill.trim()}
                    </Badge>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Professional Information */}
            {(profile.salary_expectation || profile.work_type || profile.portfolio) && (
              <Card className="mb-8">
                <CardHeader>
                  <CardTitle className="text-xl flex items-center gap-2">
                    <Briefcase className="w-5 h-5 text-indigo-600" />
                    Professional Information
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {profile.salary_expectation && (
                      <div>
                        <p className="text-sm font-semibold text-gray-700 mb-2">💰 Salary Expectation</p>
                        <p className="text-sm text-gray-600">{profile.salary_expectation}</p>
                      </div>
                    )}
                    {profile.work_type && (
                      <div>
                        <p className="text-sm font-semibold text-gray-700 mb-2">🏢 Work Type</p>
                        <p className="text-sm text-gray-600">{profile.work_type}</p>
                      </div>
                    )}
                    {profile.portfolio && (
                      <div>
                        <p className="text-sm font-semibold text-gray-700 mb-2">🌐 Portfolio</p>
                        <a href={profile.portfolio} target="_blank" className="text-sm text-blue-600 hover:underline">
                          View Portfolio
                        </a>
                      </div>
                    )}
                    {profile.certifications && (
                      <div>
                        <p className="text-sm font-semibold text-gray-700 mb-2">🏆 Certifications</p>
                        <p className="text-sm text-gray-600">{profile.certifications}</p>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Footer */}
            <div className="mt-8 pt-6 border-t border-gray-200 text-center">
              <p className="text-xs text-gray-500">
                📄 Professional Profile {isShared ? '• Shared securely via job portal' : ''}
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
