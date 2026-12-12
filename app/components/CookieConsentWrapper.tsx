'use client';

import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import CookieConsentBanner from './CookieConsentBanner';

export default function CookieConsentWrapper() {
  const [portalElement, setPortalElement] = useState<Element | null>(null);

  useEffect(() => {
    // Find the portal element after component mounts
    const element = document.getElementById('cookie-consent-portal');
    setPortalElement(element);
  }, []);

  // Only render if we're in production or cookie banner is explicitly enabled
  const shouldShow = process.env.NODE_ENV === 'production' || 
                    process.env.NEXT_PUBLIC_SHOW_COOKIE_BANNER === 'true';

  if (!shouldShow || !portalElement) {
    return null;
  }

  return createPortal(<CookieConsentBanner />, portalElement);
}
