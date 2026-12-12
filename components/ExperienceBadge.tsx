import React from 'react';
import { getExperienceBadgeProps } from '@/utils/experienceUtils';

interface ExperienceBadgeProps {
  experience: string | null | undefined;
  className?: string;
}

const ExperienceBadge: React.FC<ExperienceBadgeProps> = ({ experience, className = '' }) => {
  const badgeProps = getExperienceBadgeProps(experience);
  
  return (
    <span 
      className={`${badgeProps.className} ${className}`}
      title={`Experience Level: ${badgeProps.level} (${badgeProps.points} points)`}
    >
      {badgeProps.text}
    </span>
  );
};

export default ExperienceBadge;
