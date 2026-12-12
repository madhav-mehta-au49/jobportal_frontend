import React from 'react';
import type { LmsCourseCard, LmsCourseDetail } from '@/types/lms';
import CourseCard from '@/components/lms/CourseCard';

interface CourseGridProps {
  courses: Array<LmsCourseCard | LmsCourseDetail>;
  linkFor?: (course: LmsCourseCard | LmsCourseDetail) => string;
  emptyMessage?: string;
}

/** Responsive grid of course cards. */
const CourseGrid: React.FC<CourseGridProps> = ({ courses, linkFor, emptyMessage = 'No courses found.' }) => {
  if (courses.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-gray-300 bg-white py-16 text-center">
        <p className="text-sm text-gray-500">{emptyMessage}</p>
      </div>
    );
  }

  return (
    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {courses.map((course) => (
        <CourseCard key={course.id} course={course} link={linkFor ? linkFor(course) : undefined} />
      ))}
    </div>
  );
};

export default CourseGrid;
