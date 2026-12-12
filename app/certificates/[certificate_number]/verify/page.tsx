import { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { logger } from '@/app/lib/logger';
import { catalogApi } from '@/services/lms';
import type { LmsCertificateVerifyResult } from '@/types/lms';
import { Award, BadgeCheck, ShieldX } from 'lucide-react';
import Header from '@/app/web/components/header';
import { EmployeeHeader } from '@/components/EmployeeHeader';
import SubHeader from '@/components/subheader';
import Footer from '@/components/footer';

interface CertificateVerifyPageProps {
  params: Promise<{ certificate_number: string }>;
}

export const metadata: Metadata = {
  title: 'Verify Certificate — JobLumin',
  robots: { index: false, follow: true },
};

async function verifyCertificate(
  certificateNumber: string
): Promise<LmsCertificateVerifyResult | null> {
  try {
    return await catalogApi.verifyCertificate(certificateNumber);
  } catch (err) {
    logger.error(`Certificate verification failed for "${certificateNumber}":`, err);
    return null;
  }
}

export default async function CertificateVerifyPage({ params }: CertificateVerifyPageProps) {
  const { certificate_number } = await params;
  const result = await verifyCertificate(certificate_number);

  if (!result) {
    notFound();
  }

  return (
    <>
      <Header />
      <EmployeeHeader />
      <SubHeader />

      <div className="min-h-screen bg-gradient-to-br from-joblumin-bg-light to-white">
        <div className="mx-auto max-w-2xl px-5 py-16">
          <div className="rounded-xl border border-gray-200 bg-white p-8 shadow-sm">
            {result.valid && !result.revoked ? (
              <div className="text-center">
                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-green-100">
                  <BadgeCheck className="h-9 w-9 text-green-600" />
                </div>
                <h1 className="mt-4 text-2xl font-bold text-gray-900">Certificate Verified</h1>
                <p className="mt-2 text-sm text-gray-600">
                  This certificate was issued by JobLumin and is authentic.
                </p>

                <dl className="mt-8 space-y-4 rounded-lg bg-gray-50 p-6 text-left text-sm">
                  <div>
                    <dt className="text-xs font-medium uppercase tracking-wide text-gray-500">Student</dt>
                    <dd className="mt-1 font-semibold text-gray-900">{result.student_name ?? '—'}</dd>
                  </div>
                  <div>
                    <dt className="text-xs font-medium uppercase tracking-wide text-gray-500">Course</dt>
                    <dd className="mt-1 font-semibold text-gray-900">{result.course_title ?? '—'}</dd>
                  </div>
                  <div>
                    <dt className="text-xs font-medium uppercase tracking-wide text-gray-500">Issued on</dt>
                    <dd className="mt-1 font-semibold text-gray-900">
                      {result.issued_at
                        ? new Date(result.issued_at).toLocaleDateString('en-IN', {
                            day: 'numeric',
                            month: 'long',
                            year: 'numeric',
                          })
                        : '—'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs font-medium uppercase tracking-wide text-gray-500">Certificate number</dt>
                    <dd className="mt-1 font-mono text-gray-900">{result.certificate_number}</dd>
                  </div>
                </dl>
              </div>
            ) : (
              <div className="text-center">
                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-red-100">
                  <ShieldX className="h-9 w-9 text-red-600" />
                </div>
                <h1 className="mt-4 text-2xl font-bold text-gray-900">Certificate Not Valid</h1>
                <p className="mt-2 text-sm text-gray-600">
                  {result.revoked
                    ? 'This certificate has been revoked by JobLumin and is no longer valid.'
                    : 'We could not verify this certificate. Please check the certificate number and try again.'}
                </p>
                {result.revoked_reason && (
                  <p className="mt-4 rounded-lg bg-gray-50 p-4 text-sm text-gray-700">
                    Reason: {result.revoked_reason}
                  </p>
                )}
              </div>
            )}

            <div className="mt-8 flex items-center justify-center gap-2 border-t border-gray-100 pt-6 text-xs text-gray-500">
              <Award className="h-4 w-4 text-teal-600" />
              <span>Verified by JobLumin</span>
            </div>
          </div>
        </div>
      </div>

      <Footer />
    </>
  );
}
