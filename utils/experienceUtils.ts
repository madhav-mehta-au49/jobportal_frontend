// Experience utility functions for consistent experience badge display
export interface ExperienceData {
  level: string;
  years: number;
  badge: string;
  points: number;
}

/**
 * Parse experience string from candidate data
 */
export const parseExperienceString = (experienceStr: string | null | undefined): ExperienceData => {
  if (!experienceStr || typeof experienceStr !== 'string') {
    return {
      level: 'Fresher',
      years: 0,
      badge: 'Fresher',
      points: 0
    };
  }

  const cleanExp = experienceStr.toLowerCase().trim();
  
  // Handle "fresher" explicitly
  if (cleanExp.includes('fresher') || cleanExp === '0' || cleanExp === '0 years') {
    return {
      level: 'Fresher',
      years: 0,
      badge: 'Fresher',
      points: 0
    };
  }

  // Extract numeric values from strings like "4 years", "2.5 years", "1-2 years", etc.
  const yearMatch = cleanExp.match(/(\d+(?:\.\d+)?)/);
  const monthMatch = cleanExp.match(/(\d+)\s*month/i);

  let years = 0;

  if (yearMatch && yearMatch[1]) {
    years = parseFloat(yearMatch[1]);
  } else if (monthMatch && monthMatch[1]) {
    years = parseInt(monthMatch[1], 10) / 12;
  }

  // Generate badge text
  let badge = '';
  if (years === 0) {
    badge = 'Fresher';
  } else if (years === 1) {
    badge = '1 year experienced';
  } else if (years >= 10) {
    badge = `${Math.floor(years)}+ years experienced`;
  } else {
    badge = `${years} years experienced`;
  }

  // Determine pricing tier and points
  let level = '';
  let points = 0;

  if (years === 0) {
    level = 'Fresher';
    points = 0;
  } else if (years < 2) {
    level = '0-2 years';
    points = 5;
  } else if (years < 5) {
    level = '2-5 years';
    points = 10;
  } else if (years < 10) {
    level = '5-10 years';
    points = 15;
  } else {
    level = '10+ years';
    points = 20;
  }

  return {
    level,
    years,
    badge,
    points
  };
};

/**
 * Get experience badge component props
 */
export const getExperienceBadgeProps = (experienceStr: string | null | undefined) => {
  const data = parseExperienceString(experienceStr);
  
  // Define colors based on experience level
  const getBadgeColor = (years: number) => {
    if (years === 0) return 'bg-green-100 text-green-800 border-green-200'; // Fresher - Green
    if (years < 2) return 'bg-blue-100 text-blue-800 border-blue-200';     // 0-2 years - Blue
    if (years < 5) return 'bg-yellow-100 text-yellow-800 border-yellow-200'; // 2-5 years - Yellow
    if (years < 10) return 'bg-orange-100 text-orange-800 border-orange-200'; // 5-10 years - Orange
    return 'bg-red-100 text-red-800 border-red-200';                       // 10+ years - Red
  };

  return {
    text: data.badge,
    className: `inline-flex items-center px-2 py-1 rounded-full text-xs font-medium border ${getBadgeColor(data.years)}`,
    level: data.level,
    years: data.years,
    points: data.points
  };
};
