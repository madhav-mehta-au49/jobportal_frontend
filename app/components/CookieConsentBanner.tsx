'use client';

import { useState, useEffect } from 'react';
import { FiX, FiSettings, FiShield, FiInfo } from 'react-icons/fi';
import { useAnalytics } from './analytics/AnalyticsProvider';
import Link from 'next/link';

interface CookieConsentBannerProps {
  position?: 'bottom' | 'top';
  showDetailsButton?: boolean;
}

export default function CookieConsentBanner({ 
  position = 'bottom',
  showDetailsButton = true 
}: CookieConsentBannerProps) {
  const [isVisible, setIsVisible] = useState(false);
  const [showDetails, setShowDetails] = useState(false);
  const [preferences, setPreferences] = useState({
    necessary: true, // Always true, cannot be disabled
    analytics: true,
    marketing: false,
  });

  const { hasConsent, grantConsent, revokeConsent } = useAnalytics();

  useEffect(() => {
    // Check if user has already made a consent choice
    const consentChoice = localStorage.getItem('cookie_consent_choice');
    const analyticsConsent = localStorage.getItem('analytics_consent');
    
    // Show banner if no consent choice has been made
    if (!consentChoice) {
      setIsVisible(true);
    }

    // Set preferences based on existing consent
    if (analyticsConsent === 'true') {
      setPreferences(prev => ({ ...prev, analytics: true }));
    }
  }, []);

  const handleAcceptAll = () => {
    // Grant all consents
    grantConsent();
    localStorage.setItem('cookie_consent_choice', 'accepted_all');
    localStorage.setItem('analytics_consent', 'true');
    localStorage.setItem('marketing_consent', 'true');
    setIsVisible(false);
  };

  const handleAcceptNecessary = () => {
    // Only accept necessary cookies
    revokeConsent();
    localStorage.setItem('cookie_consent_choice', 'necessary_only');
    localStorage.setItem('analytics_consent', 'false');
    localStorage.setItem('marketing_consent', 'false');
    setIsVisible(false);
  };

  const handleCustomPreferences = () => {
    // Apply custom preferences
    if (preferences.analytics) {
      grantConsent();
      localStorage.setItem('analytics_consent', 'true');
    } else {
      revokeConsent();
      localStorage.setItem('analytics_consent', 'false');
    }
    
    localStorage.setItem('cookie_consent_choice', 'custom');
    localStorage.setItem('marketing_consent', preferences.marketing.toString());
    setIsVisible(false);
  };

  const handleRejectAll = () => {
    // Reject all non-necessary cookies
    revokeConsent();
    localStorage.setItem('cookie_consent_choice', 'rejected');
    localStorage.setItem('analytics_consent', 'false');
    localStorage.setItem('marketing_consent', 'false');
    setIsVisible(false);
  };

  if (!isVisible) return null;

  return (
    <>
      {/* Backdrop */}
      <div className="fixed inset-0 bg-black bg-opacity-25 z-40" />
      
      {/* Banner */}
      <div 
        className={`fixed left-0 right-0 z-50 bg-white border-t border-gray-200 shadow-2xl ${
          position === 'bottom' ? 'bottom-0' : 'top-0'
        }`}
      >
        <div className="container mx-auto px-4 py-6 max-w-6xl">
          <div className="flex flex-col lg:flex-row lg:items-center gap-6">
            
            {/* Content */}
            <div className="flex-1">
              <div className="flex items-start gap-3 mb-4">
                <FiShield className="text-teal-600 text-xl mt-1 flex-shrink-0" />
                <div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-2">
                    We use cookies to improve your experience
                  </h3>
                  <p className="text-gray-600 text-sm leading-relaxed">
                    We use cookies and similar technologies to provide the best experience on our website. 
                    Some are necessary for basic functionality, while others help us understand how you use our site 
                    and improve our services.
                  </p>
                </div>
              </div>

              {/* Cookie Details (Expandable) */}
              {showDetails && (
                <div className="bg-gray-50 rounded-lg p-4 mb-4 space-y-3">
                  
                  {/* Necessary Cookies */}
                  <div className="flex items-center justify-between">
                    <div className="flex-1">
                      <h4 className="font-medium text-gray-900">Necessary Cookies</h4>
                      <p className="text-sm text-gray-600">Required for basic site functionality and security</p>
                    </div>
                    <div className="flex items-center">
                      <span className="text-sm text-gray-500 mr-2">Always Active</span>
                      <div className="w-10 h-6 bg-green-500 rounded-full relative">
                        <div className="w-4 h-4 bg-white rounded-full absolute top-1 right-1"></div>
                      </div>
                    </div>
                  </div>

                  {/* Analytics Cookies */}
                  <div className="flex items-center justify-between">
                    <div className="flex-1">
                      <h4 className="font-medium text-gray-900">Analytics Cookies</h4>
                      <p className="text-sm text-gray-600">Help us understand how visitors use our website</p>
                    </div>
                    <div className="flex items-center">
                      <button
                        onClick={() => setPreferences(prev => ({ ...prev, analytics: !prev.analytics }))}
                        className={`w-10 h-6 rounded-full relative transition-colors ${
                          preferences.analytics ? 'bg-teal-500' : 'bg-gray-300'
                        }`}
                      >
                        <div className={`w-4 h-4 bg-white rounded-full absolute top-1 transition-transform ${
                          preferences.analytics ? 'translate-x-4' : 'translate-x-1'
                        }`}></div>
                      </button>
                    </div>
                  </div>

                  {/* Marketing Cookies */}
                  <div className="flex items-center justify-between">
                    <div className="flex-1">
                      <h4 className="font-medium text-gray-900">Marketing Cookies</h4>
                      <p className="text-sm text-gray-600">Used to deliver relevant advertisements</p>
                    </div>
                    <div className="flex items-center">
                      <button
                        onClick={() => setPreferences(prev => ({ ...prev, marketing: !prev.marketing }))}
                        className={`w-10 h-6 rounded-full relative transition-colors ${
                          preferences.marketing ? 'bg-teal-500' : 'bg-gray-300'
                        }`}
                      >
                        <div className={`w-4 h-4 bg-white rounded-full absolute top-1 transition-transform ${
                          preferences.marketing ? 'translate-x-4' : 'translate-x-1'
                        }`}></div>
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* Links */}
              <div className="flex flex-wrap gap-4 text-sm">
                <Link 
                  href="/cookies" 
                  className="text-teal-600 hover:text-teal-700 underline"
                >
                  Cookie Policy
                </Link>
                <Link 
                  href="/privacy-policy" 
                  className="text-teal-600 hover:text-teal-700 underline"
                >
                  Privacy Policy
                </Link>
              </div>
            </div>

            {/* Actions */}
            <div className="flex flex-col sm:flex-row lg:flex-col gap-3 lg:min-w-[200px]">
              
              {/* Primary Actions */}
              <div className="flex flex-col gap-2">
                <button
                  onClick={handleAcceptAll}
                  className="bg-teal-600 hover:bg-teal-700 text-white px-6 py-2 rounded-md font-medium transition-colors whitespace-nowrap"
                >
                  Accept All
                </button>
                
                <button
                  onClick={handleAcceptNecessary}
                  className="bg-gray-600 hover:bg-gray-700 text-white px-6 py-2 rounded-md font-medium transition-colors whitespace-nowrap"
                >
                  Necessary Only
                </button>
              </div>

              {/* Secondary Actions */}
              <div className="flex flex-col gap-2">
                {showDetailsButton && (
                  <button
                    onClick={() => setShowDetails(!showDetails)}
                    className="border border-gray-300 hover:border-gray-400 text-gray-700 px-6 py-2 rounded-md font-medium transition-colors whitespace-nowrap flex items-center justify-center gap-2"
                  >
                    <FiSettings size={16} />
                    {showDetails ? 'Hide' : 'Customize'}
                  </button>
                )}
                
                {showDetails && (
                  <button
                    onClick={handleCustomPreferences}
                    className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2 rounded-md font-medium transition-colors whitespace-nowrap"
                  >
                    Save Preferences
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
