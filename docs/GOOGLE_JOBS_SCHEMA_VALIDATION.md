# Google Jobs Schema Validation Guide

## Overview

This document explains how the job schema is implemented for Google Jobs indexing and how to validate it.

## Schema Implementation

### Location
- **Schema Generator**: `/app/lib/seo/job-seo-utils.ts`
- **Validator**: `/app/lib/seo/validate-job-schema.ts`
- **Test Script**: `/scripts/validate-job-schema.js`
- **Usage**: Job detail pages at `/app/user/jobs/[jobId]/[jobSlug]/page.tsx`

### Schema Structure

The schema follows Google's JobPosting structured data requirements. Here's what we include:

#### ✅ Required Fields (Will NOT be indexed without these)
1. **@context**: "https://schema.org/"
2. **@type**: "JobPosting"
3. **title**: Job title
4. **description**: Plain text description (HTML removed)
5. **datePosted**: ISO 8601 format (e.g., "2024-12-06T10:00:00Z")
6. **hiringOrganization**: Company details with name and logo
7. **jobLocation**: Address with country code (IN, US, etc.)

#### ✅ Recommended Fields (Improves visibility)
1. **validThrough**: When job expires (60 days from posting)
2. **employmentType**: FULL_TIME, PART_TIME, etc.
3. **baseSalary**: Salary range with currency
4. **identifier**: Unique job identifier

#### ✅ Optional Fields (Enhances filtering)
1. **directApply**: Set to true (users can apply on our site)
2. **applicantLocationRequirements**: Country restrictions
3. **experienceRequirements**: Required experience in months
4. **skills**: Required skills as comma-separated string
5. **qualifications**: Same as skills
6. **url**: Direct link to job page

## Validation Status

### Current Implementation Status: ✅ VALID

All required and recommended fields are properly implemented. The schema will be indexed by Google Jobs.

### Test Results

```
✅ Required Fields: All Present
✅ Recommended Fields: All Present  
✅ Additional Features: All Present
```

## Key Improvements Made

### 1. HTML Cleanup in Description
**Before:**
```typescript
"description": job.description.replace(/<[^>]*>/g, '')
```

**After:**
```typescript
const cleanDescription = job.description
  .replace(/<[^>]*>/g, '') // Remove HTML tags
  .replace(/&nbsp;/g, ' ') // Replace &nbsp;
  .replace(/&amp;/g, '&') // Replace HTML entities
  .replace(/&lt;/g, '<')
  .replace(/&gt;/g, '>')
  .replace(/&quot;/g, '"')
  .replace(/&#39;/g, "'")
  .replace(/\s+/g, ' ') // Normalize whitespace
  .trim();
```

### 2. Posted Date Field
Added `posted_date` field to ensure accurate job posting dates:
```typescript
"datePosted": job.posted_date || job.created_at
```

### 3. Valid Through Calculation
Jobs remain valid for 60 days:
```typescript
function getJobValidThrough(createdAt: string): string {
  const created = new Date(createdAt);
  const validThrough = new Date(created);
  validThrough.setDate(validThrough.getDate() + 60);
  return validThrough.toISOString();
}
```

### 4. Employment Type Mapping
Proper Google Jobs format:
```typescript
function mapJobType(jobType?: string): string[] {
  const typeMapping: { [key: string]: string } = {
    'full-time': 'FULL_TIME',
    'part-time': 'PART_TIME',
    'contract': 'CONTRACTOR',
    'temporary': 'TEMPORARY',
    'internship': 'INTERN',
    'freelance': 'CONTRACTOR'
  };
  return [typeMapping[normalizedType] || 'FULL_TIME'];
}
```

## Testing Your Schema

### Method 1: Google Rich Results Test (Recommended)

1. **Test with Code**:
   ```bash
   node scripts/validate-job-schema.js
   ```
   Copy the generated JSON and paste into https://search.google.com/test/rich-results

2. **Test Live URL**:
   - Deploy your changes to production
   - Visit: https://search.google.com/test/rich-results
   - Enter your job page URL
   - Click "TEST URL"

### Method 2: Schema.org Validator

Visit: https://validator.schema.org/
- Paste your schema JSON
- Check for errors and warnings

### Method 3: Chrome Extension

Install "Google Rich Results Test" extension to test pages directly while browsing.

## Common Issues & Solutions

### Issue 1: HTML in Description
**Error**: "Description contains HTML tags"
**Solution**: Already handled by cleanDescription function

### Issue 2: Invalid Date Format
**Error**: "datePosted must be ISO 8601 format"
**Solution**: Use `.toISOString()` for all dates

### Issue 3: Missing Country Code
**Error**: "addressCountry is required"
**Solution**: Always set to "IN" for India-based jobs

### Issue 4: Invalid Employment Type
**Error**: "Must be FULL_TIME, PART_TIME, etc."
**Solution**: Use mapJobType() function for proper conversion

### Issue 5: Expired validThrough
**Error**: "validThrough date is in the past"
**Solution**: Jobs automatically set to expire 60 days from posting

## Monitoring Indexing

### Google Search Console

1. **Submit Sitemap**:
   - Add your sitemap URL: `https://joblumin.com/sitemap.xml`
   - Google will crawl job pages

2. **URL Inspection Tool**:
   - Enter a specific job URL
   - Click "Request Indexing"
   - Check if rich results detected

3. **Performance Report**:
   - Monitor clicks and impressions
   - Check "Search Appearance" for Job Postings

### Expected Timeline

- **Crawling**: 1-3 days after submission
- **Indexing**: 3-7 days for new pages
- **Rich Results**: 1-2 weeks for appearance in job search

## Best Practices

### 1. Description Quality
- **Length**: 200-1000 characters
- **Content**: Clear job responsibilities, requirements, benefits
- **Format**: Plain text only, no HTML
- **Keywords**: Include relevant job titles and skills

### 2. Title Optimization
- **Length**: 50-80 characters
- **Format**: "[Job Title] at [Company] | [Location]"
- **Keywords**: Include main job function and seniority

### 3. Salary Information
- **Always include** when available
- Use accurate currency codes (INR, USD, etc.)
- Specify if annual, monthly, or hourly

### 4. Location Accuracy
- Include city and state/region
- Use correct 2-letter country code (IN, US, GB)
- For remote jobs, still provide company location

### 5. Skills and Requirements
- List 5-10 key skills
- Include both required and preferred skills
- Use industry-standard terminology

## Validation Checklist

Before deploying to production, ensure:

- [ ] All required fields present
- [ ] Description is plain text (no HTML)
- [ ] Dates in ISO 8601 format
- [ ] Country code is 2 letters (e.g., "IN")
- [ ] Currency code is 3 letters (e.g., "INR")
- [ ] Employment type uses Google format (FULL_TIME, etc.)
- [ ] validThrough is in the future
- [ ] Company logo URL is absolute (https://)
- [ ] Job URL is correct and accessible

## Manual Validation

Run this command to test the schema:

```bash
cd /home/prabeer/DevelopmentNov/HYLUMINIX/nextdashboard
node scripts/validate-job-schema.js
```

## Integration Points

### 1. Job Detail Page
Located at: `/app/user/jobs/[jobId]/[jobSlug]/page.tsx`

Schema is rendered using:
```tsx
<StructuredData 
  data={generateJobDetailStructuredData({
    id: job.id,
    title: job.title,
    // ... other fields
  })}
/>
```

### 2. Job Listings Page
Located at: `/app/user/jobs/page.tsx`

Uses `generateJobListingsStructuredData()` for ItemList schema.

### 3. Homepage
Located at: `/app/page.tsx`

Includes homepage organization schema with job search features.

## API Requirements

Ensure backend provides these fields:

```typescript
interface JobListing {
  id: number;
  title: string;
  description: string; // Can include HTML, will be cleaned
  company: {
    name: string;
    logo_url?: string;
  };
  location: string; // Format: "City, State"
  salary_min?: number;
  salary_max?: number;
  currency?: string; // Default: "INR"
  job_type?: string; // "full-time", "part-time", etc.
  experience_level?: string;
  required_skills?: string[];
  posted_date?: string; // ISO 8601 format
  created_at: string; // ISO 8601 format
  updated_at: string; // ISO 8601 format
}
```

## Future Enhancements

Consider adding:

1. **jobLocationType**: "TELECOMMUTE" for remote jobs
2. **industry**: Job industry classification
3. **occupationalCategory**: Standard occupation codes
4. **educationRequirements**: Degree requirements
5. **workHours**: Expected working hours
6. **benefits**: List of benefits offered

## References

- [Google Jobs Developer Guide](https://developers.google.com/search/docs/appearance/structured-data/job-posting)
- [Schema.org JobPosting](https://schema.org/JobPosting)
- [Google Rich Results Test](https://search.google.com/test/rich-results)
- [Google Search Console](https://search.google.com/search-console)

## Support

For issues or questions:
1. Check validation errors using the test script
2. Review this documentation
3. Test with Google Rich Results Test tool
4. Check Google Search Console for indexing issues

---

**Last Updated**: December 6, 2024
**Status**: ✅ Production Ready
**Validation**: All checks passing
