import React from 'react';
import Link from 'next/link';
import { Star, Users } from 'lucide-react';
import type { LmsCourseCard, LmsCourseDetail } from '@/types/lms';
import DefaultAvatar from '@/components/DefaultAvatar';
import { formatPrice } from '@/services/lms';

interface CourseCardProps {
  course: LmsCourseCard | LmsCourseDetail;
  link?: string;
}

const levelStyles: Record<string, string> = {
  beginner: 'bg-green-100 text-green-700',
  intermediate: 'bg-blue-100 text-blue-700',
  advanced: 'bg-purple-100 text-purple-700',
  all: 'bg-gray-100 text-gray-700',
};

/** Reusable course card for catalog, teacher profiles and my-courses. */
const CourseCard: React.FC<CourseCardProps> = ({ course, link }) => {
  // ponytail: P1 cards carry no discount_flag — fall back to price comparison.
  const discount =
    course.discounted_price != null &&
    course.discounted_price > 0 &&
    course.discounted_price < course.price;

  const instructors =
    course.instructors && course.instructors.length > 0
      ? course.instructors
      : course.teacher
        ? [{ id: course.teacher.id, name: course.teacher.name, avatar: course.teacher.avatar }]
        : [];
  const primaryName = instructors[0]?.name ?? 'Instructor';
  const extraCount = instructors.length > 1 ? instructors.length - 1 : 0;

  const content = (
    <div className="group flex flex-col overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm transition-all hover:shadow-lg">
      {/* Thumbnail — gradient block behind, img hides on error to reveal it */}
      <div className="relative aspect-video w-full bg-gradient-to-br from-teal-500 to-blue-600">
        {course.thumbnail_url && (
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
        {course.type !== 'recorded' && (
          <span className="absolute top-2 left-2 rounded-full bg-black/60 px-2 py-0.5 text-xs font-medium text-white">
            {course.type === 'live' ? 'Live' : 'Stream'}
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col gap-2 p-4">
        {course.category && (
          <span className="text-xs font-medium uppercase tracking-wide text-teal-600">
            {course.category.name}
          </span>
        )}

        <h3 className="line-clamp-2 text-sm font-semibold text-gray-900 group-hover:text-teal-700">
          {course.title}
        </h3>

        {/* Rating */}
        {course.avg_rating > 0 && (
          <div className="flex items-center gap-1 text-xs text-gray-600">
            <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
            <span className="font-semibold text-gray-900">{course.avg_rating.toFixed(1)}</span>
            <span>({course.rating_count})</span>
          </div>
        )}

        {/* Level + language badges */}
        <div className="flex flex-wrap items-center gap-1.5">
          <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${levelStyles[course.level] ?? levelStyles.all}`}>
            {course.level}
          </span>
          {course.language && (
            <span className="rounded-full bg-gray-100 px-2 py-0.5 text-xs font-medium capitalize text-gray-600">
              {course.language}
            </span>
          )}
        </div>

        {/* Price */}
        <div className="flex items-center gap-2">
          <span className="text-lg font-bold text-gray-900">
            {formatPrice(
              course.is_free
                ? 0
                : discount && course.discounted_price != null
                  ? course.discounted_price
                  : course.price
            )}
          </span>
          {discount && (
            <span className="text-sm text-gray-400 line-through">{formatPrice(course.price)}</span>
          )}
        </div>

        {/* Footer row */}
        <div className="mt-auto flex items-center justify-between border-t border-gray-100 pt-3 text-xs text-gray-500">
          <div className="flex items-center gap-1.5">
            <Users className="h-3.5 w-3.5" />
            <span>{course.enrollment_count} enrolled</span>
          </div>
          <div className="flex items-center gap-1.5">
            <DefaultAvatar name={primaryName} size="sm" type="company" />
            <span className="max-w-[8rem] truncate font-medium text-gray-700">
              {primaryName}
              {extraCount > 0 ? ` +${extraCount}` : ''}
            </span>
          </div>
        </div>
      </div>
    </div>
  );

  if (link) {
    return <Link href={link}>{content}</Link>;
  }

  return content;
};

export default CourseCard;
