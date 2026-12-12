'use client';

import React from 'react';
import { Settings, Bell, Info, Mail, BarChart3, TrendingUp, Zap, Target } from 'lucide-react';

export default function FeaturesSection() {
  const features = [
    {
      icon: <Settings className="w-6 h-6" />,
      title: "One-Click Applications",
      badge: "Instant Apply",
      color: "teal",
      description: "Apply to multiple jobs instantly with our smart application system. Save time and never miss an opportunity."
    },
    {
      icon: <Bell className="w-6 h-6" />,
      title: "Smart Job Alerts",
      badge: "Smart",
      color: "coral",
      description: "Get personalized job notifications based on your profile, preferences, and career goals. Never miss the perfect match."
    },
    {
      icon: <Info className="w-6 h-6" />,
      title: "Application Status Updates",
      badge: "Real-time",
      color: "teal",
      description: "Track your application progress with detailed status updates and employer feedback in real-time."
    },
    {
      icon: <Mail className="w-6 h-6" />,
      title: "Email Notification System",
      badge: "Automated",
      color: "coral",
      description: "Stay informed with automated email notifications for new opportunities, application updates, and interview invitations."
    },
    {
      icon: <BarChart3 className="w-6 h-6" />,
      title: "Advanced Job Filters",
      badge: "Precise",
      color: "teal",
      description: "Find exactly what you're looking for with our advanced filtering system by location, salary, industry, and more."
    },
    {
      icon: <TrendingUp className="w-6 h-6" />,
      title: "Market Insights",
      badge: "Data-driven",
      color: "coral",
      description: "Make informed career decisions with comprehensive market data, salary insights, and industry trends."
    }
  ];

  return (
    <section className="py-16 lg:py-24 bg-gradient-to-br from-joblumin-dark-navy via-joblumin-primary-teal to-joblumin-deep-blue relative overflow-hidden">
      {/* Background Overlay */}
      <div className="absolute inset-0 bg-joblumin-dark-navy/70 z-10"></div>

      {/* Animated Background Particles */}
      <div className="absolute inset-0 overflow-hidden z-20">
        {[...Array(4)].map((_, i) => (
          <div
            key={i}
            className="absolute w-1 h-1 bg-joblumin-accent-yellow rounded-full opacity-60 animate-particleFloat"
            style={{
              left: `${10 + i * 20}%`,
              animationDelay: `${i}s`
            }}
          />
        ))}
      </div>

      <div className="max-w-6xl mx-auto px-5 relative z-30">
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto mb-16">
          <h2 className="text-3xl lg:text-4xl font-bold text-white mb-6">
            Our Core Features & Solutions
          </h2>
          <p className="text-lg text-white/85 leading-relaxed">
            Real features, real results. See how we're transforming careers with professional job matching and career development tools.
          </p>
        </div>

        {/* Features Grid */}
        <div className="space-y-8 mb-16">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {features.slice(0, 3).map((feature, index) => (
              <div
                key={index}
                className={`group bg-white/95 backdrop-blur-xl rounded-2xl p-8 shadow-2xl border border-white/20 hover:shadow-2xl transition-all duration-500 hover:-translate-y-2 ${feature.color === 'coral'
                    ? 'hover:border-joblumin-bright-coral/50'
                    : 'hover:border-joblumin-primary-teal/50'
                  }`}
              >
                {/* Feature Header */}
                <div className="mb-6">
                  {/* Feature Icon */}
                  <div className={`w-16 h-16 rounded-2xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform duration-300 ${feature.color === 'coral'
                      ? 'bg-gradient-to-br from-joblumin-bright-coral to-joblumin-warm-coral text-white'
                      : 'bg-gradient-to-br from-joblumin-primary-teal to-joblumin-seafoam-green text-white'
                    }`}>
                    {feature.icon}
                  </div>

                  {/* Feature Title */}
                  <h3 className="text-xl font-bold text-joblumin-text-primary mb-2 group-hover:text-joblumin-primary-teal transition-colors duration-300">
                    {feature.title}
                  </h3>

                  {/* Feature Badge */}
                  <span className={`inline-block px-3 py-1 rounded-full text-xs font-medium ${feature.color === 'coral'
                      ? 'bg-joblumin-bright-coral text-white'
                      : 'bg-joblumin-primary-teal text-white'
                    }`}>
                    {feature.badge}
                  </span>
                </div>

                {/* Feature Description */}
                <p className="text-joblumin-text-muted leading-relaxed">
                  {feature.description}
                </p>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {features.slice(3, 6).map((feature, index) => (
              <div
                key={index + 3}
                className={`group bg-white/95 backdrop-blur-xl rounded-2xl p-8 shadow-2xl border border-white/20 hover:shadow-2xl transition-all duration-500 hover:-translate-y-2 ${feature.color === 'coral'
                    ? 'hover:border-joblumin-bright-coral/50'
                    : 'hover:border-joblumin-primary-teal/50'
                  }`}
              >
                {/* Feature Header */}
                <div className="mb-6">
                  {/* Feature Icon */}
                  <div className={`w-16 h-16 rounded-2xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform duration-300 ${feature.color === 'coral'
                      ? 'bg-gradient-to-br from-joblumin-bright-coral to-joblumin-warm-coral text-white'
                      : 'bg-gradient-to-br from-joblumin-primary-teal to-joblumin-seafoam-green text-white'
                    }`}>
                    {feature.icon}
                  </div>

                  {/* Feature Title */}
                  <h3 className="text-xl font-bold text-joblumin-text-primary mb-2 group-hover:text-joblumin-primary-teal transition-colors duration-300">
                    {feature.title}
                  </h3>

                  {/* Feature Badge */}
                  <span className={`inline-block px-3 py-1 rounded-full text-xs font-medium ${feature.color === 'coral'
                      ? 'bg-joblumin-bright-coral text-white'
                      : 'bg-joblumin-primary-teal text-white'
                    }`}>
                    {feature.badge}
                  </span>
                </div>

                {/* Feature Description */}
                <p className="text-joblumin-text-muted leading-relaxed">
                  {feature.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}