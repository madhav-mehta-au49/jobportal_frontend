import { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { logger } from '@/app/lib/logger';
import { catalogApi } from '@/services/lms';
import type { LmsCourseDetail, LmsCourseFaq } from '@/types/lms';
import CourseDetailClient from '@/components/lms/CourseDetailClient';
import JSONLDScript from '@/components/lms/JSONLDScript';

interface CourseDetailPageProps {
  params: Promise<{ slug: string }>;
}

// SEO meta fields live on lms_courses (07-seo-strategy §7.5) but are not in the
// frozen P2 DTO — keep them as optional so TS stays green without touching types/lms.ts.
type CourseDetailWithSeo = LmsCourseDetail & {
  meta_title?: string | null;
  meta_description?: string | null;
  meta_keywords?: string | null;
  og_image?: string | null;
};

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://joblumin.com';

export const revalidate = 300;

async function getCourse(slug: string): Promise<CourseDetailWithSeo | null> {
  try {
    return await catalogApi.getCourseDetail(slug);
  } catch (err) {
    logger.error(`LMS course detail fetch failed for "${slug}":`, err);
    return null;
  }
}

export async function generateMetadata({ params }: CourseDetailPageProps): Promise<Metadata> {
  const { slug } = await params;
  const course = await getCourse(slug);

  if (!course) {
    return { title: 'Course Not Found — JobLumin' };
  }

  const title = course.meta_title || course.title;
  const description =
    course.meta_description ||
    course.short_description ||
    `Enroll in ${course.title} on JobLumin and learn from expert instructors.`;

  const ogImage = course.og_image || course.thumbnail_url || undefined;

  return {
    title: `${title} — JobLumin`,
    description,
    keywords: course.meta_keywords || undefined,
    alternates: { canonical: `${SITE_URL}/courses/${slug}` },
    openGraph: {
      title: `${title} — JobLumin`,
      description,
      type: 'website',
      siteName: 'JobLumin',
      images: ogImage ? [{ url: ogImage }] : undefined,
    },
    twitter: {
      card: 'summary_large_image',
      title: `${title} — JobLumin`,
      description,
      images: ogImage ? [ogImage] : undefined,
    },
  };
}

function buildCourseSchema(course: CourseDetailWithSeo) {
  const schema: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'Course',
    name: course.title,
    description:
      course.meta_description ||
      course.short_description ||
      course.description ||
      `${course.title} course on JobLumin`,
    url: `${SITE_URL}/courses/${course.slug}`,
    provider: {
      '@type': 'Organization',
      name: 'JobLumin',
    },
  };

  schema.image = course.thumbnail_url ?? undefined;
  schema.inLanguage = course.language ?? undefined;

  schema.offers = {
    '@type': 'Offer',
    price: course.is_free ? 0 : (course.effective_price ?? course.price) / 100,
    priceCurrency: 'INR',
    availability: 'https://schema.org/InStock',
  };

  if (course.rating_count > 0) {
    schema.aggregateRating = {
      '@type': 'AggregateRating',
      ratingValue: course.avg_rating,
      reviewCount: course.rating_count,
    };
  }

  if (course.teacher?.name) {
    schema.instructor = {
      '@type': 'Person',
      name: course.teacher.name,
      url: `${SITE_URL}/teachers/${course.teacher.id}`,
    };
  }

  if (course.type !== 'recorded' && course.batches.length > 0) {
    const batch = course.batches[0];
    if (!batch) return schema;
    schema.hasCourseInstance = {
      '@type': 'CourseInstance',
      courseMode: course.type === 'live' ? 'Live' : 'Online',
      startDate: batch.start_date ?? undefined,
      endDate: batch.end_date ?? undefined,
      eventStatus: 'https://schema.org/EventScheduled',
      eventAttendanceMode: 'https://schema.org/OnlineEventAttendanceMode',
    };
  }

  return schema;
}

function buildFaqSchema(course: CourseDetailWithSeo) {
  const faqs = (course.faqs ?? []) as Array<LmsCourseFaq | string>;
  const valid = faqs.filter(
    (f): f is LmsCourseFaq =>
      typeof f === 'object' && f !== null && typeof f.question === 'string'
  );
  if (valid.length === 0) return null;

  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: valid.map((faq) => ({
      '@type': 'Question',
      name: faq.question,
      acceptedAnswer: { '@type': 'Answer', text: faq.answer },
    })),
  };
}

export default async function CourseDetailPage({ params }: CourseDetailPageProps) {
  const { slug } = await params;
  const course = await getCourse(slug);

  if (!course) {
    notFound();
  }

  const faqSchema = buildFaqSchema(course);

  return (
    <>
      <JSONLDScript data={buildCourseSchema(course)} />
      {faqSchema && <JSONLDScript data={faqSchema} />}
      <CourseDetailClient course={course} />
    </>
  );
}
