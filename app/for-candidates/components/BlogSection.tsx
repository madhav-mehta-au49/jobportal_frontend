'use client';

import React, { useState, useEffect } from 'react';
import { logger } from '@/app/lib/logger';
import { Calendar, Clock, ArrowRight, BookOpen } from 'lucide-react';
import Link from 'next/link';

interface Blog {
  id: number;
  title: string;
  slug: string;
  excerpt?: string;
  content: string;
  featured_image?: string;
  image?: string; // legacy field
  author?: {
    id: number;
    name: string;
    slug: string;
    avatar?: string;
  };
  category?: {
    id: number;
    name: string;
    slug: string;
  } | null;
  tags?: {
    id: number;
    name: string;
    slug: string;
  }[];
  published_at: string;
  created_at: string;
  reading_time?: number;
}

export default function BlogSection() {
  const [blogs, setBlogs] = useState<Blog[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchLatestBlogs();
  }, []);

  const fetchLatestBlogs = async () => {
    try {
      const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';
      const response = await fetch(`${API_URL}/blog?per_page=3&sort=latest`);

      if (!response.ok) throw new Error('Failed to fetch blogs');

      const data = await response.json();

      if ((data as any).success && (data as any).data?.data) {
        logger.debug('Fetched blogs:', (data as any).data.data);
        setBlogs((data as any).data.data);
      } else if (Array.isArray(data)) {
        logger.debug('Fetched blogs (array):', data.slice(0, 3));
        setBlogs(data.slice(0, 3) as Blog[]);
      }
    } catch (error) {
      logger.error('Error fetching blogs:', error);
      // Set fallback mock data - limit to 3 items
      setBlogs([
        {
          id: 1,
          title: "10 Tips for Acing Your Next Job Interview",
          slug: "10-tips-acing-job-interview",
          excerpt: "Master the art of interviewing with these proven strategies that will help you stand out from the competition.",
          content: "",
          featured_image: "/blog/interview-tips.jpg",
          author: { id: 1, name: "Sarah Johnson", slug: "sarah-johnson" },
          category: { id: 1, name: "Career Tips", slug: "career-tips" },
          tags: [
            { id: 1, name: "Interview Tips", slug: "interview-tips" },
            { id: 2, name: "Career Growth", slug: "career-growth" }
          ],
          published_at: "2024-01-15T10:00:00Z",
          created_at: "2024-01-15T10:00:00Z",
          reading_time: 5
        },
        {
          id: 2,
          title: "How to Build a Standout Resume in 2024",
          slug: "build-standout-resume-2024",
          excerpt: "Learn the latest resume trends and techniques that will get you noticed by hiring managers and ATS systems.",
          content: "",
          featured_image: "/blog/resume-tips.jpg",
          author: { id: 2, name: "Michael Chen", slug: "michael-chen" },
          category: { id: 1, name: "Career Tips", slug: "career-tips" },
          tags: [
            { id: 3, name: "Resume Writing", slug: "resume-writing" },
            { id: 4, name: "Job Search", slug: "job-search" }
          ],
          published_at: "2024-01-10T14:30:00Z",
          created_at: "2024-01-10T14:30:00Z",
          reading_time: 7
        },
        {
          id: 3,
          title: "Remote Work Skills: What Employers Look For",
          slug: "remote-work-skills-employers-want",
          excerpt: "Discover the essential skills and qualities that make remote workers successful in today's digital workplace.",
          content: "",
          featured_image: "/blog/remote-work.jpg",
          author: { id: 3, name: "Emily Rodriguez", slug: "emily-rodriguez" },
          category: { id: 2, name: "Remote Work", slug: "remote-work" },
          tags: [
            { id: 5, name: "Remote Work", slug: "remote-work" },
            { id: 6, name: "Skills Development", slug: "skills-development" }
          ],
          published_at: "2024-01-05T09:15:00Z",
          created_at: "2024-01-05T09:15:00Z",
          reading_time: 6
        }
      ]);
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  const truncateText = (text: string, maxLength: number = 120) => {
    if (text.length <= maxLength) return text;
    return text.substr(0, maxLength) + '...';
  };

  return (
    <section className="py-20 bg-joblumin-neutral-light">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="text-center mb-16">
          <div className="inline-flex items-center gap-2 bg-joblumin-primary-teal/10 text-joblumin-primary-teal px-4 py-2 rounded-full text-sm font-semibold mb-4">
            <BookOpen className="w-4 h-4" />
            Career Resources
          </div>
          <h2 className="text-3xl md:text-4xl lg:text-5xl font-bold text-joblumin-text-primary mb-6">
            Latest Career <span className="text-joblumin-primary-teal">Resources</span>
          </h2>
          <p className="text-lg text-joblumin-text-muted max-w-2xl mx-auto leading-relaxed">
            Discover the top 3 latest career insights, expert advice, and practical tips
            from our career specialists and successful professionals.
          </p>
        </div>

        {/* Blog Grid */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {[...Array(3)].map((_, index) => (
              <div key={index} className="bg-white rounded-2xl overflow-hidden shadow-sm animate-pulse">
                <div className="h-48 bg-gray-200"></div>
                <div className="p-6">
                  <div className="h-4 bg-gray-200 rounded mb-3"></div>
                  <div className="h-6 bg-gray-200 rounded mb-3"></div>
                  <div className="h-4 bg-gray-200 rounded mb-4"></div>
                  <div className="flex items-center gap-4">
                    <div className="h-4 bg-gray-200 rounded flex-1"></div>
                    <div className="h-4 bg-gray-200 rounded w-16"></div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 mb-12">
            {blogs.map((blog) => (
              <Link key={blog.id} href={`/blog/${blog.slug}`}>
                <article className="bg-white rounded-2xl overflow-hidden shadow-sm hover:shadow-xl transition-all duration-500 hover:-translate-y-1 border border-gray-100 group cursor-pointer flex flex-col h-full">
                  {/* Blog Image */}
                  <div className="relative h-48 overflow-hidden">
                    {blog.featured_image || blog.image ? (
                      <img
                        src={blog.featured_image || blog.image}
                        alt={blog.title}
                        className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700"
                        onError={(e) => {
                          const target = e.target as HTMLImageElement;
                          target.onerror = null; // Prevent infinite loop
                          target.style.display = 'none';
                          target.parentElement?.classList.add('bg-gradient-to-br', 'from-joblumin-primary-teal', 'to-joblumin-seafoam-green', 'flex', 'items-center', 'justify-center');
                        }}
                      />
                    ) : (
                      <div className="w-full h-full bg-gradient-to-br from-joblumin-primary-teal to-joblumin-seafoam-green flex items-center justify-center">
                        <BookOpen className="w-12 h-12 text-white" />
                      </div>
                    )}

                    <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent"></div>

                    {/* Category Badge */}
                    {blog.category?.name && (
                      <div className="absolute top-3 left-3">
                        <span className="bg-white/90 backdrop-blur-sm text-gray-800 px-3 py-1 rounded-full text-xs font-semibold shadow-lg">
                          {blog.category.name}
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Blog Content */}
                  <div className="p-6 flex flex-col flex-1">
                    <h3 className="text-xl font-bold text-joblumin-text-primary mb-3 leading-tight group-hover:text-joblumin-primary-teal transition-colors line-clamp-2">
                      {blog.title}
                    </h3>

                    <p className="text-joblumin-text-muted mb-4 leading-relaxed line-clamp-3 flex-grow">
                      {blog.excerpt ? truncateText(blog.excerpt, 120) : truncateText(blog.content.replace(/<[^>]*>/g, ''), 120)}
                    </p>

                    {/* Tags */}
                    {blog.tags && Array.isArray(blog.tags) && blog.tags.length > 0 && (
                      <div className="flex flex-wrap gap-2 mb-4">
                        {blog.tags.slice(0, 3).map((tag: any) => (
                          <span
                            key={tag.id || tag.name}
                            className="bg-joblumin-soft-teal-bg text-joblumin-primary-teal px-2 py-1 rounded-full text-xs font-medium"
                          >
                            #{tag.name}
                          </span>
                        ))}
                        {blog.tags.length > 3 && (
                          <span className="bg-gray-100 text-gray-500 px-2 py-1 rounded-full text-xs">
                            +{blog.tags.length - 3} more
                          </span>
                        )}
                      </div>
                    )}

                    {/* Blog Meta */}
                    <div className="flex items-center justify-between text-sm text-joblumin-text-muted mb-4">
                      <div className="flex items-center gap-4">
                        <div className="flex items-center gap-1">
                          <Calendar className="w-4 h-4" />
                          <span>{formatDate(blog.published_at)}</span>
                        </div>
                        {blog.reading_time && (
                          <div className="flex items-center gap-1">
                            <Clock className="w-4 h-4" />
                            <span>{blog.reading_time} min read</span>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Author */}
                    <div className="flex items-center justify-between pt-4 border-t border-gray-100 mt-auto">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 bg-joblumin-primary-teal rounded-full flex items-center justify-center text-white font-semibold text-sm">
                          {blog.author?.name?.charAt(0) || 'A'}
                        </div>
                        <span className="text-sm font-medium text-joblumin-text-secondary">
                          {blog.author?.name || 'Anonymous'}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 text-joblumin-primary-teal font-semibold text-sm group-hover:gap-3 transition-all">
                        Read More
                        <ArrowRight className="w-4 h-4" />
                      </div>
                    </div>
                  </div>
                </article>
              </Link>
            ))}
          </div>
        )}

        {/* View All Career Resources CTA */}
        <div className="text-center">
          <Link
            href="/blog"
            className="inline-flex items-center gap-2 bg-joblumin-primary-teal text-white px-8 py-4 rounded-xl font-semibold hover:bg-joblumin-primary-teal/90 transition-all duration-300 hover:transform hover:-translate-y-1 hover:shadow-lg"
          >
            View All Career Resources
            <ArrowRight className="w-5 h-5" />
          </Link>
        </div>
      </div>
    </section>
  );
}