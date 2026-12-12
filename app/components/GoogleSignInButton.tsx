'use client'

import { GoogleLogin, CredentialResponse } from '@react-oauth/google'
import { logger } from '@/app/lib/logger';
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { useAuth } from '@/app/contexts/AuthContext'
import { initCSRF } from '@/app/lib/csrf'
import { trackMetaCompleteRegistration } from '@/app/lib/analytics'

interface GoogleSignInButtonProps {
  callbackUrl?: string
  className?: string
  role?: 'candidate' | 'employer'
  trackRegistration?: boolean
}

export default function GoogleSignInButton({ 
  callbackUrl = '/', 
  className,
  role = 'candidate',
  trackRegistration = false
}: GoogleSignInButtonProps) {
  const router = useRouter()
  const { login } = useAuth()
  const [isLoading, setIsLoading] = useState(false)
  
  const [error, setError] = useState<string | null>(null)
  
  const handleSuccess = async (credentialResponse: CredentialResponse) => {
    setIsLoading(true)
    setError(null)
    
    try {
      // Initialize CSRF token before authentication
      await initCSRF()
      
      // Send credential to backend (Next.js API route proxies to Laravel)
      const response = await fetch('/api/auth/google-login', {
        method: 'POST',
        credentials: 'include', // Include cookies
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          credential: credentialResponse.credential,
          role,
        }),
      })
      
      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.message || 'Backend authentication failed')
      }
      
      const data = await response.json()
      
      // Store authentication data using AuthContext
      // Token is now in httpOnly cookie, don't store in localStorage
      if (data.status === 'success' && data.data) {
        login({
          id: data.data.id,
          name: data.data.name,
          email: data.data.email,
          role: data.data.role || 'candidate'
        }, false) // Google OAuth doesn't use "remember me" by default
        
        if (trackRegistration) {
          trackMetaCompleteRegistration({ content_name: role === 'employer' ? 'HR Employer Signup' : 'Candidate Signup', status: 'completed' });
        }
        
        // Use window.location for hard redirect to ensure cookie is properly recognized
        // This prevents middleware from redirecting back due to timing issues
        window.location.href = callbackUrl
      } else {
        throw new Error('Invalid response from backend')
      }
    } catch (error) {
      logger.error('Google sign in error:', error)
      const message = error instanceof Error ? error.message : 'Google sign-in failed. Please try again.'
      setError(message)
      setIsLoading(false)
    }
  }
  
  const handleError = () => {
    logger.error('Google sign in failed')
    setError('Google sign-in failed. Please try again.')
    setIsLoading(false)
  }
  
  return (
    <div className={className || "w-full"}>
      {error && (
        <div className="mb-3 p-3 bg-red-50 border border-red-200 rounded text-sm text-red-700">
          {error}
        </div>
      )}
      {isLoading ? (
        <div className="flex justify-center items-center p-3 border border-gray-300 rounded">
          <span className="text-gray-600">Signing in...</span>
        </div>
      ) : (
        <GoogleLogin
          onSuccess={handleSuccess}
          onError={handleError}
          useOneTap
          theme="outline"
          size="large"
          text="continue_with"
          width="100%"
        />
      )}
    </div>
  )
}

