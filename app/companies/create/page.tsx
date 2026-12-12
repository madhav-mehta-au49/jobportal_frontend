'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { logger } from '@/app/lib/logger';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/app/contexts/AuthContext';
import axios from 'axios';
import { v4 as uuidv4 } from 'uuid';
import toast, { Toaster } from 'react-hot-toast';
import {
  Building,
  Upload,
  X,
  Plus,
  MapPin,
  Globe,
  Briefcase,
  Users,
  Calendar,
  Link as LinkIcon,
  Trash2
} from 'lucide-react';
import Image from 'next/image';
import Header from '@/app/web/components/header';
import SubHeader from '@/components/subheader';
import { EmployeeHeader } from '@/components/EmployeeHeader';
import Footer from '@/components/footer';

export default function CreateCompanyPage() {
  const router = useRouter();
  const { isAuthenticated, isLoading: authLoading, user } = useAuth();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [logoPreview, setLogoPreview] = useState<string | null>(null);

  // Store actual files for upload
  const [logoFile, setLogoFile] = useState<File | null>(null);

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

  // Handle URL fragment scrolling for navigation from profile completion steps
  useEffect(() => {
    const hash = window.location.hash;
    if (hash) {
      setTimeout(() => {
        const element = document.querySelector(hash);
        if (element) {
          element.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }, 500); // Small delay to ensure content is rendered
    }
  }, []);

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

  // Check authentication state from AuthContext
  useEffect(() => {
    if (authLoading) return; // Wait for auth check to complete
    
    if (!isAuthenticated) {
      logger.debug('🔐 User not authenticated, centralized handler will redirect');
      // Centralized error handler will redirect automatically
    } else {
      logger.debug('🔐 Company profile - User authenticated:', user?.email);
    }
  }, [isAuthenticated, authLoading, user]);

  // Auto-fill email from logged-in user
  // Auto-fill email from logged-in user (using AuthContext)
  useEffect(() => {
    if (user?.email && !formData.email) {
      setFormData(prev => ({
        ...prev,
        email: user.email
      }));
      logger.debug('✅ Email auto-filled from AuthContext:', user.email);
    }
  }, [user, formData.email]);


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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    // Comprehensive form validation
    const errors: Record<string, string> = {};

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
      const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';

      // Create FormData for file uploads
      const formDataToSend = new FormData();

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

      const response = await axios.post(`${API_URL}/companies`, formDataToSend, {
        headers: {
          'Content-Type': 'multipart/form-data'
        },
        withCredentials: true // Include httpOnly cookies
      });


      if (response.data.status === 'success') {
        toast.success('Company profile created successfully!');
        // Redirect to home page after a delay
        setTimeout(() => {
          router.push('/');
        }, 2000);
      } else {
        throw new Error(response.data.message || 'Failed to create company profile');
      }
    } catch (error: any) {
      logger.error('Error creating company profile:', error);

      // Show specific error message if available
      if (error.response?.data?.errors) {
        const backendErrors = error.response.data.errors as Record<string, string | string[]>;
        const firstErrorKey = Object.keys(backendErrors)[0];
        if (firstErrorKey) {
          const errorValue = backendErrors[firstErrorKey];
          const firstErrorMessage = Array.isArray(errorValue) ? errorValue[0] : errorValue;
          toast.error(firstErrorMessage || 'Validation failed');
        } else {
          toast.error('Validation failed');
        }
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
      <Header />
      {isAuthenticated && <EmployeeHeader />}
      <SubHeader />

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        <div className="bg-white shadow-md rounded-lg p-4 sm:p-6 mb-6 sm:mb-8">
          <h1 className="text-xl sm:text-2xl font-bold text-gray-900 mb-4 sm:mb-6">Create Company Profile</h1>



          <form onSubmit={handleSubmit}>
            <div className="space-y-6 sm:space-y-8">
              {/* Basic Information */}
              <div id="basic-info">
                <h2 className="text-base sm:text-lg font-medium text-gray-900 mb-3 sm:mb-4 flex items-center">
                  <Building className="mr-2 h-4 w-4 sm:h-5 sm:w-5 text-teal-500" />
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
                      className={`w-full px-3 sm:px-4 py-2 sm:py-2.5 border rounded-md focus:ring-teal-500 focus:border-teal-500 text-sm sm:text-base ${validationErrors.name ? 'border-red-300' : 'border-gray-300'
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
                      className={`w-full px-4 py-2 border rounded-md focus:ring-teal-500 focus:border-teal-500 ${validationErrors.industry ? 'border-red-300' : 'border-gray-300'
                        }`}
                    >
                      <option value="">Select Industry</option>
                      <option value="Technology">Technology</option>
                      <option value="Healthcare">Healthcare</option>
                      <option value="Finance">Finance</option>
                      <option value="Education">Education</option>
                      <option value="Retail">Retail</option>
                      <option value="Manufacturing">Manufacturing</option>
                      <option value="Media">Media</option>
                      <option value="Consulting">Consulting</option>
                      <option value="Real Estate">Real Estate</option>
                      <option value="Transportation">Transportation</option>
                      <option value="Energy">Energy</option>
                      <option value="Agriculture">Agriculture</option>
                      <option value="Hospitality">Hospitality</option>
                      <option value="Other">Other</option>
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
                      disabled
                      className={`w-full px-4 py-2 border rounded-md focus:ring-teal-500 focus:border-teal-500 bg-gray-100 text-gray-500 cursor-not-allowed ${validationErrors.email ? 'border-red-300' : 'border-gray-300'
                        }`}
                      placeholder="Auto-filled from your verified signup email"
                    />
                    {validationErrors.email && (
                      <p className="text-red-500 text-xs mt-1">{validationErrors.email}</p>
                    )}
                    <p className="text-xs text-gray-500 mt-1">
                      Email is auto-filled from your verified signup. You can change it later in Edit Company Profile after verification.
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
                      className={`w-full px-4 py-2 border rounded-md focus:ring-teal-500 focus:border-teal-500 ${validationErrors.phone ? 'border-red-300' : 'border-gray-300'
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
                      className={`w-full px-4 py-2 border rounded-md focus:ring-teal-500 focus:border-teal-500 ${validationErrors.description ? 'border-red-300' : 'border-gray-300'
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
                      className={`w-full px-4 py-2 border rounded-md focus:ring-teal-500 focus:border-teal-500 ${validationErrors.website ? 'border-red-300' : 'border-gray-300'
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
                      className={`w-full px-4 py-2 border rounded-md focus:ring-teal-500 focus:border-teal-500 ${validationErrors.headquarters ? 'border-red-300' : 'border-gray-300'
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
                      className={`w-full px-4 py-2 border rounded-md focus:ring-teal-500 focus:border-teal-500 ${validationErrors.founded ? 'border-red-300' : 'border-gray-300'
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
                      <option value="1-10">1-10 employees</option>
                      <option value="11-50">11-50 employees</option>
                      <option value="51-200">51-200 employees</option>
                      <option value="201-500">201-500 employees</option>
                      <option value="501-1000">501-1000 employees</option>
                      <option value="1001-5000">1001-5000 employees</option>
                      <option value="5001-10000">5001-10000 employees</option>
                      <option value="10001+">10001+ employees</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Company Images */}
              <div>
                <h2 className="text-lg font-medium text-gray-900 mb-4 flex items-center">
                  <Upload className="mr-2 h-5 w-5 text-teal-500" />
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
                            <Image
                              src={logoPreview}
                              alt="Logo preview"
                              width={100}
                              height={100}
                              className="mx-auto object-cover"
                            />
                            <button
                              type="button"
                              onClick={() => {
                                setLogoPreview(null);
                                setLogoFile(null);
                              }}
                              className="absolute top-0 right-0 bg-red-500 text-white rounded-full p-1"
                            >
                              <X className="h-4 w-4" />
                            </button>
                          </div>
                        ) : (
                          <>
                            <svg
                              className="mx-auto h-12 w-12 text-gray-400"
                              stroke="currentColor"
                              fill="none"
                              viewBox="0 0 48 48"
                              aria-hidden="true"
                            >
                              <path
                                d="M28 8H12a4 4 0 00-4 4v20m32-12v8m0 0v8a4 4 0 01-4 4H12a4 4 0 01-4-4v-4m32-4l-3.172-3.172a4 4 0 00-5.656 0L28 28M8 32l9.172-9.172a4 4 0 015.656 0L28 28m0 0l4 4m4-24h8m-4-4v8m-12 4h.02"
                                strokeWidth={2}
                                strokeLinecap="round"
                                strokeLinejoin="round"
                              />
                            </svg>
                            <div className="flex text-sm text-gray-600">
                              <label
                                htmlFor="logo-upload"
                                className="relative cursor-pointer bg-white rounded-md font-medium text-teal-600 hover:text-teal-500 focus-within:outline-none focus-within:ring-2 focus-within:ring-offset-2 focus-within:ring-teal-500"
                              >
                                <span>Upload a logo</span>
                                <input
                                  id="logo-upload"
                                  name="logo-upload"
                                  type="file"
                                  className="sr-only"
                                  accept="image/*"
                                  onChange={handleLogoUpload}
                                />
                              </label>
                              <p className="pl-1">or drag and drop</p>
                            </div>
                            <p className="text-xs text-gray-500">PNG, JPG, GIF up to 2MB</p>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Specialties */}
              <div id="specialties">
                <h2 className="text-lg font-medium text-gray-900 mb-4 flex items-center">
                  <Briefcase className="mr-2 h-5 w-5 text-teal-500" />
                  Company Specialties*
                </h2>

                <div className="space-y-4">
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={newSpecialty}
                      onChange={(e) => setNewSpecialty(e.target.value)}
                      className={`flex-1 px-4 py-2 border rounded-md focus:ring-teal-500 focus:border-teal-500 ${validationErrors.specialty ? 'border-red-300' : 'border-gray-300'
                        }`}
                      placeholder="Add a specialty (e.g., Web Development, Digital Marketing)"
                    />
                    <button
                      type="button"
                      onClick={handleAddSpecialty}
                      className="px-4 py-2 bg-teal-600 text-white rounded-md hover:bg-teal-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-teal-500"
                    >
                      <Plus className="h-5 w-5" />
                    </button>
                  </div>
                  {validationErrors.specialty && (
                    <p className="text-red-500 text-xs">{validationErrors.specialty}</p>
                  )}
                  {specialtyMessage && (
                    <p className="text-green-600 text-sm font-medium">{specialtyMessage}</p>
                  )}

                  <div className="flex flex-wrap gap-2">
                    {specialties.map((specialty, index) => (
                      <div
                        key={index}
                        className="flex items-center gap-1 px-3 py-1 bg-teal-50 text-teal-700 rounded-full"
                      >
                        <span>{specialty}</span>
                        <button
                          type="button"
                          onClick={() => handleRemoveSpecialty(specialty)}
                          className="text-teal-500 hover:text-teal-700"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                    ))}
                    {specialties.length === 0 && (
                      <p className="text-sm text-gray-500 italic">No specialties added yet. At least one specialty is required.</p>
                    )}
                  </div>
                  {validationErrors.specialties && (
                    <p className="text-red-500 text-xs mt-1">{validationErrors.specialties}</p>
                  )}
                </div>
              </div>

              {/* Locations */}
              <div id="locations">
                <div className="flex justify-between items-center mb-4">
                  <h2 className="text-lg font-medium text-gray-900 flex items-center">
                    <MapPin className="mr-2 h-5 w-5 text-teal-500" />
                    Company Locations*
                  </h2>
                  <button
                    type="button"
                    onClick={handleAddLocation}
                    className="px-3 py-1 bg-teal-600 text-white rounded-md hover:bg-teal-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-teal-500 flex items-center gap-1 text-sm"
                  >
                    <Plus className="h-4 w-4" />
                    Add Location
                  </button>
                </div>

                <div className="space-y-4">
                  {locations.map((location) => (
                    <div
                      key={location.id}
                      className="p-4 border border-gray-200 rounded-md bg-gray-50"
                    >
                      <div className="flex justify-between items-start mb-4">
                        <div className="flex items-center">
                          <input
                            type="radio"
                            id={`primary-${location.id}`}
                            name="primary-location"
                            checked={location.isPrimary}
                            onChange={() => {
                              // Update all locations to set only this one as primary
                              setLocations(prev =>
                                prev.map(loc => ({
                                  ...loc,
                                  isPrimary: loc.id === location.id
                                }))
                              );
                            }}
                            className="h-4 w-4 text-teal-600 focus:ring-teal-500 border-gray-300"
                          />
                          <label
                            htmlFor={`primary-${location.id}`}
                            className="ml-2 block text-sm text-gray-700"
                          >
                            Primary Location / Headquarters
                          </label>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleRemoveLocation(location.id)}
                          className="text-red-500 hover:text-red-700"
                        >
                          <Trash2 className="h-5 w-5" />
                        </button>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">
                            City*
                          </label>
                          <input
                            type="text"
                            value={location.city}
                            onChange={(e) => handleLocationChange(location.id, 'city', e.target.value)}
                            required
                            className={`w-full px-4 py-2 border rounded-md focus:ring-teal-500 focus:border-teal-500 ${validationErrors[`location_${location.id}_city`] ? 'border-red-300' : 'border-gray-300'
                              }`}
                            placeholder="Enter city name"
                          />
                          {validationErrors[`location_${location.id}_city`] && (
                            <p className="text-red-500 text-xs mt-1">{validationErrors[`location_${location.id}_city`]}</p>
                          )}
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">
                            Country*
                          </label>
                          <input
                            type="text"
                            value={location.country}
                            onChange={(e) => handleLocationChange(location.id, 'country', e.target.value)}
                            required
                            className={`w-full px-4 py-2 border rounded-md focus:ring-teal-500 focus:border-teal-500 ${validationErrors[`location_${location.id}_country`] ? 'border-red-300' : 'border-gray-300'
                              }`}
                            placeholder="Enter country name"
                          />
                          {validationErrors[`location_${location.id}_country`] && (
                            <p className="text-red-500 text-xs mt-1">{validationErrors[`location_${location.id}_country`]}</p>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}

                  {locations.length === 0 && (
                    <p className="text-sm text-gray-500 italic">No locations added yet. At least one location is required.</p>
                  )}
                  {validationErrors.locations && (
                    <p className="text-red-500 text-xs mt-1">{validationErrors.locations}</p>
                  )}
                </div>
              </div>

              {/* Social Links */}
              <div id="social-links">
                <h2 className="text-lg font-medium text-gray-900 mb-4 flex items-center">
                  <Globe className="mr-2 h-5 w-5 text-teal-500" />
                  Social Media Links
                </h2>

                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      LinkedIn
                    </label>
                    <div className="flex">
                      <span className="inline-flex items-center px-3 py-2 rounded-l-md border border-r-0 border-gray-300 bg-gray-50 text-gray-500">
                        <LinkIcon className="h-5 w-5" />
                      </span>
                      <input
                        type="url"
                        value={socialLinks.linkedin}
                        onChange={(e) => handleSocialLinkChange('linkedin', e.target.value)}
                        className={`flex-1 px-4 py-2 border rounded-r-md focus:ring-teal-500 focus:border-teal-500 ${validationErrors.linkedin ? 'border-red-300' : 'border-gray-300'
                          }`}
                        placeholder="https://linkedin.com/company/yourcompany"
                      />
                    </div>
                    {validationErrors.linkedin && (
                      <p className="text-red-500 text-xs mt-1">{validationErrors.linkedin}</p>
                    )}
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Twitter
                    </label>
                    <div className="flex">
                      <span className="inline-flex items-center px-3 py-2 rounded-l-md border border-r-0 border-gray-300 bg-gray-50 text-gray-500">
                        <LinkIcon className="h-5 w-5" />
                      </span>
                      <input
                        type="url"
                        value={socialLinks.twitter}
                        onChange={(e) => handleSocialLinkChange('twitter', e.target.value)}
                        className={`flex-1 px-4 py-2 border rounded-r-md focus:ring-teal-500 focus:border-teal-500 ${validationErrors.twitter ? 'border-red-300' : 'border-gray-300'
                          }`}
                        placeholder="https://twitter.com/yourcompany"
                      />
                    </div>
                    {validationErrors.twitter && (
                      <p className="text-red-500 text-xs mt-1">{validationErrors.twitter}</p>
                    )}
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Facebook
                    </label>
                    <div className="flex">
                      <span className="inline-flex items-center px-3 py-2 rounded-l-md border border-r-0 border-gray-300 bg-gray-50 text-gray-500">
                        <LinkIcon className="h-5 w-5" />
                      </span>
                      <input
                        type="url"
                        value={socialLinks.facebook}
                        onChange={(e) => handleSocialLinkChange('facebook', e.target.value)}
                        className={`flex-1 px-4 py-2 border rounded-r-md focus:ring-teal-500 focus:border-teal-500 ${validationErrors.facebook ? 'border-red-300' : 'border-gray-300'
                          }`}
                        placeholder="https://facebook.com/yourcompany"
                      />
                    </div>
                    {validationErrors.facebook && (
                      <p className="text-red-500 text-xs mt-1">{validationErrors.facebook}</p>
                    )}
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Instagram
                    </label>
                    <div className="flex">
                      <span className="inline-flex items-center px-3 py-2 rounded-l-md border border-r-0 border-gray-300 bg-gray-50 text-gray-500">
                        <LinkIcon className="h-5 w-5" />
                      </span>
                      <input
                        type="url"
                        value={socialLinks.instagram}
                        onChange={(e) => handleSocialLinkChange('instagram', e.target.value)}
                        className={`flex-1 px-4 py-2 border rounded-r-md focus:ring-teal-500 focus:border-teal-500 ${validationErrors.instagram ? 'border-red-300' : 'border-gray-300'
                          }`}
                        placeholder="https://instagram.com/yourcompany"
                      />
                    </div>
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
                    onClick={() => router.push('/companies')}
                    className="w-full sm:w-auto px-4 py-3 sm:py-2 border border-gray-300 rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-teal-500 sm:mr-4 order-2 sm:order-1"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className={`w-full sm:w-auto px-6 py-3 sm:py-2 bg-teal-600 text-white rounded-md hover:bg-teal-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-teal-500 flex items-center justify-center order-1 sm:order-2 ${isSubmitting ? 'opacity-75 cursor-not-allowed' : ''
                      }`}
                  >
                    {isSubmitting ? (
                      <>
                        <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                        </svg>
                        Creating...
                      </>
                    ) : (
                      'Create Company Profile'
                    )}
                  </button>
                </div>
              </div>
            </div>
          </form>
        </div>
      </div>

      <Footer />
    </>
  );
}


