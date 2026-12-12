'use client';

import React, { useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';

export default function FAQSection() {
  const [openFAQ, setOpenFAQ] = useState<number | null>(0);

  const faqs = [
    {
      question: 'How does Joblumin\'s AI matching work?',
      answer: 'Our AI analyzes your skills, experience, preferences, and career goals to match you with relevant opportunities. It learns from your behavior and feedback to continuously improve recommendations, ensuring you see the most suitable jobs first.'
    },
    {
      question: 'Is Joblumin really free to use?',
      answer: 'Yes! Our Free plan includes AI job matching (up to 5 matches per day), basic profile creation, email job alerts, and mobile app access. You can upgrade to Professional or Executive plans for unlimited features and premium support.'
    },
    {
      question: 'How is this different from other job boards?',
      answer: 'Unlike traditional job boards where you search through thousands of irrelevant listings, Joblumin uses AI to bring the right opportunities to you. We also offer direct messaging with employers, real-time application tracking, and personalized career insights.'
    },
    {
      question: 'Can I keep my job search confidential?',
      answer: 'Absolutely! Our privacy controls let you search anonymously, control who can see your profile, and hide your activity from your current employer. You decide when and how you want to be discovered by potential employers.'
    },
    {
      question: 'What types of jobs are available on Joblumin?',
      answer: 'We have opportunities across all industries and experience levels, from entry-level to executive positions. Our platform is particularly strong in tech, healthcare, finance, marketing, and remote work opportunities.'
    },
    {
      question: 'How quickly can I expect to find a job?',
      answer: 'While results vary, our users typically start receiving relevant matches within 24 hours of completing their profile. On average, Professional plan users get interviews within 14 days and job offers within 6-8 weeks.'
    },
    {
      question: 'Do employers pay to post jobs on Joblumin?',
      answer: 'Yes, employers pay to access our platform and post jobs. This means they\'re serious about hiring and have budget allocated for new hires. It also keeps our platform free of spam and low-quality job postings.'
    },
    {
      question: 'Can I use Joblumin on my mobile device?',
      answer: 'Yes! Our mobile app is available for iOS and Android. You can browse matches, apply to jobs, message employers, and track your applications on the go. All features are fully optimized for mobile use.'
    },
    {
      question: 'What if I don\'t like the AI matches I receive?',
      answer: 'You can provide feedback on each match to help our AI learn your preferences better. You can also adjust your profile settings, add more skills, or update your job preferences to improve match quality over time.'
    },
    {
      question: 'How do I cancel my subscription?',
      answer: 'You can cancel your subscription anytime from your account settings. There are no cancellation fees, and you\'ll continue to have access to premium features until the end of your current billing period.'
    }
  ];

  const toggleFAQ = (index: number) => {
    setOpenFAQ(openFAQ === index ? null : index);
  };

  return (
    <section className="py-16 lg:py-24 bg-white">
      <div className="max-w-[1200px] mx-auto px-5">
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto mb-16">
          <h2 className="text-3xl lg:text-4xl font-bold text-joblumin-text-primary mb-6">
            Frequently Asked Questions
          </h2>
          <p className="text-lg text-joblumin-text-muted leading-relaxed">
            Get answers to the most common questions about Joblumin and how we can help accelerate your career.
          </p>
        </div>

        {/* FAQ Accordion */}
        <div className="max-w-4xl mx-auto">
          <div className="space-y-4">
            {faqs.map((faq, index) => (
              <div
                key={index}
                className="bg-gradient-to-br from-joblumin-bg-light to-white rounded-2xl border border-gray-200 hover:border-joblumin-primary-teal/30 transition-all duration-300 shadow-sm hover:shadow-md"
              >
                {/* Question Header */}
                <button
                  onClick={() => toggleFAQ(index)}
                  className="w-full text-left p-4 lg:p-5 flex items-center justify-between group"
                >
                  <h3 className="text-base lg:text-lg font-semibold text-joblumin-text-primary group-hover:text-joblumin-primary-teal transition-colors duration-300 pr-4">
                    {faq.question}
                  </h3>
                  <div className="flex-shrink-0">
                    {openFAQ === index ? (
                      <ChevronUp className="w-5 h-5 text-joblumin-primary-teal" />
                    ) : (
                      <ChevronDown className="w-5 h-5 text-joblumin-text-muted group-hover:text-joblumin-primary-teal transition-colors duration-300" />
                    )}
                  </div>
                </button>

                {/* Answer Content */}
                {openFAQ === index && (
                  <div className="px-4 lg:px-5 pb-4 lg:pb-5">
                    <div className="border-t border-gray-100 pt-4">
                      <p className="text-sm lg:text-base text-joblumin-text-muted leading-relaxed">
                        {faq.answer}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>


      </div>
    </section>
  );
}