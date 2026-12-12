import { redirect } from 'next/navigation';

/**
 * Legacy route: /user/jobs/[jobId]/[jobSlug]
 * 301 Permanent redirect to new canonical route: /jobs/[jobId]/[jobSlug]
 * Preserves SEO link equity from old URLs
 */

interface JobPageProps {
  params: Promise<{
    jobId: string;
    jobSlug: string;
  }>;
}

export default async function LegacyJobDetailPage({ params }: JobPageProps) {
  const { jobId, jobSlug } = await params;
  redirect(`/jobs/${jobId}/${jobSlug}`);
}
