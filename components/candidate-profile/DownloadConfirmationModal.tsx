// Download Confirmation Modal - Shows download confirmation with pricing and quota info
import React from 'react';
import {
  Modal,
  ModalOverlay,
  ModalContent,
  ModalHeader,
  ModalFooter,
  ModalBody,
  ModalCloseButton,
  Button,
  Text,
  VStack,
  HStack,
  Box,
  Alert,
  AlertIcon,
  Divider,
  useToast,
} from '@chakra-ui/react';
import { DownloadIcon, InfoIcon } from '@chakra-ui/icons';
import ExperienceBadge from './ExperienceBadge';

interface DownloadConfirmationModalProps {
  isOpen: boolean;
  onClose: () => void;
  candidateName: string;
  experienceLevel: string;
  experienceYears?: number;
  downloadType: 'free' | 'paid' | 'redownload';
  pointsRequired: number;
  remainingFreeDownloads: number;
  isLoading?: boolean;
  onConfirm: () => void;
  toastMessage?: string;
  previousDownloadInfo?: {
    date: string;
    source: 'profile' | 'application';
  };
}

export const DownloadConfirmationModal: React.FC<DownloadConfirmationModalProps> = ({
  isOpen,
  onClose,
  candidateName,
  experienceLevel,
  experienceYears,
  downloadType,
  pointsRequired,
  remainingFreeDownloads,
  isLoading = false,
  onConfirm,
  toastMessage,
  previousDownloadInfo,
}) => {
  const toast = useToast();

  const handleConfirm = () => {
    // Show toast message if it's a re-access
    if (toastMessage && downloadType === 'redownload') {
      toast({
        title: 'Resume Already Downloaded',
        description: toastMessage,
        status: 'info',
        duration: 5000,
        isClosable: true,
      });
    }
    
    onConfirm();
  };

  const getModalTitle = () => {
    switch (downloadType) {
      case 'free':
        return 'Download Resume (Free)';
      case 'paid':
        return 'Download Resume (Paid)';
      case 'redownload':
        return 'Re-access Resume';
      default:
        return 'Download Resume';
    }
  };

  const getActionButtonText = () => {
    switch (downloadType) {
      case 'free':
        return 'Download for Free';
      case 'paid':
        return `Download for ${pointsRequired} Points`;
      case 'redownload':
        return 'Re-access Resume';
      default:
        return 'Download';
    }
  };

  const getActionButtonColor = () => {
    switch (downloadType) {
      case 'free':
        return 'green';
      case 'paid':
        return 'blue';
      case 'redownload':
        return 'teal';
      default:
        return 'blue';
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} size="md" isCentered>
      <ModalOverlay />
      <ModalContent>
        <ModalHeader>{getModalTitle()}</ModalHeader>
        <ModalCloseButton />
        
        <ModalBody>
          <VStack spacing={4} align="stretch">
            {/* Candidate Info */}
            <Box>
              <Text fontWeight="bold" fontSize="lg" mb={2}>
                {candidateName}
              </Text>
              <ExperienceBadge 
                experienceLevel={experienceLevel} 
                experienceYears={experienceYears}
                showIcon
              />
            </Box>

            <Divider />

            {/* Re-download Information */}
            {downloadType === 'redownload' && previousDownloadInfo && (
              <Alert status="info" borderRadius="md">
                <AlertIcon />
                <Box>
                  <Text fontSize="sm">
                    <strong>Previously downloaded</strong> from {previousDownloadInfo.source} on{' '}
                    {new Date(previousDownloadInfo.date).toLocaleDateString()}
                  </Text>
                  <Text fontSize="sm" color="gray.600" mt={1}>
                    No additional charges will apply
                  </Text>
                </Box>
              </Alert>
            )}

            {/* Free Download Information */}
            {downloadType === 'free' && (
              <Alert status="success" borderRadius="md">
                <AlertIcon />
                <Box>
                  <Text fontSize="sm">
                    <strong>Free download available!</strong>
                  </Text>
                  <Text fontSize="sm" color="gray.600" mt={1}>
                    You have {remainingFreeDownloads} free downloads remaining today
                  </Text>
                </Box>
              </Alert>
            )}

            {/* Paid Download Information */}
            {downloadType === 'paid' && (
              <Alert status="warning" borderRadius="md">
                <AlertIcon />
                <Box>
                  <Text fontSize="sm">
                    <strong>{pointsRequired} points will be deducted</strong> from your wallet
                  </Text>
                  <Text fontSize="sm" color="gray.600" mt={1}>
                    No free downloads remaining ({remainingFreeDownloads} left)
                  </Text>
                </Box>
              </Alert>
            )}

            {/* Experience-based Pricing Info */}
            <Box bg="gray.50" p={3} borderRadius="md">
              <HStack spacing={2} mb={2}>
                <InfoIcon color="blue.500" boxSize={4} />
                <Text fontSize="sm" fontWeight="medium">
                  Experience-based Pricing
                </Text>
              </HStack>
              <VStack spacing={1} align="start" fontSize="xs" color="gray.600">
                <Text>• Fresher: Free</Text>
                <Text>• 0-2 years: 5 points</Text>
                <Text>• 2-5 years: 10 points</Text>
                <Text>• 5-10 years: 15 points</Text>
                <Text>• 10+ years: 20 points</Text>
              </VStack>
            </Box>
          </VStack>
        </ModalBody>

        <ModalFooter>
          <Button variant="ghost" mr={3} onClick={onClose} isDisabled={isLoading}>
            Cancel
          </Button>
          <Button
            colorScheme={getActionButtonColor()}
            onClick={handleConfirm}
            isLoading={isLoading}
            loadingText="Processing..."
            leftIcon={<DownloadIcon />}
          >
            {getActionButtonText()}
          </Button>
        </ModalFooter>
      </ModalContent>
    </Modal>
  );
};

export default DownloadConfirmationModal;