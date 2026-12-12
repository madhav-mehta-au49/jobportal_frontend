'use client';

import React, { useState, useEffect } from 'react';
import { logger } from '@/app/lib/logger';
import { Star, Quote, ArrowRight, Users, TrendingUp, Clock } from 'lucide-react';
import Link from 'next/link';

interface Testimonial {
    id: number;
    title: string;
    candidate_name: string;
    company: string;
    position: string;
    success_story: string;
    image_url: string | null;
    created_at: string;
}

export default function TestimonialsSection() {
    const [testimonials, setTestimonials] = useState<Testimonial[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchTestimonials = async () => {
            try {
                const response = await fetch('/api/success-stories?limit=3');
                if (response.ok) {
                    const data = await response.json();
                    setTestimonials(data.data || []);
                }
            } catch (error) {
                logger.error('Error fetching testimonials:', error);
            } finally {
                setLoading(false);
            }
        };

        fetchTestimonials();
    }, []);

    const stats = [
        {
            icon: <Users className="w-6 h-6" />,
            number: '500+',
            label: 'Companies Trust Us',
            color: 'text-joblumin-bright-coral'
        },
        {
            icon: <Clock className="w-6 h-6" />,
            number: '60%',
            label: 'Faster Hiring',
            color: 'text-joblumin-seafoam-green'
        },
        {
            icon: <TrendingUp className="w-6 h-6" />,
            number: '95%',
            label: 'Success Rate',
            color: 'text-joblumin-accent-yellow'
        }
    ];

    if (loading) {
        return (
            <section className="py-16 lg:py-24 bg-joblumin-neutral-light">
                <div className="max-w-[1200px] mx-auto px-5">
                    <div className="text-center">
                        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-joblumin-bright-coral mx-auto"></div>
                        <p className="mt-4 text-joblumin-text-muted">Loading success stories...</p>
                    </div>
                </div>
            </section>
        );
    }

    return (
        <section className="py-16 lg:py-24 bg-joblumin-neutral-light">
            <div className="max-w-[1200px] mx-auto px-5">
                {/* Section Header */}
                <div className="text-center max-w-4xl mx-auto mb-16">
                    <div className="inline-flex items-center gap-2 bg-joblumin-bright-coral/10 text-joblumin-bright-coral px-4 py-2 rounded-full text-sm font-semibold mb-6">
                        <Star className="w-4 h-4" />
                        Success Stories
                    </div>

                    <h2 className="text-3xl md:text-4xl lg:text-5xl font-bold text-joblumin-text-primary mb-6">
                        Join <span className="text-joblumin-bright-coral">500+ Employers</span> Who Trust Joblumin
                    </h2>

                    <p className="text-lg text-joblumin-text-muted leading-relaxed">
                        Discover how forward-thinking employers are revolutionizing their hiring process
                        and achieving remarkable results with our platform.
                    </p>
                </div>

                {/* Stats */}
                <div className="grid grid-cols-3 gap-6 mb-16">
                    {stats.map((stat, index) => (
                        <div key={index} className="text-center">
                            <div className={`inline-flex p-3 rounded-full bg-white shadow-lg mb-4 ${stat.color}`}>
                                {stat.icon}
                            </div>
                            <div className={`text-3xl font-bold mb-2 ${stat.color}`}>
                                {stat.number}
                            </div>
                            <div className="text-sm font-medium text-joblumin-text-muted">
                                {stat.label}
                            </div>
                        </div>
                    ))}
                </div>

                {/* Testimonials Grid */}
                {testimonials.length > 0 ? (
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-12">
                        {testimonials.slice(0, 3).map((testimonial, index) => (
                            <div
                                key={testimonial.id}
                                className="bg-white rounded-2xl p-8 shadow-lg hover:shadow-2xl border border-gray-100 hover:border-joblumin-bright-coral/30 transition-all duration-500 group relative"
                            >
                                {/* Quote Icon */}
                                <div className="absolute -top-4 left-8">
                                    <div className="w-8 h-8 bg-joblumin-bright-coral rounded-full flex items-center justify-center">
                                        <Quote className="w-4 h-4 text-white" />
                                    </div>
                                </div>

                                {/* Content */}
                                <div className="pt-4">
                                    {/* Success Title */}
                                    <h3 className="text-lg font-bold text-joblumin-text-primary mb-4 group-hover:text-joblumin-bright-coral transition-colors">
                                        {testimonial.title}
                                    </h3>

                                    {/* Success Story */}
                                    <p className="text-joblumin-text-muted leading-relaxed mb-6 line-clamp-4">
                                        "{testimonial.success_story}"
                                    </p>

                                    {/* Rating */}
                                    <div className="flex items-center gap-1 mb-4">
                                        {[1, 2, 3, 4, 5].map((star) => (
                                            <Star key={star} className="w-4 h-4 fill-joblumin-accent-yellow text-joblumin-accent-yellow" />
                                        ))}
                                        <span className="text-sm text-joblumin-text-muted ml-2">5.0</span>
                                    </div>

                                    {/* Author */}
                                    <div className="flex items-center gap-4">
                                        <div className="w-12 h-12 bg-gradient-to-br from-joblumin-bright-coral to-joblumin-seafoam-green rounded-full flex items-center justify-center text-white font-bold text-lg">
                                            {testimonial.candidate_name.charAt(0)}
                                        </div>
                                        <div>
                                            <div className="font-semibold text-joblumin-text-primary">
                                                {testimonial.candidate_name}
                                            </div>
                                            <div className="text-sm text-joblumin-text-muted">
                                                {testimonial.position} at {testimonial.company}
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                ) : (
                    <div className="text-center py-12 mb-12">
                        <p className="text-joblumin-text-muted text-lg">No success stories available at the moment.</p>
                        <p className="text-sm text-joblumin-text-muted mt-2">Check back soon for inspiring hiring success stories!</p>
                    </div>
                )}

                {/* Bottom CTA */}
                <div className="text-center">
                    <Link
                        href="https://www.joblumin.com/testimonials"
                        target="_blank"
                        className="inline-flex items-center gap-2 bg-joblumin-bright-coral hover:bg-joblumin-bright-coral/90 text-white px-8 py-4 rounded-xl font-semibold transition-all shadow-lg hover:shadow-xl group"
                    >
                        View All Success Stories
                        <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                    </Link>
                </div>

                {/* Trust Indicators */}
                <div className="mt-16 bg-white rounded-3xl p-8 lg:p-12 shadow-lg border border-gray-100">
                    <div className="text-center mb-8">
                        <h3 className="text-2xl font-bold text-joblumin-text-primary mb-4">
                            Trusted by Industry Leaders
                        </h3>
                        <p className="text-joblumin-text-muted">
                            Companies of all sizes rely on Joblumin for their hiring needs
                        </p>
                    </div>

                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-8 items-center text-center">
                        {['Startups', 'SMEs', 'Enterprises', 'Agencies'].map((type, index) => (
                            <div key={index} className="p-4">
                                <div className="w-16 h-16 bg-gradient-to-br from-joblumin-bright-coral/20 to-joblumin-seafoam-green/20 rounded-xl flex items-center justify-center mx-auto mb-3">
                                    <Users className="w-8 h-8 text-joblumin-bright-coral" />
                                </div>
                                <div className="font-semibold text-joblumin-text-primary">
                                    {type}
                                </div>
                                <div className="text-sm text-joblumin-text-muted">
                                    {index === 0 ? '100+' : index === 1 ? '250+' : index === 2 ? '125+' : '25+'} Companies
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </section>
    );
}