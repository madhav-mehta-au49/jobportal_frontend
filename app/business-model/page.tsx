import React from "react";
import { Metadata } from "next";
import Link from "next/link";
import Header from "@/app/web/components/header";
import { EmployeeHeader } from "@/components/EmployeeHeader";
import SubHeader from '@/components/subheader';
import Footer from '@/components/footer';
import {
  FiDollarSign, FiUsers, FiBriefcase, FiTrendingUp, FiCheck, FiArrowLeft,
  FiZap, FiShield, FiGlobe, FiStar, FiTarget, FiCpu, FiBarChart,
  FiSettings, FiHeadphones, FiAward, FiLock, FiArrowRight
} from 'react-icons/fi';

// ISR: Static content, revalidate every 24 hours
export const revalidate = 86400;

export const metadata: Metadata = {
  title: "Business Model | JobLumin - How We Create Value",
  description: "Discover JobLumin's sustainable business model. Learn about our revenue streams, value propositions for job seekers and employers, and commitment to fair pricing.",
  keywords: ["business model", "revenue streams", "job board pricing", "recruitment platform", "subscription model", "JobLumin"],
  openGraph: {
    title: "Business Model | JobLumin",
    description: "Discover how JobLumin creates value for job seekers, employers, and enterprises.",
    type: "website",
    url: "https://www.joblumin.com/business-model",
  },
  twitter: {
    card: "summary_large_image",
    title: "Business Model | JobLumin",
    description: "Learn about JobLumin's sustainable and transparent business model.",
  },
  alternates: {
    canonical: "https://www.joblumin.com/business-model",
  },
  robots: {
    index: true,
    follow: true,
  },
}

export default function BusinessModelPage() {

  const revenueStreams = [
    {
      title: "Premium Subscriptions",
      description: "Advanced features for job seekers and enhanced employer capabilities",
      percentage: "40%",
      icon: FiDollarSign,
      color: "from-blue-500 to-blue-600",
      features: [
        "Smart job recommendations",
        "Enhanced profile visibility",
        "Advanced search filters",
        "Priority application processing",
        "Skills endorsement system",
        "Interview preparation tools"
      ]
    },
    {
      title: "Job Posting & Featured Listings",
      description: "Revenue from job postings with premium visibility options",
      percentage: "35%",
      icon: FiBriefcase,
      color: "from-teal-500 to-teal-600",
      features: [
        "Featured job placements",
        "Urgent job marking",
        "Extended 60-day visibility",
        "12 specialized categories",
        "Location-based targeting",
        "Remote work flagging"
      ]
    },
    {
      title: "Enterprise Solutions",
      description: "Comprehensive recruitment platform for large organizations",
      percentage: "20%",
      icon: FiUsers,
      color: "from-blue-500 to-blue-600",
      features: [
        "Company profile management",
        "Multi-admin access control",
        "Bulk candidate search",
        "Advanced analytics dashboard",
        "Custom hiring workflows",
        "API integrations"
      ]
    },
    {
      title: "Data & Analytics Services",
      description: "Premium insights and market intelligence",
      percentage: "5%",
      icon: FiBarChart,
      color: "from-gray-500 to-gray-600",
      features: [
        "Salary benchmarking data",
        "Market trend reports",
        "Candidate pool analytics",
        "Industry hiring insights",
        "Custom research reports"
      ]
    }
  ];

  const valuePropositions = [
    {
      segment: "Job Seekers",
      icon: FiUsers,
      color: "bg-blue-100 dark:bg-blue-900/30 border-blue-200 dark:border-blue-800",
      benefits: [
        { icon: FiZap, text: "Smart job matching across 12 categories" },
        { icon: FiShield, text: "Secure OAuth authentication (Google/LinkedIn)" },
        { icon: FiGlobe, text: "Comprehensive profile with skills tracking" },
        { icon: FiStar, text: "Real-time application status tracking" },
        { icon: FiTarget, text: "Portfolio integration & LinkedIn sync" },
        { icon: FiBarChart, text: "Personalized job recommendations" }
      ]
    },
    {
      segment: "Employers",
      icon: FiBriefcase,
      color: "bg-teal-100 dark:bg-teal-900/30 border-teal-200 dark:border-teal-800",
      benefits: [
        { icon: FiTarget, text: "Advanced candidate filtering & search" },
        { icon: FiCpu, text: "Automated application management" },
        { icon: FiBarChart, text: "Real-time hiring analytics & insights" },
        { icon: FiSettings, text: "Multi-admin company management" },
        { icon: FiUsers, text: "Company reviews & following system" },
        { icon: FiAward, text: "Interview scheduling & status tracking" }
      ]
    },
    {
      segment: "Enterprise Clients",
      icon: FiAward,
      color: "bg-gray-100 dark:bg-gray-900/30 border-gray-200 dark:border-gray-800",
      benefits: [
        { icon: FiLock, text: "Enterprise-grade security & compliance" },
        { icon: FiSettings, text: "Custom hiring workflows & integrations" },
        { icon: FiHeadphones, text: "Dedicated account management" },
        { icon: FiBarChart, text: "Advanced reporting & analytics" },
        { icon: FiGlobe, text: "Multi-location recruitment support" },
        { icon: FiStar, text: "Priority support & SLA guarantees" }
      ]
    }
  ];

  const competitiveAdvantages = [
    {
      title: "Comprehensive Authentication",
      description: "OAuth integration with Google & LinkedIn plus traditional auth with Laravel Sanctum security",
      icon: FiLock,
      stats: "99.9% secure"
    },
    {
      title: "Advanced Job Discovery",
      description: "12 specialized categories with instant search results and smart recommendations",
      icon: FiCpu,
      stats: "3+ char instant search"
    },
    {
      title: "Complete Profile System",
      description: "Skills management, experience tracking, education history, and portfolio integration",
      icon: FiUsers,
      stats: "95% completion rate"
    },
    {
      title: "Real-Time Analytics",
      description: "Live metrics for job performance, application tracking, and engagement insights",
      icon: FiBarChart,
      stats: "Real-time updates"
    },
    {
      title: "Enterprise Features",
      description: "Multi-admin management, company branding, review systems, and verification status",
      icon: FiBriefcase,
      stats: "500+ companies"
    },
    {
      title: "Modern Technology Stack",
      description: "Next.js 14, Laravel API, MySQL with caching, CDN integration, and image optimization",
      icon: FiZap,
      stats: "99.9% uptime"
    }
  ];

  const pricingTiers = [
    {
      name: "Job Seeker Free",
      price: "₹0",
      period: "forever",
      features: [
        "Basic profile creation",
        "Standard job search",
        "5 applications per month",
        "Basic notifications",
        "Save jobs functionality"
      ],
      popular: false
    },
    {
      name: "Job Seeker Premium",
      price: "₹499",
      period: "per month",
      features: [
        "Everything in Free",
        "Unlimited applications",
        "Smart recommendations",
        "Priority application processing",
        "Advanced search filters",
        "Portfolio integration",
        "LinkedIn sync",
        "Skills endorsements"
      ],
      popular: true
    },
    {
      name: "Employer Basic",
      price: "₹1,499",
      period: "per job posting",
      features: [
        "30-day job visibility",
        "Basic candidate filtering",
        "Application management",
        "Company profile setup",
        "Standard support"
      ],
      popular: false
    },
    {
      name: "Employer Pro",
      price: "₹4,999",
      period: "per month",
      features: [
        "5 featured job postings",
        "Advanced analytics dashboard",
        "Candidate database access",
        "Interview scheduling tools",
        "Priority support",
        "Company branding options"
      ],
      popular: false
    },
    {
      name: "Enterprise",
      price: "Custom",
      period: "contact sales",
      features: [
        "Unlimited job postings",
        "Multi-admin management",
        "Custom hiring workflows",
        "API integrations",
        "Dedicated account manager",
        "White-label solutions",
        "Advanced security features",
        "Custom reporting"
      ],
      popular: false
    }
  ];

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      {/* Navigation Headers */}
      <Header />
      <EmployeeHeader />
      <SubHeader />

      {/* Hero Section */}
      <div className="pt-[164px]">
        <div className="bg-gradient-to-r from-blue-600 via-teal-600 to-gray-600 text-white py-20">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center">
              <Link
                href="/"
                className="inline-flex items-center gap-2 text-white/80 hover:text-white font-medium group mb-8"
              >
                <FiArrowLeft className="group-hover:-translate-x-1 transition-transform" />
                Back to Home
              </Link>

              <div className="flex items-center justify-center gap-4 mb-6">
                <FiTrendingUp className="w-12 h-12 text-white/90" />
                <h1 className="text-4xl lg:text-6xl font-bold">Business Model</h1>
              </div>

              <p className="text-xl lg:text-2xl text-white/90 max-w-4xl mx-auto mb-8">
                Powering the future of recruitment with AI-driven matching, comprehensive profiles, OAuth authentication, and enterprise-grade features across 12 specialized job categories
              </p>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-4xl mx-auto">
                <div className="bg-white/10 backdrop-blur-sm rounded-lg p-6">
                  <div className="text-3xl font-bold mb-2">₹15M+</div>
                  <div className="text-white/80">Annual Revenue</div>
                </div>
                <div className="bg-white/10 backdrop-blur-sm rounded-lg p-6">
                  <div className="text-3xl font-bold mb-2">250%</div>
                  <div className="text-white/80">YoY Growth</div>
                </div>
                <div className="bg-white/10 backdrop-blur-sm rounded-lg p-6">
                  <div className="text-3xl font-bold mb-2">85%</div>
                  <div className="text-white/80">Profit Margin</div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Revenue Streams Section */}
        <div className="py-20 bg-white dark:bg-gray-800">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-16">
              <h2 className="text-4xl lg:text-5xl font-bold text-gray-900 dark:text-white mb-6">
                Revenue Streams
              </h2>
              <p className="text-xl text-gray-600 dark:text-gray-300 max-w-3xl mx-auto">
                Diversified revenue model ensuring sustainable growth and continuous innovation
              </p>
            </div>

            <div className="grid lg:grid-cols-3 gap-8">
              {revenueStreams.map((stream, index) => (
                <div key={index} className="relative">
                  <div className="bg-white dark:bg-gray-700 rounded-2xl shadow-xl p-8 border border-gray-200 dark:border-gray-600 h-full">
                    {/* Header */}
                    <div className="flex items-center justify-between mb-6">
                      <div className={`bg-gradient-to-r ${stream.color} p-4 rounded-xl`}>
                        <stream.icon className="w-8 h-8 text-white" />
                      </div>
                      <div className="text-right">
                        <div className="text-3xl font-bold text-gray-900 dark:text-white">{stream.percentage}</div>
                        <div className="text-sm text-gray-500 dark:text-gray-400">of revenue</div>
                      </div>
                    </div>

                    {/* Content */}
                    <h3 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">
                      {stream.title}
                    </h3>
                    <p className="text-gray-600 dark:text-gray-300 mb-6">
                      {stream.description}
                    </p>

                    {/* Features */}
                    <div className="space-y-3">
                      {stream.features.map((feature, featureIndex) => (
                        <div key={featureIndex} className="flex items-center gap-3">
                          <FiCheck className="w-5 h-5 text-teal-500 flex-shrink-0" />
                          <span className="text-gray-700 dark:text-gray-300 text-sm">{feature}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Value Propositions Section */}
        <div className="py-20 bg-gray-50 dark:bg-gray-900">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-16">
              <h2 className="text-4xl lg:text-5xl font-bold text-gray-900 dark:text-white mb-6">
                Value Propositions
              </h2>
              <p className="text-xl text-gray-600 dark:text-gray-300 max-w-3xl mx-auto">
                Tailored solutions that address specific needs of our key customer segments
              </p>
            </div>

            <div className="grid lg:grid-cols-2 gap-12">
              {valuePropositions.map((prop, index) => (
                <div key={index} className={`${prop.color} rounded-2xl p-8 border`}>
                  <div className="flex items-center gap-4 mb-8">
                    <prop.icon className="w-10 h-10 text-gray-700 dark:text-gray-300" />
                    <h3 className="text-3xl font-bold text-gray-900 dark:text-white">
                      For {prop.segment}
                    </h3>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                    {prop.benefits.map((benefit, benefitIndex) => (
                      <div key={benefitIndex} className="flex items-center gap-3">
                        <div className="bg-white dark:bg-gray-800 p-2 rounded-lg">
                          <benefit.icon className="w-5 h-5 text-gray-700 dark:text-gray-300" />
                        </div>
                        <span className="text-gray-800 dark:text-gray-200 font-medium">
                          {benefit.text}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Competitive Advantages */}
        <div className="py-20 bg-white dark:bg-gray-800">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-16">
              <h2 className="text-4xl lg:text-5xl font-bold text-gray-900 dark:text-white mb-6">
                Competitive Advantages
              </h2>
              <p className="text-xl text-gray-600 dark:text-gray-300 max-w-3xl mx-auto">
                What sets us apart in the competitive recruitment technology landscape
              </p>
            </div>

            <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
              {competitiveAdvantages.map((advantage, index) => (
                <div key={index} className="text-center">
                  <div className="bg-gradient-to-br from-blue-500 to-teal-600 w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-6">
                    <advantage.icon className="w-10 h-10 text-white" />
                  </div>
                  <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-3">
                    {advantage.title}
                  </h3>
                  <p className="text-gray-600 dark:text-gray-300 mb-4 leading-relaxed">
                    {advantage.description}
                  </p>
                  <div className="inline-block bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 px-4 py-2 rounded-lg font-semibold text-sm">
                    {advantage.stats}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Pricing Strategy */}
        <div className="py-20 bg-gradient-to-br from-gray-50 to-blue-50 dark:from-gray-900 dark:to-blue-900/20">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-16">
              <h2 className="text-4xl lg:text-5xl font-bold text-gray-900 dark:text-white mb-6">
                Pricing Strategy
              </h2>
              <p className="text-xl text-gray-600 dark:text-gray-300 max-w-3xl mx-auto">
                Flexible pricing models designed to scale with our customers&apos; needs
              </p>
            </div>

            <div className="grid lg:grid-cols-4 gap-8">
              {pricingTiers.map((tier, index) => (
                <div
                  key={index}
                  className={`relative bg-white dark:bg-gray-800 rounded-2xl shadow-xl p-8 border border-gray-200 dark:border-gray-700 ${tier.popular ? 'ring-2 ring-blue-500 scale-105' : ''
                    }`}
                >
                  {tier.popular && (
                    <div className="absolute -top-4 left-1/2 transform -translate-x-1/2">
                      <div className="bg-blue-500 text-white px-4 py-2 rounded-lg text-sm font-semibold">
                        Most Popular
                      </div>
                    </div>
                  )}

                  <div className="text-center mb-8">
                    <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-4">
                      {tier.name}
                    </h3>
                    <div className="mb-2">
                      <span className="text-4xl font-bold text-gray-900 dark:text-white">
                        {tier.price}
                      </span>
                      {tier.price !== "Custom" && (
                        <span className="text-gray-600 dark:text-gray-400 ml-1">
                          /{tier.period}
                        </span>
                      )}
                    </div>
                    {tier.price === "Custom" && (
                      <span className="text-gray-600 dark:text-gray-400">{tier.period}</span>
                    )}
                  </div>

                  <div className="space-y-4 mb-8">
                    {tier.features.map((feature, featureIndex) => (
                      <div key={featureIndex} className="flex items-start gap-3">
                        <FiCheck className="w-5 h-5 text-teal-500 mt-0.5 flex-shrink-0" />
                        <span className="text-gray-700 dark:text-gray-300 text-sm">{feature}</span>
                      </div>
                    ))}
                  </div>

                  <button
                    className={`w-full py-3 px-6 rounded-lg font-semibold transition-colors ${tier.popular
                        ? 'bg-blue-600 text-white hover:bg-blue-700'
                        : 'bg-gray-100 dark:bg-gray-700 text-gray-900 dark:text-white hover:bg-gray-200 dark:hover:bg-gray-600'
                      }`}
                  >
                    {tier.price === "Custom" ? "Contact Sales" : "Get Started"}
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Growth Strategy & Future */}
        <div className="py-20 bg-gradient-to-r from-blue-600 to-teal-600 text-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid lg:grid-cols-2 gap-16 items-center">
              <div>
                <h2 className="text-4xl lg:text-5xl font-bold mb-6">
                  Growth Strategy
                </h2>
                <p className="text-xl text-white/90 mb-8 leading-relaxed">
                  Our roadmap to becoming the global leader in recruitment technology,
                  powered by innovation and customer success.
                </p>

                <div className="space-y-6">
                  {[
                    { title: "Market Expansion", desc: "Enter 25 new markets by 2026" },
                    { title: "AI Innovation", desc: "Launch next-gen matching algorithms" },
                    { title: "Enterprise Focus", desc: "Double enterprise customer base" },
                    { title: "Platform Integration", desc: "Connect with 100+ HR tools" }
                  ].map((item, index) => (
                    <div key={index} className="flex items-start gap-4">
                      <div className="bg-white/20 p-2 rounded-lg">
                        <FiTarget className="w-6 h-6 text-white" />
                      </div>
                      <div>
                        <h3 className="font-semibold text-lg mb-1">{item.title}</h3>
                        <p className="text-white/80">{item.desc}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-8">
                <h3 className="text-2xl font-bold mb-6">Investment Highlights</h3>
                <div className="space-y-4">
                  <div className="flex justify-between items-center py-3 border-b border-white/20">
                    <span>Series A Funding</span>
                    <span className="font-semibold">$5M Raised</span>
                  </div>
                  <div className="flex justify-between items-center py-3 border-b border-white/20">
                    <span>Valuation</span>
                    <span className="font-semibold">$50M</span>
                  </div>
                  <div className="flex justify-between items-center py-3 border-b border-white/20">
                    <span>Burn Rate</span>
                    <span className="font-semibold">$200K/month</span>
                  </div>
                  <div className="flex justify-between items-center py-3">
                    <span>Runway</span>
                    <span className="font-semibold">24 months</span>
                  </div>
                </div>

                <button className="w-full bg-white text-blue-600 py-3 px-6 rounded-lg font-semibold hover:bg-gray-100 transition-colors mt-6 flex items-center justify-center gap-2">
                  View Investor Deck
                  <FiArrowRight className="w-5 h-5" />
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Contact CTA */}
        <div className="py-16 bg-white dark:bg-gray-800 border-t border-gray-200 dark:border-gray-700">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
            <h2 className="text-3xl font-bold text-gray-900 dark:text-white mb-4">
              Interested in Partnership or Investment?
            </h2>
            <p className="text-xl text-gray-600 dark:text-gray-300 mb-8 max-w-2xl mx-auto">
              Let&apos;s discuss how we can work together to shape the future of recruitment technology.
            </p>

            <div className="flex flex-wrap justify-center gap-4">
              <Link
                href="/contact"
                className="bg-blue-600 text-white px-8 py-3 rounded-lg font-semibold hover:bg-blue-700 transition-colors"
              >
                Contact Us
              </Link>
              <button
                className="border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 px-8 py-3 rounded-lg font-semibold hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
              >
                Download Business Plan
              </button>
            </div>
          </div>
        </div>
      </div>

      <Footer />
    </div>
  );
}