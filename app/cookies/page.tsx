import React from "react"
import Link from "next/link"
import { Metadata } from "next"
import { FiArrowLeft, FiSettings, FiToggleLeft, FiShield, FiMail, FiInfo } from "react-icons/fi"
import Header from "../web/components/header"
import { EmployeeHeader } from "@/components/EmployeeHeader"
import SubHeader from "@/components/subheader"
import Footer from "@/components/footer"

// ISR: Static legal content, revalidate every 24 hours
export const revalidate = 86400;

export const metadata: Metadata = {
  title: "Cookie Policy | JobLumin - How We Use Cookies",
  description: "Learn about how JobLumin uses cookies to enhance your experience. Understand cookie types, manage preferences, and control your privacy settings.",
  keywords: ["cookie policy", "cookies", "privacy", "data protection", "website tracking", "JobLumin"],
  openGraph: {
    title: "Cookie Policy | JobLumin",
    description: "Understand how JobLumin uses cookies and manage your cookie preferences.",
    type: "website",
    url: "https://www.joblumin.com/cookies",
  },
  twitter: {
    card: "summary",
    title: "Cookie Policy | JobLumin",
    description: "Learn about how JobLumin uses cookies and manage your preferences.",
  },
  alternates: {
    canonical: "https://www.joblumin.com/cookies",
  },
  robots: {
    index: true,
    follow: true,
  },
}

export default function CookiePolicy() {
  
  return (
    <div className="min-h-screen bg-slate-50">
      <Header />
      <EmployeeHeader />
      <SubHeader />
      
      <div className="container mx-auto px-4 py-12 max-w-4xl">
        {/* Back Navigation */}
        <div className="mb-8">
          <Link 
            href="/" 
            className="inline-flex items-center gap-2 text-teal-600 hover:text-teal-700 font-medium group"
          >
            <FiArrowLeft className="group-hover:-translate-x-1 transition-transform" />
            Back to Home
          </Link>
        </div>

        {/* Header */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-8 mb-8">
          <div className="flex items-center gap-3 mb-4">
            <FiSettings className="text-teal-600 text-2xl" />
            <h1 className="text-3xl font-bold text-gray-900">Cookie Policy</h1>
          </div>
          <p className="text-gray-600 text-lg">
            Last updated: August 20, 2025
          </p>
        </div>

        {/* Content */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-8">
          <div className="prose prose-slate max-w-none">
            
            {/* Introduction */}
            <section className="mb-8">
              <h2 className="text-2xl font-semibold text-gray-900 mb-4 flex items-center gap-2">
                <FiInfo className="text-teal-600" />
                What Are Cookies?
              </h2>
              <p className="text-gray-700 leading-relaxed mb-4">
                Cookies are small text files that are stored on your device when you visit our website. They help us 
                provide you with a better experience by remembering your preferences, analyzing how you use our site, 
                and enabling certain functionality.
              </p>
              <p className="text-gray-700 leading-relaxed">
                This Cookie Policy explains what cookies are, how we use them on NextDashboard, what types of cookies 
                we use, and how you can control your cookie preferences.
              </p>
            </section>

            {/* How We Use Cookies */}
            <section className="mb-8">
              <h2 className="text-2xl font-semibold text-gray-900 mb-4 flex items-center gap-2">
                <FiToggleLeft className="text-teal-600" />
                How We Use Cookies
              </h2>
              <p className="text-gray-700 leading-relaxed mb-4">
                We use cookies for various purposes to enhance your experience on our platform:
              </p>
              <ul className="list-disc list-inside text-gray-700 space-y-2">
                <li><strong>Essential Cookies:</strong> Required for basic site functionality and security</li>
                <li><strong>Performance Cookies:</strong> Help us understand how users interact with our website</li>
                <li><strong>Functionality Cookies:</strong> Remember your preferences and settings</li>
                <li><strong>Targeting Cookies:</strong> Provide relevant job recommendations and advertisements</li>
              </ul>
            </section>

            {/* Types of Cookies */}
            <section className="mb-8">
              <h2 className="text-2xl font-semibold text-gray-900 mb-4">Types of Cookies We Use</h2>
              
              <h3 className="text-xl font-medium text-gray-800 mb-3">Essential Cookies</h3>
              <div className="bg-gray-50 p-4 rounded-lg mb-6">
                <p className="text-gray-700 leading-relaxed mb-3">
                  These cookies are necessary for the website to function properly and cannot be disabled.
                </p>
                <ul className="list-disc list-inside text-gray-700 space-y-1 text-sm">
                  <li>Session management and user authentication</li>
                  <li>Security and fraud prevention</li>
                  <li>Load balancing and site performance</li>
                  <li>Form submission and data validation</li>
                </ul>
              </div>

              <h3 className="text-xl font-medium text-gray-800 mb-3">Performance and Analytics Cookies</h3>
              <div className="bg-gray-50 p-4 rounded-lg mb-6">
                <p className="text-gray-700 leading-relaxed mb-3">
                  These cookies help us understand how visitors use our website so we can improve it.
                </p>
                <ul className="list-disc list-inside text-gray-700 space-y-1 text-sm">
                  <li>Google Analytics for website usage statistics</li>
                  <li>Page load times and performance monitoring</li>
                  <li>Error tracking and debugging information</li>
                  <li>User journey and behavior analysis</li>
                </ul>
              </div>

              <h3 className="text-xl font-medium text-gray-800 mb-3">Functionality Cookies</h3>
              <div className="bg-gray-50 p-4 rounded-lg mb-6">
                <p className="text-gray-700 leading-relaxed mb-3">
                  These cookies remember your choices and preferences to provide a personalized experience.
                </p>
                <ul className="list-disc list-inside text-gray-700 space-y-1 text-sm">
                  <li>Language and region preferences</li>
                  <li>Job search filters and saved searches</li>
                  <li>Theme and display preferences</li>
                  <li>Notification settings</li>
                </ul>
              </div>

              <h3 className="text-xl font-medium text-gray-800 mb-3">Targeting and Advertising Cookies</h3>
              <div className="bg-gray-50 p-4 rounded-lg mb-6">
                <p className="text-gray-700 leading-relaxed mb-3">
                  These cookies are used to provide relevant job recommendations and advertisements.
                </p>
                <ul className="list-disc list-inside text-gray-700 space-y-1 text-sm">
                  <li>Job matching and recommendation algorithms</li>
                  <li>Personalized content delivery</li>
                  <li>Advertising effectiveness measurement</li>
                  <li>Cross-platform user identification</li>
                </ul>
              </div>
            </section>

            {/* Third-Party Cookies */}
            <section className="mb-8">
              <h2 className="text-2xl font-semibold text-gray-900 mb-4">Third-Party Cookies</h2>
              <p className="text-gray-700 leading-relaxed mb-4">
                We may also use third-party services that set cookies on our website:
              </p>
              
              <div className="space-y-4">
                <div className="border border-gray-200 rounded-lg p-4">
                  <h4 className="font-medium text-gray-800 mb-2">Google Analytics</h4>
                  <p className="text-gray-700 text-sm">
                    Helps us understand website usage and improve user experience. 
                    <a href="https://policies.google.com/privacy" className="text-teal-600 hover:text-teal-700 ml-1">
                      Google Privacy Policy
                    </a>
                  </p>
                </div>
                
                <div className="border border-gray-200 rounded-lg p-4">
                  <h4 className="font-medium text-gray-800 mb-2">Social Media Platforms</h4>
                  <p className="text-gray-700 text-sm">
                    Enable social login functionality and content sharing features.
                  </p>
                </div>
                
                <div className="border border-gray-200 rounded-lg p-4">
                  <h4 className="font-medium text-gray-800 mb-2">Payment Processors</h4>
                  <p className="text-gray-700 text-sm">
                    Secure payment processing for premium services and job posting fees.
                  </p>
                </div>
              </div>
            </section>

            {/* Managing Cookies */}
            <section className="mb-8">
              <h2 className="text-2xl font-semibold text-gray-900 mb-4 flex items-center gap-2">
                <FiShield className="text-teal-600" />
                Managing Your Cookie Preferences
              </h2>
              
              <h3 className="text-xl font-medium text-gray-800 mb-3">Browser Settings</h3>
              <p className="text-gray-700 leading-relaxed mb-4">
                You can control cookies through your browser settings. Most browsers allow you to:
              </p>
              <ul className="list-disc list-inside text-gray-700 space-y-2 mb-6">
                <li>View and delete existing cookies</li>
                <li>Block all cookies or cookies from specific websites</li>
                <li>Set preferences for accepting cookies</li>
                <li>Receive notifications when cookies are set</li>
              </ul>

              <h3 className="text-xl font-medium text-gray-800 mb-3">Browser-Specific Instructions</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                <div className="border border-gray-200 rounded-lg p-4">
                  <h4 className="font-medium text-gray-800 mb-2">Chrome</h4>
                  <p className="text-gray-700 text-sm">
                    Settings → Privacy and Security → Cookies and other site data
                  </p>
                </div>
                <div className="border border-gray-200 rounded-lg p-4">
                  <h4 className="font-medium text-gray-800 mb-2">Firefox</h4>
                  <p className="text-gray-700 text-sm">
                    Options → Privacy & Security → Cookies and Site Data
                  </p>
                </div>
                <div className="border border-gray-200 rounded-lg p-4">
                  <h4 className="font-medium text-gray-800 mb-2">Safari</h4>
                  <p className="text-gray-700 text-sm">
                    Preferences → Privacy → Manage Website Data
                  </p>
                </div>
                <div className="border border-gray-200 rounded-lg p-4">
                  <h4 className="font-medium text-gray-800 mb-2">Edge</h4>
                  <p className="text-gray-700 text-sm">
                    Settings → Cookies and site permissions
                  </p>
                </div>
              </div>

              <div className="bg-amber-50 border border-amber-200 rounded-lg p-4">
                <p className="text-amber-800 text-sm">
                  <strong>Note:</strong> Disabling certain cookies may affect the functionality of our website 
                  and limit your ability to use some features effectively.
                </p>
              </div>
            </section>

            {/* Opt-Out Options */}
            <section className="mb-8">
              <h2 className="text-2xl font-semibold text-gray-900 mb-4">Opt-Out Options</h2>
              <p className="text-gray-700 leading-relaxed mb-4">
                For specific types of tracking, you can use these opt-out mechanisms:
              </p>
              <ul className="list-disc list-inside text-gray-700 space-y-2">
                <li>
                  <strong>Google Analytics:</strong> 
                  <a href="https://tools.google.com/dlpage/gaoptout" className="text-teal-600 hover:text-teal-700 ml-1">
                    Google Analytics Opt-out Browser Add-on
                  </a>
                </li>
                <li>
                  <strong>Advertising:</strong> 
                  <a href="http://www.aboutads.info/choices/" className="text-teal-600 hover:text-teal-700 ml-1">
                    Digital Advertising Alliance Opt-out Page
                  </a>
                </li>
                <li>
                  <strong>Network Advertising:</strong> 
                  <a href="http://www.networkadvertising.org/choices/" className="text-teal-600 hover:text-teal-700 ml-1">
                    Network Advertising Initiative Opt-out Page
                  </a>
                </li>
              </ul>
            </section>

            {/* Updates to Policy */}
            <section className="mb-8">
              <h2 className="text-2xl font-semibold text-gray-900 mb-4">Updates to This Policy</h2>
              <p className="text-gray-700 leading-relaxed">
                We may update this Cookie Policy from time to time to reflect changes in our practices or 
                for other operational, legal, or regulatory reasons. We will notify you of any material 
                changes by posting the updated policy on our website and updating the &quot;Last updated&quot; date.
              </p>
            </section>

            {/* Contact Information */}
            <section className="mb-8 bg-teal-50 p-6 rounded-lg border border-teal-200">
              <h2 className="text-2xl font-semibold text-gray-900 mb-4 flex items-center gap-2">
                <FiMail className="text-teal-600" />
                Contact Us About Cookies
              </h2>
              <p className="text-gray-700 leading-relaxed mb-4">
                If you have any questions about our use of cookies or this Cookie Policy, please contact us:
              </p>
              <div className="space-y-2 text-gray-700">
                <p><strong>Email:</strong> privacy@nextdashboard.com</p>
                <p><strong>Phone:</strong> +1 (555) 123-4567</p>
                <p><strong>Address:</strong> 123 Business Ave, Suite 100, Business City, BC 12345</p>
              </div>
            </section>

          </div>
        </div>
      </div>
      
      <Footer />
    </div>
  )
}
