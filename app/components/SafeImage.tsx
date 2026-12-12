/**
 * SafeImage component for displaying images from backend storage
 * Uses regular <img> tag to avoid Next.js image optimization issues with api.joblumin.com
 * Falls back to placeholder on error
 */

import React from 'react';
import { logger } from '@/app/lib/logger';
import { formatImageUrl } from '@/app/utils/url-helpers';

interface SafeImageProps {
  src: string;
  alt: string;
  className?: string;
  fallback?: string;
  width?: number;
  height?: number;
  onError?: () => void;
  showErrorLog?: boolean;
}

export const SafeImage: React.FC<SafeImageProps> = ({
  src,
  alt,
  className = '',
  fallback = 'https://via.placeholder.com/300x300?text=No+Photo',
  width,
  height,
  onError,
  showErrorLog = false
}) => {
  const [imageSrc, setImageSrc] = React.useState(formatImageUrl(src));
  const [hasError, setHasError] = React.useState(false);

  const handleError = () => {
    if (showErrorLog) {
      logger.debug('🖼️ Image failed to load:', {
        originalSrc: src,
        formattedSrc: imageSrc,
        fallback
      });
    }
    
    setHasError(true);
    setImageSrc(fallback);
    onError?.();
  };

  const handleLoad = () => {
    if (showErrorLog && !hasError) {
      logger.debug('🖼️ Image loaded successfully:', imageSrc);
    }
  };

  // Reset error state if src changes
  React.useEffect(() => {
    setImageSrc(formatImageUrl(src));
    setHasError(false);
  }, [src]);

  const imgProps: React.ImgHTMLAttributes<HTMLImageElement> = {
    src: imageSrc,
    alt,
    className,
    onError: handleError,
    onLoad: handleLoad,
  };

  if (width) imgProps.width = width;
  if (height) imgProps.height = height;

  return <img {...imgProps} />;
};

export default SafeImage;
