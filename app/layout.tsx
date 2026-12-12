import "styles/tailwind.css"
import Providers from "./providers"
import { Metadata, Viewport } from 'next'
import Script from 'next/script'
import FloatingLinkedInChat from '@/components/FloatingLinkedInChat'
import WhatsAppButton from '@/components/WhatsAppButton'
import { NotificationProvider } from '@/components/NotificationProvider'
import { Toaster } from 'react-hot-toast'
import { SEO_CONFIG } from '@/app/lib/seo/seo-config'
import GTMScript from '@/components/GTMScript'
import GTMNoScript from '@/components/GTMNoScript'
import MetaPixelScript from '@/components/MetaPixelScript'

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1
}

export const metadata: Metadata = {
  metadataBase: new URL(SEO_CONFIG.siteUrl),
  title: {
    default: SEO_CONFIG.defaults.title,
    template: SEO_CONFIG.defaults.titleTemplate,
  },
  description: SEO_CONFIG.defaults.description,
  keywords: SEO_CONFIG.defaults.keywords,
  authors: [{ name: 'JobPortal Team' }],
  creator: 'JobPortal',
  publisher: 'JobPortal',
  robots: {
    index: true,
    follow: true,
    'max-snippet': -1,
    'max-image-preview': 'large',
    'max-video-preview': -1,
  },
  alternates: {
    canonical: SEO_CONFIG.siteUrl
  },
  openGraph: {
    type: 'website',
    locale: 'en_IN',
    url: SEO_CONFIG.siteUrl,
    title: SEO_CONFIG.defaults.title,
    description: SEO_CONFIG.defaults.description,
    siteName: SEO_CONFIG.siteName,
    images: [
      {
        url: `${SEO_CONFIG.siteUrl}/images/joblumin-og-image.jpg`,
        width: 1200,
        height: 630,
        alt: 'JobPortal - Find Your Dream Job',
        type: 'image/jpeg',
      }
    ],
  },
  twitter: {
    card: 'summary_large_image',
    site: SEO_CONFIG.social.twitter,
    creator: SEO_CONFIG.social.twitter,
    title: SEO_CONFIG.defaults.title,
    description: SEO_CONFIG.defaults.description,
    images: [`${SEO_CONFIG.siteUrl}/images/joblumin-og-image.jpg`],
  },
  icons: {
    icon: [
      { url: '/favicon.ico?v=4', sizes: 'any' },
      { url: '/favicon-32x32.png?v=4', sizes: '32x32', type: 'image/png' },
      { url: '/favicon-16x16.png?v=4', sizes: '16x16', type: 'image/png' },
      { url: '/joblumin_favocon.png?v=4', sizes: '32x32', type: 'image/png' }
    ],
    shortcut: '/favicon.ico?v=4',
    apple: [
      { url: '/apple-touch-icon.png?v=4', sizes: '180x180', type: 'image/png' }
    ],
    other: [
      { rel: 'mask-icon', url: '/joblumin_favocon.png?v=4', color: '#059669' }
    ]
  },
  manifest: '/manifest.json',
  verification: {
    google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION || '',
    other: {
      'google-adsense-account': 'ca-pub-7982217863146836',
      ...(process.env.NEXT_PUBLIC_BING_SITE_VERIFICATION
        ? { 'msvalidate.01': process.env.NEXT_PUBLIC_BING_SITE_VERIFICATION }
        : {}),
    },
  },
  category: 'Jobs & Employment',
}

export default function RootLayout(props: { children: React.ReactNode }) {
  const { children } = props
  
  // Google Tag Manager
  const GTM_ID = process.env.NEXT_PUBLIC_GTM_ID
  const GTM_ENABLED = process.env.NEXT_PUBLIC_GTM_ENABLED === 'true'

  return (
    <html suppressHydrationWarning lang="en">
      <head>
        {/* Google Tag Manager - Place as high as possible in <head> */}
        {/* NOTE: GTM manages GA4; Meta Pixel is loaded directly below for reliability */}
        {GTM_ENABLED && GTM_ID && <GTMScript gtmId={GTM_ID} />}

        {/* Meta (Facebook) Pixel — loaded on every page */}
        <MetaPixelScript />
        
        {/* Google AdSense Meta Tag */}
        <meta name="google-adsense-account" content="ca-pub-7982217863146836" />
        
        {/* Font Awesome */}
        <link
          rel="stylesheet"
          href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css"
          integrity="sha512-iecdLmaskl7CVkqkXNQ/ZH/XLlvWZOJyj7Yy7tcenmpD1ypASozpmT/E0iPtmFIB46ZmdtAc9eNBvH0H/ZpiBw=="
          crossOrigin="anonymous"
          referrerPolicy="no-referrer"
        />

        {/* Google AdSense Script */}
        <script
          async
          src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-7982217863146836"
          crossOrigin="anonymous"
        />
        
        {/* Consent management script - Works with GTM dataLayer */}
        <Script id="consent-management" strategy="afterInteractive">
          {`
            (function() {
              const consent = localStorage.getItem('analytics_consent');
              console.log('🔍 Checking consent in layout:', consent);
              
              // Initialize dataLayer for GTM consent
              window.dataLayer = window.dataLayer || [];
              function gtag(){dataLayer.push(arguments);}
              
              if (consent === 'true') {
                console.log('✅ Consent granted, updating gtag consent');
                gtag('consent', 'update', {
                  'analytics_storage': 'granted',
                  'ad_storage': 'granted'
                });
                window.dispatchEvent(new CustomEvent('analytics-consent-changed'));
              } else {
                console.log('❌ No consent found, analytics remains disabled');
                gtag('consent', 'default', {
                  'analytics_storage': 'denied',
                  'ad_storage': 'denied'
                });
              }
            })();
          `}
        </Script>
      </head>
      <body className="overflow-x-hidden" suppressHydrationWarning>
        {/* Skip to main content link */}
        <a href="#main-content"
          className="sr-only focus:not-sr-only focus:absolute focus:top-0 focus:left-0 focus:z-50 focus:p-4 focus:bg-white focus:text-teal-700 focus:text-sm focus:font-medium">
          Skip to main content
        </a>

        {/* Google Tag Manager (noscript) - Immediately after opening <body> tag */}
        {GTM_ENABLED && GTM_ID && <GTMNoScript gtmId={GTM_ID} />}
        
        <Providers>
          <NotificationProvider>
            <main id="main-content">
            {children}
            {/* LinkedIn-style floating chat system (completely independent) */}
            <FloatingLinkedInChat />
            {/* Site-wide floating WhatsApp button */}
            <WhatsAppButton />
            {/* Toast notifications for react-hot-toast */}
            <Toaster
              position="top-right"
              toastOptions={{
                duration: 5000,
                style: {
                  background: '#363636',
                  color: '#fff',
                  fontSize: '14px',
                  fontWeight: '500',
                },
                success: {
                  style: {
                    background: '#10b981',
                  },
                },
                error: {
                  style: {
                    background: '#f87171',
                    color: '#1f2937',
                  },
                },
              }}
            />
          </main>
          </NotificationProvider>
        </Providers>
        
        {/* Cookie Consent Banner - Only show in production or when explicitly enabled */}
        {(process.env.NODE_ENV === 'production' || process.env.NEXT_PUBLIC_SHOW_COOKIE_BANNER === 'true') && (
          <div id="cookie-consent-portal">
            {/* Cookie banner will be rendered here */}
          </div>
        )}
      </body>
    </html>
  )
}