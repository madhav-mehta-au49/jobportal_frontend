// PublicCandidateCard Component - Card for candidate listing with unlock functionality
'use client';

import React, { memo } from 'react';
import Link from 'next/link';
import { PublicCandidate } from '@/types/publicCandidate';
import { useCandidateUnlock } from '@/hooks/publicCandidate';
import { Card, CardContent, CardFooter, CardHeader } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { UnlockStateBadge } from './UnlockStateBadge';
import {
  MapPin,
  Briefcase,
  GraduationCap,
  Mail,
  Phone,
  ExternalLink,
  Unlock,
  Loader2,
} from 'lucide-react';

interface PublicCandidateCardProps {
  candidate: PublicCandidate;
  onUnlockClick?: (candidateId: number) => void;
  showUnlockButton?: boolean;
  className?: string;
}

export const PublicCandidateCard: React.FC<PublicCandidateCardProps> = ({
  candidate,
  onUnlockClick,
  showUnlockButton = true,
  className,
}) => {
  const {
    isUnlocked,
    unlockCost,
    canAfford,
    balanceDifference,
    isCheckingStatus,
    isCheckingPricing,
    isUnlocking,
    unlock,
  } = useCandidateUnlock(candidate.id);

  // Determine unlock state
  const getUnlockState = () => {
    if (isUnlocked) return 'unlocked';
    if (!canAfford) return 'insufficient-points';
    return 'locked';
  };

  // Handle unlock button click
  const handleUnlock = () => {
    if (onUnlockClick) {
      onUnlockClick(candidate.id);
    } else {
      unlock();
    }
  };

  // Format experience display
  const getExperienceDisplay = () => {
    const type = candidate.experience_type?.toLowerCase();
    if (type === 'fresher' || candidate.relevant_experience === '0') {
      return 'Fresher';
    }
    return candidate.relevant_experience || 'Not specified';
  };

  return (
    <Card className={`hover:shadow-lg transition-shadow ${className || ''}`}>
      <CardHeader className="pb-3">
        <div className="flex justify-between items-start">
          <div className="flex-1">
            <Link
              href={`/user/candidate/${candidate.slug}`}
              className="hover:underline"
            >
              <h3 className="text-xl font-semibold text-gray-900">
                {candidate.first_name} {candidate.last_name}
              </h3>
            </Link>
            {candidate.current_job_title && (
              <p className="text-sm text-gray-600 mt-1">{candidate.current_job_title}</p>
            )}
          </div>
          <UnlockStateBadge state={getUnlockState()} />
        </div>
      </CardHeader>

      <CardContent className="space-y-3">
        {/* Location */}
        {candidate.location && (
          <div className="flex items-center text-sm text-gray-600">
            <MapPin className="h-4 w-4 mr-2 text-gray-400" />
            <span>
              {candidate.location}
              {candidate.willing_to_relocate && (
                <Badge variant="outline" className="ml-2 text-xs">
                  Open to relocate
                </Badge>
              )}
            </span>
          </div>
        )}

        {/* Experience */}
        <div className="flex items-center text-sm text-gray-600">
          <Briefcase className="h-4 w-4 mr-2 text-gray-400" />
          <span>{getExperienceDisplay()}</span>
        </div>

        {/* Education */}
        {candidate.educations && candidate.educations.length > 0 && candidate.educations[0] && (
          <div className="flex items-center text-sm text-gray-600">
            <GraduationCap className="h-4 w-4 mr-2 text-gray-400" />
            <span>{candidate.educations[0].degree} - {candidate.educations[0].institution}</span>
          </div>
        )}

        {/* Contact Info - Masked or Revealed */}
        <div className="space-y-2 pt-2 border-t">
          <div className="flex items-center text-sm">
            <Mail className="h-4 w-4 mr-2 text-gray-400" />
            <span className={isUnlocked ? 'text-gray-900' : 'text-gray-400'}>
              {candidate.email || 'Email hidden'}
            </span>
          </div>
          <div className="flex items-center text-sm">
            <Phone className="h-4 w-4 mr-2 text-gray-400" />
            <span className={isUnlocked ? 'text-gray-900' : 'text-gray-400'}>
              {candidate.phone || 'Phone hidden'}
            </span>
          </div>
        </div>

        {/* Skills Preview */}
        {candidate.skills && candidate.skills.length > 0 && (
          <div className="flex flex-wrap gap-1 pt-2">
            {candidate.skills.slice(0, 5).map((skill) => (
              <Badge key={skill.id} variant="secondary" className="text-xs">
                {skill.name}
              </Badge>
            ))}
            {candidate.skills.length > 5 && (
              <Badge variant="outline" className="text-xs">
                +{candidate.skills.length - 5} more
              </Badge>
            )}
          </div>
        )}
      </CardContent>

      <CardFooter className="flex justify-between items-center pt-4 border-t">
        <Link href={`/user/candidate/${candidate.slug}`}>
          <Button variant="outline" size="sm">
            <ExternalLink className="h-4 w-4 mr-2" />
            View Profile
          </Button>
        </Link>

        {showUnlockButton && !isUnlocked && (
          <Button
            onClick={handleUnlock}
            disabled={!canAfford || isUnlocking || isCheckingStatus || isCheckingPricing}
            size="sm"
            variant={canAfford ? 'default' : 'destructive'}
          >
            {isUnlocking ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Unlocking...
              </>
            ) : (
              <>
                <Unlock className="h-4 w-4 mr-2" />
                Unlock ({unlockCost || '...'} pts)
              </>
            )}
          </Button>
        )}

        {!canAfford && !isUnlocked && unlockCost && (
          <p className="text-xs text-red-600">
            Need {Math.abs(balanceDifference || 0)} more points
          </p>
        )}
      </CardFooter>
    </Card>
  );
};

// Custom comparison function for React.memo
const arePropsEqual = (prevProps: PublicCandidateCardProps, nextProps: PublicCandidateCardProps): boolean => {
  return (
    prevProps.candidate.id === nextProps.candidate.id &&
    prevProps.candidate.name === nextProps.candidate.name &&
    prevProps.candidate.unlock_status === nextProps.candidate.unlock_status &&
    prevProps.showUnlockButton === nextProps.showUnlockButton &&
    prevProps.onUnlockClick === nextProps.onUnlockClick
  );
};

export default memo(PublicCandidateCard, arePropsEqual);
