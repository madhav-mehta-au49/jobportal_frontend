'use client';

import React from 'react';
import { Settings, Bell, Info, Mail, BarChart3, TrendingUp, Zap, Target, Wallet, Star, Users, MessageCircle, Download, Crown, Eye, Briefcase, Award } from 'lucide-react';

export default function FeaturesSection() {
    const features = [
        {
            icon: <Settings className="w-6 h-6" />,
            title: "Complete Dashboard",
            badge: "All-in-One",
            color: "teal",
            description: "Manage everything from one powerful dashboard - post jobs, review applications, track analytics, and handle communications seamlessly."
        },
        {
            icon: <Briefcase className="w-6 h-6" />,
            title: "Job Management System",
            badge: "Smart Posting",
            color: "coral",
            description: "Create, edit, and manage all your job postings with advanced controls. Track performance and optimize for better candidate reach."
        },
        {
            icon: <Users className="w-6 h-6" />,
            title: "Application Manager",
            badge: "Streamlined",
            color: "teal",
            description: "Review applications efficiently with our smart filtering system. Shortlist, reject, or schedule interviews with one click."
        },
        {
            icon: <BarChart3 className="w-6 h-6" />,
            title: "Advanced Analytics",
            badge: "Data-Driven",
            color: "coral",
            description: "Get detailed insights into your hiring performance with comprehensive analytics, application trends, and candidate engagement metrics."
        },
        {
            icon: <MessageCircle className="w-6 h-6" />,
            title: "Built-in Messaging",
            badge: "Direct Connect",
            color: "teal",
            description: "Communicate directly with candidates through our integrated messaging system. Build relationships and streamline interview coordination."
        },
        {
            icon: <Users className="w-6 h-6" />,
            title: "Professional Connections",
            badge: "Network Growth",
            color: "coral",
            description: "Build your professional network by connecting with candidates, industry professionals, and expand your talent pipeline."
        },
        {
            icon: <Star className="w-6 h-6" />,
            title: "Featured Job Promotions",
            badge: "Premium Visibility",
            color: "teal",
            description: "Boost your job visibility with featured listings. Get your positions seen by top candidates and fill roles faster."
        },
        {
            icon: <Wallet className="w-6 h-6" />,
            title: "Wallet & Points System",
            badge: "Flexible Pricing",
            color: "coral",
            description: "Buy wallet points and download unlimited candidate resumes. Pay only for what you use after your daily free downloads."
        },
        {
            icon: <Download className="w-6 h-6" />,
            title: "Resume Downloads",
            badge: "5 Daily Free",
            color: "teal",
            description: "Download up to 5 resumes daily for free. Need more? Use wallet points for unlimited access to qualified candidate profiles."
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
                        Everything You Need to Hire Better
                    </h2>
                    <p className="text-lg text-white/85 leading-relaxed">
                        From job posting to candidate connections - get access to a complete hiring platform with advanced tools, analytics, and unlimited potential.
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

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        {features.slice(6, 9).map((feature, index) => (
                            <div
                                key={index + 6}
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