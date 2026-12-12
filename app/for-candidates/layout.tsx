import { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Find Your Dream Job - Joblumin for Candidates',
  description: 'Join thousands of professionals who found their dream careers through our advanced job matching platform. Get personalized job recommendations and connect directly with top employers.',
  keywords: 'jobs, career, job search, AI matching, remote jobs, professional opportunities',
}

export default function ForCandidatesLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return children;
}