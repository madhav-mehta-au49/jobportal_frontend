'use client';

import React, { useState, useEffect, useRef } from 'react';
import { logger } from '@/app/lib/logger';
import { useParams, useRouter } from 'next/navigation';
import axios from 'axios';
import { v4 as uuidv4 } from 'uuid';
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
  LinkIcon,
  Trash2,
  ArrowLeft,
  Save
} from 'lucide-react';
import { FiMail, FiCheck, FiEdit } from 'react-icons/fi';
import Image from 'next/image';
import EmailVerification from '@/app/components/EmailVerification';
import { formatImageUrl } from '@/app/utils/url-helpers';
import Header from '@/app/web/components/header';
import SubHeader from '@/components/subheader';
import { EmployeeHeader } from '@/components/EmployeeHeader';
import Footer from '@/components/footer';

interface CompanyData {
  id: number;
  name: string;
  email: string;
  phone: string;
  slug: string;
  description: string;
  industry: string;
  size: string;
  founded: number | null;
  website: string;
  headquarters: string;
  logo_url: string | null;
  employees: number;
  followers: number;
  verified: boolean;
  specialties?: Array<{id: number, name: string, specialty?: string}>;
  locations?: Array<{id: number, city: string, country: string, is_primary?: boolean, isPrimary?: boolean}>;
  social_links?: {
    linkedin?: string;
    twitter?: string;
    facebook?: string;
    instagram?: string;
  };
  socialLinks?: Array<{platform: string, url: string}>;
}

export default function EditCompanyPage() {
  const params = useParams();
  const router = useRouter();
  const companyId = params.companyId as string;
  
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [logoPreview, setLogoPreview] = useState<string | null>(null);

  // Store actual files for upload
  const [logoFile, setLogoFile] = useState<File | null>(null);

  // Email verification states - simplified
  const [showEmailVerification, setShowEmailVerification] = useState(false);
  const [emailPendingVerification, setEmailPendingVerification] = useState('');
  const [originalEmail, setOriginalEmail] = useState('');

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

  // Auto-scroll to section when URL contains hash
  useEffect(() => {
    const handleAutoScroll = () => {
      const hash = window.location.hash;
      if (hash) {
        setTimeout(() => {
          const element = document.querySelector(hash);
          if (element) {
            element.scrollIntoView({ 
              behavior: 'smooth', 
              block: 'start',
              inline: 'nearest'
            });
          }
        }, 500); // Small delay to ensure page is rendered
      }
    };

    // Handle initial load and hash changes
    handleAutoScroll();
    window.addEventListener('hashchange', handleAutoScroll);

    return () => {
      window.removeEventListener('hashchange', handleAutoScroll);
    };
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
    if (description.trim().length < 50) return 'Description must be at least 50 characters';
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

  // Fetch company data on component mount
  useEffect(() => {
    const fetchCompanyData = async () => {
      try {
        logger.debug('Fetching company data for companyId:', companyId);
        
        const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';
        logger.debug('Making API request to:', `${API_URL}/companies/${companyId}`);
        const response = await axios.get(`${API_URL}/companies/${companyId}`, {
          headers: {
            'Accept': 'application/json',
          },
          withCredentials: true // Include httpOnly cookies
        });

        logger.debug('API Response:', response.data);
        if (response.data.status === 'success' && response.data.data && response.data.data.company) {
          const company: CompanyData = response.data.data.company;
          logger.debug('Company data:', company);
          setFormData({
            name: company.name || '',
            email: company.email || '',
            phone: company.phone || '',
            industry: company.industry || '',
            description: company.description || '',
            website: company.website || '',
            headquarters: company.headquarters || '',
            founded: company.founded ? company.founded.toString() : '',
            employees: company.employees ? company.employees.toString() : '',
            size: company.size || '',
          });
          setOriginalEmail(company.email || '');

          // Set specialties if available
          if (company.specialties && Array.isArray(company.specialties)) {
            setSpecialties(company.specialties.map((s: any) => {
              if (typeof s === 'string') return s;
              return s.specialty || s.name || '';
            }).filter(Boolean));
          }

          // Set locations if available
          if (company.locations && Array.isArray(company.locations)) {
            setLocations(company.locations.map((loc: any) => ({
              id: loc.id?.toString() || uuidv4(),
              city: loc.city || '',
              country: loc.country || '',
              isPrimary: Boolean(loc.is_primary || loc.isPrimary)
            })));
          }

          // Set social links if available
          if (company.social_links || company.socialLinks) {
            let socialData: any = {};
            
            if (company.social_links) {
              // If it's an object (from direct response)
              socialData = company.social_links;
            } else if (company.socialLinks && Array.isArray(company.socialLinks)) {
              // If it's an array of {platform, url} objects
              company.socialLinks.forEach((link: any) => {
                if (link.platform && link.url) {
                  socialData[link.platform] = link.url;
                }
              });
            }
            
            setSocialLinks({
              linkedin: socialData.linkedin || '',
              twitter: socialData.twitter || '',
              facebook: socialData.facebook || '',
              instagram: socialData.instagram || ''
            });
          }

          if (company.logo_url) {
            setLogoPreview(formatImageUrl(company.logo_url));
          }
        }
      } catch (error) {
        logger.error('Error fetching company data:', error);
        setErrorMessage('Failed to load company data');
      } finally {
        setIsLoading(false);
      }
    };

    fetchCompanyData();
  }, [companyId]);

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

  const handleAddSpecialty = () => {
    const error = validateSpecialty(newSpecialty);
    if (error) {
      setValidationErrors(prev => ({ ...prev, specialty: error }));
      return;
    }
    
    if (specialties.includes(newSpecialty.trim())) {
      setValidationErrors(prev => ({ ...prev, specialty: 'This specialty is already added' }));
      return;
    }
    
    setSpecialties(prev => [...prev, newSpecialty.trim()]);
    setNewSpecialty('');
    setValidationErrors(prev => ({ ...prev, specialty: '' }));
  };

  const handleRemoveSpecialty = (index: number) => {
    setSpecialties(specialties.filter((_, i) => i !== index));
  };

  const handleAddLocation = () => {
    const newLocation = {
      id: uuidv4(),
      city: '',
      country: '',
      isPrimary: locations.length === 0
    };
    setLocations([...locations, newLocation]);
  };

  const handleLocationChange = (id: string, field: string, value: string | boolean) => {
    setLocations(locations.map(location => 
      location.id === id ? { ...location, [field]: value } : location
    ));
    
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

  // Email verification handlers - simplified
  const handleEmailVerificationRequest = async () => {
    if (!formData.email || formData.email === originalEmail) {
      alert('Please enter a new email address');
      return;
    }

    try {
      const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';
      
      const response = await axios.post(`${API_URL}/auth/send-email-change-otp`, {
        new_email: formData.email
      }, {
        headers: {
          'Accept': 'application/json',
        },
        withCredentials: true // Include httpOnly cookies
      });

      if (response.data.status === 'success') {
        setEmailPendingVerification(formData.email);
        setShowEmailVerification(true);
      } else {
        alert(response.data.message || 'Failed to send verification email');
      }
    } catch (error: any) {
      logger.error('Error sending email verification:', error);
      alert(error.response?.data?.message || 'Failed to send verification email');
    }
  };

  const handleEmailVerificationSuccess = () => {
    setShowEmailVerification(false);
    setEmailPendingVerification('');
    alert('Email verified successfully! You can now save your profile.');
  };

  const handleRemoveLocation = (id: string) => {
    setLocations(locations.filter(location => location.id !== id));
  };

  const handleSocialLinkChange = (platform: keyof typeof socialLinks, value: string) => {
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
    setErrorMessage('');
    setSuccessMessage('');

    // Comprehensive form validation
    const errors: Record<string, string> = {};
    
    // Validate all required fields
    errors.name = validateCompanyName(formData.name);
    errors.phone = validatePhone(formData.phone);
    errors.website = validateWebsite(formData.website);
    errors.description = validateDescription(formData.description);
    errors.headquarters = validateHeadquarters(formData.headquarters);
    if (formData.founded) {
      errors.founded = validateFoundedYear(formData.founded);
    }
    errors.email = validateEmail(formData.email);
    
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
    
    // Check if at least one location is added
    if (locations.length === 0) {
      errors.locations = 'Please add at least one company location';
    } else {
      // Validate each location
      locations.forEach((location, index) => {
        const locationErrors = validateLocation(location);
        if (locationErrors.city) {
          errors[`location_${location.id}_city`] = locationErrors.city;
        }
        if (locationErrors.country) {
          errors[`location_${location.id}_country`] = locationErrors.country;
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
      setErrorMessage('Please fix the validation errors before submitting.');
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

      // Add files if selected
      if (logoFile) {
        formDataToSend.append('logo_file', logoFile);
      }

      // Use PUT method for updates
      formDataToSend.append('_method', 'PUT');

      const response = await axios.post(`${API_URL}/companies/${companyId}`, formDataToSend, {
        withCredentials: true, // Send httpOnly cookies for auth
        headers: {
          'Content-Type': 'multipart/form-data',
          'Accept': 'application/json',
        }
      });

      if (response.data.status === 'success') {
        setSuccessMessage('Company profile updated successfully!');
        setTimeout(() => {
          router.push(`/companies/${response.data.data.slug}`);
        }, 2000);
      } else {
        setErrorMessage(response.data.message || 'Failed to update company profile');
      }
    } catch (error: any) {
      logger.error('Error updating company:', error);
      
      if (error.response?.data?.errors) {
        const errors = Object.values(error.response.data.errors).flat();
        setErrorMessage(errors.join(', '));
      } else if (error.response?.data?.message) {
        setErrorMessage(error.response.data.message);
      } else {
        setErrorMessage('An error occurred while updating the company profile');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-teal-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading company data...</p>
        </div>
      </div>
    );
  }

  return (
    <>
      <Header />
      <EmployeeHeader />
      <SubHeader />
      
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="bg-white shadow-md rounded-lg p-6 mb-8">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Edit Company Profile</h1>
            <p className="mt-1 text-gray-600">Update your company information and details</p>
          </div>
          <button
            onClick={() => router.back()}
            className="flex items-center text-gray-600 hover:text-gray-900"
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Profile
          </button>
        </div>

        {successMessage && (
          <div className="mb-6 p-4 bg-green-50 border border-green-200 rounded-md text-green-700">
            {successMessage}
          </div>
        )}

        {errorMessage && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-md text-red-700">
            {errorMessage}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="space-y-8">
            {/* Basic Information */}
            <div id="basic-info">
              <h2 className="text-lg font-medium text-gray-900 mb-4 flex items-center">
                <Building className="mr-2 h-5 w-5 text-teal-500" />
                Basic Information
              </h2>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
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
                    className={`w-full px-4 py-2 border rounded-md focus:ring-teal-500 focus:border-teal-500 ${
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
                  <div className="relative">
                    <input
                      type="email"
                      id="email"
                      name="email"
                      value={formData.email}
                      onChange={handleInputChange}
                      required
                      className={`w-full px-4 py-2 border rounded-md focus:ring-teal-500 focus:border-teal-500 ${
                        validationErrors.email ? 'border-red-300' : 'border-gray-300'
                      }`}
                      placeholder="contact@company.com"
                    />
                    {formData.email && formData.email !== originalEmail && (
                      <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
                        <button
                          type="button"
                          onClick={handleEmailVerificationRequest}
                          className="px-3 py-1 bg-teal-600 text-white text-xs rounded-md hover:bg-teal-700 transition-colors"
                          title={`Verify new email: ${formData.email}`}
                        >
                          Verify
                        </button>
                      </div>
                    )}
                  </div>
                  {validationErrors.email && (
                    <p className="text-red-500 text-xs mt-1">{validationErrors.email}</p>
                  )}
                  {!validationErrors.email && formData.email === originalEmail && (
                    <p className="text-xs text-blue-600 mt-1">
                      Enter a new email address and click &quot;Verify&quot; to change
                    </p>
                  )}
                  {!validationErrors.email && formData.email !== originalEmail && formData.email && (
                    <p className="text-xs text-orange-600 mt-1">
                      Click &quot;Verify&quot; to send OTP to {formData.email}
                    </p>
                  )}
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
                    placeholder="Describe your company, mission, values, and what makes it unique... (minimum 50 characters)"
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
                    <option value="1-10">1-10 employees</option>
                    <option value="11-50">11-50 employees</option>
                    <option value="51-200">51-200 employees</option>
                    <option value="201-500">201-500 employees</option>
                    <option value="501-1000">501-1000 employees</option>
                    <option value="1001-5000">1001-5000 employees</option>
                    <option value="5001-10000">5001-10000 employees</option>
                    <option value="10000+">10000+ employees</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Logo Image */}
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
                            width={150}
                            height={150}
                            className="mx-auto object-cover rounded-lg"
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
                Company Specialties
              </h2>

              <div className="space-y-4">
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newSpecialty}
                    onChange={(e) => setNewSpecialty(e.target.value)}
                    placeholder="Add a specialty (e.g., Web Development, Digital Marketing)"
                    className={`flex-1 px-4 py-2 border rounded-md focus:ring-teal-500 focus:border-teal-500 ${
                      validationErrors.specialty ? 'border-red-300' : 'border-gray-300'
                    }`}
                    onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), handleAddSpecialty())}
                  />
                  <button
                    type="button"
                    onClick={handleAddSpecialty}
                    className="px-4 py-2 bg-teal-600 text-white rounded-md hover:bg-teal-700 flex items-center"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>
                {validationErrors.specialty && (
                  <p className="text-red-500 text-xs">{validationErrors.specialty}</p>
                )}

                <div className="flex flex-wrap gap-2">
                  {specialties.map((specialty, index) => (
                    <span
                      key={index}
                      className="inline-flex items-center px-3 py-1 rounded-full text-sm bg-teal-100 text-teal-800"
                    >
                      {specialty}
                      <button
                        type="button"
                        onClick={() => handleRemoveSpecialty(index)}
                        className="ml-2 hover:text-teal-600"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {/* Locations */}
            <div id="locations">
              <h2 className="text-lg font-medium text-gray-900 mb-4 flex items-center">
                <MapPin className="mr-2 h-5 w-5 text-teal-500" />
                Company Locations
              </h2>

              <div className="space-y-4">
                {locations.map((location, index) => (
                  <div key={location.id} className="grid grid-cols-1 md:grid-cols-3 gap-4 p-4 border border-gray-200 rounded-lg">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        City*
                      </label>
                      <input
                        type="text"
                        value={location.city}
                        onChange={(e) => handleLocationChange(location.id, 'city', e.target.value)}
                        className={`w-full px-3 py-2 border rounded-md focus:ring-teal-500 focus:border-teal-500 ${
                          validationErrors[`location_${location.id}_city`] ? 'border-red-300' : 'border-gray-300'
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
                        className={`w-full px-3 py-2 border rounded-md focus:ring-teal-500 focus:border-teal-500 ${
                          validationErrors[`location_${location.id}_country`] ? 'border-red-300' : 'border-gray-300'
                        }`}
                        placeholder="Enter country name"
                      />
                      {validationErrors[`location_${location.id}_country`] && (
                        <p className="text-red-500 text-xs mt-1">{validationErrors[`location_${location.id}_country`]}</p>
                      )}
                    </div>
                    <div className="flex items-end gap-2">
                      <div className="flex items-center">
                        <input
                          type="checkbox"
                          id={`primary-${location.id}`}
                          checked={location.isPrimary}
                          onChange={(e) => handleLocationChange(location.id, 'isPrimary', e.target.checked)}
                          className="h-4 w-4 text-teal-600 focus:ring-teal-500 border-gray-300 rounded"
                        />
                        <label htmlFor={`primary-${location.id}`} className="ml-2 text-sm text-gray-700">
                          Primary
                        </label>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRemoveLocation(location.id)}
                        className="p-2 text-red-600 hover:text-red-800"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}

                <button
                  type="button"
                  onClick={handleAddLocation}
                  className="w-full py-2 border-2 border-dashed border-gray-300 rounded-lg text-gray-600 hover:border-teal-500 hover:text-teal-600 flex items-center justify-center"
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Add Location
                </button>
              </div>
            </div>

            {/* Social Links */}
            <div id="social-links">
              <h2 className="text-lg font-medium text-gray-900 mb-4 flex items-center">
                <LinkIcon className="mr-2 h-5 w-5 text-teal-500" />
                Social Media Links
              </h2>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label htmlFor="linkedin" className="block text-sm font-medium text-gray-700 mb-1">
                    LinkedIn
                  </label>
                  <input
                    type="url"
                    id="linkedin"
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
                  <label htmlFor="twitter" className="block text-sm font-medium text-gray-700 mb-1">
                    Twitter
                  </label>
                  <input
                    type="url"
                    id="twitter"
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
                  <label htmlFor="facebook" className="block text-sm font-medium text-gray-700 mb-1">
                    Facebook
                  </label>
                  <input
                    type="url"
                    id="facebook"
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
                  <label htmlFor="instagram" className="block text-sm font-medium text-gray-700 mb-1">
                    Instagram
                  </label>
                  <input
                    type="url"
                    id="instagram"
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

            {/* Submit Buttons */}
            <div className="flex justify-end space-x-4">
              <button
                type="button"
                onClick={() => router.back()}
                className="px-6 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-teal-500"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="px-6 py-2 bg-teal-600 text-white rounded-md hover:bg-teal-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-teal-500 disabled:opacity-50 disabled:cursor-not-allowed flex items-center"
              >
                {isSubmitting ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                    Updating Company...
                  </>
                ) : (
                  <>
                    <Save className="h-4 w-4 mr-2" />
                    Update Company
                  </>
                )}
              </button>
            </div>
          </div>
        </form>
      </div>

      {/* Email Verification Modal */}
      <EmailVerification
        isVisible={showEmailVerification}
        onCancel={() => setShowEmailVerification(false)}
        email={emailPendingVerification}
        onVerificationSuccess={handleEmailVerificationSuccess}
      />
    </div>
      
    <Footer />
    </>
  );
}
