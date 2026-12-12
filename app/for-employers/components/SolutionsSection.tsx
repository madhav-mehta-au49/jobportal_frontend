'use client';

import React from 'react';
import { Bot, Target, Zap, Users, TrendingUp, Shield } from 'lucide-react';

export default function SolutionsSection() {
    const scrollToSignupForm = () => {
        const heroSection = document.querySelector('#hero') ||
            document.querySelector('.hero-section') ||
            document.querySelector('[data-section="hero"]') ||
            document.querySelector('.signup-form') ||
            document.querySelector('#signup-form') ||
            document.querySelector('form') ||
            document.body;

        if (heroSection) {
            heroSection.scrollIntoView({
                behavior: 'smooth',
                block: 'start'
            });
        } else {
            window.scrollTo({ top: 0, behavior: 'smooth' });
        }
    };

    const scrollToVideoSection = () => {
        const videoSection = document.querySelector('#video') ||
            document.querySelector('#demo-video') ||
            document.querySelector('.video-section') ||
            document.querySelector('.demo-section') ||
            document.querySelector('[data-section="video"]') ||
            document.querySelector('[data-section="demo"]') ||
            document.querySelector('video')?.parentElement ||
            Array.from(document.querySelectorAll('h1, h2, h3, h4, h5, h6'))
                .find(el => el.textContent?.toLowerCase().includes('video') ||
                    el.textContent?.toLowerCase().includes('demo') ||
                    el.textContent?.toLowerCase().includes('watch'))?.parentElement;

        if (videoSection) {
            videoSection.scrollIntoView({
                behavior: 'smooth',
                block: 'start'
            });
        }
    };

    const solutions = [
        {
            icon: <Bot className="w-8 h-8" />,
            title: 'Smart Candidate Matching',
            description: 'Our intelligent matching algorithm connects you with candidates who truly fit your requirements, saving hours of manual screening.',
            benefits: ['Skill-based matching', 'Experience verification', 'Cultural fit analysis'],
            color: 'from-joblumin-primary-teal to-joblumin-deep-blue'
        },
        {
            icon: <Target className="w-8 h-8" />,
            title: 'Quality Over Quantity',
            description: 'Focus on high-quality candidates instead of managing hundreds of irrelevant applications. Every profile is pre-screened and verified.',
            benefits: ['Pre-screened candidates', 'Quality assurance', 'Reduced time-to-hire'],
            color: 'from-green-500 to-emerald-600'
        },
        {
            icon: <TrendingUp className="w-8 h-8" />,
            title: 'Data-Driven Hiring Insights',
            description: 'Make informed hiring decisions with market data, salary benchmarks, and industry trends tailored to your specific needs.',
            benefits: ['Market salary data', 'Hiring trend analysis', 'Performance benchmarks'],
            color: 'from-joblumin-accent-yellow to-yellow-500'
        },
        {
            icon: <Shield className="w-8 h-8" />,
            title: 'Transparent & Secure Process',
            description: 'Complete transparency in pricing and hiring process. All communications are secure and candidate privacy is fully protected.',
            benefits: ['Transparent pricing', 'Secure communications', 'Privacy protection'],
            color: 'from-indigo-500 to-purple-600'
        }
    ];

    return (
        <section className="py-16 lg:py-24 bg-gradient-to-br from-joblumin-bg-light to-white">
            <div className="max-w-[1200px] mx-auto px-5">
                {/* Section Header */}
                <div className="text-center max-w-3xl mx-auto mb-16">
                    <h2 className="text-3xl lg:text-4xl font-bold text-joblumin-text-primary mb-6">
                        Plus Many More Features
                    </h2>
                    <p className="text-lg text-joblumin-text-muted leading-relaxed">
                        From dashboard analytics to professional networking - discover all the powerful tools that make Joblumin the complete hiring solution for modern employers.
                    </p>
                </div>

                {/* Solutions Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                    {solutions.map((solution, index) => (
                        <div
                            key={index}
                            className="bg-white rounded-2xl p-8 shadow-lg hover:shadow-2xl border border-gray-100 hover:border-joblumin-primary-teal/30 transition-all duration-500 group hover:-translate-y-2"
                        >
                            {/* Solution Icon */}
                            <div className={`w-16 h-16 bg-gradient-to-r ${solution.color} rounded-xl flex items-center justify-center text-white mb-6 group-hover:scale-110 transition-transform duration-300`}>
                                {solution.icon}
                            </div>

                            {/* Solution Title */}
                            <h3 className="text-xl font-bold text-joblumin-text-primary mb-4 group-hover:text-joblumin-primary-teal transition-colors duration-300">
                                {solution.title}
                            </h3>

                            {/* Solution Description */}
                            <p className="text-joblumin-text-muted leading-relaxed mb-6">
                                {solution.description}
                            </p>

                            {/* Solution Benefits */}
                            <ul className="space-y-2">
                                {solution.benefits.map((benefit, benefitIndex) => (
                                    <li key={benefitIndex} className="flex items-center text-sm">
                                        <div className="w-2 h-2 bg-joblumin-primary-teal rounded-full mr-3 flex-shrink-0"></div>
                                        <span className="text-joblumin-text-secondary font-medium">{benefit}</span>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    ))}
                </div>

                {/* Bottom CTA */}
                <div className="text-center mt-16">
                    <div className="bg-gradient-to-r from-joblumin-primary-teal to-joblumin-deep-blue rounded-2xl p-8 lg:p-12 text-white max-w-4xl mx-auto">
                        <h3 className="text-2xl lg:text-3xl font-bold mb-4">
                            Ready to Transform Your Hiring Process?
                        </h3>
                        <p className="text-lg mb-8 text-white/90">
                            Join hundreds of companies who've already discovered a better way to find and hire top talent.
                        </p>
                        <div className="flex flex-col sm:flex-row gap-4 justify-center">
                            <button
                                onClick={scrollToSignupForm}
                                className="bg-white text-joblumin-primary-teal px-8 py-4 rounded-lg font-semibold hover:bg-gray-100 hover:transform hover:-translate-y-1 transition-all duration-300 shadow-lg"
                            >
                                Start Hiring Today
                            </button>
                            <button
                                onClick={scrollToVideoSection}
                                className="border-2 border-white text-white px-8 py-4 rounded-lg font-semibold hover:bg-white hover:text-joblumin-primary-teal hover:transform hover:-translate-y-1 transition-all duration-300"
                            >
                                Watch Demo Video
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </section>
    );
}