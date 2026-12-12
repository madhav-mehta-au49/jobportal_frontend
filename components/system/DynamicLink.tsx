"use client";

import React from 'react';
import Link from 'next/link';
import { generateJobSlug, generateArticleUrl, generateEventUrl } from '@/app/utils/slug-utils';
import { FiExternalLink } from 'react-icons/fi';

// Types of entities we can link to
export type EntityType = 'job' | 'event' | 'article' | 'external';

// Base props for all links
interface BaseLinkProps {
  children?: React.ReactNode;
  className?: string;
  withIcon?: boolean;
  iconClassName?: string;
  target?: string;
  testId?: string;
}

// Job link props
interface JobLinkProps extends BaseLinkProps {
  type: 'job';
  id: string;
  title: string;
  company?: string;
}

// Event link props
interface EventLinkProps extends BaseLinkProps {
  type: 'event';
  id: string;
  title: string;
}

// Article link props
interface ArticleLinkProps extends BaseLinkProps {
  type: 'article';
  id: string;
  title: string;
}

// External link props
interface ExternalLinkProps extends BaseLinkProps {
  type: 'external';
  href: string;
}

// Union type of all link props
export type DynamicLinkProps = 
  | JobLinkProps 
  | EventLinkProps 
  | ArticleLinkProps 
  | ExternalLinkProps;

/**
 * DynamicLink Component
 * A reusable component for generating links to different entity types
 */
export const DynamicLink: React.FC<DynamicLinkProps> = (props) => {
  const { 
    children, 
    className = "", 
    withIcon = true, 
    iconClassName = "ml-1 h-4 w-4",
    testId 
  } = props;

  // Default target is _self unless specified
  const target = props.target || '_self';
  
  // Generate the URL based on the type of entity
  let href: string;
  
  switch (props.type) {
    case 'job':
      href = `/jobs/${props.id}/${generateJobSlug(props.title, props.company)}`;
      break;
    case 'event':
      href = generateEventUrl(props.id, props.title);
      break;
    case 'article':
      href = generateArticleUrl(props.id, props.title);
      break;
    case 'external':
      href = props.href;
      break;
    default:
      href = '#';
      break;
  }

  return (
    <Link 
      href={href}
      target={props.type === 'external' ? target : '_self'}
      className={className}
      data-testid={testId}
    >
      {children}
      {withIcon && props.type === 'external' && <FiExternalLink className={iconClassName} />}
    </Link>
  );
};

// Additional type-specific link components for convenience

export const JobLink: React.FC<Omit<JobLinkProps, 'type'>> = (props) => (
  <DynamicLink type="job" {...props} />
);

export const EventLink: React.FC<Omit<EventLinkProps, 'type'>> = (props) => (
  <DynamicLink type="event" {...props} />
);

export const ArticleLink: React.FC<Omit<ArticleLinkProps, 'type'>> = (props) => (
  <DynamicLink type="article" {...props} />
);

export const ExternalLink: React.FC<Omit<ExternalLinkProps, 'type'>> = (props) => (
  <DynamicLink type="external" {...props} />
);
