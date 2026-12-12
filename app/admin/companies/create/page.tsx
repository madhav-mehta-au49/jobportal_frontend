'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { logger } from '@/app/lib/logger';
import { useRouter } from 'next/navigation';
import axios from 'axios';
import { v4 as uuidv4 } from 'uuid';
import toast, { Toaster } from 'react-hot-toast';
import { useAdminAuth } from '@/contexts/AdminAuthContext';
import {
  FaBuilding,
  FaUpload,
  FaTimes,
  FaPlus,
  FaMapMarkerAlt,
  FaGlobe,
  FaUser,
  FaTrash,
  FaArrowLeft,
  FaSave,
  FaSpinner
} from 'react-icons/fa';

interface User {
  id: number;
  name: string;
  email: string;
  role: string;
}

export default function CreateCompanyPage() {
  const router = useRouter();
  const { token } = useAdminAuth();
  
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [logoPreview, setLogoPreview] = useState<string | null>(null);
  const logoInputRef = useRef<HTMLInputElement>(null);

  // Store actual files for upload
  const [logoFile, setLogoFile] = useState<File | null>(null);

  // User selection for admin
  const [availableUsers, setAvailableUsers] = useState<User[]>([]);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [loadingUsers, setLoadingUsers] = useState(false);

  const [specialties, setSpecialties] = useState<string[]>([]);
  const [newSpecialty, setNewSpecialty] = useState('');
  const [locations, setLocations] = useState<{ id: string, city: string, country: string, isPrimary: boolean }[]>([]);
  const [socialLinks, setSocialLinks] = useState({
    linkedin: '',
    twitter: '',
    facebook: '',
    instagram: ''
  });

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    industry: '',
    description: '',
    website: '',
    headquarters: '',
    founded: '',
    employees: '', // integer as string
    size: '', // dropdown value (e.g., '1-10')
  });

  // Form validation errors
  const [validationErrors, setValidationErrors] = useState<Record<string, string>>({});
  const [specialtyMessage, setSpecialtyMessage] = useState('');

  // Validation functions
  const validateCompanyName = (name: string): string => {
    if (!name.trim()) return 'Company name is required';
    if (name.trim().length < 2) return 'Company name must be at least 2 characters';
    if (name.trim().length > 100) return 'Company name must be less than 100 characters';
    if (!/^[a-zA-Z0-9\s&.,'-]+$/.test(name.trim())) return 'Company name contains invalid characters';
    return '';
  };

  const validatePhone = (phone: string): string => {
    if (!phone.trim()) return 'Phone number is required';
    // Remove all non-digit characters
    const cleanPhone = phone.replace(/\D/g, '');
    if (cleanPhone.length !== 10) return 'Phone number must be exactly 10 digits';
    return '';
  };

  const validateEmail = (email: string): string => {
    if (!email.trim()) return 'Email is required';
    if (email.trim().length < 5) return 'Email must be at least 5 characters';
    if (email.trim().length > 254) return 'Email must be less than 254 characters';

    // Enhanced email regex that covers most valid email formats
    const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
    if (!emailRegex.test(email.trim())) {
      return 'Please enter a valid email address';
    }

    // Check for consecutive dots
    if (email.includes('..')) {
      return 'Email cannot contain consecutive dots';
    }

    // Check for valid domain
    const domain = email.split('@')[1];
    if (domain && domain.startsWith('.') || domain && domain.endsWith('.')) {
      return 'Email domain format is invalid';
    }

    return '';
  };

  const validateWebsite = (website: string): string => {
    if (!website.trim()) return 'Website is required';
    try {
      const url = new URL(website);
      if (!['http:', 'https:'].includes(url.protocol)) {
        return 'Website must start with http:// or https://';
      }
      if (url.hostname.length < 4) return 'Please enter a valid website URL';
      return '';
    } catch {
      return 'Please enter a valid website URL (e.g., https://example.com)';
    }
  };

  const validateDescription = (description: string): string => {
    if (!description.trim()) return 'Company description is required';
    if (description.trim().length < 10) return 'Description must be at least 10 characters';
    if (description.trim().length > 2000) return 'Description must be less than 2000 characters';
    return '';
  };

  const validateHeadquarters = (headquarters: string): string => {
    if (!headquarters.trim()) return 'Headquarters location is required';
    if (headquarters.trim().length < 3) return 'Headquarters must be at least 3 characters';
    if (!/^[a-zA-Z\s,.-]+$/.test(headquarters.trim())) return 'Headquarters contains invalid characters';
    return '';
  };

  const validateFoundedYear = (year: string): string => {
    if (!year.trim()) return 'Founded year is required';
    const yearNum = parseInt(year);
    const currentYear = new Date().getFullYear();
    if (isNaN(yearNum)) return 'Please enter a valid year';
    if (yearNum < 1800) return 'Founded year must be after 1800';
    if (yearNum > currentYear) return 'Founded year cannot be in the future';
    return '';
  };

  const validateSocialLink = (platform: string, url: string): string => {
    if (!url.trim()) return ''; // Optional field

    try {
      const parsedUrl = new URL(url);
      if (!['http:', 'https:'].includes(parsedUrl.protocol)) {
        return `${platform} URL must start with http:// or https://`;
      }

      // Platform-specific validation
      const hostname = parsedUrl.hostname.toLowerCase();
      switch (platform.toLowerCase()) {
        case 'linkedin':
          if (!hostname.includes('linkedin.com')) {
            return 'LinkedIn URL must be from linkedin.com domain';
          }
          break;
        case 'twitter':
          if (!hostname.includes('twitter.com') && !hostname.includes('x.com')) {
            return 'Twitter URL must be from twitter.com or x.com domain';
          }
          break;
        case 'facebook':
          if (!hostname.includes('facebook.com')) {
            return 'Facebook URL must be from facebook.com domain';
          }
          break;
        case 'instagram':
          if (!hostname.includes('instagram.com')) {
            return 'Instagram URL must be from instagram.com domain';
          }
          break;
      }
      return '';
    } catch {
      return `Please enter a valid ${platform} URL`;
    }
  };

  const validateLocation = (location: { city: string; country: string }): { city: string; country: string } => {
    const errors = { city: '', country: '' };

    if (!location.city.trim()) {
      errors.city = 'City is required';
    } else if (location.city.trim().length < 2) {
      errors.city = 'City must be at least 2 characters';
    } else if (!/^[a-zA-Z\s'-]+$/.test(location.city.trim())) {
      errors.city = 'City can only contain letters, spaces, hyphens, and apostrophes';
    }

    if (!location.country.trim()) {
      errors.country = 'Country is required';
    } else if (location.country.trim().length < 2) {
      errors.country = 'Country must be at least 2 characters';
    } else if (!/^[a-zA-Z\s'-]+$/.test(location.country.trim())) {
      errors.country = 'Country can only contain letters, spaces, hyphens, and apostrophes';
    }

    return errors;
  };

  const validateSpecialty = (specialty: string): string => {
    if (!specialty.trim()) return 'Specialty cannot be empty';
    if (specialty.trim().length < 2) return 'Specialty must be at least 2 characters';
    if (specialty.trim().length > 50) return 'Specialty must be less than 50 characters';
    if (!/^[a-zA-Z\s]+$/.test(specialty.trim())) return 'Specialty can only contain letters and spaces';
    return '';
  };

  // Load users without company profiles
  useEffect(() => {
    if (token) {
      fetchAvailableUsers();
    }
  }, [token]);

  const fetchAvailableUsers = async () => {
    if (!token) {
      logger.error('❌ No admin token available');
      toast.error('Authentication required. Please login again.');
      router.push('/admin-auth/login');
      return;
    }

    // Debug: Check localStorage token vs context token
    const localStorageToken = localStorage.getItem('admin_token');
    logger.debug('🔍 Debug tokens:');
    logger.debug('🔍 Context token:', token?.substring(0, 20) + '...');
    logger.debug('🔍 LocalStorage token:', localStorageToken?.substring(0, 20) + '...');
    logger.debug('🔍 Tokens match:', token === localStorageToken);

    try {
      setLoadingUsers(true);
      
      logger.debug('🔑 Using admin token for API requests');
      logger.debug('🔑 Token length:', token?.length);
      logger.debug('🔑 Token (first 20 chars):', token?.substring(0, 20) + '...');
      logger.debug('🔑 Token (last 10 chars):', '...' + token?.substring(token.length - 10));
      
      const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';
      
      // Get all users with employer role who don't have a company_id set
      logger.debug('🔄 Fetching users from:', `${API_URL}/admin/users?role=employer&per_page=100`);
      const response = await fetch(`${API_URL}/admin/users?role=employer&per_page=100`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
          'Accept': 'application/json',
        },
      });

      logger.debug('📡 Users API response:', { 
        status: response.status, 
        statusText: response.statusText,
        ok: response.ok 
      });

      if (!response.ok) {
        // Error handling now done by centralized interceptors
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const data: any = await response.json();
      const users = data.users || [];
      
      // Filter users who don't have a company_id (meaning they don't belong to any company yet)
      const usersWithoutCompany = users.filter((user: any) => 
        user.role === 'employer' && (user.company_id === null || user.company_id === undefined)
      );
      
      logger.debug('🔍 Users filtering debug:', {
        totalUsers: users.length,
        employerUsers: users.filter((user: any) => user.role === 'employer').length,
        usersWithoutCompany: usersWithoutCompany.length,
        exampleUser: users[0] || null,
        exampleFilteredUser: usersWithoutCompany[0] || null
      });
      
      setAvailableUsers(usersWithoutCompany);

    } catch (error) {
      logger.error('💥 Error fetching users:', error);
      if (error instanceof TypeError && error.message.includes('fetch')) {
        toast.error('Cannot connect to server. Please check if the backend is running.');
      } else {
        toast.error('Failed to fetch users: ' + (error as Error).message);
      }
    } finally {
      setLoadingUsers(false);
    }
  };

  const handleUserSelect = (user: User) => {
    setSelectedUser(user);
    // Auto-fill email from selected user
    setFormData(prev => ({
      ...prev,
      email: user.email,
    }));
  };

  const industries = [
    'Technology', 'Healthcare', 'Finance', 'Education', 'Manufacturing', 
    'Retail', 'Consulting', 'Media', 'Real Estate', 'Automotive',
    'Food & Beverage', 'Travel & Tourism', 'Fashion', 'Sports',
    'Energy', 'Agriculture', 'Construction', 'Transportation'
  ];

  const companySizes = [
    '1-10', '11-50', '51-200', '201-500', '501-1000', 
    '1001-5000', '5001-10000', '10001+'
  ];

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;

    // Handle phone number - only allow digits and limit to 10 characters
    if (name === 'phone') {
      const digitsOnly = value.replace(/\D/g, '').slice(0, 10);
      setFormData(prev => ({ ...prev, [name]: digitsOnly }));

      // Clear validation error if phone becomes valid
      const phoneError = validatePhone(digitsOnly);
      if (phoneError && validationErrors.phone) {
        setValidationErrors(prev => ({ ...prev, phone: phoneError }));
      } else if (!phoneError && validationErrors.phone) {
        setValidationErrors(prev => ({ ...prev, phone: '' }));
      }
      return;
    }

    if (name === 'size') {
      let employeesInt = '';
      if (value) {
        const match = value.match(/(\d+)(?:-(\d+)|\+)?/);
        if (match) {
          employeesInt = match[2] ? match[2] : (match[1] || '');
        }
      }
      setFormData(prev => ({
        ...prev,
        size: value,
        employees: employeesInt
      }));
    } else {
      setFormData(prev => ({ ...prev, [name]: value }));

      // Real-time validation for other fields
      let error = '';
      switch (name) {
        case 'name':
          error = validateCompanyName(value);
          break;
        case 'website':
          error = validateWebsite(value);
          break;
        case 'description':
          error = validateDescription(value);
          break;
        case 'headquarters':
          error = validateHeadquarters(value);
          break;
        case 'founded':
          error = validateFoundedYear(value);
          break;
        case 'email':
          error = validateEmail(value);
          break;
      }

      if (error || validationErrors[name]) {
        setValidationErrors(prev => ({ ...prev, [name]: error }));
      }
    }
  };

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setLogoFile(file); // Store the actual file
      const reader = new FileReader();
      reader.onload = (e) => {
        setLogoPreview(e.target?.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleAddSpecialty = useCallback(() => {
    const error = validateSpecialty(newSpecialty);
    if (error) {
      setValidationErrors(prev => ({ ...prev, specialty: error }));
      return;
    }

    if (specialties.includes(newSpecialty.trim())) {
      setValidationErrors(prev => ({ ...prev, specialty: 'This specialty is already added' }));
      return;
    }

    const specialtyToAdd = newSpecialty.trim();
    setSpecialties(prev => [...prev, specialtyToAdd]);
    setNewSpecialty('');
    setValidationErrors(prev => ({ ...prev, specialty: '' }));

    // Show success message
    setSpecialtyMessage(`✓ Added: ${specialtyToAdd}`);
    setTimeout(() => setSpecialtyMessage(''), 2000);
  }, [newSpecialty, specialties]);

  const handleRemoveSpecialty = (specialty: string) => {
    setSpecialties(prev => prev.filter(s => s !== specialty));
  };

  const handleAddLocation = () => {
    setLocations(prev => [
      ...prev,
      {
        id: uuidv4(),
        city: '',
        country: '',
        isPrimary: prev.length === 0 // First location is primary by default
      }
    ]);
  };

  const handleLocationChange = (id: string, field: string, value: string | boolean) => {
    setLocations(prev =>
      prev.map(location =>
        location.id === id ? { ...location, [field]: value } : location
      )
    );

    // Validate location fields in real-time
    if (typeof value === 'string' && (field === 'city' || field === 'country')) {
      const location = locations.find(loc => loc.id === id);
      if (location) {
        const updatedLocation = { ...location, [field]: value };
        const locationErrors = validateLocation(updatedLocation);
        const errorKey = `location_${id}_${field}`;

        if (locationErrors[field as keyof typeof locationErrors]) {
          setValidationErrors(prev => ({
            ...prev,
            [errorKey]: locationErrors[field as keyof typeof locationErrors]
          }));
        } else {
          setValidationErrors(prev => {
            const newErrors = { ...prev };
            delete newErrors[errorKey];
            return newErrors;
          });
        }
      }
    }
  };

  const handleRemoveLocation = (id: string) => {
    setLocations(prev => {
      const filtered = prev.filter(location => location.id !== id);

      // If we removed the primary location and there are still locations left,
      // make the first one primary
      if (prev.find(loc => loc.id === id)?.isPrimary && filtered.length > 0) {
        return filtered.map((loc, index) =>
          index === 0 ? { ...loc, isPrimary: true } : loc
        );
      }

      return filtered;
    });
  };

  const handleSocialLinkChange = (platform: string, value: string) => {
    setSocialLinks(prev => ({ ...prev, [platform]: value }));

    // Validate social link if it's not empty
    if (value.trim()) {
      const error = validateSocialLink(platform, value);
      setValidationErrors(prev => ({ ...prev, [platform]: error }));
    } else {
      // Clear error if field is empty (since it's optional)
      setValidationErrors(prev => ({ ...prev, [platform]: '' }));
    }
  };

  const addLocation = () => {
    setLocations(prev => [...prev, {
      id: uuidv4(),
      city: '',
      country: '',
      isPrimary: prev.length === 0
    }]);
  };

  const updateLocation = (id: string, field: 'city' | 'country' | 'isPrimary', value: string | boolean) => {
    setLocations(prev => prev.map(loc => {
      if (loc.id === id) {
        if (field === 'isPrimary' && value === true) {
          // Make sure only one location is primary
          return { ...loc, [field]: value };
        }
        return { ...loc, [field]: value };
      } else if (field === 'isPrimary' && value === true) {
        // Unset primary for other locations
        return { ...loc, isPrimary: false };
      }
      return loc;
    }));
  };

  const removeLocation = (id: string) => {
    setLocations(prev => prev.filter(loc => loc.id !== id));
  };



  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    // Comprehensive form validation
    const errors: Record<string, string> = {};

    // Check if user is selected
    if (!selectedUser) {
      errors.user = 'Please select a user for this company';
    }

    // Validate all required fields
    errors.name = validateCompanyName(formData.name);
    errors.phone = validatePhone(formData.phone);
    errors.email = validateEmail(formData.email);
    errors.website = validateWebsite(formData.website);
    errors.description = validateDescription(formData.description);
    errors.headquarters = validateHeadquarters(formData.headquarters);
    errors.founded = validateFoundedYear(formData.founded);

    // Validate industry selection
    if (!formData.industry.trim()) {
      errors.industry = 'Please select an industry';
    }

    // Validate company size
    if (!formData.size.trim()) {
      errors.size = 'Please select company size';
    }

    // Validate social links (only if they have values)
    if (socialLinks.linkedin.trim()) {
      errors.linkedin = validateSocialLink('linkedin', socialLinks.linkedin);
    }
    if (socialLinks.twitter.trim()) {
      errors.twitter = validateSocialLink('twitter', socialLinks.twitter);
    }
    if (socialLinks.facebook.trim()) {
      errors.facebook = validateSocialLink('facebook', socialLinks.facebook);
    }
    if (socialLinks.instagram.trim()) {
      errors.instagram = validateSocialLink('instagram', socialLinks.instagram);
    }

    // Validate specialties
    if (specialties.length === 0) {
      errors.specialties = 'At least one company specialty is required';
    }

    // Check if at least one location is added
    if (locations.length === 0) {
      errors.locations = 'At least one company location is required';
    } else {
      // Validate each location
      locations.forEach((location, index) => {
        const locationErrors = validateLocation(location);
        if (locationErrors.city) {
          errors[`location_${index}_city`] = locationErrors.city;
        }
        if (locationErrors.country) {
          errors[`location_${index}_country`] = locationErrors.country;
        }
      });
    }

    // Filter out empty errors
    const filteredErrors = Object.entries(errors).reduce((acc, [key, value]) => {
      if (value) acc[key] = value;
      return acc;
    }, {} as Record<string, string>);

    if (Object.keys(filteredErrors).length > 0) {
      setValidationErrors(filteredErrors);
      toast.error('Please fix the validation errors before submitting.');
      setIsSubmitting(false);

      // Scroll to first error
      const firstErrorElement = document.querySelector('.border-red-300');
      if (firstErrorElement) {
        firstErrorElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
      return;
    }

    // Clear validation errors if all validations pass
    setValidationErrors({});

    try {
      if (!token) {
        toast.error('You must be logged in to create a company profile');
        setIsSubmitting(false);
        return;
      }

      const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';

      // Create FormData for file uploads
      const formDataToSend = new FormData();

      // Add user_id for admin creation
      formDataToSend.append('user_id', selectedUser!.id.toString());

      // Add basic company data
      (Object.entries(formData) as [keyof typeof formData, string][]).forEach(([key, value]) => {
        if (value !== '') {
          formDataToSend.append(key, value);
        }
      });

      // Add specialties
      specialties.forEach((specialty, index) => {
        formDataToSend.append(`specialties[${index}]`, specialty);
      });

      // Add locations
      locations.forEach((location, index) => {
        formDataToSend.append(`locations[${index}][city]`, location.city);
        formDataToSend.append(`locations[${index}][country]`, location.country);
        formDataToSend.append(`locations[${index}][is_primary]`, location.isPrimary ? '1' : '0');
      });

      // Add social links
      (Object.entries(socialLinks) as [keyof typeof socialLinks, string][]).forEach(([platform, value]) => {
        if (value) {
          formDataToSend.append(`social_links[${platform}]`, value);
        }
      });

      // Add files if they exist
      if (logoFile) {
        formDataToSend.append('logo_file', logoFile);
      }

      const response = await axios.post(`${API_URL}/admin/companies`, formDataToSend, {
        headers: {
          'Content-Type': 'multipart/form-data',
          'Authorization': `Bearer ${token}`
        }
      });

      if (response.data.status === 'success') {
        toast.success('Company profile created successfully!');
        // Redirect to admin companies list after a delay
        setTimeout(() => {
          router.push('/admin/companies');
        }, 2000);
      } else {
        throw new Error(response.data.message || 'Failed to create company profile');
      }
    } catch (error: any) {
      logger.error('Error creating company profile:', error);

      // Show specific error message if available
      if (error.response?.data?.errors) {
        const backendErrors = error.response.data.errors;
        const firstErrorKey = Object.keys(backendErrors)[0];
        const firstErrorMessage = Array.isArray(backendErrors[firstErrorKey as keyof typeof backendErrors])
          ? (backendErrors[firstErrorKey as keyof typeof backendErrors] as string[])[0]
          : backendErrors[firstErrorKey as keyof typeof backendErrors];
        toast.error(firstErrorMessage || 'Validation failed');
      } else if (error.response?.data?.message) {
        toast.error(error.response.data.message);
      } else {
        toast.error('Failed to create company profile. Please try again.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <>
      <Toaster
        position="top-right"
        toastOptions={{
          duration: 4000,
          style: {
            background: '#363636',
            color: '#fff',
          },
          success: {
            duration: 3000,
            iconTheme: {
              primary: '#10B981',
              secondary: '#fff',
            },
          },
          error: {
            duration: 5000,
            iconTheme: {
              primary: '#EF4444',
              secondary: '#fff',
            },
          },
        }}
      />
      <div className="max-w-4xl mx-auto p-6">
        <div className="mb-8">
          <div className="flex items-center space-x-4 mb-4">
            <button
              onClick={() => router.push('/admin/companies')}
              className="inline-flex items-center px-3 py-2 border border-gray-300 rounded-md text-sm font-medium text-gray-700 bg-white hover:bg-gray-50"
            >
              <FaArrowLeft className="mr-2 h-4 w-4" />
              Back
            </button>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Create New Company</h1>
              <p className="text-gray-600">Add a new company to the platform</p>
            </div>
          </div>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="space-y-6 sm:space-y-8">
            {/* User Selection */}
            <div className="bg-white shadow rounded-lg p-6">
              <h3 className="text-lg font-medium text-gray-900 mb-4 flex items-center">
                <FaUser className="mr-2 h-5 w-5 text-teal-500" />
                User Selection
              </h3>
              <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Select Employer (without existing company profile) *
                  </label>
                  {loadingUsers ? (
                    <div className="flex items-center text-sm text-gray-500">
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600 mr-2"></div>
                      Loading users...
                    </div>
                  ) : availableUsers.length === 0 ? (
                    <div className="space-y-2">
                      <div className="text-red-600 text-sm">
                        ❌ No users available or authentication failed
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          localStorage.clear();
                          router.push('/admin-auth/login');
                        }}
                        className="px-3 py-1 bg-red-600 text-white text-xs rounded hover:bg-red-700"
                      >
                        Clear Cache & Re-login
                      </button>
                    </div>
                  ) : (
                    <select
                      value={selectedUser?.id || ''}
                      onChange={(e) => {
                        const userId = e.target.value;
                        const user = availableUsers.find(u => u.id.toString() === userId);
                        if (user) {
                          handleUserSelect(user);
                        } else {
                          setSelectedUser(null);
                          setFormData(prev => ({ ...prev, email: '' }));
                        }
                      }}
                      required
                      className={`w-full px-3 py-2 border rounded-md focus:ring-teal-500 focus:border-teal-500 ${
                        validationErrors.user ? 'border-red-300' : 'border-gray-300'
                      }`}
                    >
                      <option value="">Select a user...</option>
                      {availableUsers.map(user => (
                        <option key={user.id} value={user.id}>
                          {user.name} ({user.email})
                        </option>
                      ))}
                    </select>
                  )}
                  {validationErrors.user && (
                    <p className="text-red-500 text-xs mt-1">{validationErrors.user}</p>
                  )}
                  <p className="mt-1 text-xs text-gray-500">
                    Only showing users with 'employer' role who don't have existing company profiles
                  </p>
                </div>
              </div>
            </div>

            {/* Basic Information */}
            <div className="bg-white shadow rounded-lg p-6">
              <h2 className="text-base sm:text-lg font-medium text-gray-900 mb-3 sm:mb-4 flex items-center">
                <FaBuilding className="mr-2 h-4 w-4 sm:h-5 sm:w-5 text-teal-500" />
                Basic Information
              </h2>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
                <div>
                  <label htmlFor="name" className="block text-sm font-medium text-gray-700 mb-1">
                    Company Name*
                  </label>
                  <input
                    type="text"
                    id="name"
                    name="name"
                    value={formData.name}
                    onChange={handleInputChange}
                    required
                    className={`w-full px-3 sm:px-4 py-2 sm:py-2.5 border rounded-md focus:ring-teal-500 focus:border-teal-500 text-sm sm:text-base ${
                      validationErrors.name ? 'border-red-300' : 'border-gray-300'
                    }`}
                  />
                  {validationErrors.name && (
                    <p className="text-red-500 text-xs mt-1">{validationErrors.name}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="industry" className="block text-sm font-medium text-gray-700 mb-1">
                    Industry*
                  </label>
                  <select
                    id="industry"
                    name="industry"
                    value={formData.industry}
                    onChange={handleInputChange}
                    required
                    className={`w-full px-4 py-2 border rounded-md focus:ring-teal-500 focus:border-teal-500 ${
                      validationErrors.industry ? 'border-red-300' : 'border-gray-300'
                    }`}
                  >
                    <option value="">Select Industry</option>
                    {industries.map(industry => (
                      <option key={industry} value={industry}>{industry}</option>
                    ))}
                  </select>
                  {validationErrors.industry && (
                    <p className="text-red-500 text-xs mt-1">{validationErrors.industry}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-1">
                    Official Email*
                  </label>
                  <input
                    type="email"
                    id="email"
                    name="email"
                    value={formData.email}
                    onChange={handleInputChange}
                    required
                    disabled={!selectedUser}
                    className={`w-full px-4 py-2 border rounded-md focus:ring-teal-500 focus:border-teal-500 ${
                      !selectedUser ? 'bg-gray-100 text-gray-500 cursor-not-allowed' : ''
                    } ${validationErrors.email ? 'border-red-300' : 'border-gray-300'}`}
                    placeholder="Auto-filled from selected user"
                  />
                  {validationErrors.email && (
                    <p className="text-red-500 text-xs mt-1">{validationErrors.email}</p>
                  )}
                  <p className="text-xs text-gray-500 mt-1">
                    Email is auto-filled from selected user
                  </p>
                </div>

                <div>
                  <label htmlFor="phone" className="block text-sm font-medium text-gray-700 mb-1">
                    Phone Number* (10 digits only)
                  </label>
                  <input
                    type="tel"
                    id="phone"
                    name="phone"
                    value={formData.phone}
                    onChange={handleInputChange}
                    required
                    maxLength={10}
                    className={`w-full px-4 py-2 border rounded-md focus:ring-teal-500 focus:border-teal-500 ${
                      validationErrors.phone ? 'border-red-300' : 'border-gray-300'
                    }`}
                    placeholder="1234567890"
                  />
                  <p className="text-xs text-gray-500 mt-1">
                    Enter 10-digit mobile number
                  </p>
                  {validationErrors.phone && (
                    <p className="text-red-500 text-xs mt-1">{validationErrors.phone}</p>
                  )}
                </div>

                <div className="md:col-span-2">
                  <label htmlFor="description" className="block text-sm font-medium text-gray-700 mb-1">
                    Company Description*
                  </label>
                  <textarea
                    id="description"
                    name="description"
                    value={formData.description}
                    onChange={handleInputChange}
                    required
                    rows={5}
                    className={`w-full px-4 py-2 border rounded-md focus:ring-teal-500 focus:border-teal-500 ${
                      validationErrors.description ? 'border-red-300' : 'border-gray-300'
                    }`}
                    placeholder="Describe your company, mission, values, and what makes it unique... (minimum 10 characters)"
                  />
                  {validationErrors.description && (
                    <p className="text-red-500 text-xs mt-1">{validationErrors.description}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="website" className="block text-sm font-medium text-gray-700 mb-1">
                    Website*
                  </label>
                  <input
                    type="url"
                    id="website"
                    name="website"
                    value={formData.website}
                    onChange={handleInputChange}
                    required
                    className={`w-full px-4 py-2 border rounded-md focus:ring-teal-500 focus:border-teal-500 ${
                      validationErrors.website ? 'border-red-300' : 'border-gray-300'
                    }`}
                    placeholder="https://example.com"
                  />
                  {validationErrors.website && (
                    <p className="text-red-500 text-xs mt-1">{validationErrors.website}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="headquarters" className="block text-sm font-medium text-gray-700 mb-1">
                    Headquarters*
                  </label>
                  <input
                    type="text"
                    id="headquarters"
                    name="headquarters"
                    value={formData.headquarters}
                    onChange={handleInputChange}
                    required
                    className={`w-full px-4 py-2 border rounded-md focus:ring-teal-500 focus:border-teal-500 ${
                      validationErrors.headquarters ? 'border-red-300' : 'border-gray-300'
                    }`}
                    placeholder="City, Country"
                  />
                  {validationErrors.headquarters && (
                    <p className="text-red-500 text-xs mt-1">{validationErrors.headquarters}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="founded" className="block text-sm font-medium text-gray-700 mb-1">
                    Founded Year*
                  </label>
                  <input
                    type="number"
                    id="founded"
                    name="founded"
                    value={formData.founded}
                    onChange={handleInputChange}
                    required
                    min="1800"
                    max={new Date().getFullYear()}
                    className={`w-full px-4 py-2 border rounded-md focus:ring-teal-500 focus:border-teal-500 ${
                      validationErrors.founded ? 'border-red-300' : 'border-gray-300'
                    }`}
                  />
                  {validationErrors.founded && (
                    <p className="text-red-500 text-xs mt-1">{validationErrors.founded}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="size" className="block text-sm font-medium text-gray-700 mb-1">
                    Company Size*
                  </label>
                  <select
                    id="size"
                    name="size"
                    value={formData.size}
                    onChange={handleInputChange}
                    required
                    className="w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-teal-500 focus:border-teal-500"
                  >
                    <option value="">Select Company Size</option>
                    {companySizes.map(size => (
                      <option key={size} value={size}>{size} employees</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {/* Company Images */}
            <div className="bg-white shadow rounded-lg p-6">
              <h2 className="text-lg font-medium text-gray-900 mb-4 flex items-center">
                <FaUpload className="mr-2 h-5 w-5 text-teal-500" />
                Company Images
              </h2>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Company Logo
                  </label>
                  <div className="mt-1 flex justify-center px-6 pt-5 pb-6 border-2 border-gray-300 border-dashed rounded-md">
                    <div className="space-y-1 text-center">
                      {logoPreview ? (
                        <div className="relative">
                          <img
                            src={logoPreview}
                            alt="Logo preview"
                            className="mx-auto h-32 w-32 object-cover rounded-lg"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              setLogoPreview(null);
                              setLogoFile(null);
                            }}
                            className="absolute top-0 right-0 -mt-2 -mr-2 bg-red-500 text-white rounded-full p-1 hover:bg-red-600"
                          >
                            <FaTimes className="h-4 w-4" />
                          </button>
                        </div>
                      ) : (
                        <div>
                          <FaBuilding className="mx-auto h-12 w-12 text-gray-400" />
                          <div className="flex text-sm text-gray-600">
                            <label className="relative cursor-pointer bg-white rounded-md font-medium text-teal-600 hover:text-teal-500 focus-within:outline-none focus-within:ring-2 focus-within:ring-offset-2 focus-within:ring-teal-500">
                              <span>Upload a file</span>
                              <input
                                type="file"
                                className="sr-only"
                                accept="image/*"
                                onChange={handleLogoUpload}
                              />
                            </label>
                            <p className="pl-1">or drag and drop</p>
                          </div>
                          <p className="text-xs text-gray-500">PNG, JPG up to 2MB</p>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Specialties */}
            <div className="bg-white shadow rounded-lg p-6">
              <h2 className="text-lg font-medium text-gray-900 mb-4 flex items-center">
                <FaBuilding className="mr-2 h-5 w-5 text-teal-500" />
                Company Specialties*
              </h2>

              <div className="space-y-4">
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newSpecialty}
                    onChange={(e) => setNewSpecialty(e.target.value)}
                    className={`flex-1 px-4 py-2 border rounded-md focus:ring-teal-500 focus:border-teal-500 ${
                      validationErrors.specialty ? 'border-red-300' : 'border-gray-300'
                    }`}
                    placeholder="Add a specialty (e.g., Web Development, Digital Marketing)"
                  />
                  <button
                    type="button"
                    onClick={handleAddSpecialty}
                    className="px-4 py-2 bg-teal-600 text-white rounded-md hover:bg-teal-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-teal-500"
                  >
                    <FaPlus className="h-5 w-5" />
                  </button>
                </div>
                {validationErrors.specialty && (
                  <p className="text-red-500 text-xs">{validationErrors.specialty}</p>
                )}
                {specialtyMessage && (
                  <p className="text-green-600 text-sm">{specialtyMessage}</p>
                )}

                <div className="flex flex-wrap gap-2">
                  {specialties.map((specialty, index) => (
                    <span
                      key={index}
                      className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-teal-100 text-teal-800"
                    >
                      {specialty}
                      <button
                        type="button"
                        onClick={() => handleRemoveSpecialty(specialty)}
                        className="ml-2 inline-flex items-center p-0.5 rounded-full text-teal-600 hover:text-teal-800 hover:bg-teal-200"
                      >
                        <FaTimes className="h-3 w-3" />
                      </button>
                    </span>
                  ))}
                </div>
                {validationErrors.specialties && (
                  <p className="text-red-500 text-xs">{validationErrors.specialties}</p>
                )}
              </div>
            </div>

            {/* Locations */}
            <div className="bg-white shadow rounded-lg p-6">
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-lg font-medium text-gray-900 flex items-center">
                  <FaMapMarkerAlt className="mr-2 h-5 w-5 text-teal-500" />
                  Company Locations*
                </h2>
                <button
                  type="button"
                  onClick={handleAddLocation}
                  className="px-3 py-1 bg-teal-600 text-white rounded-md hover:bg-teal-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-teal-500 flex items-center gap-1 text-sm"
                >
                  <FaPlus className="h-4 w-4" />
                  Add Location
                </button>
              </div>

              <div className="space-y-4">
                {locations.map((location) => (
                  <div key={location.id} className="flex gap-4 items-end">
                    <div className="flex-1">
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        City
                      </label>
                      <input
                        type="text"
                        value={location.city}
                        onChange={(e) => handleLocationChange(location.id, 'city', e.target.value)}
                        className={`w-full px-3 py-2 border rounded-md focus:ring-teal-500 focus:border-teal-500 ${
                          validationErrors[`location_${location.id}_city`] ? 'border-red-300' : 'border-gray-300'
                        }`}
                        placeholder="Enter city"
                      />
                      {validationErrors[`location_${location.id}_city`] && (
                        <p className="text-red-500 text-xs mt-1">{validationErrors[`location_${location.id}_city`]}</p>
                      )}
                    </div>
                    <div className="flex-1">
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Country
                      </label>
                      <input
                        type="text"
                        value={location.country}
                        onChange={(e) => handleLocationChange(location.id, 'country', e.target.value)}
                        className={`w-full px-3 py-2 border rounded-md focus:ring-teal-500 focus:border-teal-500 ${
                          validationErrors[`location_${location.id}_country`] ? 'border-red-300' : 'border-gray-300'
                        }`}
                        placeholder="Enter country"
                      />
                      {validationErrors[`location_${location.id}_country`] && (
                        <p className="text-red-500 text-xs mt-1">{validationErrors[`location_${location.id}_country`]}</p>
                      )}
                    </div>
                    <div className="flex items-center">
                      <input
                        type="checkbox"
                        checked={location.isPrimary}
                        onChange={(e) => handleLocationChange(location.id, 'isPrimary', e.target.checked)}
                        className="mr-2"
                      />
                      <span className="text-sm text-gray-700">Primary</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRemoveLocation(location.id)}
                      className="px-3 py-2 text-red-600 hover:text-red-800"
                    >
                      <FaTrash className="h-4 w-4" />
                    </button>
                  </div>
                ))}

                {locations.length === 0 && (
                  <p className="text-gray-500 text-sm">No locations added yet. Click "Add Location" to start.</p>
                )}
                {validationErrors.locations && (
                  <p className="text-red-500 text-xs">{validationErrors.locations}</p>
                )}
              </div>
            </div>

            {/* Social Links */}
            <div className="bg-white shadow rounded-lg p-6">
              <h2 className="text-lg font-medium text-gray-900 mb-4 flex items-center">
                <FaGlobe className="mr-2 h-5 w-5 text-teal-500" />
                Social Media Links
              </h2>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    LinkedIn
                  </label>
                  <input
                    type="url"
                    value={socialLinks.linkedin}
                    onChange={(e) => handleSocialLinkChange('linkedin', e.target.value)}
                    className={`w-full px-4 py-2 border rounded-md focus:ring-teal-500 focus:border-teal-500 ${
                      validationErrors.linkedin ? 'border-red-300' : 'border-gray-300'
                    }`}
                    placeholder="https://linkedin.com/company/yourcompany"
                  />
                  {validationErrors.linkedin && (
                    <p className="text-red-500 text-xs mt-1">{validationErrors.linkedin}</p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Twitter
                  </label>
                  <input
                    type="url"
                    value={socialLinks.twitter}
                    onChange={(e) => handleSocialLinkChange('twitter', e.target.value)}
                    className={`w-full px-4 py-2 border rounded-md focus:ring-teal-500 focus:border-teal-500 ${
                      validationErrors.twitter ? 'border-red-300' : 'border-gray-300'
                    }`}
                    placeholder="https://twitter.com/yourcompany"
                  />
                  {validationErrors.twitter && (
                    <p className="text-red-500 text-xs mt-1">{validationErrors.twitter}</p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Facebook
                  </label>
                  <input
                    type="url"
                    value={socialLinks.facebook}
                    onChange={(e) => handleSocialLinkChange('facebook', e.target.value)}
                    className={`w-full px-4 py-2 border rounded-md focus:ring-teal-500 focus:border-teal-500 ${
                      validationErrors.facebook ? 'border-red-300' : 'border-gray-300'
                    }`}
                    placeholder="https://facebook.com/yourcompany"
                  />
                  {validationErrors.facebook && (
                    <p className="text-red-500 text-xs mt-1">{validationErrors.facebook}</p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Instagram
                  </label>
                  <input
                    type="url"
                    value={socialLinks.instagram}
                    onChange={(e) => handleSocialLinkChange('instagram', e.target.value)}
                    className={`w-full px-4 py-2 border rounded-md focus:ring-teal-500 focus:border-teal-500 ${
                      validationErrors.instagram ? 'border-red-300' : 'border-gray-300'
                    }`}
                    placeholder="https://instagram.com/yourcompany"
                  />
                  {validationErrors.instagram && (
                    <p className="text-red-500 text-xs mt-1">{validationErrors.instagram}</p>
                  )}
                </div>
              </div>
            </div>

            {/* Submit Button */}
            <div className="pt-4 border-t border-gray-200">
              <div className="flex flex-col sm:flex-row justify-end gap-3 sm:gap-0">
                <button
                  type="button"
                  onClick={() => router.push('/admin/companies')}
                  className="w-full sm:w-auto px-4 py-3 sm:py-2 border border-gray-300 rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-teal-500 sm:mr-4 order-2 sm:order-1"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className={`w-full sm:w-auto px-6 py-3 sm:py-2 bg-teal-600 text-white rounded-md hover:bg-teal-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-teal-500 flex items-center justify-center order-1 sm:order-2 ${
                    isSubmitting ? 'opacity-75 cursor-not-allowed' : ''
                  }`}
                >
                  {isSubmitting ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                      Creating...
                    </>
                  ) : (
                    <>
                      <FaSave className="mr-2 h-4 w-4" />
                      Create Company
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </form>
      </div>
    </>
  );
}
