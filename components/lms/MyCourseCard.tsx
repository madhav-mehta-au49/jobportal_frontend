import React from 'react';
import Link from 'next/link';
import { PlayCircle } from 'lucide-react';
import type { LmsEnrollment } from '@/types/lms';

interface MyCourseCardProps {
  enrollment: LmsEnrollment;
}

const typeLabel: Record<string, string> = {
  recorded: 'Recorded',
  live: 'Live',
  stream: 'Stream',
};

/** S1 enrollment card — thumbnail, progress, title, level/language meta + CTA. */
const MyCourseCard: React.FC<MyCourseCardProps> = ({ enrollment }) => {
  const { course, batch, progress_percent } = enrollment;

  const href =
    course?.type === 'recorded' && course?.slug
      ? `/courses/${course.slug}/learn`
      : course?.slug
        ? `/courses/${course.slug}`
        : batch
          ? `/my-batches/${batch.id}`
          : null;

  const completed = progress_percent >= 100;

  return (
    <div className="flex flex-col overflow-hidden rounded-xl border border-[#BCC9C6] bg-white shadow-sm transition-shadow hover:shadow-md">
      {/* Thumbnail — gradient placeholder behind, img hides on error to reveal it */}
      <div className="relative aspect-video w-full bg-gradient-to-br from-teal-600 to-blue-600">
        {course?.thumbnail_url && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={course.thumbnail_url}
            alt={course.title}
            className="absolute inset-0 h-full w-full object-cover"
            onError={(e) => {
              e.currentTarget.style.display = 'none';
            }}
          />
        )}
        <span className="absolute top-2 left-2 rounded bg-white/90 px-2 py-0.5 text-xs font-medium capitalize text-[#121C28]">
          {typeLabel[course?.type ?? ''] ?? 'Course'}
        </span>
      </div>

      <div className="flex flex-1 flex-col p-5">
        {/* Progress */}
        <div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[#3D4947]">Progress</span>
            <span className="text-xs font-medium text-[#3D4947]">{progress_percent}% complete</span>
          </div>
          <div
            className="mt-2 h-1.5 w-full overflow-hidden rounded bg-gray-200"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={progress_percent}
            aria-label={`${progress_percent}% complete`}
          >
            <div
              className="h-full rounded bg-[#00685F]"
              style={{ width: `${Math.min(100, Math.max(0, progress_percent))}%` }}
            />
          </div>
        </div>

        <h3 className="mt-4 line-clamp-2 text-base font-bold text-[#121C28]">
          {course?.title ?? 'Course'}
        </h3>

        {course?.instructors && course.instructors.length > 0 && (
          <p className="mt-1 text-xs font-medium text-[#3D4947]">
            {course.instructors
              .map((i) => i.name ?? 'Instructor')
              .slice(0, 2)
              .join(', ')}
            {course.instructors.length > 2 ? ` +${course.instructors.length - 2}` : ''}
          </p>
        )}

        {/* Level + language meta */}
        {(course?.level || course?.language) && (
          <div className="mt-3 flex flex-wrap items-center gap-1.5">
            {course?.level && (
              <span className="rounded-full bg-[#00685F]/10 px-2.5 py-0.5 text-xs font-medium capitalize text-[#00685F]">
                {course.level}
              </span>
            )}
            {course?.language && (
              <span className="rounded-full bg-gray-100 px-2.5 py-0.5 text-xs font-medium capitalize text-[#3D4947]">
                {course.language}
              </span>
            )}
          </div>
        )}

        {/* CTA */}
        <div className="mt-auto pt-5">
          {completed ? (
            <Link
              href={href ?? `/courses/${course?.slug ?? ''}`}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-[#BCC9C6] px-4 py-2 text-sm font-semibold text-[#121C28] transition-colors hover:border-[#00685F] hover:text-[#00685F] focus:outline-none focus:ring-2 focus:ring-teal-500 focus:ring-offset-2"
            >
              Review Course
            </Link>
          ) : course?.type === 'recorded' ? (
            <Link
              href={href ?? `/courses/${course?.slug ?? ''}`}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-teal-600 to-blue-600 px-4 py-2 text-sm font-semibold text-white transition-opacity hover:opacity-90 focus:outline-none focus:ring-2 focus:ring-teal-500 focus:ring-offset-2"
            >
              <PlayCircle className="h-4 w-4" aria-hidden="true" />
              Continue Learning
            </Link>
          ) : (
            <Link
              href={href ?? `/courses/${course?.slug ?? ''}`}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-[#BCC9C6] px-4 py-2 text-sm font-semibold text-[#121C28] transition-colors hover:border-[#00685F] hover:text-[#00685F] focus:outline-none focus:ring-2 focus:ring-teal-500 focus:ring-offset-2"
            >
              View Course
            </Link>
          )}
        </div>
      </div>
    </div>
  );
};

export default MyCourseCard;