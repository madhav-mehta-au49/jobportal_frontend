import React from "react";
import { Metadata } from "next";
import Link from "next/link";
import Header from "@/app/web/components/header";
import { EmployeeHeader } from "@/components/EmployeeHeader";
import SubHeader from '@/components/subheader';
import Footer from '@/components/footer';
import { FiShield, FiLock, FiEye, FiUsers, FiDatabase, FiArrowLeft, FiCheckCircle, FiAlertCircle, FiSettings, FiGlobe } from 'react-icons/fi';

// ISR: Static legal content, revalidate every 24 hours
export const revalidate = 86400;

export const metadata: Metadata = {
  title: "Privacy Policy | JobLumin - How We Protect Your Data",
  description: "Learn how JobLumin protects your privacy. Understand our data collection, usage, security measures, and your rights under GDPR and privacy laws.",
  keywords: ["privacy policy", "data protection", "GDPR", "privacy rights", "data security", "JobLumin"],
  openGraph: {
    title: "Privacy Policy | JobLumin",
    description: "Discover how JobLumin protects your data with transparency and security.",
    type: "website",
    url: "https://www.joblumin.com/privacy-policy",
  },
  twitter: {
    card: "summary",
    title: "Privacy Policy | JobLumin",
    description: "Learn about JobLumin's commitment to protecting your privacy and data.",
  },
  alternates: {
    canonical: "https://www.joblumin.com/privacy-policy",
  },
  robots: {
    index: true,
    follow: true,
  },
}

export default function PrivacyPolicyPage() {

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-teal-50 to-blue-50">
      {/* Navigation Headers */}
      <Header />
      <EmployeeHeader />
      <SubHeader />

      {/* Hero Section */}
      <main className="container mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
        <div className="text-center mb-8 sm:mb-12">
          <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-bold bg-gradient-to-r from-teal-600 to-blue-600 bg-clip-text text-transparent mb-4 sm:mb-6">
            Privacy Policy
          </h1>
          <p className="text-lg sm:text-xl text-gray-600 max-w-4xl mx-auto leading-relaxed mb-6 sm:mb-8 px-2">
            Protecting your data with transparency and care
          </p>
          <div className="flex flex-wrap justify-center gap-2 sm:gap-4 text-sm text-gray-500">
            <span className="bg-white px-3 sm:px-4 py-2 rounded-full shadow-sm">Secure & Transparent</span>
            <span className="bg-white px-3 sm:px-4 py-2 rounded-full shadow-sm">Your Privacy First</span>
          </div>
        </div>

        {/* Interactive Privacy Overview */}
        <div className="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
              <div className="text-center">
                <div className="bg-blue-100 dark:bg-blue-900/30 w-12 h-12 sm:w-16 sm:h-16 rounded-full flex items-center justify-center mx-auto mb-3">
                  <FiDatabase className="w-6 h-6 sm:w-8 sm:h-8 text-blue-600" />
                </div>
                <h3 className="font-semibold text-gray-900 dark:text-white mb-2">Data Collection</h3>
                <p className="text-sm text-gray-600 dark:text-gray-300">Only what&apos;s necessary for service</p>
              </div>
              <div className="text-center">
                <div className="bg-teal-100 dark:bg-teal-900/30 w-12 h-12 sm:w-16 sm:h-16 rounded-full flex items-center justify-center mx-auto mb-3">
                  <FiLock className="w-6 h-6 sm:w-8 sm:h-8 text-teal-600" />
                </div>
                <h3 className="font-semibold text-gray-900 dark:text-white mb-2">Data Security</h3>
                <p className="text-sm text-gray-600 dark:text-gray-300">Bank-level encryption</p>
              </div>
              <div className="text-center">
                <div className="bg-gray-100 dark:bg-gray-700/30 w-12 h-12 sm:w-16 sm:h-16 rounded-full flex items-center justify-center mx-auto mb-3">
                  <FiUsers className="w-6 h-6 sm:w-8 sm:h-8 text-gray-600" />
                </div>
                <h3 className="font-semibold text-gray-900 dark:text-white mb-2">Data Sharing</h3>
                <p className="text-sm text-gray-600 dark:text-gray-300">Never sold to third parties</p>
              </div>
              <div className="text-center">
                <div className="bg-blue-100 dark:bg-blue-900/30 w-12 h-12 sm:w-16 sm:h-16 rounded-full flex items-center justify-center mx-auto mb-3">
                  <FiSettings className="w-6 h-6 sm:w-8 sm:h-8 text-blue-600" />
                </div>
                <h3 className="font-semibold text-gray-900 dark:text-white mb-2">Your Control</h3>
                <p className="text-sm text-gray-600 dark:text-gray-300">Full access and deletion rights</p>
              </div>
            </div>
          </div>
        </div>

        {/* Main Content Area */}
        <div className="max-w-7xl mx-auto px-2 sm:px-4 lg:px-8 py-6 sm:py-12">
          <div className="lg:grid lg:grid-cols-12 lg:gap-8 xl:gap-12">
            
            {/* Sidebar - Hidden on mobile, visible on desktop */}
            <div className="hidden lg:block lg:col-span-3">
              <div className="sticky top-32 space-y-6">
                {/* Navigation */}
                <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6">
                  <h3 className="font-semibold text-gray-900 dark:text-white mb-4">Navigation</h3>
                  <nav className="space-y-2">
                    {[
                      { id: 'introduction', label: 'Introduction', icon: FiGlobe },
                      { id: 'collection', label: 'What We Collect', icon: FiDatabase },
                      { id: 'usage', label: 'How We Use Data', icon: FiEye },
                      { id: 'sharing', label: 'Sharing', icon: FiUsers },
                      { id: 'legal-bases', label: 'Legal Bases', icon: FiCheckCircle },
                      { id: 'cookies', label: 'Cookies', icon: FiSettings },
                      { id: 'rights', label: 'Your Rights', icon: FiShield },
                      { id: 'retention', label: 'Retention', icon: FiDatabase },
                      { id: 'security', label: 'Security', icon: FiLock },
                      { id: 'contact', label: 'Contact', icon: FiAlertCircle },
                    ].map((item) => (
                      <a
                        key={item.id}
                        href={`#${item.id}`}
                        className="flex items-center gap-3 px-3 py-2 text-sm text-gray-600 dark:text-gray-300 hover:bg-blue-50 dark:hover:bg-blue-900/20 hover:text-blue-600 dark:hover:text-blue-400 rounded-lg transition-colors"
                      >
                        <item.icon className="w-4 h-4" />
                        {item.label}
                      </a>
                    ))}
                  </nav>
                </div>

                {/* Quick Facts */}
                <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6">
                  <h3 className="font-semibold text-gray-900 dark:text-white mb-4">Quick Facts</h3>
                  <div className="space-y-4">
                    <div className="flex items-start gap-3">
                      <FiGlobe className="w-5 h-5 text-blue-500 mt-0.5" />
                      <div>
                        <div className="text-sm font-medium text-gray-900 dark:text-white">Global Coverage</div>
                        <div className="text-xs text-gray-600 dark:text-gray-300">Compliant worldwide</div>
                      </div>
                    </div>
                    <div className="flex items-start gap-3">
                      <FiLock className="w-5 h-5 text-teal-500 mt-0.5" />
                      <div>
                        <div className="text-sm font-medium text-gray-900 dark:text-white">256-bit SSL</div>
                        <div className="text-xs text-gray-600 dark:text-gray-300">Military-grade encryption</div>
                      </div>
                    </div>
                    <div className="flex items-start gap-3">
                      <FiCheckCircle className="w-5 h-5 text-blue-500 mt-0.5" />
                      <div>
                        <div className="text-sm font-medium text-gray-900 dark:text-white">Regular Audits</div>
                        <div className="text-xs text-gray-600 dark:text-gray-300">Quarterly security reviews</div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Main Content */}
            <div className="lg:col-span-9">
              <div className="space-y-8">
                
                {/* Introduction Section */}
                <section id="introduction" className="bg-white dark:bg-gray-800 rounded-xl shadow-lg overflow-hidden">
                  <div className="bg-gradient-to-r from-blue-500 to-teal-500 p-6">
                    <div className="flex items-center gap-3 text-white">
                      <FiGlobe className="w-6 h-6 sm:w-8 sm:h-8" />
                      <h2 className="text-xl sm:text-2xl font-bold">Introduction</h2>
                    </div>
                  </div>
                  
                  <div className="p-4 sm:p-6 lg:p-8">
                    <p className="text-gray-700 dark:text-gray-300 leading-relaxed">
                      Joblumin ("we", "us", "our") respects your privacy. This Policy explains what we collect, how we use it, and your choices when you use our websites, apps, and services ("Platform").
                    </p>
                  </div>
                </section>

                {/* Data Collection Section */}
                <section id="collection" className="bg-white dark:bg-gray-800 rounded-xl shadow-lg overflow-hidden">
                  <div className="bg-gradient-to-r from-blue-500 to-teal-500 p-6">
                    <div className="flex items-center gap-3 text-white">
                      <FiDatabase className="w-6 h-6 sm:w-8 sm:h-8" />
                      <h2 className="text-xl sm:text-2xl font-bold">What We Collect</h2>
                    </div>
                  </div>
                  
                  <div className="p-4 sm:p-6 lg:p-8">
                    <div className="space-y-6">
                      <div className="bg-blue-50 dark:bg-blue-900/20 rounded-lg p-6 border border-blue-200 dark:border-blue-800">
                        <h3 className="font-semibold text-blue-800 dark:text-blue-200 mb-4">📝 Account & Profile</h3>
                        <p className="text-sm text-blue-700 dark:text-blue-300">
                          Name, email, phone, city/country, password, resume/CV, experience, education, salary data (if you choose).
                        </p>
                      </div>
                      
                      <div className="bg-teal-50 dark:bg-teal-900/20 rounded-lg p-6 border border-teal-200 dark:border-teal-800">
                        <h3 className="font-semibold text-teal-800 dark:text-teal-200 mb-4">📊 Usage & Device</h3>
                        <p className="text-sm text-teal-700 dark:text-teal-300">
                          IP, logs, pages viewed, app events, device/browser, approximate location, cookies.
                        </p>
                      </div>

                      <div className="bg-gray-50 dark:bg-gray-900/20 rounded-lg p-6 border border-gray-200 dark:border-gray-800">
                        <h3 className="font-semibold text-gray-800 dark:text-gray-200 mb-4">💬 Communications</h3>
                        <p className="text-sm text-gray-700 dark:text-gray-300">
                          Messages you send via the Platform.
                        </p>
                      </div>

                      <div className="bg-purple-50 dark:bg-purple-900/20 rounded-lg p-6 border border-purple-200 dark:border-purple-800">
                        <h3 className="font-semibold text-purple-800 dark:text-purple-200 mb-4">🔧 Optional Data</h3>
                        <p className="text-sm text-purple-700 dark:text-purple-300">
                          Surveys, preferences; social login info if you connect an account.
                        </p>
                      </div>

                      <div className="bg-orange-50 dark:bg-orange-900/20 rounded-lg p-6 border border-orange-200 dark:border-orange-800">
                        <h3 className="font-semibold text-orange-800 dark:text-orange-200 mb-4">🤝 From Affiliates/Partners</h3>
                        <p className="text-sm text-orange-700 dark:text-orange-300">
                          (If you use them): only what's needed to provide the service.
                        </p>
                      </div>
                    </div>
                  </div>
                </section>

                {/* Data Usage Section */}
                <section id="usage" className="bg-white dark:bg-gray-800 rounded-xl shadow-lg overflow-hidden">
                  <div className="bg-gradient-to-r from-teal-500 to-blue-500 p-6">
                    <div className="flex items-center gap-3 text-white">
                      <FiEye className="w-6 h-6 sm:w-8 sm:h-8" />
                      <h2 className="text-xl sm:text-2xl font-bold">How We Use Your Data</h2>
                    </div>
                  </div>
                  
                  <div className="p-4 sm:p-6 lg:p-8">
                    <div className="space-y-4">
                      <div className="bg-blue-50 dark:bg-blue-900/20 rounded-lg p-4 border border-blue-200 dark:border-blue-800">
                        <p className="text-sm text-blue-700 dark:text-blue-300">
                          • Provide and improve the Platform, recommend jobs/candidates, send job and calendar alerts.
                        </p>
                      </div>
                      <div className="bg-teal-50 dark:bg-teal-900/20 rounded-lg p-4 border border-teal-200 dark:border-teal-800">
                        <p className="text-sm text-teal-700 dark:text-teal-300">
                          • Customer support, safety, fraud prevention, legal compliance.
                        </p>
                      </div>
                      <div className="bg-gray-50 dark:bg-gray-900/20 rounded-lg p-4 border border-gray-200 dark:border-gray-800">
                        <p className="text-sm text-gray-700 dark:text-gray-300">
                          • Research, analytics, and (with consent where required) marketing updates.
                        </p>
                      </div>
                    </div>
                  </div>
                </section>

                {/* Sharing Section */}
                <section id="sharing" className="bg-white dark:bg-gray-800 rounded-xl shadow-lg overflow-hidden">
                  <div className="bg-gradient-to-r from-gray-500 to-teal-500 p-6">
                    <div className="flex items-center gap-3 text-white">
                      <FiUsers className="w-6 h-6 sm:w-8 sm:h-8" />
                      <h2 className="text-xl sm:text-2xl font-bold">Sharing</h2>
                    </div>
                  </div>
                  
                  <div className="p-4 sm:p-6 lg:p-8">
                    <div className="bg-red-50 dark:bg-red-900/20 rounded-lg p-6 border border-red-200 dark:border-red-800 mb-6">
                      <div className="flex items-start gap-3">
                        <FiAlertCircle className="w-5 h-5 text-red-600 mt-1" />
                        <div>
                          <h3 className="font-semibold text-red-800 dark:text-red-200 mb-2">We Don't Sell Personal Data</h3>
                          <p className="text-red-700 dark:text-red-300 text-sm">
                            We never sell your personal information to third parties.
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="space-y-4">
                      <div className="bg-blue-50 dark:bg-blue-900/20 rounded-lg p-4 border border-blue-200 dark:border-blue-800">
                        <h4 className="font-semibold text-blue-800 dark:text-blue-200 mb-2">🏢 Employers/Recruiters</h4>
                        <p className="text-sm text-blue-700 dark:text-blue-300">
                          For relevant opportunities (when your profile matches).
                        </p>
                      </div>
                      <div className="bg-teal-50 dark:bg-teal-900/20 rounded-lg p-4 border border-teal-200 dark:border-teal-800">
                        <h4 className="font-semibold text-teal-800 dark:text-teal-200 mb-2">🔧 Service Providers/Partners</h4>
                        <p className="text-sm text-teal-700 dark:text-teal-300">
                          Who help us run the Platform under confidentiality.
                        </p>
                      </div>
                      <div className="bg-gray-50 dark:bg-gray-900/20 rounded-lg p-4 border border-gray-200 dark:border-gray-800">
                        <h4 className="font-semibold text-gray-800 dark:text-gray-200 mb-2">🤝 Affiliates</h4>
                        <p className="text-sm text-gray-700 dark:text-gray-300">
                          (Only as needed to deliver features you use).
                        </p>
                      </div>
                      <div className="bg-orange-50 dark:bg-orange-900/20 rounded-lg p-4 border border-orange-200 dark:border-orange-800">
                        <h4 className="font-semibold text-orange-800 dark:text-orange-200 mb-2">⚖️ Authorities</h4>
                        <p className="text-sm text-orange-700 dark:text-orange-300">
                          Where required by law.
                        </p>
                      </div>
                      <div className="bg-purple-50 dark:bg-purple-900/20 rounded-lg p-4 border border-purple-200 dark:border-purple-800">
                        <h4 className="font-semibold text-purple-800 dark:text-purple-200 mb-2">🏪 Business Transfers</h4>
                        <p className="text-sm text-purple-700 dark:text-purple-300">
                          (e.g., merger/acquisition).
                        </p>
                      </div>
                    </div>
                  </div>
                </section>

                {/* Legal Bases Section */}
                <section id="legal-bases" className="bg-white dark:bg-gray-800 rounded-xl shadow-lg overflow-hidden">
                  <div className="bg-gradient-to-r from-purple-500 to-blue-500 p-6">
                    <div className="flex items-center gap-3 text-white">
                      <FiCheckCircle className="w-6 h-6 sm:w-8 sm:h-8" />
                      <h2 className="text-xl sm:text-2xl font-bold">Legal Bases</h2>
                    </div>
                  </div>
                  
                  <div className="p-4 sm:p-6 lg:p-8">
                    <p className="text-gray-700 dark:text-gray-300 leading-relaxed">
                      We process data based on: your consent, contract necessity, legitimate interests (e.g., security, product improvement), and legal obligations.
                    </p>
                  </div>
                </section>

                {/* Cookies Section */}
                <section id="cookies" className="bg-white dark:bg-gray-800 rounded-xl shadow-lg overflow-hidden">
                  <div className="bg-gradient-to-r from-orange-500 to-teal-500 p-6">
                    <div className="flex items-center gap-3 text-white">
                      <FiSettings className="w-6 h-6 sm:w-8 sm:h-8" />
                      <h2 className="text-xl sm:text-2xl font-bold">Cookies (Summary)</h2>
                    </div>
                  </div>
                  
                  <div className="p-4 sm:p-6 lg:p-8">
                    <p className="text-gray-700 dark:text-gray-300 leading-relaxed mb-6">
                      We use essential, analytics, functional, and advertising cookies to run the site, remember preferences, measure usage, and show relevant content/ads. You can control cookies in your browser; blocking some may affect features. See "Cookie Policy" below for a concise overview.
                    </p>
                    
                    <div className="grid md:grid-cols-2 gap-4">
                      <div className="bg-blue-50 dark:bg-blue-900/20 rounded-lg p-4 border border-blue-200 dark:border-blue-800">
                        <h4 className="font-semibold text-blue-800 dark:text-blue-200 mb-2">🍪 Essential Cookies</h4>
                        <p className="text-sm text-blue-700 dark:text-blue-300">
                          Required for basic site functionality
                        </p>
                      </div>
                      <div className="bg-teal-50 dark:bg-teal-900/20 rounded-lg p-4 border border-teal-200 dark:border-teal-800">
                        <h4 className="font-semibold text-teal-800 dark:text-teal-200 mb-2">📊 Analytics Cookies</h4>
                        <p className="text-sm text-teal-700 dark:text-teal-300">
                          Help us understand site usage
                        </p>
                      </div>
                      <div className="bg-gray-50 dark:bg-gray-900/20 rounded-lg p-4 border border-gray-200 dark:border-gray-800">
                        <h4 className="font-semibold text-gray-800 dark:text-gray-200 mb-2">🔧 Functional Cookies</h4>
                        <p className="text-sm text-gray-700 dark:text-gray-300">
                          Remember your preferences
                        </p>
                      </div>
                      <div className="bg-orange-50 dark:bg-orange-900/20 rounded-lg p-4 border border-orange-200 dark:border-orange-800">
                        <h4 className="font-semibold text-orange-800 dark:text-orange-200 mb-2">📢 Advertising Cookies</h4>
                        <p className="text-sm text-orange-700 dark:text-orange-300">
                          Show relevant content and ads
                        </p>
                      </div>
                    </div>
                  </div>
                </section>

                {/* Your Rights Section */}
                <section id="rights" className="bg-white dark:bg-gray-800 rounded-xl shadow-lg overflow-hidden">
                  <div className="bg-gradient-to-r from-blue-500 to-teal-500 p-6">
                    <div className="flex items-center gap-3 text-white">
                      <FiShield className="w-6 h-6 sm:w-8 sm:h-8" />
                      <h2 className="text-xl sm:text-2xl font-bold">Your Rights</h2>
                    </div>
                  </div>
                  
                  <div className="p-4 sm:p-6 lg:p-8">
                    <p className="text-gray-700 dark:text-gray-300 leading-relaxed mb-6">
                      Subject to applicable law, you can access, correct, update, delete, restrict, port, or object to processing, and opt out of marketing. You can also delete your Joblumin account from settings.
                    </p>

                    <div className="grid md:grid-cols-2 gap-6">
                      {[
                        { title: '🔍 Access', desc: 'View your data we hold' },
                        { title: '✏️ Correct', desc: 'Fix inaccurate information' },
                        { title: '🔄 Update', desc: 'Modify your data' },
                        { title: '🗑️ Delete', desc: 'Remove your data' },
                        { title: '⛔ Restrict', desc: 'Limit data processing' },
                        { title: '📦 Port', desc: 'Export your data' },
                        { title: '🚫 Object', desc: 'Object to processing' },
                        { title: '📧 Opt Out', desc: 'Stop marketing emails' },
                      ].map((right, index) => (
                        <div key={index} className="bg-gray-50 dark:bg-gray-700/50 rounded-lg p-4">
                          <h3 className="font-semibold text-gray-900 dark:text-white mb-2">{right.title}</h3>
                          <p className="text-sm text-gray-600 dark:text-gray-300">{right.desc}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                </section>

                {/* Retention Section */}
                <section id="retention" className="bg-white dark:bg-gray-800 rounded-xl shadow-lg overflow-hidden">
                  <div className="bg-gradient-to-r from-green-500 to-blue-500 p-6">
                    <div className="flex items-center gap-3 text-white">
                      <FiDatabase className="w-6 h-6 sm:w-8 sm:h-8" />
                      <h2 className="text-xl sm:text-2xl font-bold">Retention</h2>
                    </div>
                  </div>
                  
                  <div className="p-4 sm:p-6 lg:p-8">
                    <p className="text-gray-700 dark:text-gray-300 leading-relaxed">
                      We keep data only as long as needed for the purposes above or as required by law, then delete or archive it safely.
                    </p>
                  </div>
                </section>

                {/* Data Security Section */}
                <section id="security" className="bg-white dark:bg-gray-800 rounded-xl shadow-lg overflow-hidden">
                  <div className="bg-gradient-to-r from-teal-500 to-blue-500 p-6">
                    <div className="flex items-center gap-3 text-white">
                      <FiLock className="w-6 h-6 sm:w-8 sm:h-8" />
                      <h2 className="text-xl sm:text-2xl font-bold">Security</h2>
                    </div>
                  </div>
                  
                  <div className="p-4 sm:p-6 lg:p-8">
                    <p className="text-gray-700 dark:text-gray-300 leading-relaxed mb-6">
                      We use industry-standard technical and organizational measures to protect your data.
                    </p>

                    <div className="grid md:grid-cols-3 gap-6">
                      <div className="text-center">
                        <div className="bg-teal-100 dark:bg-teal-900/30 w-12 h-12 sm:w-16 sm:h-16 rounded-full flex items-center justify-center mx-auto mb-4">
                          <FiLock className="w-6 h-6 sm:w-8 sm:h-8 text-teal-600" />
                        </div>
                        <h3 className="font-semibold text-gray-900 dark:text-white mb-2">Encryption</h3>
                        <p className="text-sm text-gray-600 dark:text-gray-300">
                          Industry-standard encryption protocols
                        </p>
                      </div>
                      
                      <div className="text-center">
                        <div className="bg-teal-100 dark:bg-teal-900/30 w-12 h-12 sm:w-16 sm:h-16 rounded-full flex items-center justify-center mx-auto mb-4">
                          <FiShield className="w-6 h-6 sm:w-8 sm:h-8 text-teal-600" />
                        </div>
                        <h3 className="font-semibold text-gray-900 dark:text-white mb-2">Technical Measures</h3>
                        <p className="text-sm text-gray-600 dark:text-gray-300">
                          Advanced security infrastructure
                        </p>
                      </div>
                      
                      <div className="text-center">
                        <div className="bg-blue-100 dark:bg-blue-900/30 w-12 h-12 sm:w-16 sm:h-16 rounded-full flex items-center justify-center mx-auto mb-4">
                          <FiCheckCircle className="w-6 h-6 sm:w-8 sm:h-8 text-blue-600" />
                        </div>
                        <h3 className="font-semibold text-gray-900 dark:text-white mb-2">Organizational</h3>
                        <p className="text-sm text-gray-600 dark:text-gray-300">
                          Strict access controls and procedures
                        </p>
                      </div>
                    </div>

                    <div className="mt-8 bg-green-50 dark:bg-green-900/20 rounded-lg p-6 border border-green-200 dark:border-green-800">
                      <h3 className="font-semibold text-green-800 dark:text-green-200 mb-3">🛡️ Additional Security Features</h3>
                      <div className="grid md:grid-cols-2 gap-4 text-sm text-green-700 dark:text-green-300">
                        <div>• Regular security audits</div>
                        <div>• Secure data centers</div>
                        <div>• Access monitoring</div>
                        <div>• Incident response procedures</div>
                      </div>
                    </div>
                  </div>
                </section>

                {/* Children Section */}
                <section className="bg-white dark:bg-gray-800 rounded-xl shadow-lg overflow-hidden">
                  <div className="bg-gradient-to-r from-red-500 to-orange-500 p-6">
                    <div className="flex items-center gap-3 text-white">
                      <FiAlertCircle className="w-6 h-6 sm:w-8 sm:h-8" />
                      <h2 className="text-xl sm:text-2xl font-bold">Children</h2>
                    </div>
                  </div>
                  
                  <div className="p-4 sm:p-6 lg:p-8">
                    <p className="text-gray-700 dark:text-gray-300 leading-relaxed">
                      The Platform is for users 18+ (or higher if local law requires). If you're under the minimum age, use it only under parent/guardian supervision.
                    </p>
                  </div>
                </section>

                {/* Third-party Links Section */}
                <section className="bg-white dark:bg-gray-800 rounded-xl shadow-lg overflow-hidden">
                  <div className="bg-gradient-to-r from-indigo-500 to-purple-500 p-6">
                    <div className="flex items-center gap-3 text-white">
                      <FiGlobe className="w-6 h-6 sm:w-8 sm:h-8" />
                      <h2 className="text-xl sm:text-2xl font-bold">Third-party Links</h2>
                    </div>
                  </div>
                  
                  <div className="p-4 sm:p-6 lg:p-8">
                    <p className="text-gray-700 dark:text-gray-300 leading-relaxed">
                      Our Platform may link to external sites/services. Their privacy practices apply when you use them.
                    </p>
                  </div>
                </section>

                {/* Changes Section */}
                <section className="bg-white dark:bg-gray-800 rounded-xl shadow-lg overflow-hidden">
                  <div className="bg-gradient-to-r from-yellow-500 to-orange-500 p-6">
                    <div className="flex items-center gap-3 text-white">
                      <FiSettings className="w-6 h-6 sm:w-8 sm:h-8" />
                      <h2 className="text-xl sm:text-2xl font-bold">Changes</h2>
                    </div>
                  </div>
                  
                  <div className="p-4 sm:p-6 lg:p-8">
                    <p className="text-gray-700 dark:text-gray-300 leading-relaxed">
                      We may update this Policy. We'll post the new version with a revised "Last updated" date.
                    </p>
                  </div>
                </section>

                {/* Contact Section */}
                <section id="contact" className="bg-white dark:bg-gray-800 rounded-xl shadow-lg overflow-hidden">
                  <div className="bg-gradient-to-r from-gray-500 to-blue-500 p-6">
                    <div className="flex items-center gap-3 text-white">
                      <FiAlertCircle className="w-6 h-6 sm:w-8 sm:h-8" />
                      <h2 className="text-xl sm:text-2xl font-bold">Contact</h2>
                    </div>
                  </div>
                  
                  <div className="p-4 sm:p-6 lg:p-8">
                    <div className="bg-gradient-to-br from-blue-50 to-gray-50 dark:from-blue-900/20 dark:to-gray-900/20 rounded-lg p-6 border border-blue-200 dark:border-blue-800">
                      <h3 className="font-semibold text-blue-800 dark:text-blue-200 mb-4">Questions or Requests</h3>
                      <div className="flex items-center gap-3 mb-4">
                        <FiAlertCircle className="w-4 h-4 text-blue-500" />
                        <span className="text-blue-700 dark:text-blue-300">privacy@joblumin.com</span>
                      </div>
                      <p className="text-sm text-blue-600 dark:text-blue-400">
                        For all privacy-related questions, data requests, or concerns about how we handle your personal information.
                      </p>
                    </div>
                  </div>
                </section>
              </div>
            </div>
          </div>
        </div>
      </main>
      
      <Footer />
    </div>
  );
}