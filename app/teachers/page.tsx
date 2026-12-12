import { Metadata } from 'next';
import { logger } from '@/app/lib/logger';
import { catalogApi } from '@/services/lms';
import type { LmsTeacherPublic } from '@/types/lms';
import TeacherCard from '@/components/lms/TeacherCard';
import Breadcrumb from '@/components/Breadcrumb';
import Header from '@/app/web/components/header';
import { EmployeeHeader } from '@/components/EmployeeHeader';
import SubHeader from '@/components/subheader';
import Footer from '@/components/footer';

export const metadata: Metadata = {
  title: 'Instructors — JobLumin',
  description:
    'Meet the expert instructors teaching courses on JobLumin. Learn from industry professionals with hands-on experience.',
  alternates: { canonical: 'https://joblumin.com/teachers' },
  openGraph: {
    title: 'Instructors — JobLumin',
    description: 'Meet the expert instructors teaching courses on JobLumin.',
    type: 'website',
    siteName: 'JobLumin',
  },
};

export const revalidate = 300;

async function getTeachers(): Promise<LmsTeacherPublic[]> {
  try {
    const res = await catalogApi.getTeachers();
    return res.data;
  } catch (err) {
    logger.error('LMS teachers fetch failed:', err);
    return [];
  }
}

export default async function TeachersPage() {
  const teachers = await getTeachers();

  return (
    <>
      <Header />
      <EmployeeHeader />
      <SubHeader />

      <div className="min-h-screen bg-gradient-to-br from-joblumin-bg-light to-white">
        <div className="mx-auto max-w-[1200px] px-5 py-10 lg:py-14">
          <Breadcrumb items={[{ name: 'Instructors', current: true }]} className="mb-4" />
          <h1 className="text-3xl font-bold text-joblumin-text-primary lg:text-4xl">
            Our Instructors
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-joblumin-text-muted">
            Learn directly from experienced professionals who have built real products and
            careers in their fields.
          </p>

          <div className="mt-10">
            {teachers.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-gray-300 bg-white py-16 text-center">
                <p className="text-sm text-gray-500">No instructors yet. Check back soon.</p>
              </div>
            ) : (
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {teachers.map((teacher) => (
                  <TeacherCard
                    key={teacher.id}
                    teacher={teacher}
                    link={`/teachers/${teacher.id}`}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      <Footer />
    </>
  );
}
