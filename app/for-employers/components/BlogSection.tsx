'use client';

import React, { useState, useEffect } from 'react';
import { logger } from '@/app/lib/logger';
import { ArrowRight, Calendar, User, Tag, BookOpen, TrendingUp } from 'lucide-react';
import Link from 'next/link';

interface Blog {
    id: number;
    title: string;
    slug: string;
    content: string;
    excerpt?: string;
    author?: {
        name: string;
        id: number;
    };
    tags?: Array<{
        id: number;
        name: string;
    }>;
    category?: {
        id: number;
        name: string;
    };
    published_at: string;
    featured_image?: string;
}

export default function BlogSection() {
    const [blogs, setBlogs] = useState<Blog[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchBlogs = async () => {
            try {
                const response = await fetch('/api/blog?per_page=3');
                if (response.ok) {
                    const data = await response.json();
                    setBlogs(data.data || []);
                }
            } catch (error) {
                logger.error('Error fetching blogs:', error);
            } finally {
                setLoading(false);
            }
        };

        fetchBlogs();
    }, []);

    // Fallback blogs for employers if API fails
    const fallbackBlogs = [
        {
            id: 1,
            title: 'How Smart Matching is Revolutionizing Recruitment in 2024',
            slug: 'smart-matching-revolutionizing-recruitment-2024',
            content: 'Smart matching technology is transforming how employers find, screen, and hire talent...',
            excerpt: 'Discover how smart matching tools are helping employers reduce hiring time by 60% and improve candidate quality significantly.',
            author: { name: 'HR Insights Team', id: 1 },
            tags: [
                { id: 1, name: 'Smart Matching' },
                { id: 2, name: 'Recruitment' },
                { id: 3, name: 'Technology' }
            ],
            category: { id: 1, name: 'HR Technology' },
            published_at: '2024-01-15T10:00:00Z',
            featured_image: null
        },
        {
            id: 2,
            title: 'Building a Strong Employer Brand to Attract Top Talent',
            slug: 'building-strong-employer-brand',
            content: 'In today\'s competitive job market, having a strong employer brand is crucial...',
            excerpt: 'Learn proven strategies to build an attractive employer brand that draws quality candidates and reduces recruitment costs.',
            author: { name: 'Talent Acquisition Experts', id: 2 },
            tags: [
                { id: 4, name: 'Employer Branding' },
                { id: 5, name: 'Talent Acquisition' },
                { id: 6, name: 'HR Strategy' }
            ],
            category: { id: 2, name: 'Employer Branding' },
            published_at: '2024-01-10T14:30:00Z',
            featured_image: null
        },
        {
            id: 3,
            title: 'The Complete Guide to Remote Hiring Best Practices',
            slug: 'remote-hiring-best-practices-guide',
            content: 'Remote hiring has become the new norm, but many employers struggle...',
            excerpt: 'Master remote hiring with our comprehensive guide covering virtual interviews, onboarding, and building distributed teams.',
            author: { name: 'Remote Work Specialists', id: 3 },
            tags: [
                { id: 7, name: 'Remote Hiring' },
                { id: 8, name: 'Virtual Interviews' },
                { id: 9, name: 'Digital HR' }
            ],
            category: { id: 3, name: 'Remote Work' },
            published_at: '2024-01-05T09:15:00Z',
            featured_image: null
        }
    ];

    const displayBlogs = blogs.length > 0 ? blogs : fallbackBlogs;

    const formatDate = (dateString: string) => {
        const date = new Date(dateString);
        return date.toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'long',
            day: 'numeric'
        });
    };

    const truncateContent = (content: string, maxLength: number = 120) => {
        if (content.length <= maxLength) return content;
        return content.substring(0, maxLength).trim() + '...';
    };

    if (loading) {
        return (
            <section className="py-16 lg:py-24 bg-white">
                <div className="max-w-[1200px] mx-auto px-5">
                    <div className="text-center">
                        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-joblumin-bright-coral mx-auto"></div>
                        <p className="mt-4 text-joblumin-text-muted">Loading latest insights...</p>
                    </div>
                </div>
            </section>
        );
    }

    return (
        <section className="py-16 lg:py-24 bg-white">
            <div className="max-w-[1200px] mx-auto px-5">
                {/* Section Header */}
                <div className="text-center max-w-4xl mx-auto mb-16">
                    <div className="inline-flex items-center gap-2 bg-joblumin-seafoam-green/10 text-joblumin-seafoam-green px-4 py-2 rounded-full text-sm font-semibold mb-6">
                        <BookOpen className="w-4 h-4" />
                        HR Insights & Resources
                    </div>

                    <h2 className="text-3xl md:text-4xl lg:text-5xl font-bold text-joblumin-text-primary mb-6">
                        Stay Ahead with <span className="text-joblumin-seafoam-green">Hiring Intelligence</span>
                    </h2>

                    <p className="text-lg text-joblumin-text-muted leading-relaxed">
                        Get the latest insights, best practices, and expert advice to optimize your recruitment
                        strategy and build high-performing teams in today's competitive market.
                    </p>
                </div>

                {/* Featured Stats */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-16">
                    <div className="text-center p-6 bg-joblumin-neutral-light rounded-2xl border border-gray-100">
                        <div className="w-12 h-12 bg-joblumin-bright-coral/10 rounded-full flex items-center justify-center mx-auto mb-4">
                            <TrendingUp className="w-6 h-6 text-joblumin-bright-coral" />
                        </div>
                        <div className="text-2xl font-bold text-joblumin-text-primary mb-2">500+</div>
                        <div className="text-sm font-medium text-joblumin-text-muted">HR Articles & Guides</div>
                    </div>

                    <div className="text-center p-6 bg-joblumin-neutral-light rounded-2xl border border-gray-100">
                        <div className="w-12 h-12 bg-joblumin-seafoam-green/10 rounded-full flex items-center justify-center mx-auto mb-4">
                            <User className="w-6 h-6 text-joblumin-seafoam-green" />
                        </div>
                        <div className="text-2xl font-bold text-joblumin-text-primary mb-2">50K+</div>
                        <div className="text-sm font-medium text-joblumin-text-muted">HR Professionals Reading</div>
                    </div>

                    <div className="text-center p-6 bg-joblumin-neutral-light rounded-2xl border border-gray-100">
                        <div className="w-12 h-12 bg-joblumin-accent-yellow/10 rounded-full flex items-center justify-center mx-auto mb-4">
                            <BookOpen className="w-6 h-6 text-joblumin-accent-yellow" />
                        </div>
                        <div className="text-2xl font-bold text-joblumin-text-primary mb-2">Weekly</div>
                        <div className="text-sm font-medium text-joblumin-text-muted">Fresh Content Updates</div>
                    </div>
                </div>

                {/* Blog Cards */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-12">
                    {displayBlogs.slice(0, 3).map((blog, index) => (
                        <article
                            key={blog.id}
                            className="bg-joblumin-neutral-light rounded-2xl overflow-hidden shadow-lg hover:shadow-2xl border border-gray-100 hover:border-joblumin-seafoam-green/30 transition-all duration-500 group"
                        >
                            {/* Featured Image */}
                            <div className="aspect-video bg-gradient-to-br from-joblumin-seafoam-green/20 to-joblumin-bright-coral/20 flex items-center justify-center relative overflow-hidden">
                                <div className="w-16 h-16 bg-white/90 rounded-full flex items-center justify-center group-hover:scale-110 transition-transform duration-300">
                                    <BookOpen className="w-8 h-8 text-joblumin-seafoam-green" />
                                </div>

                                {/* Category Badge */}
                                {blog.category && (
                                    <div className="absolute top-4 left-4 bg-joblumin-seafoam-green/90 text-white px-3 py-1 rounded-full text-xs font-semibold">
                                        {blog.category.name}
                                    </div>
                                )}
                            </div>

                            {/* Content */}
                            <div className="p-6">
                                {/* Meta Information */}
                                <div className="flex items-center gap-4 text-xs text-joblumin-text-muted mb-3">
                                    <div className="flex items-center gap-1">
                                        <Calendar className="w-3 h-3" />
                                        <span>{formatDate(blog.published_at)}</span>
                                    </div>
                                    {blog.author && (
                                        <div className="flex items-center gap-1">
                                            <User className="w-3 h-3" />
                                            <span>{blog.author.name}</span>
                                        </div>
                                    )}
                                </div>

                                {/* Title */}
                                <h3 className="text-xl font-bold text-joblumin-text-primary mb-3 group-hover:text-joblumin-seafoam-green transition-colors leading-tight">
                                    {blog.title}
                                </h3>

                                {/* Excerpt */}
                                <p className="text-joblumin-text-muted leading-relaxed mb-4">
                                    {blog.excerpt || truncateContent(blog.content)}
                                </p>

                                {/* Tags */}
                                {blog.tags && blog.tags.length > 0 && (
                                    <div className="flex flex-wrap gap-2 mb-4">
                                        {blog.tags.slice(0, 3).map((tag) => (
                                            <span
                                                key={tag.id}
                                                className="inline-flex items-center gap-1 bg-joblumin-seafoam-green/10 text-joblumin-seafoam-green px-2 py-1 rounded text-xs font-medium"
                                            >
                                                <Tag className="w-3 h-3" />
                                                {tag.name}
                                            </span>
                                        ))}
                                    </div>
                                )}

                                {/* Read More Link */}
                                <Link
                                    href={`/blog/${blog.slug}`}
                                    className="inline-flex items-center gap-2 text-joblumin-seafoam-green hover:text-joblumin-seafoam-green/80 font-semibold text-sm group/link"
                                >
                                    Read Full Article
                                    <ArrowRight className="w-4 h-4 group-hover/link:translate-x-1 transition-transform" />
                                </Link>
                            </div>
                        </article>
                    ))}
                </div>

                {/* Bottom CTA */}
                <div className="text-center">
                    <Link
                        href="/blog"
                        className="inline-flex items-center gap-2 bg-joblumin-seafoam-green hover:bg-joblumin-seafoam-green/90 text-white px-8 py-4 rounded-xl font-semibold transition-all shadow-lg hover:shadow-xl group"
                    >
                        Explore All HR Resources
                        <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                    </Link>
                </div>

                {/* Newsletter Signup */}
                <div className="mt-16 bg-gradient-to-r from-joblumin-seafoam-green/10 to-joblumin-bright-coral/10 rounded-3xl p-8 lg:p-12 text-center border border-joblumin-seafoam-green/20">
                    <h3 className="text-2xl lg:text-3xl font-bold text-joblumin-text-primary mb-4">
                        Get Weekly HR Insights
                    </h3>
                    <p className="text-lg text-joblumin-text-muted mb-8 max-w-2xl mx-auto">
                        Subscribe to our newsletter for the latest hiring trends, best practices,
                        and exclusive content delivered to your inbox every week.
                    </p>

                    <div className="flex flex-col sm:flex-row gap-4 justify-center items-center max-w-md mx-auto">
                        <input
                            type="email"
                            placeholder="Enter your email address"
                            className="w-full px-4 py-3 rounded-lg border border-gray-200 focus:border-joblumin-seafoam-green focus:outline-none"
                        />
                        <button className="w-full sm:w-auto bg-joblumin-seafoam-green hover:bg-joblumin-seafoam-green/90 text-white px-6 py-3 rounded-lg font-semibold transition-colors whitespace-nowrap">
                            Subscribe Now
                        </button>
                    </div>
                </div>
            </div>
        </section>
    );
}