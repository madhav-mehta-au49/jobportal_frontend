'use client';

import React, { useState } from 'react';
import { ChevronRight } from 'lucide-react';

interface FaqEntry {
  question: string;
  answer: string;
}

const FAQS: FaqEntry[] = [
  {
    question: 'How do career plans work?',
    answer:
      'Pick a plan, complete a quick email verification or upload your resume, then pay securely via Cashfree or with wallet points. Once your payment is confirmed, book your 1:1 appointment slot. An HR from JobLumin will review your profile and work with you on your job search.',
  },
  {
    question: 'Is my payment secure?',
    answer:
      'Yes. All payments are processed securely through Cashfree. We never store your card details on our servers. You can also pay using wallet points purchased from your account.',
  },
  {
    question: 'Can I reschedule my 1:1 session?',
    answer:
      'Yes. You can reschedule your appointment from your career plans dashboard as long as you do so before the scheduled slot.',
  },
  {
    question: 'How will I join my 1:1 session?',
    answer:
      'Once your appointment is confirmed, you will receive a Google Meet link for your session. Keep an eye on your career plans dashboard and email for the details.',
  },
  {
    question: 'Do you offer refunds?',
    answer:
      'If a session cannot be delivered, we will reach out to reschedule or arrange a refund. Reach out to support with your order details and we will help.',
  },
  {
    question: 'How fast will I get my resume?',
    answer:
      'Standard plans deliver your resume within 3–5 business days. Professional and Premium plans get priority treatment, with delivery in 2–3 business days.',
  },
  {
    question: "What's included in each plan?",
    answer:
      'Every plan includes a professionally written, ATS-friendly resume. Professional adds LinkedIn Profile Optimization, Naukri Profile Optimization, and a longer 1:1 session. Premium includes everything in Professional plus a mock interview with an HR expert and HR community access.',
  },
  {
    question: 'How does the 1:1 session work?',
    answer:
      'After your payment is confirmed, you book a slot that fits your schedule. Your appointment is auto-scheduled on Google Calendar and a Google Meet link is generated so you can join the session directly.',
  },
  {
    question: 'What is the mock interview?',
    answer:
      'The mock interview is available on the Premium plan only. You get a practice interview with an HR expert followed by detailed feedback on your answers, communication, and areas to improve.',
  },
  {
    question: 'Can I pay with wallet points?',
    answer:
      'Yes. If you have enough points in your wallet, you can buy a career plan directly using them instead of paying via Cashfree.',
  },
  {
    question: 'Does JobLumin guarantee me a job?',
    answer:
      'No. We help you become interview-ready with an ATS-friendly resume, profile optimization, and 1:1 coaching, but we cannot guarantee job placement or interviews.',
  },
  {
    question: 'Will I definitely get interview calls?',
    answer:
      'We improve your chances with an optimized resume and profiles, but interview calls depend on recruiters and market demand — no results are guaranteed.',
  },
];

export default function Faq() {
  return (
    <section className="pt-14 pb-14 lg:pt-16 lg:pb-16 bg-joblumin-bg-primary">
      <div className="container-joblumin">
        <div className="text-center max-w-3xl mx-auto mb-8">
          <h2 className="text-3xl lg:text-4xl font-bold text-joblumin-text-primary mb-6">
            Frequently Asked Questions
          </h2>
          <p className="text-lg text-joblumin-text-muted">
            Have a question? We have answers.
          </p>
        </div>

        <div className="space-y-4">
          {FAQS.map((faq, index) => (
            <FaqItem
              key={index}
              index={index}
              question={faq.question}
              answer={faq.answer}
            />
          ))}
        </div>

        <div className="mt-8 border border-yellow-300 bg-yellow-50 rounded-lg px-6 py-5">
          <h3 className="text-base font-semibold text-joblumin-text-primary mb-2">
            Important: No Job Placement Guarantee
          </h3>
          <p className="text-sm text-joblumin-text-secondary leading-relaxed">
            JobLumin provides career coaching, resume, profile, and interview-preparation
            services. We do not guarantee job placement, employment, or interview
            calls. Outcomes vary by candidate, role, and market conditions.
          </p>
        </div>
      </div>
    </section>
  );
}

function FaqItem({
  index,
  question,
  answer,
}: {
  index: number;
  question: string;
  answer: string;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const panelId = `faq-panel-${index}`;
  return (
    <div className="border border-joblumin-text-muted/20 rounded-lg overflow-hidden bg-joblumin-bg-primary">
      <button
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
        aria-controls={panelId}
        className="w-full px-6 py-4 text-left flex items-center justify-between hover:bg-joblumin-neutral-light transition-colors duration-200"
      >
        <h3 className="text-base font-semibold text-joblumin-text-primary pr-4">
          {question}
        </h3>
        <ChevronRight
          className={`h-5 w-5 text-joblumin-text-muted flex-shrink-0 transition-transform duration-200 ${
            isOpen ? 'rotate-90' : ''
          }`}
        />
      </button>
      <div
        id={panelId}
        hidden={!isOpen}
        className="px-6 py-4 bg-joblumin-neutral-light border-t border-joblumin-text-muted/20"
      >
        <p className="text-joblumin-text-secondary leading-relaxed whitespace-pre-line">
          {answer}
        </p>
      </div>
    </div>
  );
}
