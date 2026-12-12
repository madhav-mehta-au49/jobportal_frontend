'use client';

import React, { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { toast } from 'react-hot-toast';
import { Award, Download, FileText, Loader2 } from 'lucide-react';
import { useAuth } from '@/app/contexts/AuthContext';
import Header from '@/app/web/components/header';
import { EmployeeHeader } from '@/components/EmployeeHeader';
import SubHeader from '@/components/subheader';
import Footer from '@/components/footer';
import Breadcrumb from '@/components/Breadcrumb';
import { studentApi } from '@/services/lms';
import type { LmsCertificate, LmsQuiz } from '@/types/lms';
import { SectionLoading } from '@/components/LoadingStates';
import { logger } from '@/app/lib/logger';

function formatDate(iso: string | null): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
}

function PageSpinner() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-50">
      <div className="text-center">
        <div className="mx-auto mb-4 h-12 w-12 animate-spin rounded-full border-b-2 border-teal-600" />
        <p className="text-gray-600">Loading certificates...</p>
      </div>
    </div>
  );
}

export default function CertificatePage() {
  const params = useParams();
  const courseId = Number(params?.courseId);
  const router = useRouter();
  const { isAuthenticated, isLoading: isAuthLoading } = useAuth();

  const [certificates, setCertificates] = useState<LmsCertificate[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [issuing, setIssuing] = useState(false);
  const [downloading, setDownloading] = useState<number | null>(null);
  const [eligibility, setEligibility] = useState<{
    progress: number;
    quizzes: LmsQuiz[];
  } | null>(null);

  const load = () => {
    setLoading(true);
    setError(null);
    studentApi
      .getMyCertificates()
      .then((certs) => setCertificates(certs))
      .catch((err) => {
        logger.error('Certificates load failed:', err);
        setError((err as { message?: string })?.message ?? 'Failed to load certificates.');
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!isAuthLoading && !isAuthenticated) {
      router.replace('/login');
    }
  }, [isAuthLoading, isAuthenticated, router]);

  const issue = async () => {
    if (!Number.isFinite(courseId)) return;
    setIssuing(true);
    setEligibility(null);
    try {
      await studentApi.issueCertificate(courseId);
      toast.success('Certificate generated!');
      load();
    } catch (err) {
      const e = err as { code?: string; status?: number; message?: string };
      if (e.code === 'lms_certificate_already_exists' || e.status === 409) {
        toast.error('A certificate already exists for this course.');
        load();
      } else if (e.status === 422) {
        toast.error('You are not eligible yet. See requirements below.');
        const [enrollments, quizzes] = await Promise.all([
          studentApi.getMyCourses().catch(() => []),
          studentApi.getQuizzes(courseId).catch(() => []),
        ]);
        const enrollment = enrollments.find((en) => en.course?.id === courseId);
        setEligibility({ progress: enrollment?.progress_percent ?? 0, quizzes });
      } else {
        toast.error(e.message ?? 'Could not generate certificate.');
      }
    } finally {
      setIssuing(false);
    }
  };

  const download = async (id: number) => {
    setDownloading(id);
    try {
      const blob = await studentApi.getCertificateDownload(id);
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = `certificate-${id}.pdf`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
      toast.success('Certificate downloaded.');
    } catch (err) {
      logger.error('Download failed:', err);
      toast.error('Could not download certificate.');
    } finally {
      setDownloading(null);
    }
  };

  if (isAuthLoading || !isAuthenticated) {
    return <PageSpinner />;
  }

  return (
    <>
      <Header />
      <EmployeeHeader />
      <SubHeader />

      <div className="min-h-screen bg-gray-50">
        <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
          <Breadcrumb
            className="mb-4"
            items={[
              { name: 'My Courses', href: '/my-courses' },
              { name: 'Certificates', current: true },
            ]}
          />

          <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h1 className="flex items-center gap-2 text-2xl font-bold text-gray-900">
                <Award className="h-6 w-6 text-teal-600" aria-hidden="true" />
                My Certificates
              </h1>
              <p className="mt-1 text-sm text-gray-500">
                Earn a certificate by completing all lessons and passing the course quiz.
              </p>
            </div>
            {Number.isFinite(courseId) && (
              <button
                type="button"
                onClick={() => void issue()}
                disabled={issuing}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-teal-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-500 focus:ring-offset-2 disabled:opacity-60"
              >
                {issuing ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <FileText className="h-4 w-4" aria-hidden="true" />
                )}
                Generate Certificate
              </button>
            )}
          </div>

          {eligibility && (
            <div className="mb-6 rounded-xl border border-amber-200 bg-amber-50 p-5">
              <h2 className="text-sm font-semibold text-amber-800">
                Certificate requirements not met yet
              </h2>
              <ul className="mt-2 space-y-1 text-sm text-amber-700">
                <li>
                  Course progress: {eligibility.progress}% (need 100%)
                </li>
                {eligibility.quizzes.length === 0 ? (
                  <li>No quiz attached to this course.</li>
                ) : (
                  eligibility.quizzes.map((q) => (
                    <li key={q.quiz.id}>
                      Quiz “{q.quiz.title}”: {q.status === 'passed' ? 'passed' : `not passed (${q.attempts_left} attempts left)`}
                    </li>
                  ))
                )}
              </ul>
            </div>
          )}

          {loading ? (
            <SectionLoading message="Loading certificates..." />
          ) : error ? (
            <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-center">
              <p className="text-sm text-red-700">{error}</p>
              <button
                type="button"
                onClick={load}
                className="mt-3 rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2"
              >
                Try Again
              </button>
            </div>
          ) : certificates.length === 0 ? (
            <div className="flex flex-col items-center rounded-xl border border-dashed border-gray-300 bg-white py-16 text-center">
              <Award className="mb-4 h-12 w-12 text-gray-300" aria-hidden="true" />
              <h2 className="text-lg font-semibold text-gray-900">No certificates yet</h2>
              <p className="mt-1 max-w-sm text-sm text-gray-500">
                Complete a course and pass its quiz, then generate your certificate here.
              </p>
            </div>
          ) : (
            <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
              <table className="min-w-full divide-y divide-gray-200 text-left text-sm">
                <thead className="bg-gray-50">
                  <tr>
                    <th scope="col" className="px-4 py-3 font-semibold text-gray-700">
                      Course
                    </th>
                    <th scope="col" className="px-4 py-3 font-semibold text-gray-700">
                      Certificate No.
                    </th>
                    <th scope="col" className="px-4 py-3 font-semibold text-gray-700">
                      Issued
                    </th>
                    <th scope="col" className="px-4 py-3 text-right font-semibold text-gray-700">
                      Download
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {certificates.map((cert) => (
                    <tr key={cert.id} className="hover:bg-gray-50">
                      <td className="px-4 py-3 font-medium text-gray-900">
                        {cert.course?.title ?? `Course #${cert.course_id}`}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-gray-600">
                        {cert.certificate_number}
                      </td>
                      <td className="px-4 py-3 text-gray-600">{formatDate(cert.issued_at)}</td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => void download(cert.id)}
                          disabled={downloading === cert.id}
                          aria-label={`Download certificate for ${cert.course?.title ?? cert.course_id}`}
                          className="inline-flex items-center gap-2 rounded-lg border border-gray-300 px-3 py-1.5 text-sm font-semibold text-gray-700 transition-colors hover:bg-gray-100 focus:outline-none focus:ring-2 focus:ring-teal-500 focus:ring-offset-2 disabled:opacity-60"
                        >
                          {downloading === cert.id ? (
                            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                          ) : (
                            <Download className="h-4 w-4" aria-hidden="true" />
                          )}
                          PDF
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      <Footer />
    </>
  );
}
