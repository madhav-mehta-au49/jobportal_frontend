'use client'

import React, { useState, useEffect } from 'react'
import { logger } from '@/app/lib/logger';
import { JobService } from '@/app/services/jobs/jobService'
import { toast } from 'react-hot-toast'
import { trackMetaSubscribe } from '@/app/lib/analytics'

interface JobAlertWidgetProps {
  jobId: number
  jobTitle: string
  className?: string
  variant?: 'default' | 'compact' | 'mobile'
  showIcon?: boolean
  fullWidth?: boolean
}

export const JobAlertWidget: React.FC<JobAlertWidgetProps> = ({
  jobId,
  jobTitle,
  className = '',
  variant = 'default',
  showIcon = true,
  fullWidth = false
}) => {
  const [email, setEmail] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [isSuccess, setIsSuccess] = useState(false)
  const [showForm, setShowForm] = useState(false)
  const [isMobile, setIsMobile] = useState(false)

  // Detect mobile screen size (including 6.94 inch phones)
  useEffect(() => {
    const checkMobile = () => {
      const width = window.innerWidth
      const height = window.innerHeight
      // 6.94 inch phones typically have ~414-428px width in portrait
      setIsMobile(width <= 768 || (width <= 428 && height >= 800))
    }
    
    checkMobile()
    window.addEventListener('resize', checkMobile)
    return () => window.removeEventListener('resize', checkMobile)
  }, [])

  const validateEmail = (email: string) => {
    if (!email.trim()) {
      toast.error('Please enter your email address')
      return false
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(email)) {
      toast.error('Please enter a valid email address')
      return false
    }
    return true
  }

  const handleCreateAlert = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!validateEmail(email)) {
      return
    }

    setIsLoading(true)

    try {
      await JobService.createJobAlert(email, jobId)
      trackMetaSubscribe({ content_name: 'job_alert:' + (jobTitle || ''), value: 0 });
      setIsSuccess(true)
      setShowForm(false)
      toast.success('Job alert created successfully! Check your email for confirmation.')
    } catch (error: any) {
      logger.error('Job alert creation failed:', error)
      const errorMessage = error.response?.data?.message || 'Failed to create job alert. Please try again.'
      toast.error(errorMessage)
    } finally {
      setIsLoading(false)
    }
  }

  const handleToggleForm = () => {
    setShowForm(!showForm)
    setEmail('')
    setIsSuccess(false)
  }

  const handleCreateAnother = () => {
    setShowForm(false)
    setEmail('')
    setIsSuccess(false)
  }

  // Dynamic styling based on variant and mobile detection
  const getVariantStyle = () => {
    if (variant === 'mobile' || (variant === 'default' && isMobile)) {
      return {
        padding: 'px-3 py-2 text-sm',
        iconSize: 'w-4 h-4',
        spacing: 'space-y-2',
        buttonSize: 'text-sm'
      }
    }
    if (variant === 'compact') {
      return {
        padding: 'px-3 py-2 text-sm',
        iconSize: 'w-4 h-4',
        spacing: 'space-y-2',
        buttonSize: 'text-sm'
      }
    }
    return {
      padding: 'px-4 py-3 text-base',
      iconSize: 'w-5 h-5',
      spacing: 'space-y-3',
      buttonSize: 'text-base'
    }
  }

  const styles = getVariantStyle()
  const containerWidth = fullWidth ? 'w-full' : isMobile ? 'w-full' : 'w-auto'

  // Prevent event propagation to avoid triggering parent navigation
  const stopPropagation = (e: React.MouseEvent | React.FormEvent) => {
    e.preventDefault()
    e.stopPropagation()
  }

  // For input fields, only stop propagation but allow default input behavior
  const handleInputEvent = (e: React.MouseEvent | React.FocusEvent | React.ChangeEvent) => {
    e.stopPropagation()
    // Don't prevent default on change events to allow typing
  }

  // Handle container clicks - prevent navigation but allow child elements to function
  const handleContainerClick = (e: React.MouseEvent) => {
    e.stopPropagation()
  }

  return (
    <div 
      className={`job-alert-widget ${containerWidth} ${className} relative z-10`}
      onClick={handleContainerClick}
      onMouseDown={(e) => e.stopPropagation()}
      data-interactive="true"
    >
      {!showForm && !isSuccess && (
        <button
          onClick={(e) => {
            stopPropagation(e)
            handleToggleForm()
          }}
          aria-label="Create job alert"
          className={`
            ${styles.padding}
            bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg
            flex items-center justify-center gap-2 transition-colors duration-200
            focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2
            ${containerWidth}
            ${isMobile ? 'min-h-[44px] touch-manipulation' : ''}
          `}
          disabled={isLoading}
        >
          {showIcon && (
            <svg className={styles.iconSize} fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-5 5-5-5h5v-5a7.5 7.5 0 01-15 0V7H3l5-5 5 5H8v10z" />
            </svg>
          )}
          Create Job Alert
        </button>
      )}

      {showForm && (
        <div className={`${styles.spacing} ${isMobile ? 'px-1' : ''}`}>
          <div className="text-center">
            <h4 className={`${styles.buttonSize} font-medium text-gray-900`}>
              Get notified about similar jobs
            </h4>
            <p className={`${isMobile ? 'text-xs' : 'text-sm'} text-gray-600 mt-1`}>
              We&apos;ll email you when jobs similar to &quot;{jobTitle.length > 30 && isMobile ? jobTitle.substring(0, 30) + '...' : jobTitle}&quot; are posted
            </p>
          </div>
          
          <form 
            onSubmit={(e) => {
              stopPropagation(e)
              handleCreateAlert(e)
            }}
            className={styles.spacing} 
            role="form" 
            noValidate
            data-interactive="true"
          >
            <div>
              <label htmlFor="alert-email" className="sr-only">
                Email address
              </label>
              <input
                id="alert-email"
                type="email"
                placeholder="Enter your email"
                value={email}
                onChange={(e) => {
                  handleInputEvent(e)
                  setEmail(e.target.value)
                }}
                onClick={handleInputEvent}
                onFocus={handleInputEvent}
                onMouseDown={handleInputEvent}
                onKeyDown={(e) => e.stopPropagation()}
                onKeyPress={(e) => e.stopPropagation()}
                onKeyUp={(e) => e.stopPropagation()}
                className={`
                  ${styles.padding}
                  w-full border border-gray-300 rounded-lg focus:outline-none 
                  focus:ring-2 focus:ring-blue-500 focus:border-transparent
                  placeholder-gray-400
                  ${isMobile ? 'min-h-[44px] touch-manipulation' : ''}
                `}
                disabled={isLoading}
                data-interactive="true"
              />
            </div>
            
            <div className={`flex gap-2 ${isMobile ? 'flex-col' : ''}`}>
              <button
                type="submit"
                disabled={isLoading}
                className={`
                  ${styles.padding}
                  ${isMobile ? 'w-full' : 'flex-1'} bg-green-600 hover:bg-green-700 disabled:bg-green-400
                  text-white font-medium rounded-lg transition-colors duration-200
                  focus:outline-none focus:ring-2 focus:ring-green-500 focus:ring-offset-2
                  flex items-center justify-center gap-2
                  ${isMobile ? 'min-h-[44px] touch-manipulation' : ''}
                `}
              >
                {isLoading ? (
                  <>
                    <svg className="animate-spin w-4 h-4" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    Creating...
                  </>
                ) : (
                  'Create Alert'
                )}
              </button>
              
              <button
                type="button"
                onClick={(e) => {
                  stopPropagation(e)
                  handleToggleForm()
                }}
                disabled={isLoading}
                className={`
                  ${styles.padding}
                  ${isMobile ? 'w-full' : ''} bg-gray-300 hover:bg-gray-400 text-gray-700 font-medium rounded-lg
                  transition-colors duration-200 focus:outline-none focus:ring-2 
                  focus:ring-gray-500 focus:ring-offset-2
                  ${isMobile ? 'min-h-[44px] touch-manipulation' : ''}
                `}
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {isSuccess && (
        <div className={`text-center ${styles.spacing} ${isMobile ? 'px-1' : ''}`}>
          <div className={`${isMobile ? 'w-12 h-12' : 'w-16 h-16'} mx-auto bg-green-100 rounded-full flex items-center justify-center`}>
            <svg className={`${isMobile ? 'w-6 h-6' : 'w-8 h-8'} text-green-600`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
          </div>
          <div>
            <h4 className={`${styles.buttonSize} font-medium text-gray-900`}>
              Job Alert Created!
            </h4>
            <p className={`${isMobile ? 'text-xs' : 'text-sm'} text-gray-600 mt-1`}>
              Check your email for confirmation. We&apos;ll notify you about similar jobs.
            </p>
          </div>
          <button
            onClick={(e) => {
              stopPropagation(e)
              handleCreateAnother()
            }}
            className={`
              ${styles.padding}
              text-blue-600 hover:text-blue-700 font-medium transition-colors duration-200
              focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 rounded
              ${isMobile ? 'min-h-[44px] touch-manipulation w-full' : ''}
            `}
          >
            Create Another Alert
          </button>
        </div>
      )}
    </div>
  )
}

export default JobAlertWidget