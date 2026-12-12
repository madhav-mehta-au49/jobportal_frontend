import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Career Blog | Job Search Tips & Career Advice | JobLumin',
  description: 'Discover expert career advice, job search tips, resume writing guides, and interview strategies. Stay updated with the latest career trends and insights.',
  keywords: 'career advice, job search tips, resume writing, interview tips, career development, job hunting, professional growth',
  authors: [{ name: 'JobLumin' }],
  creator: 'JobLumin',
  publisher: 'JobLumin',
  formatDetection: {
    email: false,
    address: false,
    telephone: false,
  },
  openGraph: {
    title: 'Career Blog | Job Search Tips & Career Advice | JobLumin',
    description: 'Discover expert career advice, job search tips, resume writing guides, and interview strategies. Stay updated with the latest career trends and insights.',
    url: '/blog',
    siteName: 'JobLumin',
    images: [
      {
        url: '/images/blog-cover.jpg',
        width: 1200,
        height: 630,
        alt: 'JobLumin Career Blog',
      },
    ],
    locale: 'en_US',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Career Blog | Job Search Tips & Career Advice | JobLumin',
    description: 'Discover expert career advice, job search tips, resume writing guides, and interview strategies.',
    images: ['/images/blog-cover.jpg'],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  verification: {
    google: 'your-google-verification-code', // Replace with actual verification code
  },
};
