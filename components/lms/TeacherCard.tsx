import React from 'react';
import Link from 'next/link';
import { BookOpen, GraduationCap, Star } from 'lucide-react';
import type { LmsTeacherPublic } from '@/types/lms';
import DefaultAvatar from '@/components/DefaultAvatar';

interface TeacherCardProps {
  teacher: LmsTeacherPublic;
  link?: string;
}

/** Teacher directory card (P4). */
const TeacherCard: React.FC<TeacherCardProps> = ({ teacher, link }) => {
  const content = (
    <div className="group flex flex-col items-center rounded-xl border border-gray-200 bg-white p-6 text-center shadow-sm transition-all hover:shadow-lg">
      <DefaultAvatar name={teacher.name ?? undefined} size="xl" type="candidate" />
      <h3 className="mt-4 text-base font-semibold text-gray-900 group-hover:text-teal-700">
        {teacher.name ?? 'Instructor'}
      </h3>

      {teacher.avg_rating > 0 && (
        <div className="mt-1 flex items-center gap-1 text-xs text-gray-600">
          <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
          <span className="font-semibold text-gray-900">{teacher.avg_rating.toFixed(1)}</span>
        </div>
      )}

      {teacher.bio_short && (
        <p className="mt-2 line-clamp-3 text-sm text-gray-500">{teacher.bio_short}</p>
      )}

      <div className="mt-4 flex items-center gap-4 border-t border-gray-100 pt-3 text-xs text-gray-500">
        <span className="flex items-center gap-1">
          <BookOpen className="h-3.5 w-3.5" />
          {teacher.course_count} courses
        </span>
        <span className="flex items-center gap-1">
          <GraduationCap className="h-3.5 w-3.5" />
          {teacher.student_count} students
        </span>
      </div>
    </div>
  );

  if (link) {
    return <Link href={link}>{content}</Link>;
  }

  return content;
};

export default TeacherCard;
