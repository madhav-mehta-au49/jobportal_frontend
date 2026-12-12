// UnlockStateBadge Component - Visual indicator for candidate unlock state
import React from 'react';
import { Badge } from '@/components/ui/badge';
import { Lock, Unlock, AlertCircle } from 'lucide-react';

export type UnlockState = 'locked' | 'unlocked' | 'insufficient-points';

interface UnlockStateBadgeProps {
  state: UnlockState;
  className?: string;
}

export const UnlockStateBadge: React.FC<UnlockStateBadgeProps> = ({
  state,
  className,
}) => {
  const badgeConfig = {
    locked: {
      variant: 'outline' as const,
      icon: Lock,
      text: 'Locked',
      className: 'border-gray-300 text-gray-600',
    },
    unlocked: {
      variant: 'success' as const,
      icon: Unlock,
      text: 'Unlocked',
      className: 'bg-green-100 text-green-800 border-green-200',
    },
    'insufficient-points': {
      variant: 'destructive' as const,
      icon: AlertCircle,
      text: 'Insufficient Points',
      className: 'bg-red-100 text-red-800 border-red-200',
    },
  };

  const config = badgeConfig[state];
  const IconComponent = config.icon;

  return (
    <Badge
      variant={config.variant}
      className={`flex items-center gap-1 ${config.className} ${className || ''}`}
    >
      <IconComponent className="h-3 w-3" />
      <span>{config.text}</span>
    </Badge>
  );
};

export default UnlockStateBadge;
