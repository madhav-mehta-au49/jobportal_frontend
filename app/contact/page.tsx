import React from "react";
import { Metadata } from "next";
import Link from "next/link";
import Header from "@/app/web/components/header";
import { EmployeeHeader } from "@/components/EmployeeHeader";
import SubHeader from '@/components/subheader';
import Footer from '@/components/footer';
import ContactFormClient from './ContactFormClient';
import { 
  FiMail, FiPhone, FiMapPin, FiClock, FiMessageSquare, 
  FiArrowLeft, FiCheckCircle
} from 'react-icons/fi';
import { COMPANY_PHONE_DISPLAY, COMPANY_PHONE_E164, COMPANY_EMAIL, COMPANY_NAME, COMPANY_ADDRESS_LINES } from '@/config/site';

// ISR: Static content, revalidate every 24 hours
export const revalidate = 86400;

export const metadata: Metadata = {
  title: "Contact Us - Get in Touch",
  description: "Contact JobPortal for support, inquiries, or partnerships. Reach our team via email, phone, or contact form. We respond within 24 hours during business days.",
  keywords: ["contact", "support", "customer service", "get in touch", "JobPortal contact"],
  openGraph: {
    title: "Contact Us",
    description: "Get in touch with JobPortal. We're here to help with your questions and inquiries.",
    type: "website",
    url: "https://www.JobPortal.com/contact",
  },
  twitter: {
    card: "summary",
    title: "Contact Us",
    description: "Reach out to JobPortal's support team. We're here to help!",
  },
  alternates: {
    canonical: "https://www.JobPortal.com/contact",
  },
  robots: {
    index: true,
    follow: true,
  },
}

// LocalBusiness Structured Data
const structuredData = {
  "@context": "https://schema.org",
  "@type": "LocalBusiness",
  "name": COMPANY_NAME,
  "description": "JobPortal - AI-powered job portal connecting job seekers with employers",
  "url": "https://www.example.com",
  "telephone": COMPANY_PHONE_E164,
  "email": COMPANY_EMAIL,
  "address": {
    "@type": "PostalAddress",
    "streetAddress": COMPANY_ADDRESS_LINES[0],
    "addressLocality": "Bengaluru",
    "postalCode": "560103",
    "addressRegion": "Karnataka",
    "addressCountry": "IN"
  },
  "openingHours": "Mo-Fr 09:00-18:00",
  "priceRange": "$$",
  "sameAs": []
};

export default function ContactPage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
      />
      
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
        {/* Navigation Headers */}
        <Header />
        <EmployeeHeader />
        <SubHeader />

        {/* Hero Section */}
        <div className="pt-8">
          <div className="bg-gradient-to-r from-teal-600 via-blue-600 to-gray-600 text-white py-8">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <div className="text-center">
                <Link 
                  href="/" 
                  className="inline-flex items-center gap-2 text-white/80 hover:text-white font-medium group mb-6"
                >
                  <FiArrowLeft className="group-hover:-translate-x-1 transition-transform" />
                  Back to Home
                </Link>
                <div className="flex items-center justify-center gap-4 mb-6">
                  <FiMessageSquare className="w-12 h-12 text-white/90" />
                  <h1 className="text-4xl lg:text-6xl font-bold">Get in Touch</h1>
                </div>
                <p className="text-xl text-white/90 max-w-3xl mx-auto">
                  Have questions? we&apos;re here to help. Reach out to our team and we&apos;ll get back to you as soon as possible.
                </p>
              </div>
            </div>
          </div>

          {/* Quick Contact Bar */}
          <div className="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 py-4">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <div className="flex flex-wrap justify-center gap-8 text-sm">
                <div className="flex items-center gap-2 text-gray-600 dark:text-gray-300">
                  <FiPhone className="w-4 h-4 text-teal-500" />
                  <span>{COMPANY_PHONE_DISPLAY}</span>
                </div>
                <div className="flex items-center gap-2 text-gray-600 dark:text-gray-300">
                  <FiMail className="w-4 h-4 text-blue-500" />
                  <span>{COMPANY_EMAIL}</span>
                </div>
                <div className="flex items-center gap-2 text-gray-600 dark:text-gray-300">
                  <FiClock className="w-4 h-4 text-blue-500" />
                  <span>Mon-Fri, 9 AM - 6 PM IST</span>
                </div>
              </div>
            </div>
          </div>

          {/* Main Content */}
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
            <div className="lg:grid lg:grid-cols-12 lg:gap-12">
              
              {/* Contact Form - Main Content */}
              <div className="lg:col-span-8">
                <ContactFormClient />
              </div>

              {/* Sidebar */}
              <div className="lg:col-span-4 mt-12 lg:mt-0">
                <div className="space-y-8">
                  
                  {/* Contact Information */}
                  <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-8">
                    <h3 className="text-2xl font-bold text-gray-900 dark:text-white mb-6">Contact Information</h3>
                    
                    <div className="space-y-6">
                      <div className="flex items-start gap-4">
                        <div className="bg-teal-100 dark:bg-teal-900/30 p-3 rounded-lg">
                          <FiMapPin className="w-6 h-6 text-teal-600" />
                        </div>
                        <div>
                          <h4 className="font-semibold text-gray-900 dark:text-white mb-2">Office Address</h4>
                          <p className="text-gray-600 dark:text-gray-300 text-sm">
                            {COMPANY_NAME}<br />
                            {COMPANY_ADDRESS_LINES.map((line, i) => (
                              <span key={line}>
                                {line}
                                {i < COMPANY_ADDRESS_LINES.length - 1 && <br />}
                              </span>
                            ))}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-start gap-4">
                        <div className="bg-blue-100 dark:bg-blue-900/30 p-3 rounded-lg">
                          <FiPhone className="w-6 h-6 text-blue-600" />
                        </div>
                        <div>
                          <h4 className="font-semibold text-gray-900 dark:text-white mb-2">Phone</h4>
                          <p className="text-gray-600 dark:text-gray-300 text-sm">
                            {COMPANY_PHONE_DISPLAY}<br />
                            <span className="text-xs text-gray-500">Mon-Fri, 9 AM - 6 PM IST</span>
                          </p>
                        </div>
                      </div>

                      <div className="flex items-start gap-4">
                        <div className="bg-blue-100 dark:bg-blue-900/30 p-3 rounded-lg">
                          <FiMail className="w-6 h-6 text-blue-600" />
                        </div>
                        <div>
                          <h4 className="font-semibold text-gray-900 dark:text-white mb-2">Email</h4>
                          <p className="text-gray-600 dark:text-gray-300 text-sm">
                            {COMPANY_EMAIL}<br />
                            <span className="text-xs text-gray-500">Response within 24 hours</span>
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Quick Response Promise */}
                  <div className="bg-gradient-to-r from-teal-50 to-blue-50 dark:from-teal-900/20 dark:to-blue-900/20 rounded-xl p-6 border border-teal-200 dark:border-teal-800">
                    <div className="flex items-center gap-3 mb-4">
                      <FiCheckCircle className="w-6 h-6 text-teal-600" />
                      <h3 className="font-semibold text-teal-800 dark:text-teal-200">Our Promise</h3>
                    </div>
                    <p className="text-teal-700 dark:text-teal-300 text-sm">
                      we&apos;re committed to responding to all inquiries within 24 hours during business days. 
                      For urgent matters, please call our support line.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
        
        <Footer />
      </div>
    </>
  );
}
