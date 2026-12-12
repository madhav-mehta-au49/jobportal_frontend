'use client';

import Script from 'next/script';
import { logger } from '@/app/lib/logger';

interface GTMScriptProps {
  gtmId: string;
}

/**
 * Google Tag Manager Head Script Component
 * Loads GTM container script in the document head
 */
export default function GTMScript({ gtmId }: GTMScriptProps) {
  if (!gtmId) {
    logger.warn('GTM ID not provided to GTMScript component');
    return null;
  }

  return (
    <Script
      id="gtm-script"
      strategy="afterInteractive"
      dangerouslySetInnerHTML={{
        __html: `
(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':
new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],
j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src=
'https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);
})(window,document,'script','dataLayer','${gtmId}');
        `,
      }}
    />
  );
}
