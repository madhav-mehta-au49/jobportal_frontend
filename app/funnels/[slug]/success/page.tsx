import React from 'react';
import Link from 'next/link';
import { CheckCircle2, Home, MessageCircle } from 'lucide-react';
import Header from '@/app/web/components/header';
import { EmployeeHeader } from '@/components/EmployeeHeader';
import SubHeader from '@/components/subheader';
import Footer from '@/components/footer';

interface PageProps {
  params: { slug: string };
}

// Post-lead thank-you page (F2 success).
export default async function FunnelSuccessPage({ params }: PageProps) {
  return (
    <>
      <Header />
      <EmployeeHeader />
      <SubHeader />

      <div className="min-h-screen bg-gradient-to-br from-joblumin-bg-light to-white flex items-center justify-center px-5 py-20">
        <div className="max-w-lg w-full rounded-xl border border-gray-200 bg-white p-8 lg:p-10 shadow-sm text-center">
          <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-green-100">
            <CheckCircle2 className="h-9 w-9 text-green-600" />
          </div>
          <h1 className="text-2xl lg:text-3xl font-bold text-joblumin-text-primary mb-3">
            Thank you! You are all set.
          </h1>
          <p className="text-joblumin-text-muted mb-8 leading-relaxed">
            We have received your details. Our team will reach out shortly with the next steps for
            this program.
          </p>

          <div className="space-y-3 text-left">
            <p className="text-sm font-semibold text-joblumin-text-primary">What happens next?</p>
            <ul className="space-y-2 text-sm text-joblumin-text-secondary">
              <li className="flex items-start gap-2">
                <MessageCircle className="mt-0.5 h-4 w-4 shrink-0 text-joblumin-primary-teal" />
                Keep an eye on your email — we will send updates there.
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-joblumin-primary-teal" />
                Already a member? Your enrollments live under My Courses.
              </li>
            </ul>
          </div>

          <div className="mt-8 flex flex-col sm:flex-row gap-3 justify-center">
            <Link
              href={`/funnels/${params.slug}`}
              className="inline-flex items-center justify-center rounded-lg border border-joblumin-primary-teal px-6 py-3 text-sm font-semibold text-joblumin-primary-teal hover:bg-joblumin-primary-teal hover:text-white transition-colors"
            >
              Back to program
            </Link>
            <Link
              href="/funnels"
              className="inline-flex items-center justify-center rounded-lg bg-gradient-to-r from-joblumin-primary-teal to-joblumin-seafoam-green px-6 py-3 text-sm font-semibold text-white hover:opacity-90 transition-opacity"
            >
              <Home className="h-4 w-4 mr-2" />
              Browse more programs
            </Link>
          </div>
        </div>
      </div>

      <Footer />
    </>
  );
}
