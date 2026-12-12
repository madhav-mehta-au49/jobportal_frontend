'use client';

import React, { useState, useEffect } from 'react';
import { logger } from '@/app/lib/logger';
import { FaUser, FaEnvelope, FaUserTag, FaTimes, FaSpinner, FaLock, FaEye, FaEyeSlash } from 'react-icons/fa';
import { toast } from 'react-hot-toast';
import { useAdminAuth } from '@/contexts/AdminAuthContext';

interface User {
  id: number;
  name: string;
  email: string;
  role: 'candidate' | 'employer';
  created_at: string;
  updated_at: string;
  email_verified_at?: string;
}

interface EditUserModalProps {
  isOpen: boolean;
  user: User;
  onClose: () => void;
  onSuccess: () => void;
}

export default function EditUserModal({ isOpen, user, onClose, onSuccess }: EditUserModalProps) {
  const { token } = useAdminAuth();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    password: '',
    confirmPassword: '',
    role: 'candidate' as 'candidate' | 'employer'
  });

  const [errors, setErrors] = useState<Record<string, string>>({});

  // Initialize form data when user changes
  useEffect(() => {
    if (user) {
      const nameParts = user.name.split(' ');
      setFormData({
        firstName: nameParts[0] || '',
        lastName: nameParts.slice(1).join(' ') || '',
        email: user.email,
        password: '',
        confirmPassword: '',
        role: user.role
      });
      setErrors({});
    }
  }, [user]);

  const validateForm = () => {
    const newErrors: Record<string, string> = {};

    // First Name validation - allow single character names
    if (!formData.firstName.trim()) {
      newErrors.firstName = 'Enter first name';
    } else if (formData.firstName.trim().length < 1) {
      newErrors.firstName = 'First name must be at least 1 character';
    } else if (!/^[a-zA-Z\s]+$/.test(formData.firstName.trim())) {
      newErrors.firstName = 'First name can only contain letters and spaces';
    }

    // Last Name validation - allow single character names
    if (!formData.lastName.trim()) {
      newErrors.lastName = 'Enter last name';
    } else if (formData.lastName.trim().length < 1) {
      newErrors.lastName = 'Last name must be at least 1 character';
    } else if (!/^[a-zA-Z\s]+$/.test(formData.lastName.trim())) {
      newErrors.lastName = 'Last name can only contain letters and spaces';
    }

    // Email validation
    if (!formData.email.trim()) {
      newErrors.email = 'Enter email address';
    } else {
      // Comprehensive email validation
      const emailRegex = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*\.[a-zA-Z]{2,}$/;
      
      if (!emailRegex.test(formData.email)) {
        newErrors.email = 'Please enter a valid email address';
      } else {
        // Additional validation for domain parts
        const parts = formData.email.split('@');
        if (parts.length !== 2 || !parts[1]) {
          newErrors.email = 'Please enter a valid email address';
        } else {
          const domain = parts[1];
          const domainParts = domain.split('.');
          
          // Check if any domain part starts with a number (which is invalid for most email providers)
          const hasInvalidDomainPart = domainParts.some(part => /^[0-9]/.test(part));
          
          if (hasInvalidDomainPart) {
            newErrors.email = 'Please enter a valid email address';
          }
          
          // Ensure domain has at least 2 parts and TLD is at least 2 characters
          const lastPart = domainParts[domainParts.length - 1];
          if (domainParts.length < 2 || !lastPart || lastPart.length < 2) {
            newErrors.email = 'Please enter a valid email address';
          }
        }
      }
    }

    // Password is optional for editing
    if (formData.password && formData.password.length < 6) {
      newErrors.password = 'Password must be at least 6 characters long';
    } else if (formData.password && !/(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/.test(formData.password)) {
      newErrors.password = 'Password must contain at least one uppercase letter, one lowercase letter, and one number';
    }

    // Confirm Password validation
    if (formData.password && !formData.confirmPassword) {
      newErrors.confirmPassword = 'Please confirm your password';
    } else if (formData.password && formData.password !== formData.confirmPassword) {
      newErrors.confirmPassword = 'Passwords do not match';
    }

    // Role validation
    if (!formData.role) {
      newErrors.role = 'User role is required';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateForm()) {
      return;
    }

    setIsSubmitting(true);

    try {
      const userData: any = {
        first_name: formData.firstName,
        last_name: formData.lastName,
        name: `${formData.firstName} ${formData.lastName}`,
        email: formData.email,
        role: formData.role
      };

      // Only include password if it's provided
      if (formData.password) {
        userData.password = formData.password;
        userData.password_confirmation = formData.confirmPassword;
      }

      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/admin/users/${user.id}`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(userData),
      });

      const data: any = await response.json();

      if (response.ok) {
        toast.success('User updated successfully');
        onSuccess();
      } else {
        if (data.errors) {
          // Handle validation errors from backend
          const backendErrors: Record<string, string> = {};
          Object.keys(data.errors).forEach(key => {
            backendErrors[key] = data.errors[key][0]; // Take first error message
          });
          setErrors(backendErrors);
        } else {
          toast.error(data.message || 'Failed to update user');
        }
      }
    } catch (error) {
      logger.error('Error updating user:', error);
      toast.error('Error updating user. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const validateField = (name: string, value: string, currentFormData = formData) => {
    const newErrors: Record<string, string> = {};

    switch (name) {
      case 'firstName':
        if (!value.trim()) {
          newErrors.firstName = 'Enter first name';
        } else if (value.trim().length < 1) {
          newErrors.firstName = 'First name must be at least 1 character';
        } else if (!/^[a-zA-Z\s]+$/.test(value.trim())) {
          newErrors.firstName = 'First name can only contain letters and spaces';
        }
        break;

      case 'lastName':
        if (!value.trim()) {
          newErrors.lastName = 'Enter last name';
        } else if (value.trim().length < 1) {
          newErrors.lastName = 'Last name must be at least 1 character';
        } else if (!/^[a-zA-Z\s]+$/.test(value.trim())) {
          newErrors.lastName = 'Last name can only contain letters and spaces';
        }
        break;

      case 'email':
        if (!value.trim()) {
          newErrors.email = 'Enter email address';
        } else {
          // Comprehensive email validation
          const emailRegex = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*\.[a-zA-Z]{2,}$/;
          
          if (!emailRegex.test(value)) {
            newErrors.email = 'Please enter a valid email address';
          } else {
            // Additional validation for domain parts
            const parts = value.split('@');
            if (parts.length !== 2 || !parts[1]) {
              newErrors.email = 'Please enter a valid email address';
            } else {
              const domain = parts[1];
              const domainParts = domain.split('.');
              
              // Check if any domain part starts with a number (which is invalid for most email providers)
              const hasInvalidDomainPart = domainParts.some(part => /^[0-9]/.test(part));
              
              if (hasInvalidDomainPart) {
                newErrors.email = 'Please enter a valid email address';
              }
              
              // Ensure domain has at least 2 parts and TLD is at least 2 characters
              const lastPart = domainParts[domainParts.length - 1];
              if (domainParts.length < 2 || !lastPart || lastPart.length < 2) {
                newErrors.email = 'Please enter a valid email address';
              }
            }
          }
        }
        break;

      case 'password':
        // Password is optional for editing
        if (value && value.length < 6) {
          newErrors.password = 'Password must be at least 6 characters long';
        } else if (value && !/(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/.test(value)) {
          newErrors.password = 'Password must contain at least one uppercase letter, one lowercase letter, and one number';
        }
        break;

      case 'confirmPassword':
        if (currentFormData.password && !value) {
          newErrors.confirmPassword = 'Please confirm your password';
        } else if (currentFormData.password && currentFormData.password !== value) {
          newErrors.confirmPassword = 'Passwords do not match';
        }
        break;

      case 'role':
        if (!value) {
          newErrors.role = 'User role is required';
        }
        break;
    }

    return newErrors[name];
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    
    // For firstName and lastName, prevent invalid characters from being typed
    if (name === 'firstName' || name === 'lastName') {
      // Only allow letters and spaces
      const sanitizedValue = value.replace(/[^a-zA-Z\s]/g, '');
      const newFormData = { ...formData, [name]: sanitizedValue };
      setFormData(newFormData);
      
      // Validate the sanitized value
      const fieldError = validateField(name, sanitizedValue, newFormData);
      setErrors(prev => ({ ...prev, [name]: fieldError || '' }));
    } else {
      const newFormData = { ...formData, [name]: value };
      setFormData(newFormData);
      
      // Real-time validation for other fields
      const fieldError = validateField(name, value, newFormData);
      setErrors(prev => ({ ...prev, [name]: fieldError || '' }));
      
      // If password changes, re-validate confirm password
      if (name === 'password' && formData.confirmPassword) {
        const confirmError = validateField('confirmPassword', formData.confirmPassword, newFormData);
        setErrors(prev => ({ ...prev, confirmPassword: confirmError || '' }));
      }
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-md max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <h2 className="text-2xl font-bold text-gray-800">Edit User</h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition-colors"
          >
            <FaTimes className="text-xl" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6">
          <div className="space-y-4">
            {/* First Name */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                <FaUser className="inline mr-2" />
                First Name
              </label>
              <input
                type="text"
                name="firstName"
                value={formData.firstName}
                onChange={handleInputChange}
                className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                  errors.firstName ? 'border-red-500' : 'border-gray-300'
                }`}
                placeholder="Enter first name"
              />
              {errors.firstName && (
                <p className="text-red-500 text-sm mt-1">{errors.firstName}</p>
              )}
            </div>

            {/* Last Name */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                <FaUser className="inline mr-2" />
                Last Name
              </label>
              <input
                type="text"
                name="lastName"
                value={formData.lastName}
                onChange={handleInputChange}
                className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                  errors.lastName ? 'border-red-500' : 'border-gray-300'
                }`}
                placeholder="Enter last name"
              />
              {errors.lastName && (
                <p className="text-red-500 text-sm mt-1">{errors.lastName}</p>
              )}
            </div>

            {/* Email */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                <FaEnvelope className="inline mr-2" />
                Email Address
              </label>
              <input
                type="email"
                name="email"
                value={formData.email}
                onChange={handleInputChange}
                className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                  errors.email ? 'border-red-500' : 'border-gray-300'
                }`}
                placeholder="Enter email address"
              />
              {errors.email && (
                <p className="text-red-500 text-sm mt-1">{errors.email}</p>
              )}
            </div>

            {/* Role */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                <FaUserTag className="inline mr-2" />
                User Role
              </label>
              <select
                name="role"
                value={formData.role}
                onChange={handleInputChange}
                className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                  errors.role ? 'border-red-500' : 'border-gray-300'
                }`}
              >
                <option value="candidate">Job Seeker</option>
                <option value="employer">Employer</option>
              </select>
              {errors.role && (
                <p className="text-red-500 text-sm mt-1">{errors.role}</p>
              )}
            </div>

            {/* Password Section */}
            <div className="border-t border-gray-200 pt-4">
              <h3 className="text-sm font-medium text-gray-700 mb-3">Change Password (Optional)</h3>
              
              {/* Password */}
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  <FaLock className="inline mr-2" />
                  New Password
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    name="password"
                    value={formData.password}
                    onChange={handleInputChange}
                    className={`w-full px-4 py-2 pr-10 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                      errors.password ? 'border-red-500' : 'border-gray-300'
                    }`}
                    placeholder="Enter new password (leave blank to keep current)"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
                  >
                    {showPassword ? <FaEyeSlash /> : <FaEye />}
                  </button>
                </div>
                {errors.password && (
                  <p className="text-red-500 text-sm mt-1">{errors.password}</p>
                )}
              </div>

              {/* Confirm Password */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  <FaLock className="inline mr-2" />
                  Confirm New Password
                </label>
                <div className="relative">
                  <input
                    type={showConfirmPassword ? 'text' : 'password'}
                    name="confirmPassword"
                    value={formData.confirmPassword}
                    onChange={handleInputChange}
                    className={`w-full px-4 py-2 pr-10 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                      errors.confirmPassword ? 'border-red-500' : 'border-gray-300'
                    }`}
                    placeholder="Confirm new password"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
                  >
                    {showConfirmPassword ? <FaEyeSlash /> : <FaEye />}
                  </button>
                </div>
                {errors.confirmPassword && (
                  <p className="text-red-500 text-sm mt-1">{errors.confirmPassword}</p>
                )}
              </div>
            </div>
          </div>

          {/* Form Actions */}
          <div className="flex gap-3 mt-6 pt-6 border-t border-gray-200">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="flex-1 px-4 py-2 bg-gradient-to-r from-blue-500 to-teal-500 text-white rounded-lg hover:from-blue-600 hover:to-teal-600 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isSubmitting ? 'Updating...' : 'Update User'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
