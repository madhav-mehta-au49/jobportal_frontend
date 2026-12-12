// ShareButton Component - Placeholder for Phase 5 short links feature
'use client';

import React from 'react';
import { logger } from '@/app/lib/logger';
import { Button } from '@/components/ui/button';
import { Share2 } from 'lucide-react';

interface ShareButtonProps {
  candidateSlug: string;
  className?: string;
  disabled?: boolean;
}

export const ShareButton: React.FC<ShareButtonProps> = ({
  candidateSlug,
  className,
  disabled = true, // Disabled until Phase 5 implementation
}) => {
  const handleShare = () => {
    // TODO: Phase 5 - Implement short link generation and sharing
    logger.debug('Share functionality will be implemented in Phase 5', candidateSlug);
  };

  return (
    <Button
      variant="outline"
      size="sm"
      onClick={handleShare}
      disabled={disabled}
      className={className}
      title="Share functionality coming in Phase 5"
    >
      <Share2 className="h-4 w-4 mr-2" />
      Share
    </Button>
  );
};

export default ShareButton;
