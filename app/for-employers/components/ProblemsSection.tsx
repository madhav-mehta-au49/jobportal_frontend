'use client';

import React from 'react';
import { AlertCircle, Clock, Search, Target } from 'lucide-react';

export default function ProblemsSection() {
    const scrollToSolutions = () => {
        const solutionsSection = document.querySelector('#solutions') ||
            document.querySelector('.solutions-section') ||
            document.querySelector('[data-section="solutions"]') ||
            Array.from(document.querySelectorAll('h1, h2, h3, h4, h5, h6'))
                .find(el => el.textContent?.toLowerCase().includes('joblumin advantage') ||
                    el.textContent?.toLowerCase().includes('solutions'))?.parentElement;

        if (solutionsSection) {
            solutionsSection.scrollIntoView({
                behavior: 'smooth',
                block: 'start'
            });
        }
    };

    const problems = [
        {
            icon: <Search className="w-8 h-8" />,
            title: 'Overwhelming Resume Volume',
            description: 'Sifting through hundreds of unqualified resumes that don\'t match your job requirements, wasting valuable time.',
            stat: '75%',
            statLabel: 'of resumes are unqualified matches'
        },
        {
            icon: <Clock className="w-8 h-8" />,
            title: 'Lengthy Hiring Process',
            description: 'Traditional recruiting takes 3-6 months from posting to hiring, losing great candidates to faster competitors.',
            stat: '4.2 months',
            statLabel: 'average time to make a hire'
        },
        {
            icon: <AlertCircle className="w-8 h-8" />,
            title: 'High Cost Per Hire',
            description: 'Expensive recruitment fees, job board costs, and internal time investments with uncertain results.',
            stat: '$15,000+',
            statLabel: 'average cost per successful hire'
        },
        {
            icon: <Target className="w-8 h-8" />,
            title: 'Quality Candidate Shortage',
            description: 'Difficulty finding candidates with the right skills, experience, and cultural fit for your organization.',
            stat: '68%',
            statLabel: 'of employers struggle to find quality talent'
        }
    ];

    return (
        <section className="py-16 lg:py-24 bg-white">
            <div className="max-w-[1200px] mx-auto px-5">
                {/* Section Header */}
                <div className="text-center max-w-3xl mx-auto mb-16">
                    <h2 className="text-3xl lg:text-4xl font-bold text-joblumin-text-primary mb-6">
                        Tired of the Traditional Hiring Struggle?
                    </h2>
                    <p className="text-lg text-joblumin-text-muted leading-relaxed">
                        You're not alone. Millions of employers face the same frustrating challenges in today's hiring market.
                        Here are the most common problems that waste your time and money.
                    </p>
                </div>

                {/* Problems Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8 lg:gap-12">
                    {problems.map((problem, index) => (
                        <div
                            key={index}
                            className="bg-gradient-to-br from-red-50 to-orange-50 rounded-2xl p-8 border border-red-100 hover:shadow-xl hover:border-red-200 transition-all duration-300 group"
                        >
                            {/* Problem Icon */}
                            <div className="flex items-start gap-4 mb-6">
                                <div className="flex-shrink-0 w-16 h-16 bg-red-100 rounded-xl flex items-center justify-center text-red-600 group-hover:bg-red-200 transition-colors duration-300">
                                    {problem.icon}
                                </div>
                                <div>
                                    <h3 className="text-xl font-bold text-joblumin-text-primary mb-2 group-hover:text-red-700 transition-colors duration-300">
                                        {problem.title}
                                    </h3>
                                </div>
                            </div>

                            {/* Problem Description */}
                            <p className="text-joblumin-text-muted leading-relaxed mb-6">
                                {problem.description}
                            </p>

                            {/* Problem Statistic */}
                            <div className="bg-white/80 backdrop-blur-sm rounded-lg p-4 border border-red-100">
                                <div className="flex items-center gap-3">
                                    <div className="text-2xl font-bold text-red-600">
                                        {problem.stat}
                                    </div>
                                    <div className="text-sm text-joblumin-text-muted">
                                        {problem.statLabel}
                                    </div>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>

                {/* Call to Action */}
                <div className="text-center mt-16">
                    <div className="bg-gradient-to-br from-joblumin-soft-teal-bg to-joblumin-bg-light rounded-2xl p-8 border border-joblumin-primary-teal/20 max-w-4xl mx-auto">
                        <h3 className="text-2xl font-bold text-joblumin-text-primary mb-4">
                            Ready to Break Free from These Problems?
                        </h3>
                        <p className="text-lg text-joblumin-text-muted mb-6">
                            Joblumin's advanced platform eliminates these frustrations and connects you with quality candidates that truly match your needs.
                        </p>
                        <button
                            onClick={scrollToSolutions}
                            className="bg-gradient-to-r from-joblumin-bright-coral to-joblumin-accent-yellow text-white px-8 py-4 rounded-lg font-semibold hover:transform hover:-translate-y-1 hover:shadow-2xl transition-all duration-300"
                        >
                            See How Joblumin Solves This
                        </button>
                    </div>
                </div>
            </div>
        </section>
    );
}