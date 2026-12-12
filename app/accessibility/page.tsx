"use client"

import React from "react"
import Link from "next/link"
import { FiArrowLeft, FiEye, FiVolume2, FiMousePointer, FiMail, FiHeart } from "react-icons/fi"
import Header from "../web/components/header"
import { EmployeeHeader } from "@/components/EmployeeHeader"
import SubHeader from "@/components/subheader"
import Footer from "@/components/footer"
import { useAnalytics, usePageTracking } from '@/app/lib/analytics';

export default function AccessibilityStatement() {
  usePageTracking();
  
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
            <FiHeart className="text-teal-600 text-2xl" />
            <h1 className="text-3xl font-bold text-gray-900">Accessibility Statement</h1>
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
              <h2 className="text-2xl font-semibold text-gray-900 mb-4">Our Commitment to Accessibility</h2>
              <p className="text-gray-700 leading-relaxed mb-4">
                At Joblumin, we are committed to ensuring that our platform is accessible to everyone, 
                including people with disabilities. We believe that equal access to employment opportunities and 
                career resources is a fundamental right.
              </p>
              <p className="text-gray-700 leading-relaxed">
                We strive to provide an inclusive experience that enables all users to successfully navigate, 
                understand, and interact with our website and services, regardless of their abilities or the 
                technologies they use.
              </p>
            </section>

            {/* Standards Compliance */}
            <section className="mb-8">
              <h2 className="text-2xl font-semibold text-gray-900 mb-4">Accessibility Standards</h2>
              <p className="text-gray-700 leading-relaxed mb-4">
                We aim to conform to the Web Content Accessibility Guidelines (WCAG) 2.1 Level AA standards. 
                These guidelines help make web content more accessible to people with a wide range of disabilities, including:
              </p>
              <ul className="list-disc list-inside text-gray-700 space-y-2">
                <li>Visual impairments (blindness, low vision, color blindness)</li>
                <li>Hearing impairments (deafness, hearing loss)</li>
                <li>Motor impairments (limited dexterity, motor control difficulties)</li>
                <li>Cognitive impairments (learning disabilities, memory issues)</li>
              </ul>
            </section>

            {/* Accessibility Features */}
            <section className="mb-8">
              <h2 className="text-2xl font-semibold text-gray-900 mb-4">Accessibility Features</h2>
              
              <h3 className="text-xl font-medium text-gray-800 mb-3 flex items-center gap-2">
                <FiEye className="text-teal-600" />
                Visual Accessibility
              </h3>
              <div className="bg-gray-50 p-4 rounded-lg mb-6">
                <ul className="list-disc list-inside text-gray-700 space-y-2">
                  <li>High contrast color schemes for better readability</li>
                  <li>Scalable text that works well with browser zoom up to 200%</li>
                  <li>Alternative text for images and graphics</li>
                  <li>Clear visual focus indicators for keyboard navigation</li>
                  <li>Consistent and intuitive layout design</li>
                  <li>Descriptive headings and page titles</li>
                </ul>
              </div>

              <h3 className="text-xl font-medium text-gray-800 mb-3 flex items-center gap-2">
                <FiMousePointer className="text-teal-600" />
                Keyboard and Motor Accessibility
              </h3>
              <div className="bg-gray-50 p-4 rounded-lg mb-6">
                <ul className="list-disc list-inside text-gray-700 space-y-2">
                  <li>Full keyboard navigation support for all interactive elements</li>
                  <li>Logical tab order throughout the website</li>
                  <li>Skip navigation links to bypass repetitive content</li>
                  <li>Adequate click targets with sufficient spacing</li>
                  <li>No time limits on form completion</li>
                  <li>Easy-to-use form controls with clear labels</li>
                </ul>
              </div>

              <h3 className="text-xl font-medium text-gray-800 mb-3 flex items-center gap-2">
                <FiVolume2 className="text-teal-600" />
                Screen Reader Compatibility
              </h3>
              <div className="bg-gray-50 p-4 rounded-lg mb-6">
                <ul className="list-disc list-inside text-gray-700 space-y-2">
                  <li>Semantic HTML markup for proper content structure</li>
                  <li>ARIA labels and descriptions for enhanced accessibility</li>
                  <li>Descriptive link text that makes sense out of context</li>
                  <li>Proper heading hierarchy (H1, H2, H3, etc.)</li>
                  <li>Form labels clearly associated with their controls</li>
                  <li>Status messages and error notifications</li>
                </ul>
              </div>
            </section>

            {/* Assistive Technologies */}
            <section className="mb-8">
              <h2 className="text-2xl font-semibold text-gray-900 mb-4">Compatible Assistive Technologies</h2>
              <p className="text-gray-700 leading-relaxed mb-4">
                Our website is designed to work with a variety of assistive technologies, including:
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="border border-gray-200 rounded-lg p-4">
                  <h4 className="font-medium text-gray-800 mb-2">Screen Readers</h4>
                  <ul className="text-gray-700 text-sm space-y-1">
                    <li>• JAWS (Windows)</li>
                    <li>• NVDA (Windows)</li>
                    <li>• VoiceOver (macOS/iOS)</li>
                    <li>• TalkBack (Android)</li>
                  </ul>
                </div>
                <div className="border border-gray-200 rounded-lg p-4">
                  <h4 className="font-medium text-gray-800 mb-2">Navigation Tools</h4>
                  <ul className="text-gray-700 text-sm space-y-1">
                    <li>• Voice recognition software</li>
                    <li>• Switch navigation devices</li>
                    <li>• Eye-tracking systems</li>
                    <li>• Alternative keyboards</li>
                  </ul>
                </div>
              </div>
            </section>

            {/* Known Limitations */}
            <section className="mb-8">
              <h2 className="text-2xl font-semibold text-gray-900 mb-4">Known Limitations</h2>
              <p className="text-gray-700 leading-relaxed mb-4">
                While we strive for full accessibility, we acknowledge that some areas of our website 
                may not yet meet all accessibility standards. Known limitations include:
              </p>
              <ul className="list-disc list-inside text-gray-700 space-y-2 mb-4">
                <li>Some third-party embedded content may not be fully accessible</li>
                <li>Certain interactive features are being enhanced for better screen reader support</li>
                <li>File uploads may require alternative submission methods for some users</li>
                <li>Complex data visualizations may need alternative text descriptions</li>
              </ul>
              <p className="text-gray-700 leading-relaxed">
                We are actively working to address these limitations and improve the overall accessibility 
                of our platform.
              </p>
            </section>

            {/* Testing and Validation */}
            <section className="mb-8">
              <h2 className="text-2xl font-semibold text-gray-900 mb-4">Testing and Validation</h2>
              <p className="text-gray-700 leading-relaxed mb-4">
                We regularly test our website&apos;s accessibility through:
              </p>
              <ul className="list-disc list-inside text-gray-700 space-y-2">
                <li>Automated accessibility scanning tools</li>
                <li>Manual testing with screen readers and other assistive technologies</li>
                <li>Keyboard-only navigation testing</li>
                <li>Color contrast and visual design assessments</li>
                <li>User testing with people who have disabilities</li>
                <li>Regular accessibility audits by third-party experts</li>
              </ul>
            </section>

            {/* Continuous Improvement */}
            <section className="mb-8">
              <h2 className="text-2xl font-semibold text-gray-900 mb-4">Ongoing Efforts</h2>
              <p className="text-gray-700 leading-relaxed mb-4">
                Accessibility is an ongoing commitment. Our efforts include:
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <h4 className="font-medium text-gray-800 mb-2">Development Practices</h4>
                  <ul className="text-gray-700 text-sm space-y-1">
                    <li>• Accessibility training for our development team</li>
                    <li>• Accessibility review in our design process</li>
                    <li>• Regular code reviews for accessibility compliance</li>
                    <li>• Integration of accessibility testing in our QA process</li>
                  </ul>
                </div>
                <div>
                  <h4 className="font-medium text-gray-800 mb-2">User-Centered Approach</h4>
                  <ul className="text-gray-700 text-sm space-y-1">
                    <li>• Feedback collection from users with disabilities</li>
                    <li>• Collaborative design with accessibility experts</li>
                    <li>• Regular user experience research</li>
                    <li>• Community engagement and advocacy</li>
                  </ul>
                </div>
              </div>
            </section>

            {/* Alternative Formats */}
            <section className="mb-8">
              <h2 className="text-2xl font-semibold text-gray-900 mb-4">Alternative Formats and Assistance</h2>
              <p className="text-gray-700 leading-relaxed mb-4">
                If you encounter accessibility barriers or need content in an alternative format, we&apos;re here to help:
              </p>
              <ul className="list-disc list-inside text-gray-700 space-y-2">
                <li>Alternative document formats (large print, braille, audio)</li>
                <li>Assistance with job applications and account management</li>
                <li>Phone support for users who cannot access online features</li>
                <li>Email support with detailed step-by-step guidance</li>
                <li>In-person assistance where available</li>
              </ul>
            </section>

            {/* Browser Recommendations */}
            <section className="mb-8">
              <h2 className="text-2xl font-semibold text-gray-900 mb-4">Recommended Browsers and Settings</h2>
              <p className="text-gray-700 leading-relaxed mb-4">
                For the best accessibility experience, we recommend using:
              </p>
              <div className="bg-teal-50 p-4 rounded-lg border border-teal-200">
                <ul className="text-gray-700 space-y-2">
                  <li><strong>Browsers:</strong> Latest versions of Chrome, Firefox, Safari, or Edge</li>
                  <li><strong>JavaScript:</strong> Enabled for full functionality</li>
                  <li><strong>Zoom:</strong> Up to 200% zoom is supported</li>
                  <li><strong>Contrast:</strong> High contrast mode is supported</li>
                  <li><strong>Fonts:</strong> Custom font size settings are respected</li>
                </ul>
              </div>
            </section>

            {/* Feedback and Contact */}
            <section className="mb-8 bg-teal-50 p-6 rounded-lg border border-teal-200">
              <h2 className="text-2xl font-semibold text-gray-900 mb-4 flex items-center gap-2">
                <FiMail className="text-teal-600" />
                Accessibility Feedback
              </h2>
              <p className="text-gray-700 leading-relaxed mb-4">
                We welcome your feedback on the accessibility of NextDashboard. If you encounter any 
                accessibility barriers, have suggestions for improvement, or need assistance, please contact us:
              </p>
              <div className="space-y-3 text-gray-700">
                <div>
                  <p><strong>Accessibility Coordinator:</strong></p>
                  <p>Email: accessibility@nextdashboard.com</p>
                  <p>Phone: +1 (555) 123-4567 (TTY/TDD available)</p>
                </div>
                <div>
                  <p><strong>Mailing Address:</strong></p>
                  <p>NextDashboard Accessibility Team</p>
                  <p>123 Business Ave, Suite 100</p>
                  <p>Business City, BC 12345</p>
                </div>
                <div>
                  <p><strong>Response Time:</strong> We aim to respond to accessibility inquiries within 2 business days.</p>
                </div>
              </div>
            </section>

            {/* Legal Information */}
            <section className="mb-8">
              <h2 className="text-2xl font-semibold text-gray-900 mb-4">Legal Framework</h2>
              <p className="text-gray-700 leading-relaxed">
                Our accessibility efforts are guided by and comply with relevant accessibility legislation, including 
                the Americans with Disabilities Act (ADA), Section 508 of the Rehabilitation Act, and other applicable 
                local and international accessibility standards. We are committed to meeting or exceeding these requirements 
                and continuously improving our accessibility practices.
              </p>
            </section>

          </div>
        </div>
      </div>
      
      <Footer />
    </div>
  )
}
