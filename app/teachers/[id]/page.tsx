import { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { logger } from '@/app/lib/logger';
import { catalogApi } from '@/services/lms';
import type { LmsTeacherProfile } from '@/types/lms';
import CourseGrid from '@/components/lms/CourseGrid';
import JSONLDScript from '@/components/lms/JSONLDScript';
import StatCard from '@/components/lms/StatCard';
import DefaultAvatar from '@/components/DefaultAvatar';
import Breadcrumb from '@/components/Breadcrumb';
import { BookOpen, GraduationCap, Star } from 'lucide-react';
import Header from '@/app/web/components/header';
import { EmployeeHeader } from '@/components/EmployeeHeader';
import SubHeader from '@/components/subheader';
import Footer from '@/components/footer';

interface TeacherProfilePageProps {
  params: Promise<{ id: string }>;
}

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://joblumin.com';

export const revalidate = 300;

async function getTeacher(id: number): Promise<LmsTeacherProfile | null> {
  try {
    return await catalogApi.getTeacher(id);
  } catch (err) {
    logger.error(`LMS teacher fetch failed for id ${id}:`, err);
    return null;
  }
}

export async function generateMetadata({ params }: TeacherProfilePageProps): Promise<Metadata> {
  const { id } = await params;
  const teacher = await getTeacher(Number(id));

  if (!teacher) {
    return { title: 'Instructor Not Found — JobLumin' };
  }

  const name = teacher.name ?? 'Instructor';
  const description =
    teacher.bio ||
    `${name} teaches ${teacher.course_count} courses on JobLumin with a rating of ${teacher.avg_rating.toFixed(1)}.`;

  return {
    title: `${name} — Instructor on JobLumin`,
    description,
    alternates: { canonical: `${SITE_URL}/teachers/${id}` },
    openGraph: {
      title: `${name} — Instructor on JobLumin`,
      description,
      type: 'profile',
      siteName: 'JobLumin',
      images: teacher.avatar ? [{ url: teacher.avatar }] : undefined,
    },
    twitter: {
      card: 'summary',
      title: `${name} — Instructor on JobLumin`,
      description,
    },
  };
}

export default async function TeacherProfilePage({ params }: TeacherProfilePageProps) {
  const { id } = await params;
  const teacher = await getTeacher(Number(id));

  if (!teacher) {
    notFound();
  }

  const name = teacher.name ?? 'Instructor';
  const personSchema = {
    '@context': 'https://schema.org',
    '@type': 'ProfilePage',
    name: name,
    url: `${SITE_URL}/teachers/${id}`,
    mainEntity: {
      '@type': 'Person',
      name,
      image: teacher.avatar ?? undefined,
      description: teacher.bio ?? undefined,
      knowsAbout: teacher.expertise,
      aggregateRating:
        teacher.avg_rating > 0
          ? {
              '@type': 'AggregateRating',
              ratingValue: teacher.avg_rating,
              ratingCount: teacher.course_count || 1,
            }
          : undefined,
    },
  };

  return (
    <>
      <Header />
      <EmployeeHeader />
      <SubHeader />
      <JSONLDScript data={personSchema} />

      <div className="min-h-screen bg-gradient-to-br from-joblumin-bg-light to-white">
        <div className="mx-auto max-w-[1200px] px-5 py-10">
          <Breadcrumb
            items={[
              { name: 'Instructors', href: '/teachers' },
              { name, current: true },
            ]}
            className="mb-6"
          />

          {/* Profile header */}
          <div className="rounded-xl border border-gray-200 bg-white p-8">
            <div className="flex flex-col items-center gap-6 sm:flex-row sm:items-start">
              <DefaultAvatar name={name} size="xl" type="candidate" />
              <div className="min-w-0 flex-1 text-center sm:text-left">
                <h1 className="text-2xl font-bold text-gray-900 lg:text-3xl">{name}</h1>
                {teacher.avg_rating > 0 && (
                  <p className="mt-1 flex items-center justify-center gap-1 text-sm text-gray-600 sm:justify-start">
                    <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                    {teacher.avg_rating.toFixed(1)} rating
                  </p>
                )}
                {teacher.expertise.length > 0 && (
                  <div className="mt-3 flex flex-wrap justify-center gap-1.5 sm:justify-start">
                    {teacher.expertise.map((tag) => (
                      <span
                        key={tag}
                        className="rounded-full bg-teal-50 px-2.5 py-1 text-xs font-medium text-teal-700"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                )}
                {teacher.bio && (
                  <p className="mt-4 text-sm leading-relaxed text-gray-600">{teacher.bio}</p>
                )}
                {teacher.qualifications && (
                  <p className="mt-3 text-xs font-medium uppercase tracking-wide text-gray-500">
                    {teacher.qualifications}
                  </p>
                )}
              </div>
            </div>

            <div className="mt-8 grid gap-4 sm:grid-cols-3">
              <StatCard label="Courses" value={teacher.course_count} icon={BookOpen} />
              <StatCard label="Students" value={teacher.student_count} icon={GraduationCap} />
              <StatCard label="Rating" value={teacher.avg_rating > 0 ? teacher.avg_rating.toFixed(1) : '—'} icon={Star} />
            </div>
          </div>

          {/* Courses */}
          <div className="mt-10">
            <h2 className="text-2xl font-bold text-gray-900">Courses by {name}</h2>
            <div className="mt-4">
              <CourseGrid
                courses={teacher.courses}
                linkFor={(course) => `/courses/${course.slug}`}
                emptyMessage="This instructor has not published any courses yet."
              />
            </div>
          </div>
        </div>
      </div>

      <Footer />
    </>
  );
}
