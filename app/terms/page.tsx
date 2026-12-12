import React from "react";
import { Metadata } from "next";
import Link from "next/link";
import Header from "@/app/web/components/header";
import { EmployeeHeader } from "@/components/EmployeeHeader";
import SubHeader from '@/components/subheader';
import Footer from '@/components/footer';
import { FiFileText, FiCheck, FiUsers, FiDollarSign, FiShield, FiArrowLeft, FiInfo, FiClock, FiGlobe } from 'react-icons/fi';

// ISR: Static legal content, revalidate every 24 hours
export const revalidate = 86400;

export const metadata: Metadata = {
  title: "Terms and Conditions | JobLumin - User Agreement",
  description: "Read JobLumin's terms and conditions. Understand user rights, responsibilities, account terms, and service guidelines for job seekers and employers.",
  keywords: ["terms and conditions", "user agreement", "terms of service", "legal terms", "JobLumin"],
  openGraph: {
    title: "Terms and Conditions | JobLumin",
    description: "Read JobLumin's clear and fair terms and conditions for job seekers and employers.",
    type: "website",
    url: "https://www.joblumin.com/terms",
  },
  twitter: {
    card: "summary",
    title: "Terms and Conditions | JobLumin",
    description: "Understand JobLumin's user agreement and service terms.",
  },
  alternates: {
    canonical: "https://www.joblumin.com/terms",
  },
  robots: {
    index: true,
    follow: true,
  },
}

export default function TermsConditionsPage() {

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
            Terms and Conditions
          </h1>
          <p className="text-lg sm:text-xl text-gray-600 max-w-4xl mx-auto leading-relaxed mb-6 sm:mb-8 px-2">
            Clear guidelines for a better experience
          </p>
          <div className="flex flex-wrap justify-center gap-2 sm:gap-4 text-sm text-gray-500">
            <span className="bg-white px-3 sm:px-4 py-2 rounded-full shadow-sm">Clear & Fair Terms</span>
            <span className="bg-white px-3 sm:px-4 py-2 rounded-full shadow-sm">Easy to Understand</span>
          </div>
        </div>

        {/* Two Column Layout */}
        <div className="max-w-7xl mx-auto px-2 sm:px-4 lg:px-8 py-6 sm:py-12">
          <div className="lg:grid lg:grid-cols-12 lg:gap-8 xl:gap-12">
            
            {/* Sidebar Navigation - Hidden on mobile, visible on desktop */}
            <div className="hidden lg:block lg:col-span-3">
              <div className="sticky top-32 bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6 mb-8 lg:mb-0">
                <h3 className="font-semibold text-gray-900 dark:text-white mb-4">Quick Navigation</h3>
                <nav className="space-y-2">
                  {[
                    { id: 'acceptance', label: 'Acceptance', icon: FiCheck },
                    { id: 'account-security', label: 'Your Account & Security', icon: FiShield },
                    { id: 'content-rights', label: 'Content & Rights', icon: FiFileText },
                    { id: 'no-guarantees', label: 'No Guarantees', icon: FiInfo },
                    { id: 'availability', label: 'Availability & Data Loss', icon: FiClock },
                    { id: 'fair-use', label: 'Fair Use & Prohibitions', icon: FiUsers },
                    { id: 'payments', label: 'Payments & Refunds', icon: FiDollarSign },
                    { id: 'intellectual-property', label: 'Intellectual Property', icon: FiShield },
                    { id: 'termination', label: 'Termination', icon: FiInfo },
                    { id: 'privacy', label: 'Privacy', icon: FiShield },
                    { id: 'liability', label: 'Liability Limit', icon: FiInfo },
                    { id: 'governing-law', label: 'Governing Law', icon: FiGlobe },
                    { id: 'changes', label: 'Changes to Terms', icon: FiClock },
                  ].map((item) => (
                    <a
                      key={item.id}
                      href={`#${item.id}`}
                      className="flex items-center gap-3 px-3 py-2 text-sm text-gray-600 dark:text-gray-300 hover:bg-teal-50 dark:hover:bg-teal-900/20 hover:text-teal-600 dark:hover:text-teal-400 rounded-lg transition-colors"
                    >
                      <item.icon className="w-4 h-4" />
                      {item.label}
                    </a>
                  ))}
                </nav>
                
                {/* Quick Summary Cards */}
                <div className="mt-8 space-y-3">
                  <div className="bg-teal-50 dark:bg-teal-900/20 p-4 rounded-lg border border-teal-200 dark:border-teal-800">
                    <div className="flex items-center gap-2 mb-2">
                      <FiCheck className="w-4 h-4 text-teal-600" />
                      <span className="text-sm font-medium text-teal-700 dark:text-teal-300">Fair Usage</span>
                    </div>
                    <p className="text-xs text-teal-600 dark:text-teal-400">Use platform responsibly</p>
                  </div>
                  
                  <div className="bg-blue-50 dark:bg-blue-900/20 p-4 rounded-lg border border-blue-200 dark:border-blue-800">
                    <div className="flex items-center gap-2 mb-2">
                      <FiShield className="w-4 h-4 text-blue-600" />
                      <span className="text-sm font-medium text-blue-700 dark:text-blue-300">Protection</span>
                    </div>
                    <p className="text-xs text-blue-600 dark:text-blue-400">Equal protection for all users</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Main Content */}
            <div className="lg:col-span-9">
              <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg overflow-hidden">
                
                {/* Content Sections */}
                <div className="divide-y divide-gray-200 dark:divide-gray-700">
                  
                  {/* Section 1: Acceptance */}
                  <section id="acceptance" className="p-4 sm:p-6 lg:p-8">
                    <div className="flex items-start gap-3 sm:gap-4 mb-4 sm:mb-6">
                      <div className="bg-teal-100 dark:bg-teal-900/30 p-2 sm:p-2 sm:p-3 rounded-lg flex-shrink-0 flex-shrink-0">
                        <FiCheck className="w-5 h-5 sm:w-6 sm:h-6 text-teal-600" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <h2 className="text-xl sm:text-xl sm:text-2xl font-bold text-gray-900 dark:text-white mb-2 sm:mb-3">1) Acceptance</h2>
                        <p className="text-gray-600 dark:text-gray-300 leading-relaxed text-sm sm:text-base">
                          By creating an account or using Hyluminix, you agree to these terms and our Privacy Policy.
                        </p>
                      </div>
                    </div>
                  </section>

                  {/* Section 2: Account & Security */}
                  <section id="account-security" className="p-4 sm:p-6 lg:p-8">
                    <div className="flex items-start gap-3 sm:gap-4 mb-4 sm:mb-6">
                      <div className="bg-blue-100 dark:bg-blue-900/30 p-2 sm:p-2 sm:p-3 rounded-lg flex-shrink-0 flex-shrink-0">
                        <FiShield className="w-5 h-5 sm:w-6 sm:h-6 text-blue-600" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <h2 className="text-xl sm:text-xl sm:text-2xl font-bold text-gray-900 dark:text-white mb-2 sm:mb-3">2) Your Account & Security</h2>
                        <div className="space-y-3 sm:space-y-4">
                          <p className="text-gray-600 dark:text-gray-300 leading-relaxed text-sm sm:text-base">
                            You're responsible for the accuracy of your profile/resume and for keeping your login details safe.
                          </p>
                          <p className="text-gray-600 dark:text-gray-300 leading-relaxed text-sm sm:text-base">
                            You can edit your own information anytime.
                          </p>
                        </div>
                      </div>
                    </div>
                  </section>

                  {/* Section 3: Content & Rights */}
                  <section id="content-rights" className="p-4 sm:p-6 lg:p-8">
                    <div className="flex items-start gap-3 sm:gap-4 mb-4 sm:mb-6">
                      <div className="bg-gray-100 dark:bg-gray-700/30 p-2 sm:p-2 sm:p-3 rounded-lg flex-shrink-0 flex-shrink-0">
                        <FiFileText className="w-5 h-5 sm:w-6 sm:h-6 text-gray-600" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <h2 className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-white mb-3">3) Content & Rights</h2>
                        <div className="space-y-4">
                          <p className="text-gray-600 dark:text-gray-300 leading-relaxed">
                            You own your resume/content, but you grant Hyluminix a license to store, process, display, and share it with recruiters as required to run the service.
                          </p>
                          <p className="text-gray-600 dark:text-gray-300 leading-relaxed">
                            Do not upload illegal, offensive, misleading, or infringing content.
                          </p>
                        </div>
                      </div>
                    </div>
                  </section>

                  {/* Section 4: No Guarantees */}
                  <section id="no-guarantees" className="p-4 sm:p-6 lg:p-8">
                    <div className="flex items-start gap-3 sm:gap-4 mb-4 sm:mb-6">
                      <div className="bg-yellow-100 dark:bg-yellow-900/30 p-2 sm:p-3 rounded-lg flex-shrink-0">
                        <FiInfo className="w-5 h-5 sm:w-6 sm:h-6 text-yellow-600" />
                      </div>
                      <div className="flex-1">
                        <h2 className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-white mb-3">4) No Guarantees</h2>
                        <div className="space-y-4">
                          <p className="text-gray-600 dark:text-gray-300 leading-relaxed">
                            Hyluminix does not guarantee job offers, interview calls, responses, or the authenticity of any recruiter/employer.
                          </p>
                          <p className="text-gray-600 dark:text-gray-300 leading-relaxed">
                            You must verify opportunities and claims independently. Payments to recruiters (if any) are at your own risk.
                          </p>
                        </div>
                      </div>
                    </div>
                  </section>

                  {/* Section 5: Availability & Data Loss */}
                  <section id="availability" className="p-4 sm:p-6 lg:p-8">
                    <div className="flex items-start gap-3 sm:gap-4 mb-4 sm:mb-6">
                      <div className="bg-red-100 dark:bg-red-900/30 p-2 sm:p-3 rounded-lg flex-shrink-0">
                        <FiClock className="w-5 h-5 sm:w-6 sm:h-6 text-red-600" />
                      </div>
                      <div className="flex-1">
                        <h2 className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-white mb-3">5) Availability & Data Loss</h2>
                        <div className="space-y-4">
                          <p className="text-gray-600 dark:text-gray-300 leading-relaxed">
                            Service may be unavailable due to maintenance, outages, or events beyond our control.
                          </p>
                          <p className="text-gray-600 dark:text-gray-300 leading-relaxed">
                            We're not liable for data loss, delays, viruses, security attacks, or force-majeure events.
                          </p>
                        </div>
                      </div>
                    </div>
                  </section>

                  {/* Section 6: Fair Use & Prohibitions */}
                  <section id="fair-use" className="p-4 sm:p-6 lg:p-8">
                    <div className="flex items-start gap-3 sm:gap-4 mb-4 sm:mb-6">
                      <div className="bg-purple-100 dark:bg-purple-900/30 p-2 sm:p-3 rounded-lg flex-shrink-0">
                        <FiUsers className="w-5 h-5 sm:w-6 sm:h-6 text-purple-600" />
                      </div>
                      <div className="flex-1">
                        <h2 className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-white mb-3">6) Fair Use & Prohibitions</h2>
                        <div className="space-y-4">
                          <p className="text-gray-600 dark:text-gray-300 leading-relaxed">
                            Don't scrape, spam, deep-link, hack, test vulnerabilities, or use Hyluminix to train AI models without written consent.
                          </p>
                          <p className="text-gray-600 dark:text-gray-300 leading-relaxed">
                            Don't impersonate others or post false information.
                          </p>
                        </div>
                      </div>
                    </div>
                  </section>

                  {/* Section 7: Recruiter Ads/Banners & Shortlisting */}
                  <section className="p-4 sm:p-6 lg:p-8">
                    <div className="flex items-start gap-3 sm:gap-4 mb-4 sm:mb-6">
                      <div className="bg-orange-100 dark:bg-orange-900/30 p-2 sm:p-3 rounded-lg flex-shrink-0">
                        <FiInfo className="w-5 h-5 sm:w-6 sm:h-6 text-orange-600" />
                      </div>
                      <div className="flex-1">
                        <h2 className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-white mb-3">7) Recruiter Ads/Banners & Shortlisting (if applicable)</h2>
                        <div className="space-y-4">
                          <p className="text-gray-600 dark:text-gray-300 leading-relaxed">
                            Display/shortlisting services run on a best-effort basis with no performance guarantees.
                          </p>
                          <p className="text-gray-600 dark:text-gray-300 leading-relaxed">
                            Subscriptions aren't transferable. Hyluminix may reject or remove content that violates policy.
                          </p>
                        </div>
                      </div>
                    </div>
                  </section>

                  {/* Section 8: Payments & Refunds */}
                  <section id="payments" className="p-4 sm:p-6 lg:p-8">
                    <div className="flex items-start gap-3 sm:gap-4 mb-4 sm:mb-6">
                      <div className="bg-green-100 dark:bg-green-900/30 p-2 sm:p-3 rounded-lg flex-shrink-0">
                        <FiDollarSign className="w-5 h-5 sm:w-6 sm:h-6 text-green-600" />
                      </div>
                      <div className="flex-1">
                        <h2 className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-white mb-3">8) Payments & Refunds (if you buy paid services)</h2>
                        <div className="space-y-4">
                          <p className="text-gray-600 dark:text-gray-300 leading-relaxed">
                            Fees are payable in advance.
                          </p>
                          <p className="text-gray-600 dark:text-gray-300 leading-relaxed">
                            Refunds are at Hyluminix's discretion and not guaranteed, except where required by law.
                          </p>
                        </div>
                      </div>
                    </div>
                  </section>

                  {/* Section 9: Intellectual Property */}
                  <section id="intellectual-property" className="p-4 sm:p-6 lg:p-8">
                    <div className="flex items-start gap-3 sm:gap-4 mb-4 sm:mb-6">
                      <div className="bg-indigo-100 dark:bg-indigo-900/30 p-2 sm:p-3 rounded-lg flex-shrink-0">
                        <FiShield className="w-5 h-5 sm:w-6 sm:h-6 text-indigo-600" />
                      </div>
                      <div className="flex-1">
                        <h2 className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-white mb-3">9) Intellectual Property</h2>
                        <div className="space-y-4">
                          <p className="text-gray-600 dark:text-gray-300 leading-relaxed">
                            Site content, logos, and software belong to Hyluminix or its licensors.
                          </p>
                          <p className="text-gray-600 dark:text-gray-300 leading-relaxed">
                            You may not copy, modify, or distribute site materials without permission.
                          </p>
                        </div>
                      </div>
                    </div>
                  </section>

                  {/* Section 10: Termination */}
                  <section id="termination" className="p-4 sm:p-6 lg:p-8">
                    <div className="flex items-start gap-3 sm:gap-4 mb-4 sm:mb-6">
                      <div className="bg-red-100 dark:bg-red-900/30 p-2 sm:p-3 rounded-lg flex-shrink-0">
                        <FiInfo className="w-5 h-5 sm:w-6 sm:h-6 text-red-600" />
                      </div>
                      <div className="flex-1">
                        <h2 className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-white mb-3">10) Termination</h2>
                        <div className="space-y-4">
                          <p className="text-gray-600 dark:text-gray-300 leading-relaxed">
                            We may suspend or end access for policy violations or misuse.
                          </p>
                          <p className="text-gray-600 dark:text-gray-300 leading-relaxed">
                            You may close your account anytime.
                          </p>
                        </div>
                      </div>
                    </div>
                  </section>

                  {/* Section 11: Privacy */}
                  <section id="privacy" className="p-4 sm:p-6 lg:p-8">
                    <div className="flex items-start gap-3 sm:gap-4 mb-4 sm:mb-6">
                      <div className="bg-teal-100 dark:bg-teal-900/30 p-2 sm:p-3 rounded-lg flex-shrink-0">
                        <FiShield className="w-5 h-5 sm:w-6 sm:h-6 text-teal-600" />
                      </div>
                      <div className="flex-1">
                        <h2 className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-white mb-3">11) Privacy</h2>
                        <p className="text-gray-600 dark:text-gray-300 leading-relaxed">
                          Use is subject to our Privacy Policy (how we collect, use, and share data with recruiters and service partners).
                        </p>
                      </div>
                    </div>
                  </section>

                  {/* Section 12: Liability Limit */}
                  <section id="liability" className="p-4 sm:p-6 lg:p-8">
                    <div className="flex items-start gap-3 sm:gap-4 mb-4 sm:mb-6">
                      <div className="bg-yellow-100 dark:bg-yellow-900/30 p-2 sm:p-3 rounded-lg flex-shrink-0">
                        <FiInfo className="w-5 h-5 sm:w-6 sm:h-6 text-yellow-600" />
                      </div>
                      <div className="flex-1">
                        <h2 className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-white mb-3">12) Liability Limit</h2>
                        <div className="space-y-4">
                          <p className="text-gray-600 dark:text-gray-300 leading-relaxed">
                            To the maximum extent permitted by law, Hyluminix is not liable for indirect, incidental, or consequential damages.
                          </p>
                          <p className="text-gray-600 dark:text-gray-300 leading-relaxed">
                            Overall liability is limited to fees you paid to Hyluminix for the service in question.
                          </p>
                        </div>
                      </div>
                    </div>
                  </section>

                  {/* Section 13: Governing Law & Dispute Resolution */}
                  <section id="governing-law" className="p-4 sm:p-6 lg:p-8">
                    <div className="flex items-start gap-3 sm:gap-4 mb-4 sm:mb-6">
                      <div className="bg-blue-100 dark:bg-blue-900/30 p-2 sm:p-3 rounded-lg flex-shrink-0">
                        <FiGlobe className="w-5 h-5 sm:w-6 sm:h-6 text-blue-600" />
                      </div>
                      <div className="flex-1">
                        <h2 className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-white mb-3">13) Governing Law & Dispute Resolution</h2>
                        <div className="space-y-4">
                          <p className="text-gray-600 dark:text-gray-300 leading-relaxed">
                            These terms are governed by Indian law.
                          </p>
                          <p className="text-gray-600 dark:text-gray-300 leading-relaxed">
                            Courts in Bhopal Madhya Pradesh, India shall have exclusive jurisdiction.
                          </p>
                        </div>
                      </div>
                    </div>
                  </section>

                  {/* Section 14: Changes to Terms */}
                  <section id="changes" className="p-8 bg-gray-50 dark:bg-gray-700/50">
                    <div className="flex items-start gap-3 sm:gap-4 mb-4 sm:mb-6">
                      <div className="bg-gray-100 dark:bg-gray-700/30 p-2 sm:p-3 rounded-lg flex-shrink-0">
                        <FiClock className="w-5 h-5 sm:w-6 sm:h-6 text-gray-600" />
                      </div>
                      <div className="flex-1">
                        <h2 className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-white mb-3">14) Changes to Terms</h2>
                        <p className="text-gray-600 dark:text-gray-300 leading-relaxed">
                          We may update these terms from time to time. Continued use means you accept the updated terms.
                        </p>
                      </div>
                    </div>
                  </section>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>
      
      <Footer />
    </div>
  );
}