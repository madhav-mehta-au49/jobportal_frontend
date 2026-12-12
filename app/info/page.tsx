'use client';

import React, { useEffect } from 'react';
import Header from '@/app/web/components/header';
import SubHeader from '@/components/subheader';
import Footer from '@/components/footer';
import { useAnalytics, usePageTracking } from '@/app/components/analytics/AnalyticsProvider';
import { ANALYTICS_EVENTS, EVENT_CATEGORIES } from '@/app/lib/analytics';
import { 
  Users, 
  Briefcase, 
  Search, 
  UserCheck, 
  Building, 
  Settings, 
  Star, 
  Mail, 
  Shield, 
  TrendingUp,
  Zap,
  Heart,
  FileText,
  Calendar,
  MessageSquare,
  Globe,
  Smartphone,
  Lock,
  Database,
  GitBranch,
  Code,
  Cloud,
  Monitor,
  CreditCard
} from 'lucide-react';

interface FeatureCardProps {
  icon: React.ReactNode;
  title: string;
  description: string;
  features: string[];
  bgColor?: string;
  onFeatureView?: (featureName: string) => void;
}

const FeatureCard: React.FC<FeatureCardProps> = ({ 
  icon, 
  title, 
  description, 
  features, 
  bgColor = 'bg-white',
  onFeatureView
}) => (
  <div 
    className={`${bgColor} rounded-xl shadow-lg p-6 border border-gray-100 hover:shadow-xl transition-all duration-300 transform hover:-translate-y-1`}
    onClick={() => onFeatureView?.(title)}
    onMouseEnter={() => onFeatureView?.(title)}
  >
    <div className="flex items-center mb-4">
      <div className="p-3 bg-gradient-to-r from-teal-500 to-blue-600 text-white rounded-lg mr-4">
        {icon}
      </div>
      <h3 className="text-xl font-bold text-gray-800">{title}</h3>
    </div>
    <p className="text-gray-600 mb-4">{description}</p>
    <ul className="space-y-2">
      {features.map((feature, index) => (
        <li key={index} className="flex items-start">
          <Zap className="text-teal-500 mr-2 mt-1 flex-shrink-0" size={14} />
          <span className="text-gray-700 text-sm">{feature}</span>
        </li>
      ))}
    </ul>
  </div>
);

interface TechStackCardProps {
  category: string;
  technologies: { name: string; icon: React.ReactNode; description: string }[];
}

const TechStackCard: React.FC<TechStackCardProps> = ({ category, technologies }) => (
  <div className="bg-white rounded-xl shadow-lg p-6 border border-gray-100">
    <h3 className="text-lg font-bold text-gray-800 mb-4">{category}</h3>
    <div className="space-y-3">
      {technologies.map((tech, index) => (
        <div key={index} className="flex items-center p-3 bg-gray-50 rounded-lg">
          <div className="text-2xl mr-3">{tech.icon}</div>
          <div>
            <div className="font-semibold text-gray-800">{tech.name}</div>
            <div className="text-sm text-gray-600">{tech.description}</div>
          </div>
        </div>
      ))}
    </div>
  </div>
);

const InfoPage: React.FC = () => {
  const { trackEvent } = useAnalytics();
  usePageTracking(); // Automatically track page view

  // Analytics tracking functions
  const trackInfoSectionViewed = (sectionName: string) => {
    trackEvent('info_section_viewed', {
      category: EVENT_CATEGORIES.CONTENT_CONSUMPTION,
      section_name: sectionName,
      page: 'info',
    });
  };

  const trackFeatureSectionExpanded = (featureName: string, interactionType: string = 'view') => {
    trackEvent('feature_section_expanded', {
      category: EVENT_CATEGORIES.CONTENT_CONSUMPTION,
      feature_name: featureName,
      interaction_type: interactionType,
      page: 'info',
    });
  };

  // Intersection observer for section tracking
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const sectionId = entry.target.id;
            switch (sectionId) {
              case 'hero-section':
                trackInfoSectionViewed('hero');
                break;
              case 'features-section':
                trackInfoSectionViewed('platform_features');
                break;
              case 'workflow-section':
                trackInfoSectionViewed('how_it_works');
                break;
              case 'tech-stack-section':
                trackInfoSectionViewed('technology_stack');
                break;
              case 'benefits-section':
                trackInfoSectionViewed('key_benefits');
                break;
              case 'cta-section':
                trackInfoSectionViewed('call_to_action');
                break;
            }
          }
        });
      },
      { threshold: 0.5 }
    );

    // Observe sections
    const sections = [
      'hero-section',
      'features-section',
      'workflow-section',
      'tech-stack-section',
      'benefits-section',
      'cta-section'
    ];

    sections.forEach(sectionId => {
      const section = document.getElementById(sectionId);
      if (section) observer.observe(section);
    });

    return () => {
      sections.forEach(sectionId => {
        const section = document.getElementById(sectionId);
        if (section) observer.unobserve(section);
      });
    };
  }, []);
  const features = [
    {
      icon: <Users size={24} />,
      title: "User Management System",
      description: "Comprehensive multi-role user authentication and profile management system.",
      features: [
        "OAuth integration with Google & LinkedIn",
        "Role-based access control (Candidate, Employer, HR, Admin)",
        "Secure JWT authentication with Laravel Sanctum",
        "Email OTP verification system",
        "Password reset functionality",
        "Profile completion tracking",
        "Account security management"
      ],
      bgColor: "bg-gradient-to-br from-blue-50 to-indigo-50"
    },
    {
      icon: <UserCheck size={24} />,
      title: "Candidate Profile System",
      description: "Complete candidate profile management with skill tracking and career progression.",
      features: [
        "Detailed profile creation with guided steps",
        "Skills management with auto-suggestions",
        "Work experience and education tracking",
        "Resume upload and management",
        "Profile picture with secure file handling",
        "Professional information (salary, notice period, location preferences)",
        "Profile completion percentage with smart analytics",
        "Public profile with custom slugs",
        "Profile views tracking"
      ],
      bgColor: "bg-gradient-to-br from-green-50 to-emerald-50"
    },
    {
      icon: <Briefcase size={24} />,
      title: "Joblumin & Search",
      description: "Advanced job listing platform with intelligent search and filtering capabilities.",
      features: [
        "Advanced job search with filters (location, salary, type, experience)",
        "Real-time search with debounced queries",
        "Job categorization system",
        "Featured jobs and urgent job listings",
        "Job recommendations based on candidate profile",
        "Similar jobs suggestions",
        "Saved jobs functionality",
        "Job likes and sharing system",
        "Pagination and infinite scroll",
        "SEO-friendly job URLs"
      ],
      bgColor: "bg-gradient-to-br from-purple-50 to-violet-50"
    },
    {
      icon: <FileText size={24} />,
      title: "Job Application System",
      description: "Streamlined job application process with application tracking and management.",
      features: [
        "One-click job applications with profile auto-fill",
        "Custom application questions per job",
        "Resume upload for applications",
        "Application status tracking (pending, reviewing, interview, accepted, rejected)",
        "Application history and analytics",
        "Bulk application management for employers",
        "Application withdrawal functionality",
        "Application status notifications",
        "Interview scheduling integration"
      ],
      bgColor: "bg-gradient-to-br from-orange-50 to-red-50"
    },
    {
      icon: <Building size={24} />,
      title: "Company Management",
      description: "Comprehensive company profile and job management system for employers.",
      features: [
        "Company profile creation and management",
        "Company admin role management",
        "Job posting and management dashboard",
        "Application tracking and candidate management",
        "Company analytics and insights",
        "Job performance metrics",
        "Company reviews and ratings system",
        "Multiple company management per user",
        "Company social links and detailed descriptions",
        "Logo upload and branding"
      ],
      bgColor: "bg-gradient-to-br from-cyan-50 to-blue-50"
    },
    {
      icon: <Calendar size={24} />,
      title: "Interview Management",
      description: "Complete interview scheduling and management system with notifications.",
      features: [
        "Interview scheduling with calendar integration",
        "Multiple interview rounds support",
        "Interviewer assignment and management",
        "Interview feedback collection",
        "Interview status tracking",
        "Email notifications for all parties",
        "Meeting link integration",
        "Interview notes and candidate evaluation",
        "Interview history tracking",
        "Timezone support for global hiring"
      ],
      bgColor: "bg-gradient-to-br from-pink-50 to-rose-50"
    },
    {
      icon: <Mail size={24} />,
      title: "Notification System",
      description: "Real-time notification system for all user interactions and updates.",
      features: [
        "Real-time in-app notifications",
        "Email notifications for critical actions",
        "Application status update notifications",
        "Job recommendation alerts",
        "Interview reminders and updates",
        "Company admin notifications",
        "Customizable notification preferences",
        "Notification history and management",
        "Push notifications support",
        "Bulk notification handling"
      ],
      bgColor: "bg-gradient-to-br from-yellow-50 to-amber-50"
    },
    {
      icon: <TrendingUp size={24} />,
      title: "Analytics & Insights",
      description: "Comprehensive analytics dashboard for tracking performance and engagement.",
      features: [
        "Job posting performance analytics",
        "Application tracking metrics",
        "Candidate profile view insights",
        "Company dashboard with KPIs",
        "Search analytics and trends",
        "User engagement metrics",
        "Conversion rate tracking",
        "Monthly and yearly reports",
        "Export functionality for data",
        "Custom analytics widgets"
      ],
      bgColor: "bg-gradient-to-br from-teal-50 to-green-50"
    },
    {
      icon: <Star size={24} />,
      title: "Premium Features",
      description: "Advanced features for enhanced job posting and candidate visibility.",
      features: [
        "Featured job listings with priority placement",
        "Job promotion and urgent tagging",
        "Enhanced company profiles",
        "Priority customer support",
        "Advanced analytics and reporting",
        "Bulk job posting capabilities",
        "Custom branding options",
        "API access for integrations",
        "Advanced search filters",
        "Priority job recommendations"
      ],
      bgColor: "bg-gradient-to-br from-indigo-50 to-purple-50"
    },
    {
      icon: <CreditCard size={24} />,
      title: "Wallet & Payment System",
      description: "Comprehensive digital wallet and payment management for transactions and premium features.",
      features: [
        "Digital wallet with secure balance management",
        "Multiple payment methods (credit/debit cards, UPI, net banking)",
        "Points-based reward system for user engagement",
        "Featured job listing payments",
        "Premium subscription management",
        "Transaction history and receipts",
        "Refund and dispute management",
        "Wallet top-up and withdrawal options",
        "Corporate billing for enterprise clients",
        "Payment analytics and reporting"
      ],
      bgColor: "bg-gradient-to-br from-emerald-50 to-green-50"
    },
    {
      icon: <Settings size={24} />,
      title: "Admin Dashboard",
      description: "Powerful administrative interface for platform management and moderation.",
      features: [
        "User management and moderation",
        "Job listing approval and management",
        "Company verification system",
        "Content moderation tools",
        "System analytics and monitoring",
        "Feature flag management",
        "Email template management",
        "System configuration settings",
        "Data export and reporting",
        "Platform maintenance tools"
      ],
      bgColor: "bg-gradient-to-br from-gray-50 to-slate-50"
    }
  ];

  const techStack = [
    {
      category: "Frontend",
      technologies: [
        { name: "Next.js 14", icon: <Code className="text-black" />, description: "React framework with App Router" },
        { name: "React 18", icon: <Code className="text-blue-500" />, description: "UI library with hooks" },
        { name: "TypeScript", icon: <Code className="text-blue-600" />, description: "Type-safe development" },
        { name: "Tailwind CSS", icon: <Code className="text-cyan-500" />, description: "Utility-first CSS framework" }
      ]
    },
    {
      category: "Backend",
      technologies: [
        { name: "Laravel 12", icon: <Database className="text-red-500" />, description: "PHP framework with Sanctum auth" },
        { name: "MySQL", icon: <Database className="text-blue-600" />, description: "Relational database" },
        { name: "PHP 8.2+", icon: <Code className="text-purple-600" />, description: "Modern PHP with features" },
        { name: "RESTful APIs", icon: <Globe className="text-green-500" />, description: "Standard API architecture" }
      ]
    },
    {
      category: "Authentication",
      technologies: [
        { name: "OAuth 2.0", icon: <Shield className="text-blue-500" />, description: "Google & LinkedIn integration" },
        { name: "JWT Tokens", icon: <Lock className="text-red-500" />, description: "Secure session management" },
        { name: "Laravel Sanctum", icon: <Shield className="text-orange-500" />, description: "API authentication" },
        { name: "Email OTP", icon: <Mail className="text-green-500" />, description: "Two-factor verification" }
      ]
    },
    {
      category: "Infrastructure",
      technologies: [
        { name: "Responsive Design", icon: <Smartphone className="text-purple-500" />, description: "Mobile-first approach" },
        { name: "File Storage", icon: <Database className="text-yellow-500" />, description: "Secure file handling" },
        { name: "Real-time Updates", icon: <Zap className="text-orange-500" />, description: "Live notifications" },
        { name: "SEO Optimized", icon: <TrendingUp className="text-green-500" />, description: "Search engine friendly" }
      ]
    },
    {
      category: "Payments & Wallet",
      technologies: [
        { name: "Digital Wallet", icon: <CreditCard className="text-green-500" />, description: "Secure balance management" },
        { name: "Payment Gateway", icon: <CreditCard className="text-blue-500" />, description: "Multiple payment methods" },
        { name: "Transaction Security", icon: <Lock className="text-red-500" />, description: "Encrypted transactions" },
        { name: "Points System", icon: <Star className="text-yellow-500" />, description: "Reward & loyalty program" }
      ]
    }
  ];

  const statistics = [
    { label: "Total Features", value: "60+", icon: <Zap className="text-teal-500" /> },
    { label: "User Roles", value: "4", icon: <Users className="text-blue-500" /> },
    { label: "API Endpoints", value: "100+", icon: <Globe className="text-green-500" /> },
    { label: "Payment Methods", value: "5+", icon: <CreditCard className="text-purple-500" /> }
  ];

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      <SubHeader />
      
      {/* Hero Section */}
      <section id="hero-section" className="bg-gradient-to-r from-teal-600 via-blue-600 to-purple-700 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
          <div className="text-center">
            <h1 className="text-4xl md:text-6xl font-bold mb-6 leading-tight">
              Complete Joblumin Platform
              <span className="block text-transparent bg-clip-text bg-gradient-to-r from-yellow-400 to-orange-400">
                Platform Overview
              </span>
            </h1>
            <p className="text-xl md:text-2xl mb-8 opacity-90 max-w-4xl mx-auto">
              A comprehensive job platform solution built with modern technologies, 
              featuring advanced search, real-time notifications, and seamless user experience.
            </p>
            
            {/* Statistics */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-6 mt-12">
              {statistics.map((stat, index) => (
                <div key={index} className="bg-white/10 backdrop-blur-sm rounded-lg p-6">
                  <div className="flex justify-center mb-3">
                    {stat.icon}
                  </div>
                  <div className="text-3xl font-bold mb-1">{stat.value}</div>
                  <div className="text-sm opacity-80">{stat.label}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Platform Overview */}
      <section id="features-section" className="py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
              Platform Features & Modules
            </h2>
            <p className="text-xl text-gray-600 max-w-3xl mx-auto">
              Our platform consists of multiple interconnected modules that work together 
              to provide a seamless experience for job seekers, employers, and administrators.
            </p>
          </div>

          {/* Features Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-16">
            {features.map((feature, index) => (
              <FeatureCard
                key={index}
                icon={feature.icon}
                title={feature.title}
                description={feature.description}
                features={feature.features}
                bgColor={feature.bgColor}
                onFeatureView={(featureName) => trackFeatureSectionExpanded(featureName, 'feature_interaction')}
              />
            ))}
          </div>
        </div>
      </section>

      {/* How It Works Section */}
      <section id="workflow-section" className="py-16 bg-gradient-to-r from-gray-900 to-blue-900 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold mb-4">How It Works</h2>
            <p className="text-xl opacity-90 max-w-3xl mx-auto">
              Understanding the complete workflow of our platform
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            {/* For Job Seekers */}
            <div className="bg-white/10 backdrop-blur-sm rounded-xl p-8">
              <div className="flex items-center mb-6">
                <Users className="text-3xl text-teal-400 mr-4" />
                <h3 className="text-xl font-bold">For Job Seekers</h3>
              </div>
              <div className="space-y-4">
                <div className="flex items-start">
                  <div className="bg-teal-500 text-white rounded-full w-8 h-8 flex items-center justify-center mr-3 mt-1 text-sm font-bold">1</div>
                  <div>
                    <div className="font-semibold">Sign Up & Create Profile</div>
                    <div className="text-sm opacity-80">Register with email or OAuth, complete your professional profile</div>
                  </div>
                </div>
                <div className="flex items-start">
                  <div className="bg-teal-500 text-white rounded-full w-8 h-8 flex items-center justify-center mr-3 mt-1 text-sm font-bold">2</div>
                  <div>
                    <div className="font-semibold">Search & Apply</div>
                    <div className="text-sm opacity-80">Find jobs using advanced filters, save favorites, and apply with one click</div>
                  </div>
                </div>
                <div className="flex items-start">
                  <div className="bg-teal-500 text-white rounded-full w-8 h-8 flex items-center justify-center mr-3 mt-1 text-sm font-bold">3</div>
                  <div>
                    <div className="font-semibold">Track Progress</div>
                    <div className="text-sm opacity-80">Monitor application status, attend interviews, and get hired</div>
                  </div>
                </div>
              </div>
            </div>

            {/* For Employers */}
            <div className="bg-white/10 backdrop-blur-sm rounded-xl p-8">
              <div className="flex items-center mb-6">
                <Building className="text-3xl text-blue-400 mr-4" />
                <h3 className="text-xl font-bold">For Employers</h3>
              </div>
              <div className="space-y-4">
                <div className="flex items-start">
                  <div className="bg-blue-500 text-white rounded-full w-8 h-8 flex items-center justify-center mr-3 mt-1 text-sm font-bold">1</div>
                  <div>
                    <div className="font-semibold">Company Setup</div>
                    <div className="text-sm opacity-80">Create company profile, add team members, set up branding</div>
                  </div>
                </div>
                <div className="flex items-start">
                  <div className="bg-blue-500 text-white rounded-full w-8 h-8 flex items-center justify-center mr-3 mt-1 text-sm font-bold">2</div>
                  <div>
                    <div className="font-semibold">Post Jobs</div>
                    <div className="text-sm opacity-80">Create detailed job listings, set requirements, and publish</div>
                  </div>
                </div>
                <div className="flex items-start">
                  <div className="bg-blue-500 text-white rounded-full w-8 h-8 flex items-center justify-center mr-3 mt-1 text-sm font-bold">3</div>
                  <div>
                    <div className="font-semibold">Manage Applications</div>
                    <div className="text-sm opacity-80">Review candidates, schedule interviews, and make hiring decisions</div>
                  </div>
                </div>
              </div>
            </div>

            {/* Wallet & Payments */}
            <div className="bg-white/10 backdrop-blur-sm rounded-xl p-8">
              <div className="flex items-center mb-6">
                <CreditCard className="text-3xl text-green-400 mr-4" />
                <h3 className="text-xl font-bold">Wallet & Payments</h3>
              </div>
              <div className="space-y-4">
                <div className="flex items-start">
                  <div className="bg-green-500 text-white rounded-full w-8 h-8 flex items-center justify-center mr-3 mt-1 text-sm font-bold">1</div>
                  <div>
                    <div className="font-semibold">Setup Wallet</div>
                    <div className="text-sm opacity-80">Create digital wallet, add payment methods, earn points</div>
                  </div>
                </div>
                <div className="flex items-start">
                  <div className="bg-green-500 text-white rounded-full w-8 h-8 flex items-center justify-center mr-3 mt-1 text-sm font-bold">2</div>
                  <div>
                    <div className="font-semibold">Premium Features</div>
                    <div className="text-sm opacity-80">Purchase featured listings, premium subscriptions, and services</div>
                  </div>
                </div>
                <div className="flex items-start">
                  <div className="bg-green-500 text-white rounded-full w-8 h-8 flex items-center justify-center mr-3 mt-1 text-sm font-bold">3</div>
                  <div>
                    <div className="font-semibold">Track Transactions</div>
                    <div className="text-sm opacity-80">View transaction history, manage payments, get refunds</div>
                  </div>
                </div>
              </div>
            </div>

            {/* For Admins */}
            <div className="bg-white/10 backdrop-blur-sm rounded-xl p-8">
              <div className="flex items-center mb-6">
                <Settings className="text-3xl text-purple-400 mr-4" />
                <h3 className="text-xl font-bold">For Administrators</h3>
              </div>
              <div className="space-y-4">
                <div className="flex items-start">
                  <div className="bg-purple-500 text-white rounded-full w-8 h-8 flex items-center justify-center mr-3 mt-1 text-sm font-bold">1</div>
                  <div>
                    <div className="font-semibold">Platform Management</div>
                    <div className="text-sm opacity-80">Monitor user activity, manage content, moderate listings</div>
                  </div>
                </div>
                <div className="flex items-start">
                  <div className="bg-purple-500 text-white rounded-full w-8 h-8 flex items-center justify-center mr-3 mt-1 text-sm font-bold">2</div>
                  <div>
                    <div className="font-semibold">Analytics & Reports</div>
                    <div className="text-sm opacity-80">Track platform performance, generate insights, optimize features</div>
                  </div>
                </div>
                <div className="flex items-start">
                  <div className="bg-purple-500 text-white rounded-full w-8 h-8 flex items-center justify-center mr-3 mt-1 text-sm font-bold">3</div>
                  <div>
                    <div className="font-semibold">System Optimization</div>
                    <div className="text-sm opacity-80">Configure settings, manage integrations, ensure smooth operations</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Technology Stack */}
      <section id="tech-stack-section" className="py-16 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
              Technology Stack
            </h2>
            <p className="text-xl text-gray-600 max-w-3xl mx-auto">
              Built with modern, scalable technologies to ensure high performance, 
              security, and maintainability.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-8">
            {techStack.map((category, index) => (
              <TechStackCard
                key={index}
                category={category.category}
                technologies={category.technologies}
              />
            ))}
          </div>
        </div>
      </section>

      {/* Key Benefits */}
      <section id="benefits-section" className="py-16 bg-gradient-to-br from-teal-50 to-blue-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
              Why Choose Our Platform?
            </h2>
            <p className="text-xl text-gray-600 max-w-3xl mx-auto">
              Our platform offers unique advantages that set it apart from competitors
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            <div className="bg-white rounded-xl shadow-lg p-8 text-center hover:shadow-xl transition-shadow">
              <div className="w-16 h-16 bg-gradient-to-r from-teal-500 to-blue-600 rounded-full flex items-center justify-center mx-auto mb-6">
                <Zap className="text-white text-2xl" />
              </div>
              <h3 className="text-xl font-bold text-gray-800 mb-4">Lightning Fast</h3>
              <p className="text-gray-600">
                Optimized performance with advanced caching, efficient queries, and modern architecture 
                ensuring sub-second response times.
              </p>
            </div>

            <div className="bg-white rounded-xl shadow-lg p-8 text-center hover:shadow-xl transition-shadow">
              <div className="w-16 h-16 bg-gradient-to-r from-green-500 to-teal-600 rounded-full flex items-center justify-center mx-auto mb-6">
                <Shield className="text-white text-2xl" />
              </div>
              <h3 className="text-xl font-bold text-gray-800 mb-4">Secure & Reliable</h3>
              <p className="text-gray-600">
                Enterprise-grade security with OAuth integration, encrypted data storage, 
                and comprehensive access controls.
              </p>
            </div>

            <div className="bg-white rounded-xl shadow-lg p-8 text-center hover:shadow-xl transition-shadow">
              <div className="w-16 h-16 bg-gradient-to-r from-purple-500 to-pink-600 rounded-full flex items-center justify-center mx-auto mb-6">
                <Smartphone className="text-white text-2xl" />
              </div>
              <h3 className="text-xl font-bold text-gray-800 mb-4">Mobile Optimized</h3>
              <p className="text-gray-600">
                Fully responsive design with mobile-first approach, ensuring perfect 
                experience across all devices and screen sizes.
              </p>
            </div>

            <div className="bg-white rounded-xl shadow-lg p-8 text-center hover:shadow-xl transition-shadow">
              <div className="w-16 h-16 bg-gradient-to-r from-orange-500 to-red-600 rounded-full flex items-center justify-center mx-auto mb-6">
                <TrendingUp className="text-white text-2xl" />
              </div>
              <h3 className="text-xl font-bold text-gray-800 mb-4">Data-Driven Insights</h3>
              <p className="text-gray-600">
                Comprehensive analytics and reporting tools to track performance, 
                user engagement, and platform metrics.
              </p>
            </div>

            <div className="bg-white rounded-xl shadow-lg p-8 text-center hover:shadow-xl transition-shadow">
              <div className="w-16 h-16 bg-gradient-to-r from-blue-500 to-indigo-600 rounded-full flex items-center justify-center mx-auto mb-6">
                <GitBranch className="text-white text-2xl" />
              </div>
              <h3 className="text-xl font-bold text-gray-800 mb-4">Scalable Architecture</h3>
              <p className="text-gray-600">
                Modular design with microservices approach, allowing easy scaling 
                and feature additions as your business grows.
              </p>
            </div>

            <div className="bg-white rounded-xl shadow-lg p-8 text-center hover:shadow-xl transition-shadow">
              <div className="w-16 h-16 bg-gradient-to-r from-green-500 to-emerald-600 rounded-full flex items-center justify-center mx-auto mb-6">
                <CreditCard className="text-white text-2xl" />
              </div>
              <h3 className="text-xl font-bold text-gray-800 mb-4">Secure Payments</h3>
              <p className="text-gray-600">
                Built-in wallet system with multiple payment options, secure transactions, 
                and reward points for enhanced user engagement.
              </p>
            </div>

            <div className="bg-white rounded-xl shadow-lg p-8 text-center hover:shadow-xl transition-shadow">
              <div className="w-16 h-16 bg-gradient-to-r from-cyan-500 to-blue-600 rounded-full flex items-center justify-center mx-auto mb-6">
                <Heart className="text-white text-2xl" />
              </div>
              <h3 className="text-xl font-bold text-gray-800 mb-4">User-Centric Design</h3>
              <p className="text-gray-600">
                Intuitive interface designed with user experience in mind, featuring 
                smart defaults and guided workflows.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Call to Action */}
      <section id="cta-section" className="py-16 bg-gradient-to-r from-gray-900 via-blue-900 to-purple-900 text-white">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-3xl md:text-4xl font-bold mb-6">
            Ready to Experience the Platform?
          </h2>
          <p className="text-xl mb-8 opacity-90">
            Join thousands of users who are already using our comprehensive platform solution.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <a
              href="/signup"
              className="bg-gradient-to-r from-teal-500 to-blue-600 text-white px-8 py-4 rounded-lg font-semibold hover:from-teal-600 hover:to-blue-700 transition-all duration-300 transform hover:scale-105"
              onClick={() => trackFeatureSectionExpanded('Get Started CTA', 'cta_click')}
            >
              Get Started Today
            </a>
            <a
              href="/jobs"
              className="bg-white/10 backdrop-blur-sm text-white px-8 py-4 rounded-lg font-semibold hover:bg-white/20 transition-all duration-300 transform hover:scale-105 border border-white/20"
              onClick={() => trackFeatureSectionExpanded('Explore Jobs CTA', 'cta_click')}
            >
              Explore Jobs
            </a>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
};

export default InfoPage;
