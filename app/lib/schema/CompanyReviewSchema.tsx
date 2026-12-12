import React from 'react';

export interface ReviewData {
  author: string;
  reviewRating: {
    ratingValue: number;
    bestRating: number;
  };
  reviewBody: string;
  datePublished: string;
}

export interface CompanyReviewsData {
  companyName: string;
  aggregateRating?: {
    ratingValue: number;
    reviewCount: number;
    bestRating?: number;
  };
  reviews: ReviewData[];
}

interface ReviewSchemaProps {
  companyData: CompanyReviewsData;
}

export function generateCompanyReviewSchema(companyData: CompanyReviewsData) {
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://joblumin.com';

  const schema: any = {
    "@context": "https://schema.org",
    "@type": "Organization",
    "name": companyData.companyName,
    "url": baseUrl
  };

  // Add aggregate rating if available
  if (companyData.aggregateRating && companyData.aggregateRating.reviewCount > 0) {
    schema.aggregateRating = {
      "@type": "AggregateRating",
      "ratingValue": companyData.aggregateRating.ratingValue,
      "reviewCount": companyData.aggregateRating.reviewCount,
      "bestRating": companyData.aggregateRating.bestRating || 5
    };
  }

  // Add individual reviews
  if (companyData.reviews && companyData.reviews.length > 0) {
    schema.review = companyData.reviews.map(review => ({
      "@type": "Review",
      "author": {
        "@type": "Person",
        "name": review.author
      },
      "reviewRating": {
        "@type": "Rating",
        "ratingValue": review.reviewRating.ratingValue,
        "bestRating": review.reviewRating.bestRating || 5
      },
      "reviewBody": review.reviewBody,
      "datePublished": review.datePublished
    }));
  }

  return schema;
}

export function CompanyReviewSchema({ companyData }: ReviewSchemaProps) {
  if (!companyData || !companyData.companyName) {
    return null;
  }

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{
        __html: JSON.stringify(generateCompanyReviewSchema(companyData))
      }}
    />
  );
}

export default CompanyReviewSchema;
