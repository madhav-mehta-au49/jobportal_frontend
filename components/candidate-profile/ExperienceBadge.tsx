// Experience Badge Component - Shows candidate experience level with appropriate styling
import React from 'react';
import { Badge, BadgeProps } from '@chakra-ui/react';

interface ExperienceBadgeProps extends Omit<BadgeProps, 'children'> {
  experienceLevel: string;
  experienceYears?: number;
  showIcon?: boolean;
}

export const ExperienceBadge: React.FC<ExperienceBadgeProps> = ({
  experienceLevel,
  experienceYears,
  showIcon = false,
  ...badgeProps
}) => {
  // Determine badge color and icon based on experience level
  const getBadgeProps = (level: string, years?: number) => {
    const normalizedLevel = level.toLowerCase();
    
    if (normalizedLevel === 'fresher' || years === 0) {
      return {
        colorScheme: 'green',
        label: 'Fresher',
        icon: '🌱',
      };
    }
    
    if (years !== undefined) {
      if (years <= 2) {
        return {
          colorScheme: 'blue',
          label: `${years} year${years !== 1 ? 's' : ''} experienced`,
          icon: '👨‍💻',
        };
      } else if (years <= 5) {
        return {
          colorScheme: 'purple',
          label: `${years} years experienced`,
          icon: '🚀',
        };
      } else if (years <= 10) {
        return {
          colorScheme: 'orange',
          label: `${years} years experienced`,
          icon: '⭐',
        };
      } else {
        return {
          colorScheme: 'red',
          label: `${years}+ years experienced`,
          icon: '🏆',
        };
      }
    }
    
    // Fallback for text-based experience levels
    if (normalizedLevel.includes('experienced')) {
      return {
        colorScheme: 'blue',
        label: level,
        icon: '👨‍💻',
      };
    }
    
    return {
      colorScheme: 'gray',
      label: level || 'Experience not specified',
      icon: '❓',
    };
  };

  const { colorScheme, label, icon } = getBadgeProps(experienceLevel, experienceYears);

  return (
    <Badge
      colorScheme={colorScheme}
      variant="subtle"
      fontSize="sm"
      px={2}
      py={1}
      borderRadius="md"
      fontWeight="medium"
      {...badgeProps}
    >
      {showIcon && <span style={{ marginRight: '4px' }}>{icon}</span>}
      {label}
    </Badge>
  );
};

export default ExperienceBadge;