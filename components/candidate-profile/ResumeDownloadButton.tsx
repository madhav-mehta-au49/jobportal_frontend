// Resume Download Button - Main component for downloading candidate resumes
import React, { useState, useEffect } from 'react';
import { logger } from '@/app/lib/logger';
import {
  Button,
  useToast,
  useDisclosure,
  ButtonProps,
  Spinner,
  Tooltip,
} from '@chakra-ui/react';
import { DownloadIcon, RepeatIcon, LockIcon } from '@chakra-ui/icons';
import resumeDownloadService, { 
  DownloadStatusResponse, 
  DownloadResponse 
} from '../../services/resumeDownloadService';
import DownloadConfirmationModal from './DownloadConfirmationModal';

interface ResumeDownloadButtonProps extends Omit<ButtonProps, 'onClick'> {
  candidateId: number;
  candidateName: string;
  experienceLevel?: string;
  experienceYears?: number;
  source?: 'profile' | 'application';
  resumeUrl?: string;
  onDownloadStart?: () => void;
  onDownloadComplete?: (result: DownloadResponse) => void;
  onDownloadError?: (error: string) => void;
}

export const ResumeDownloadButton: React.FC<ResumeDownloadButtonProps> = ({
  candidateId,
  candidateName,
  experienceLevel = '',
  experienceYears,
  source = 'profile',
  resumeUrl,
  onDownloadStart,
  onDownloadComplete,
  onDownloadError,
  size = 'md',
  variant = 'solid',
  ...buttonProps
}) => {
  const [downloadStatus, setDownloadStatus] = useState<DownloadStatusResponse | null>(null);
  const [isLoadingStatus, setIsLoadingStatus] = useState(true);
  const [isDownloading, setIsDownloading] = useState(false);
  const toast = useToast();
  const { isOpen, onOpen, onClose } = useDisclosure();

  // Fetch download status on component mount
  useEffect(() => {
    const fetchDownloadStatus = async () => {
      try {
        setIsLoadingStatus(true);
        const status = await resumeDownloadService.checkDownloadStatus(candidateId);
        setDownloadStatus(status);
      } catch (error) {
        logger.error('Failed to fetch download status:', error);
        toast({
          title: 'Error',
          description: 'Failed to check download status',
          status: 'error',
          duration: 3000,
        });
      } finally {
        setIsLoadingStatus(false);
      }
    };

    fetchDownloadStatus();
  }, [candidateId, toast]);

  const handleDownloadClick = () => {
    if (!downloadStatus?.data.can_download) {
      toast({
        title: 'Cannot Download',
        description: downloadStatus?.data.reason || 'Resume download not available',
        status: 'warning',
        duration: 4000,
      });
      return;
    }

    // Show confirmation modal
    onOpen();
  };

  const handleConfirmDownload = async () => {
    try {
      setIsDownloading(true);
      onDownloadStart?.();

      // Call download API
      const result = await resumeDownloadService.downloadResume(candidateId, source);

      if (result.success && result.data) {
        // Show success message
        toast({
          title: 'Download Successful!',
          description: result.message,
          status: 'success',
          duration: 4000,
        });

        // Trigger browser download if resume URL is available
        if (result.data.resume_url) {
          await resumeDownloadService.downloadFile(result.data.resume_url, candidateName);
        } else if (resumeUrl) {
          await resumeDownloadService.downloadFile(resumeUrl, candidateName);
        }

        // Update download status
        const newStatus = await resumeDownloadService.checkDownloadStatus(candidateId);
        setDownloadStatus(newStatus);

        onDownloadComplete?.(result);
      } else {
        throw new Error(result.message || 'Download failed');
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Download failed';
      toast({
        title: 'Download Failed',
        description: errorMessage,
        status: 'error',
        duration: 5000,
      });
      onDownloadError?.(errorMessage);
    } finally {
      setIsDownloading(false);
      onClose();
    }
  };

  // Loading state while fetching status
  if (isLoadingStatus) {
    return (
      <Button
        leftIcon={<Spinner size="sm" />}
        isDisabled
        size={size}
        variant={variant}
        {...buttonProps}
      >
        Loading...
      </Button>
    );
  }

  // No download status available
  if (!downloadStatus) {
    return (
      <Button
        leftIcon={<LockIcon />}
        isDisabled
        size={size}
        variant={variant}
        colorScheme="gray"
        {...buttonProps}
      >
        Resume Unavailable
      </Button>
    );
  }

  const { data } = downloadStatus;

  // Get button properties based on download status
  const getButtonProps = () => {
    if (!data.can_download) {
      return {
        icon: <LockIcon />,
        text: 'Cannot Download',
        colorScheme: 'gray',
        isDisabled: true,
        tooltip: data.reason,
      };
    }

    switch (data.download_type) {
      case 'free':
        return {
          icon: <DownloadIcon />,
          text: 'Download (Free)',
          colorScheme: 'green',
          isDisabled: false,
          tooltip: `Free download available`,
        };
      
      case 'paid':
        return {
          icon: <DownloadIcon />,
          text: `Download (${data.points_required} pts)`,
          colorScheme: 'blue',
          isDisabled: false,
          tooltip: `Download for ${data.points_required} points`,
        };
      
      case 'redownload':
        return {
          icon: <RepeatIcon />,
          text: 'Re-access',
          colorScheme: 'teal',
          isDisabled: false,
          tooltip: data.toast_message || 'Re-access previously downloaded resume',
        };
      
      default:
        return {
          icon: <DownloadIcon />,
          text: 'Download',
          colorScheme: 'blue',
          isDisabled: false,
          tooltip: 'Download resume',
        };
    }
  };

  const buttonConfig = getButtonProps();

  const downloadButton = (
    <Button
      leftIcon={buttonConfig.icon}
      onClick={handleDownloadClick}
      isDisabled={buttonConfig.isDisabled}
      isLoading={isDownloading}
      loadingText="Downloading..."
      size={size}
      variant={variant}
      colorScheme={buttonConfig.colorScheme}
      {...buttonProps}
    >
      {buttonConfig.text}
    </Button>
  );

  return (
    <>
      {buttonConfig.tooltip ? (
        <Tooltip label={buttonConfig.tooltip} hasArrow>
          {downloadButton}
        </Tooltip>
      ) : (
        downloadButton
      )}

      {/* Download Confirmation Modal */}
      <DownloadConfirmationModal
        isOpen={isOpen}
        onClose={onClose}
        candidateName={candidateName}
        experienceLevel={experienceLevel}
        experienceYears={experienceYears}
        downloadType={data.download_type || 'paid'}
        pointsRequired={data.points_required || 0}
        remainingFreeDownloads={0} // Will be updated from API
        isLoading={isDownloading}
        onConfirm={handleConfirmDownload}
        toastMessage={data.toast_message}
        previousDownloadInfo={data.download_date ? {
          date: data.download_date,
          source: data.download_source || 'profile',
        } : undefined}
      />
    </>
  );
};

export default ResumeDownloadButton;