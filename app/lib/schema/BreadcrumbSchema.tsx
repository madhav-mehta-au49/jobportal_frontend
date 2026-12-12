import React from 'react';

export interface BreadcrumbSchemaItem {
  name: string;
  url: string;
  position: number;
}

interface BreadcrumbSchemaProps {
  items: BreadcrumbSchemaItem[];
}

export function generateBreadcrumbSchema(items: BreadcrumbSchemaItem[]) {
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://joblumin.com';

  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    "itemListElement": items.map((item, index) => ({
      "@type": "ListItem",
      "position": item.position || index + 1,
      "name": item.name,
      "item": item.url.startsWith('http') ? item.url : `${baseUrl}${item.url}`
    }))
  };
}

// Pre-defined breadcrumb generators for common pages
export function generateJobBreadcrumb(jobTitle: string, jobId: string, jobSlug: string): BreadcrumbSchemaItem[] {
  return [
    { name: "Home", url: "/", position: 1 },
    { name: "Jobs", url: "/jobs", position: 2 },
    { name: jobTitle, url: `/jobs/${jobId}/${jobSlug}`, position: 3 }
  ];
}

export function generateCompanyBreadcrumb(companyName: string, companySlug: string): BreadcrumbSchemaItem[] {
  return [
    { name: "Home", url: "/", position: 1 },
    { name: "Companies", url: "/companies", position: 2 },
    { name: companyName, url: `/companies/${companySlug}`, position: 3 }
  ];
}

export function generateBlogBreadcrumb(blogTitle: string, blogSlug: string): BreadcrumbSchemaItem[] {
  return [
    { name: "Home", url: "/", position: 1 },
    { name: "Blog", url: "/blog", position: 2 },
    { name: blogTitle, url: `/blog/${blogSlug}`, position: 3 }
  ];
}

export function generateCategoryBreadcrumb(categoryName: string, categorySlug: string): BreadcrumbSchemaItem[] {
  return [
    { name: "Home", url: "/", position: 1 },
    { name: "Blog", url: "/blog", position: 2 },
    { name: "Categories", url: "/blog/categories", position: 3 },
    { name: categoryName, url: `/blog/category/${categorySlug}`, position: 4 }
  ];
}

export function generateCandidateBreadcrumb(candidateName: string, candidateSlug: string): BreadcrumbSchemaItem[] {
  return [
    { name: "Home", url: "/", position: 1 },
    { name: "Candidates", url: "/candidates", position: 2 },
    { name: candidateName, url: `/user/candidate/${candidateSlug}`, position: 3 }
  ];
}

const BreadcrumbSchema: React.FC<BreadcrumbSchemaProps> = ({ items }) => {
  if (!items || items.length === 0) {
    return null;
  }

  const schema = generateBreadcrumbSchema(items);
  
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
    />
  );
};

export default BreadcrumbSchema;
