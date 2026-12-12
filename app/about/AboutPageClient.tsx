"use client";

import { motion } from "framer-motion";
import { useAnalytics, usePageTracking } from "@/app/lib/analytics";
import { EVENT_CATEGORIES } from "@/app/lib/analytics";
import { COMPANY_PHONE_DISPLAY, COMPANY_EMAIL, COMPANY_NAME, COMPANY_ADDRESS_LINES } from "@/config/site";
import { useEffect } from "react";
import {
  Users,
  Rocket,
  Briefcase,
  Search,
  Shield,
  Zap,
  Target,
  Globe,
  BarChart3,
  Brain,
  Heart,
  Lock,
  Smartphone,
  Database,
  Mail,
  Star,
  TrendingUp,
  CheckCircle,
  Clock,
  Award,
  Building,
  FileText,
  Settings,
  Phone
} from "lucide-react";

export default function AboutPageClient() {
  const { trackEvent } = useAnalytics();
  usePageTracking(); // Automatically track page view

  // Track section engagement
  const trackAboutSectionViewed = (sectionName: string) => {
    trackEvent('about_section_viewed', {
      category: EVENT_CATEGORIES.CONTENT_CONSUMPTION,
      section_name: sectionName,
      page: 'about',
    });
  };

  const trackFeatureHighlighted = (featureName: string, featureType: string) => {
    trackEvent('feature_highlighted', {
      category: EVENT_CATEGORIES.CONTENT_CONSUMPTION,
      feature_name: featureName,
      feature_type: featureType,
      page: 'about',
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
                trackAboutSectionViewed('hero');
                break;
              case 'features-section':
                trackAboutSectionViewed('enterprise_features');
                break;
              case 'capabilities-section':
                trackAboutSectionViewed('platform_capabilities');
                break;
              case 'premium-section':
                trackAboutSectionViewed('premium_features');
                break;
              case 'cta-section':
                trackAboutSectionViewed('call_to_action');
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
      'capabilities-section',
      'premium-section',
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

  return (
    <main className="container mx-auto px-4 py-12">
      {/* Hero Section */}
      <motion.section
        id="hero-section"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8 }}
        className="text-center mb-16"
      >
        <h1 className="text-5xl md:text-6xl font-bold bg-gradient-to-r from-teal-600 to-blue-600 bg-clip-text text-transparent mb-6">
          About JobPortal
        </h1>
        <h2 className="text-3xl md:text-4xl font-bold text-gray-800 mb-6">
          Where Ambition Meets Opportunity
        </h2>
        <p className="text-xl text-gray-600 max-w-4xl mx-auto leading-relaxed mb-8">
          At JobPortal, we believe that finding the right job — or the right talent — shouldn't be complicated.
          Our platform is designed to bridge the gap between job seekers and employers, making hiring faster, smarter, and more transparent. We're here to help professionals discover meaningful careers and help companies connect with the people who will drive their success.
        </p>
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4 max-w-4xl mx-auto">
          <div className="bg-white rounded-xl p-4 shadow-lg border border-gray-100 hover:shadow-xl transition-shadow duration-300">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-gradient-to-r from-teal-500 to-blue-500 rounded-lg flex items-center justify-center">
                <Target className="w-5 h-5 text-white" />
              </div>
              <div>
                <h3 className="font-bold text-gray-800 text-sm">Smart Job Matching</h3>
                <p className="text-xs text-gray-600">AI-Powered</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-xl p-4 shadow-lg border border-gray-100 hover:shadow-xl transition-shadow duration-300">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-gradient-to-r from-teal-500 to-blue-500 rounded-lg flex items-center justify-center">
                <Shield className="w-5 h-5 text-white" />
              </div>
              <div>
                <h3 className="font-bold text-gray-800 text-sm">Verified Employers</h3>
                <p className="text-xs text-gray-600">100% Authentic</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-xl p-4 shadow-lg border border-gray-100 hover:shadow-xl transition-shadow duration-300">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-gradient-to-r from-teal-500 to-blue-500 rounded-lg flex items-center justify-center">
                <Users className="w-5 h-5 text-white" />
              </div>
              <div>
                <h3 className="font-bold text-gray-800 text-sm">Direct HR Connection</h3>
                <p className="text-xs text-gray-600">No Middlemen</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-xl p-4 shadow-lg border border-gray-100 hover:shadow-xl transition-shadow duration-300">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-gradient-to-r from-teal-500 to-blue-500 rounded-lg flex items-center justify-center">
                <Rocket className="w-5 h-5 text-white" />
              </div>
              <div>
                <h3 className="font-bold text-gray-800 text-sm">Career Empowerment</h3>
                <p className="text-xs text-gray-600">All Levels</p>
              </div>
            </div>
          </div>
        </div>
      </motion.section>

      {/* Core Features Grid */}
      <motion.section
        id="features-section"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.8, delay: 0.2 }}
        className="mb-20"
      >
        <div className="grid lg:grid-cols-2 gap-12 items-center mb-16">
          <div>
            <h2 className="text-4xl font-bold text-gray-800 mb-6">🚀 Our Mission</h2>
            <p className="text-xl text-gray-600 leading-relaxed mb-6">
              To illuminate the career journey for every individual by creating a digital space where opportunities are accessible, employers are approachable, and talent truly shines.
            </p>
            <p className="text-lg text-gray-700">
              We're on a mission to simplify recruitment through trust, innovation, and a human-first approach.
            </p>
          </div>
          <div className="bg-gradient-to-br from-teal-500 to-blue-600 rounded-2xl p-10 text-white">
            <h3 className="text-3xl font-bold mb-6">🎯 What We Do</h3>
            <ul className="space-y-4">
              {[
                {
                  icon: Search,
                  title: "Smart Job Discovery",
                  description: "Find roles that match your skills, experience, and aspirations"
                },
                {
                  icon: Users,
                  title: "Direct Connections",
                  description: "Connect directly with hiring teams and decision-makers"
                },
                {
                  icon: Brain,
                  title: "AI-Powered Matching",
                  description: "Intelligent algorithms that understand your career goals"
                },
                {
                  icon: Shield,
                  title: "Verified Opportunities",
                  description: "All companies and jobs are thoroughly vetted and verified"
                }
              ].map((item, index) => (
                <li key={index} className="flex items-start gap-4">
                  <div className="w-10 h-10 bg-white/20 rounded-lg flex items-center justify-center flex-shrink-0">
                    <item.icon className="w-5 h-5 text-white" />
                  </div>
                  <div>
                    <h4 className="font-semibold mb-1">{item.title}</h4>
                    <p className="text-white/80 text-sm">{item.description}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Enterprise Features */}
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[
            {
              icon: Briefcase,
              title: "For Job Seekers",
              description: "Create your profile, showcase your skills, and get discovered by top companies looking for talent like you."
            },
            {
              icon: Building,
              title: "For Employers",
              description: "Post jobs, search resumes, and connect with qualified candidates through our streamlined hiring platform."
            },
            {
              icon: Globe,
              title: "Global Reach",
              description: "Access opportunities worldwide with location-flexible and remote work options across industries."
            },
            {
              icon: Heart,
              title: "Transparency First",
              description: "No hidden fees, no misleading listings. Just clear, honest connections between talent and opportunity."
            },
            {
              icon: Zap,
              title: "Speed & Efficiency",
              description: "Cut through the noise. Our platform is built to make hiring and job searching faster and more effective."
            },
            {
              icon: Lock,
              title: "Privacy & Security",
              description: "Your data is protected. We prioritize security and give you full control over your information."
            }
          ].map((feature, index) => (
            <motion.div
              key={index}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: index * 0.1 }}
              viewport={{ once: true }}
              className="bg-white rounded-xl p-6 shadow-lg border border-gray-100 hover:shadow-xl transition-all duration-300 hover:-translate-y-1"
              onMouseEnter={() => trackFeatureHighlighted(feature.title, 'enterprise_feature')}
            >
              <div className="w-12 h-12 bg-gradient-to-r from-teal-500 to-blue-500 rounded-xl flex items-center justify-center mb-4">
                <feature.icon className="w-6 h-6 text-white" />
              </div>
              <h3 className="text-xl font-bold text-gray-800 mb-3">{feature.title}</h3>
              <p className="text-gray-600">{feature.description}</p>
            </motion.div>
          ))}
        </div>
      </motion.section>

      {/* Platform Capabilities */}
      <motion.section
        id="capabilities-section"
        initial={{ opacity: 0, y: 30 }}
        whileInView={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8 }}
        viewport={{ once: true }}
        className="mb-20"
      >
        <div className="text-center mb-12">
          <h2 className="text-4xl font-bold text-gray-800 mb-4">✨ Platform Capabilities</h2>
          <p className="text-xl text-gray-600 max-w-2xl mx-auto">
            Advanced features designed to give you a competitive edge in today's job market
          </p>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
          {[
            {
              icon: BarChart3,
              title: "Real-Time Analytics",
              description: "Track your profile views, application status, and engagement metrics."
            },
            {
              icon: Smartphone,
              title: "Mobile-First",
              description: "Apply on the go with our fully responsive mobile experience."
            },
            {
              icon: Database,
              title: "Smart Resume Parser",
              description: "AI-powered resume analysis that extracts key skills and experience."
            },
            {
              icon: Mail,
              title: "Instant Notifications",
              description: "Get alerts for new opportunities matching your preferences."
            },
            {
              icon: Star,
              title: "Company Reviews",
              description: "Read authentic reviews from employees and make informed decisions."
            },
            {
              icon: TrendingUp,
              title: "Salary Insights",
              description: "Access market data to understand competitive compensation ranges."
            },
            {
              icon: CheckCircle,
              title: "Application Tracking",
              description: "Monitor your applications and follow up at the right time."
            },
            {
              icon: Clock,
              title: "Interview Scheduler",
              description: "Coordinate interviews seamlessly with integrated scheduling."
            }
          ].map((capability, index) => (
            <motion.div
              key={index}
              initial={{ opacity: 0, scale: 0.9 }}
              whileInView={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.5, delay: index * 0.1 }}
              viewport={{ once: true }}
              className="bg-gradient-to-br from-white to-teal-50 rounded-lg p-6 border border-teal-100 hover:shadow-lg transition-shadow duration-300"
            >
              <capability.icon className="w-8 h-8 text-teal-600 mb-3" />
              <h3 className="text-lg font-bold text-gray-800 mb-2">{capability.title}</h3>
              <p className="text-gray-600 text-sm">{capability.description}</p>
            </motion.div>
          ))}
        </div>
      </motion.section>

      {/* Premium Features */}
      <motion.section
        id="premium-section"
        initial={{ opacity: 0, y: 30 }}
        whileInView={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8 }}
        viewport={{ once: true }}
        className="mb-20"
      >
        <div className="text-center mb-12">
          <div className="inline-block bg-gradient-to-r from-yellow-500 to-orange-500 rounded-full px-6 py-2 mb-4">
            <span className="text-white font-bold text-sm">PREMIUM FEATURES</span>
          </div>
          <h2 className="text-4xl font-bold text-gray-800 mb-4">🌟 Unlock Your Full Potential</h2>
          <p className="text-xl text-gray-600 max-w-2xl mx-auto">
            Upgrade to premium for advanced features and priority access
          </p>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[
            {
              icon: Zap,
              title: "Featured Listings",
              description: "Get your profile or job posting highlighted to increase visibility."
            },
            {
              icon: Users,
              title: "Unlimited Applications",
              description: "Apply to as many jobs as you want without restrictions."
            },
            {
              icon: Brain,
              title: "AI Resume Builder",
              description: "Create ATS-optimized resumes with AI-powered suggestions."
            },
            {
              icon: TrendingUp,
              title: "Advanced Analytics",
              description: "Detailed performance metrics, engagement tracking, and ROI analysis."
            },
            {
              icon: Settings,
              title: "Priority Support",
              description: "Dedicated support team with faster response times and personalized assistance."
            },
            {
              icon: Award,
              title: "Enhanced Profiles",
              description: "Premium profile features with additional customization and visibility options."
            }
          ].map((feature, index) => (
            <motion.div
              key={index}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: index * 0.1 }}
              viewport={{ once: true }}
              className="bg-gradient-to-br from-yellow-50 to-orange-50 rounded-lg p-6 border border-yellow-200"
            >
              <feature.icon className="w-10 h-10 text-yellow-600 mb-4" />
              <h3 className="text-lg font-bold text-gray-800 mb-3">{feature.title}</h3>
              <p className="text-gray-600 text-sm">{feature.description}</p>
            </motion.div>
          ))}
        </div>
      </motion.section>

      {/* Call to Action */}
      <motion.section
        id="cta-section"
        initial={{ opacity: 0, y: 30 }}
        whileInView={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8 }}
        viewport={{ once: true }}
        className="text-center bg-gradient-to-r from-teal-600 to-blue-600 rounded-2xl text-white p-12 mb-20"
      >
        <h2 className="text-4xl font-bold mb-6">🤝 Join Us</h2>
        <p className="text-xl mb-8 max-w-3xl mx-auto">
          Whether you're looking to start your career, take your next big step, or hire the perfect talent — JobPortal is here to make it happen.
          Explore thousands of verified opportunities, connect directly with companies, and take control of your future.
        </p>
        <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-8 max-w-2xl mx-auto">
          <p className="text-2xl font-bold text-center">
            👉 Together, let's illuminate what's possible.
          </p>
        </div>
      </motion.section>

      {/* Company Information */}
      <motion.section
        initial={{ opacity: 0, y: 30 }}
        whileInView={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8 }}
        viewport={{ once: true }}
        className="bg-gradient-to-br from-gray-50 to-teal-50 rounded-3xl p-8 border border-gray-200"
      >
        <div className="text-center mb-8">
          <div className="flex items-center justify-center gap-3 mb-4">
            <Building className="w-8 h-8 text-teal-600" />
            <h2 className="text-3xl font-bold text-gray-800">Our Company</h2>
          </div>
          <p className="text-gray-600 max-w-2xl mx-auto">
            Leading the future of recruitment technology with innovative solutions and exceptional service.
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-6">
          <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-12 h-12 bg-teal-100 rounded-xl flex items-center justify-center">
                <Building className="w-6 h-6 text-teal-600" />
              </div>
              <h3 className="text-lg font-semibold text-gray-800">Company Details</h3>
            </div>
            <div className="space-y-2 text-sm text-gray-600">
              <p className="font-medium text-gray-800">{COMPANY_NAME}</p>
              {COMPANY_ADDRESS_LINES.map((line) => (
                <p key={line}>{line}</p>
              ))}
            </div>
          </div>

          <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-12 h-12 bg-blue-100 rounded-xl flex items-center justify-center">
                <Mail className="w-6 h-6 text-blue-600" />
              </div>
              <h3 className="text-lg font-semibold text-gray-800">Get In Touch</h3>
            </div>
            <div className="space-y-3 text-sm">
              <div className="flex items-center gap-2">
                <Phone className="w-4 h-4 text-teal-500" />
                <span className="text-gray-600">{COMPANY_PHONE_DISPLAY}</span>
              </div>
              <div className="flex items-center gap-2">
                <Mail className="w-4 h-4 text-blue-500" />
                <span className="text-gray-600">{COMPANY_EMAIL}</span>
              </div>
              <div className="flex items-center gap-2">
                <Globe className="w-4 h-4 text-green-500" />
                <span className="text-gray-600">www.example.com</span>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-12 h-12 bg-green-100 rounded-xl flex items-center justify-center">
                <Award className="w-6 h-6 text-green-600" />
              </div>
              <h3 className="text-lg font-semibold text-gray-800">Our Mission</h3>
            </div>
            <p className="text-sm text-gray-600">
              Connecting talent with opportunity through cutting-edge technology and personalized experiences.
            </p>
          </div>
        </div>
      </motion.section>
    </main>
  );
}
