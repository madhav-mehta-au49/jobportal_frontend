#!/usr/bin/env node

/**
 * Quick validation script for job schema
 * Run: node scripts/validate-job-schema.js
 */

// This would normally import from the compiled TypeScript files
// For now, we'll create a standalone version

const sampleSchema = {
  "@context": "https://schema.org/",
  "@type": "JobPosting",
  "title": "Senior Software Engineer - Full Stack",
  "description": "We are seeking an experienced Senior Software Engineer to join our dynamic team. You will be responsible for designing, developing, and maintaining scalable web applications using modern technologies.",
  "identifier": {
    "@type": "PropertyValue",
    "name": "Tech Innovations Inc",
    "value": "1"
  },
  "datePosted": new Date().toISOString(),
  "validThrough": new Date(Date.now() + 60 * 24 * 60 * 60 * 1000).toISOString(),
  "employmentType": ["FULL_TIME"],
  "hiringOrganization": {
    "@type": "Organization",
    "name": "Tech Innovations Inc",
    "sameAs": "https://joblumin.com/companies/tech-innovations-inc",
    "logo": "https://joblumin.com/storage/logos/tech-innovations.png"
  },
  "jobLocation": {
    "@type": "Place",
    "address": {
      "@type": "PostalAddress",
      "addressLocality": "Bangalore",
      "addressRegion": "Karnataka",
      "addressCountry": "IN"
    }
  },
  "baseSalary": {
    "@type": "MonetaryAmount",
    "currency": "INR",
    "value": {
      "@type": "QuantitativeValue",
      "minValue": 1500000,
      "maxValue": 2500000,
      "unitText": "YEAR"
    }
  },
  "url": "https://joblumin.com/jobs/1/senior-software-engineer-full-stack",
  "directApply": true,
  "applicantLocationRequirements": {
    "@type": "Country",
    "name": "India"
  },
  "experienceRequirements": {
    "@type": "OccupationalExperienceRequirements",
    "monthsOfExperience": 60
  },
  "skills": "JavaScript, React, Node.js, TypeScript, AWS",
  "qualifications": "JavaScript, React, Node.js, TypeScript, AWS"
};

console.log('\n' + '='.repeat(80));
console.log('Job Schema Validation for Google Jobs');
console.log('='.repeat(80) + '\n');

console.log('Schema Generated:');
console.log(JSON.stringify(sampleSchema, null, 2));

console.log('\n' + '='.repeat(80));
console.log('Validation Summary');
console.log('='.repeat(80) + '\n');

// Check required fields
const requiredFields = [
  { field: '@context', value: sampleSchema['@context'], expected: 'https://schema.org/' },
  { field: '@type', value: sampleSchema['@type'], expected: 'JobPosting' },
  { field: 'title', value: sampleSchema.title },
  { field: 'description', value: sampleSchema.description },
  { field: 'datePosted', value: sampleSchema.datePosted },
  { field: 'hiringOrganization', value: sampleSchema.hiringOrganization },
  { field: 'jobLocation', value: sampleSchema.jobLocation },
];

console.log('✅ Required Fields Check:');
requiredFields.forEach(({ field, value }) => {
  if (value) {
    console.log(`   ✓ ${field}: Present`);
  } else {
    console.log(`   ✗ ${field}: MISSING`);
  }
});

console.log('\n✅ Recommended Fields Check:');
const recommendedFields = [
  { field: 'validThrough', value: sampleSchema.validThrough },
  { field: 'employmentType', value: sampleSchema.employmentType },
  { field: 'baseSalary', value: sampleSchema.baseSalary },
  { field: 'identifier', value: sampleSchema.identifier },
];

recommendedFields.forEach(({ field, value }) => {
  if (value) {
    console.log(`   ✓ ${field}: Present`);
  } else {
    console.log(`   ⚠ ${field}: Missing (recommended)`);
  }
});

console.log('\n✅ Additional Features:');
const additionalFields = [
  { field: 'directApply', value: sampleSchema.directApply },
  { field: 'experienceRequirements', value: sampleSchema.experienceRequirements },
  { field: 'skills', value: sampleSchema.skills },
];

additionalFields.forEach(({ field, value }) => {
  if (value) {
    console.log(`   ✓ ${field}: Present`);
  } else {
    console.log(`   ○ ${field}: Not included`);
  }
});

console.log('\n' + '='.repeat(80));
console.log('Testing Instructions');
console.log('='.repeat(80) + '\n');

console.log('1. Copy the schema JSON above');
console.log('2. Visit: https://search.google.com/test/rich-results');
console.log('3. Paste the schema in the "CODE" tab');
console.log('4. Click "TEST CODE" to validate\n');

console.log('OR test your live page:');
console.log('1. Deploy your changes to production');
console.log('2. Visit: https://search.google.com/test/rich-results');
console.log('3. Enter your job page URL in the "URL" tab');
console.log('4. Click "TEST URL" to validate\n');

console.log('='.repeat(80) + '\n');
