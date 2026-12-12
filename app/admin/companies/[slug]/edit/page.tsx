'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { logger } from '@/app/lib/logger';
import { useRouter, useParams } from 'next/navigation';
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
  Trash2,
  ArrowLeft,
  Save
} from 'lucide-react';
import Image from 'next/image';
import { useAdminAuth } from '@/contexts/AdminAuthContext';

export default function EditCompanyPage() {
  const router = useRouter();
  const params = useParams();
  const slug = params?.slug as string;
  const { token } = useAdminAuth();
  
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [logoPreview, setLogoPreview] = useState<string | null>(null);
  const logoInputRef = useRef<HTMLInputElement>(null);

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

  const validateLocationField = (location: { city: string; country: string }) => {
    const errors: { city?: string; country?: string } = {};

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
      
      // Populate form data
      setFormData({
        name: companyData.name || '',
        email: companyData.email || '',
        phone: companyData.phone || '',
        website: companyData.website || '',
        headquarters: companyData.headquarters || '',
        founded: companyData.founded?.toString() || '',
        description: companyData.description || '',
        industry: companyData.industry || '',
        size: companyData.size || '',
        employees: companyData.employees?.toString() || ''
      });

      // Set logo preview if exists
      if (companyData.logo_url) {
        setLogoPreview(companyData.logo_url);
      }

      // Handle specialties
      if (companyData.specialties && Array.isArray(companyData.specialties)) {
        setSpecialties(companyData.specialties.map((s: any) => s.specialty || s.name || s));
      }

      // Handle locations
      if (companyData.locations && Array.isArray(companyData.locations)) {
        const formattedLocations = companyData.locations.map((loc: any, index: number) => ({
          id: loc.id?.toString() || uuidv4(),
          city: loc.city || '',
          country: loc.country || '',
          isPrimary: loc.is_primary || index === 0
        }));
        setLocations(formattedLocations);
      }

      // Handle social links
      if (companyData.social_links) {
        if (Array.isArray(companyData.social_links)) {
          const links = {
            linkedin: '',
            twitter: '',
            facebook: '',
            instagram: ''
          };
          companyData.social_links.forEach((link: any) => {
            if (link.platform && link.url) {
              links[link.platform as keyof typeof links] = link.url;
            }
          });
          setSocialLinks(links);
        }
      }

    } catch (error) {
      logger.error('Error loading company:', error);
      toast.error('Failed to load company data');
      router.push('/admin/companies');
    } finally {
      setIsLoading(false);
    }
  };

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
    }

    // Clear validation error when user starts typing
    if (validationErrors[name]) {
      setValidationErrors(prev => ({ ...prev, [name]: '' }));
    }
  };

  const handleLogoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      // Validate file size (5MB limit)
      if (file.size > 5 * 1024 * 1024) {
        toast.error('Logo file size must be less than 5MB');
        return;
      }

      // Validate file type
      if (!file.type.startsWith('image/')) {
        toast.error('Logo must be an image file');
        return;
      }

      setLogoFile(file);
      const reader = new FileReader();
      reader.onload = (e) => {
        setLogoPreview(e.target?.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const removeLogo = () => {
    setLogoFile(null);
    setLogoPreview(null);
    if (logoInputRef.current) {
      logoInputRef.current.value = '';
    }
  };

  // Handle specialty management
  const addSpecialty = () => {
    const specialtyError = validateSpecialty(newSpecialty);
    
    if (specialtyError) {
      setSpecialtyMessage(specialtyError);
      return;
    }

    if (specialties.includes(newSpecialty.trim())) {
      setSpecialtyMessage('This specialty already exists');
      return;
    }

    if (specialties.length >= 10) {
      setSpecialtyMessage('Maximum 10 specialties allowed');
      return;
    }

    setSpecialties([...specialties, newSpecialty.trim()]);
    setNewSpecialty('');
    setSpecialtyMessage('');
  };

  const removeSpecialty = (index: number) => {
    setSpecialties(specialties.filter((_, i) => i !== index));
  };

  // Handle location management
  const addLocation = () => {
    if (locations.length >= 5) {
      toast.error('Maximum 5 locations allowed');
      return;
    }

    const newLocation = {
      id: uuidv4(),
      city: '',
      country: '',
      isPrimary: locations.length === 0 // First location is primary by default
    };
    setLocations([...locations, newLocation]);
  };

  const updateLocation = (id: string, field: 'city' | 'country', value: string) => {
    setLocations(locations.map(loc => 
      loc.id === id ? { ...loc, [field]: value } : loc
    ));
  };

  const removeLocation = (id: string) => {
    const updatedLocations = locations.filter(loc => loc.id !== id);
    
    // If we removed the primary location, make the first remaining location primary
    if (updatedLocations.length > 0) {
      const hadPrimary = locations.find(loc => loc.id === id)?.isPrimary;
      if (hadPrimary && !updatedLocations.some(loc => loc.isPrimary)) {
        updatedLocations[0].isPrimary = true;
      }
    }
    
    setLocations(updatedLocations);
  };

  const setPrimaryLocation = (id: string) => {
    setLocations(locations.map(loc => ({
      ...loc,
      isPrimary: loc.id === id
    })));
  };

  // Handle social links
  const handleSocialLinkChange = (platform: keyof typeof socialLinks, value: string) => {
    setSocialLinks(prev => ({
      ...prev,
      [platform]: value
    }));
  };

  // Form validation
  const validateForm = (): boolean => {
    const errors: Record<string, string> = {};

    // Validate required fields
    errors.name = validateCompanyName(formData.name);
    errors.email = validateEmail(formData.email);
    errors.phone = validatePhone(formData.phone);
    errors.website = validateWebsite(formData.website);
    errors.description = validateDescription(formData.description);
    errors.headquarters = validateHeadquarters(formData.headquarters);
    errors.founded = validateFoundedYear(formData.founded);

    if (!formData.industry) {
      errors.industry = 'Industry is required';
    }

    if (!formData.size) {
      errors.size = 'Company size is required';
    }

    // Validate at least one location
    if (locations.length === 0) {
      errors.locations = 'At least one location is required';
    } else {
      // Validate each location
      const locationErrors = locations.some(location => {
        const locErrors = validateLocationField(location);
        return Object.keys(locErrors).length > 0;
      });
      
      if (locationErrors) {
        errors.locations = 'Please fix errors in location fields';
      }
    }

    // Validate at least one specialty
    if (specialties.length === 0) {
      errors.specialties = 'At least one specialty is required';
    }

    // Filter out empty errors
    const filteredErrors = Object.fromEntries(
      Object.entries(errors).filter(([_, value]) => value !== '')
    );

    setValidationErrors(filteredErrors);
    return Object.keys(filteredErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateForm()) {
      toast.error('Please fix the validation errors');
      return;
    }

    setIsSubmitting(true);

    try {
      const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';
      
      // Create FormData for file upload
      const formDataToSend = new FormData();
      
      // Add basic company data
      Object.entries(formData).forEach(([key, value]) => {
        formDataToSend.append(key, value);
      });

      // Add logo if selected
      if (logoFile) {
        formDataToSend.append('logo_file', logoFile);
      }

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

      // Add social links (only non-empty ones)
      Object.entries(socialLinks).forEach(([platform, url]) => {
        if (url.trim()) {
          formDataToSend.append(`social_links[${platform}]`, url.trim());
        }
      });

      logger.debug('Submitting company update with data:', Object.fromEntries(formDataToSend));

      const response = await fetch(`${API_URL}/admin/companies/${slug}`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Accept': 'application/json',
          'X-HTTP-Method-Override': 'PUT',
        },
        body: formDataToSend,
      });

      const result = await response.json();
      logger.debug('Company update response:', result);

      if (response.ok && result.status === 'success') {
        toast.success('Company updated successfully!');
        router.push('/admin/companies');
      } else {
        throw new Error(result.message || 'Failed to update company');
      }

    } catch (error: any) {
      logger.error('Error updating company:', error);
      toast.error(error.message || 'Failed to update company');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-teal-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Toaster position="top-right" />
      
      {/* Header */}
      <div className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center">
              <button
                onClick={() => router.back()}
                className="mr-4 p-2 text-gray-500 hover:text-gray-700"
              >
                <ArrowLeft className="h-5 w-5" />
              </button>
              <div className="flex items-center">
                <Building className="h-6 w-6 text-teal-600 mr-2" />
                <h1 className="text-xl font-semibold text-gray-900">Edit Company</h1>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <form onSubmit={handleSubmit} className="space-y-8">
          {/* Basic Information */}
          <div className="bg-white rounded-lg shadow-sm border p-6">
            <h2 className="text-lg font-medium text-gray-900 mb-6">Basic Information</h2>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Company Name */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Company Name *
                </label>
                <input
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={handleInputChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent"
                  placeholder="Enter company name"
                />
                {validationErrors.name && (
                  <p className="mt-1 text-sm text-red-600">{validationErrors.name}</p>
                )}
              </div>

              {/* Email */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Company Email *
                </label>
                <input
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleInputChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent"
                  placeholder="company@example.com"
                />
                {validationErrors.email && (
                  <p className="mt-1 text-sm text-red-600">{validationErrors.email}</p>
                )}
              </div>

              {/* Phone */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Phone Number *
                </label>
                <input
                  type="tel"
                  name="phone"
                  value={formData.phone}
                  onChange={handleInputChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent"
                  placeholder="1234567890"
                  maxLength={10}
                />
                {validationErrors.phone && (
                  <p className="mt-1 text-sm text-red-600">{validationErrors.phone}</p>
                )}
              </div>

              {/* Website */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Website *
                </label>
                <input
                  type="url"
                  name="website"
                  value={formData.website}
                  onChange={handleInputChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent"
                  placeholder="https://company.com"
                />
                {validationErrors.website && (
                  <p className="mt-1 text-sm text-red-600">{validationErrors.website}</p>
                )}
              </div>

              {/* Industry */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Industry *
                </label>
                <select
                  name="industry"
                  value={formData.industry}
                  onChange={handleInputChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent"
                >
                  <option value="">Select industry</option>
                  {industries.map(industry => (
                    <option key={industry} value={industry}>{industry}</option>
                  ))}
                </select>
                {validationErrors.industry && (
                  <p className="mt-1 text-sm text-red-600">{validationErrors.industry}</p>
                )}
              </div>

              {/* Company Size */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Company Size *
                </label>
                <select
                  name="size"
                  value={formData.size}
                  onChange={handleInputChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent"
                >
                  <option value="">Select size</option>
                  {companySizes.map(size => (
                    <option key={size} value={size}>{size} employees</option>
                  ))}
                </select>
                {validationErrors.size && (
                  <p className="mt-1 text-sm text-red-600">{validationErrors.size}</p>
                )}
              </div>

              {/* Founded Year */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Founded Year *
                </label>
                <input
                  type="number"
                  name="founded"
                  value={formData.founded}
                  onChange={handleInputChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent"
                  placeholder="2020"
                  min="1800"
                  max={new Date().getFullYear()}
                />
                {validationErrors.founded && (
                  <p className="mt-1 text-sm text-red-600">{validationErrors.founded}</p>
                )}
              </div>

              {/* Headquarters */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Headquarters *
                </label>
                <input
                  type="text"
                  name="headquarters"
                  value={formData.headquarters}
                  onChange={handleInputChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent"
                  placeholder="City, Country"
                />
                {validationErrors.headquarters && (
                  <p className="mt-1 text-sm text-red-600">{validationErrors.headquarters}</p>
                )}
              </div>
            </div>

            {/* Description */}
            <div className="mt-6">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Company Description *
              </label>
              <textarea
                name="description"
                value={formData.description}
                onChange={handleInputChange}
                rows={4}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent"
                placeholder="Tell us about your company..."
              />
              {validationErrors.description && (
                <p className="mt-1 text-sm text-red-600">{validationErrors.description}</p>
              )}
            </div>
          </div>

          {/* Logo Upload */}
          <div className="bg-white rounded-lg shadow-sm border p-6">
            <h2 className="text-lg font-medium text-gray-900 mb-6">Company Logo</h2>
            
            <div className="flex items-center space-x-6">
              <div className="flex-shrink-0">
                {logoPreview ? (
                  <div className="relative">
                    <Image
                      src={logoPreview}
                      alt="Logo preview"
                      width={100}
                      height={100}
                      className="w-24 h-24 object-cover rounded-lg border"
                    />
                    <button
                      type="button"
                      onClick={removeLogo}
                      className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1 hover:bg-red-600"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                ) : (
                  <div className="w-24 h-24 border-2 border-dashed border-gray-300 rounded-lg flex items-center justify-center">
                    <Building className="h-8 w-8 text-gray-400" />
                  </div>
                )}
              </div>
              
              <div className="flex-1">
                <input
                  ref={logoInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleLogoChange}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => logoInputRef.current?.click()}
                  className="bg-white border border-gray-300 rounded-md px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 flex items-center"
                >
                  <Upload className="h-4 w-4 mr-2" />
                  Upload Logo
                </button>
                <p className="mt-1 text-sm text-gray-500">
                  PNG, JPG up to 5MB. Recommended: 200x200px
                </p>
              </div>
            </div>
          </div>

          {/* Locations */}
          <div className="bg-white rounded-lg shadow-sm border p-6">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-lg font-medium text-gray-900">Office Locations</h2>
              <button
                type="button"
                onClick={addLocation}
                className="bg-teal-600 text-white px-3 py-2 rounded-md text-sm font-medium hover:bg-teal-700 flex items-center"
              >
                <Plus className="h-4 w-4 mr-1" />
                Add Location
              </button>
            </div>

            {locations.length === 0 ? (
              <div className="text-center py-6 border-2 border-dashed border-gray-300 rounded-lg">
                <MapPin className="h-8 w-8 text-gray-400 mx-auto mb-2" />
                <p className="text-gray-500">No locations added yet</p>
              </div>
            ) : (
              <div className="space-y-4">
                {locations.map((location, index) => (
                  <div key={location.id} className="border border-gray-200 rounded-lg p-4">
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center">
                        <span className="text-sm font-medium text-gray-700">
                          Location {index + 1}
                        </span>
                        {location.isPrimary && (
                          <span className="ml-2 px-2 py-1 bg-teal-100 text-teal-800 text-xs rounded-full">
                            Primary
                          </span>
                        )}
                      </div>
                      <div className="flex items-center space-x-2">
                        {!location.isPrimary && (
                          <button
                            type="button"
                            onClick={() => setPrimaryLocation(location.id)}
                            className="text-teal-600 hover:text-teal-800 text-sm"
                          >
                            Set as Primary
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => removeLocation(location.id)}
                          className="text-red-600 hover:text-red-800"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          City *
                        </label>
                        <input
                          type="text"
                          value={location.city}
                          onChange={(e) => updateLocation(location.id, 'city', e.target.value)}
                          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent"
                          placeholder="Enter city"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Country *
                        </label>
                        <input
                          type="text"
                          value={location.country}
                          onChange={(e) => updateLocation(location.id, 'country', e.target.value)}
                          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent"
                          placeholder="Enter country"
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
            
            {validationErrors.locations && (
              <p className="mt-2 text-sm text-red-600">{validationErrors.locations}</p>
            )}
          </div>

          {/* Specialties */}
          <div className="bg-white rounded-lg shadow-sm border p-6">
            <h2 className="text-lg font-medium text-gray-900 mb-6">Company Specialties</h2>
            
            <div className="flex gap-3 mb-4">
              <input
                type="text"
                value={newSpecialty}
                onChange={(e) => setNewSpecialty(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), addSpecialty())}
                className="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent"
                placeholder="Enter a specialty"
              />
              <button
                type="button"
                onClick={addSpecialty}
                className="bg-teal-600 text-white px-4 py-2 rounded-md hover:bg-teal-700 flex items-center"
              >
                <Plus className="h-4 w-4 mr-1" />
                Add
              </button>
            </div>

            {specialtyMessage && (
              <p className="mb-4 text-sm text-red-600">{specialtyMessage}</p>
            )}

            {specialties.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {specialties.map((specialty, index) => (
                  <span
                    key={index}
                    className="inline-flex items-center px-3 py-1 rounded-full text-sm bg-teal-100 text-teal-800"
                  >
                    {specialty}
                    <button
                      type="button"
                      onClick={() => removeSpecialty(index)}
                      className="ml-2 text-teal-600 hover:text-teal-800"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                ))}
              </div>
            ) : (
              <div className="text-center py-6 border-2 border-dashed border-gray-300 rounded-lg">
                <Briefcase className="h-8 w-8 text-gray-400 mx-auto mb-2" />
                <p className="text-gray-500">No specialties added yet</p>
              </div>
            )}

            {validationErrors.specialties && (
              <p className="mt-2 text-sm text-red-600">{validationErrors.specialties}</p>
            )}
          </div>

          {/* Social Links */}
          <div className="bg-white rounded-lg shadow-sm border p-6">
            <h2 className="text-lg font-medium text-gray-900 mb-6">Social Media Links</h2>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {Object.entries(socialLinks).map(([platform, url]) => (
                <div key={platform}>
                  <label className="block text-sm font-medium text-gray-700 mb-2 capitalize">
                    {platform}
                  </label>
                  <input
                    type="url"
                    value={url}
                    onChange={(e) => handleSocialLinkChange(platform as keyof typeof socialLinks, e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent"
                    placeholder={`https://${platform}.com/company`}
                  />
                </div>
              ))}
            </div>
          </div>

          {/* Submit Button */}
          <div className="flex justify-end space-x-4">
            <button
              type="button"
              onClick={() => router.back()}
              className="px-6 py-3 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-6 py-3 bg-teal-600 text-white rounded-md hover:bg-teal-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center"
            >
              {isSubmitting ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                  Updating...
                </>
              ) : (
                <>
                  <Save className="h-4 w-4 mr-2" />
                  Update Company
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
