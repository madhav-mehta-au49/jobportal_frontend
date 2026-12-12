'use client';

import React, { useState } from 'react';
import { Plus, Minus, HelpCircle, MessageSquare } from 'lucide-react';

export default function FAQSection() {
    const [openFAQ, setOpenFAQ] = useState<number | null>(0);

    const faqs = [
        {
            id: 1,
            category: 'Getting Started',
            question: 'How does Joblumin help employers find the right candidates?',
            answer: 'Joblumin uses advanced AI algorithms to match your job requirements with our pre-verified talent pool of 50,000+ professionals. Our system analyzes skills, experience, location, salary expectations, and cultural fit to deliver only the most relevant candidates to your inbox.'
        },
        {
            id: 2,
            category: 'Pricing & Costs',
            question: 'What does it cost to hire through Joblumin?',
            answer: 'Our transparent pricing model charges a flat fee per successful hire, typically 70% less than traditional recruitment agencies. There are no percentage-based fees, hidden charges, or upfront costs. You only pay when you successfully hire a candidate through our platform.'
        },
        {
            id: 3,
            category: 'Process & Timeline',
            question: 'How fast can I hire candidates through Joblumin?',
            answer: 'Most employers receive qualified candidate profiles within 24-48 hours of posting a job. The complete hiring process typically takes 2-3 weeks compared to the industry average of 4-6 months. Our streamlined process includes automated screening, scheduling, and verification.'
        },
        {
            id: 4,
            category: 'Quality & Verification',
            question: 'How do you verify candidate qualifications and backgrounds?',
            answer: 'Every candidate in our talent pool undergoes a comprehensive verification process including background checks, skill assessments, reference verification, and document validation. We also continuously update profiles to ensure information accuracy and relevance.'
        },
        {
            id: 5,
            category: 'Platform Features',
            question: 'What tools and features are available for employers?',
            answer: 'Our employer dashboard includes AI-powered candidate matching, automated screening tools, interview scheduling, team collaboration features, real-time analytics, communication tools, and comprehensive reporting. Everything you need to manage your hiring process efficiently.'
        },
        {
            id: 6,
            category: 'Support & Success',
            question: 'What kind of support do you provide during the hiring process?',
            answer: 'We provide dedicated account management, hiring strategy consultation, technical support, and post-hire success tracking. Our team helps optimize your job postings, refine search criteria, and ensures successful candidate placements.'
        },
        {
            id: 7,
            category: 'Integration',
            question: 'Can Joblumin integrate with our existing HR systems?',
            answer: 'Yes, Joblumin offers API integrations with major ATS systems, HRIS platforms, and calendar applications. We also provide data export capabilities and can work with your existing recruitment workflows and approval processes.'
        },
        {
            id: 8,
            category: 'Guarantees',
            question: 'Do you offer any hiring guarantees or replacement policies?',
            answer: 'We offer a 90-day replacement guarantee. If a hired candidate doesn\'t work out within the first 90 days, we\'ll find a replacement candidate at no additional cost. We also provide performance tracking to ensure long-term hiring success.'
        }
    ];

    const categories = Array.from(new Set(faqs.map(faq => faq.category)));

    return (
        <section className="py-16 lg:py-24 bg-joblumin-neutral-light">
            <div className="max-w-[1000px] mx-auto px-5">
                {/* Section Header */}
                <div className="text-center max-w-3xl mx-auto mb-16">
                    <div className="inline-flex items-center gap-2 bg-joblumin-primary-teal/10 text-joblumin-primary-teal px-4 py-2 rounded-full text-sm font-semibold mb-6">
                        <HelpCircle className="w-4 h-4" />
                        Frequently Asked Questions
                    </div>

                    <h2 className="text-3xl md:text-4xl lg:text-5xl font-bold text-joblumin-text-primary mb-6">
                        Everything You Need to Know About <span className="text-joblumin-primary-teal">Hiring with Joblumin</span>
                    </h2>

                    <p className="text-lg text-joblumin-text-muted leading-relaxed">
                        Get answers to common questions about our platform, process, and how we help
                        employers find and hire the best talent faster and more cost-effectively.
                    </p>
                </div>

                {/* Quick Stats */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12">
                    <div className="text-center p-6 bg-white rounded-2xl border border-gray-100 shadow-sm">
                        <div className="text-2xl font-bold text-joblumin-primary-teal mb-2">24-48hrs</div>
                        <div className="text-sm font-medium text-joblumin-text-muted">First Candidates</div>
                    </div>
                    <div className="text-center p-6 bg-white rounded-2xl border border-gray-100 shadow-sm">
                        <div className="text-2xl font-bold text-joblumin-bright-coral mb-2">70%</div>
                        <div className="text-sm font-medium text-joblumin-text-muted">Cost Savings</div>
                    </div>
                    <div className="text-center p-6 bg-white rounded-2xl border border-gray-100 shadow-sm">
                        <div className="text-2xl font-bold text-joblumin-accent-yellow mb-2">90 Days</div>
                        <div className="text-sm font-medium text-joblumin-text-muted">Replacement Guarantee</div>
                    </div>
                </div>

                {/* FAQ Items */}
                <div className="space-y-4 mb-12">
                    {faqs.map((faq, index) => (
                        <div
                            key={faq.id}
                            className="bg-white rounded-2xl border border-gray-100 shadow-sm hover:shadow-lg transition-all duration-300"
                        >
                            <button
                                onClick={() => setOpenFAQ(openFAQ === index ? null : index)}
                                className="w-full flex items-center justify-between p-6 text-left focus:outline-none focus:ring-2 focus:ring-joblumin-bright-coral/20 rounded-2xl"
                            >
                                <div className="flex-1">
                                    <div className="flex items-center gap-3 mb-2">
                                        <span className="text-xs font-semibold text-joblumin-bright-coral bg-joblumin-bright-coral/10 px-2 py-1 rounded-full">
                                            {faq.category}
                                        </span>
                                    </div>
                                    <h3 className="text-lg font-semibold text-joblumin-text-primary pr-4">
                                        {faq.question}
                                    </h3>
                                </div>
                                <div className="flex-shrink-0 ml-4">
                                    <div className="w-8 h-8 bg-joblumin-bright-coral/10 rounded-full flex items-center justify-center text-joblumin-bright-coral">
                                        {openFAQ === index ? (
                                            <Minus className="w-4 h-4" />
                                        ) : (
                                            <Plus className="w-4 h-4" />
                                        )}
                                    </div>
                                </div>
                            </button>

                            {openFAQ === index && (
                                <div className="px-6 pb-6">
                                    <div className="pt-4 border-t border-gray-100">
                                        <p className="text-joblumin-text-muted leading-relaxed">
                                            {faq.answer}
                                        </p>
                                    </div>
                                </div>
                            )}
                        </div>
                    ))}
                </div>

                {/* Still Have Questions CTA */}
                <div className="bg-gradient-to-r from-joblumin-bright-coral/10 to-joblumin-seafoam-green/10 rounded-3xl p-8 lg:p-12 text-center border border-joblumin-bright-coral/20">
                    <div className="max-w-2xl mx-auto">
                        <div className="w-16 h-16 bg-white rounded-full flex items-center justify-center mx-auto mb-6 shadow-lg">
                            <MessageSquare className="w-8 h-8 text-joblumin-bright-coral" />
                        </div>

                        <h3 className="text-2xl lg:text-3xl font-bold text-joblumin-text-primary mb-4">
                            Still Have Questions?
                        </h3>

                        <p className="text-lg text-joblumin-text-muted mb-8">
                            Our hiring experts are here to help you understand how Joblumin can transform
                            your recruitment process and find the perfect candidates for your team.
                        </p>

                        <div className="flex flex-col sm:flex-row gap-4 justify-center">
                            <button className="bg-joblumin-bright-coral hover:bg-joblumin-bright-coral/90 text-white px-8 py-4 rounded-xl font-semibold transition-colors shadow-lg hover:shadow-xl">
                                Schedule Free Consultation
                            </button>
                            <button className="border-2 border-joblumin-bright-coral text-joblumin-bright-coral hover:bg-joblumin-bright-coral hover:text-white px-8 py-4 rounded-xl font-semibold transition-all">
                                Chat with Support
                            </button>
                        </div>

                        <div className="flex flex-col sm:flex-row gap-6 justify-center items-center mt-8 pt-8 border-t border-gray-200 text-sm text-joblumin-text-muted">
                            <div className="flex items-center gap-2">
                                <div className="w-2 h-2 bg-joblumin-seafoam-green rounded-full"></div>
                                <span>Free consultation available</span>
                            </div>
                            <div className="flex items-center gap-2">
                                <div className="w-2 h-2 bg-joblumin-accent-yellow rounded-full"></div>
                                <span>Response within 2 hours</span>
                            </div>
                            <div className="flex items-center gap-2">
                                <div className="w-2 h-2 bg-joblumin-bright-coral rounded-full"></div>
                                <span>No commitment required</span>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </section>
    );
}