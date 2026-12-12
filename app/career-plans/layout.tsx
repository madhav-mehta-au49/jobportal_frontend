import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Career Plans | JobLumin',
  description: 'ATS-friendly resumes, 1:1 HR coaching, mock interviews, and auto-scheduled Google Meet sessions. Get hired faster with JobLumin career plans.',
  openGraph: {
    title: 'Career Plans | JobLumin',
    description: 'Get hired faster — ATS-friendly resume, 1:1 coaching, mock interview.',
    type: 'website',
    url: 'https://www.joblumin.com/career-plans',
    images: [{ url: '/career-plans/og.png', width: 1200, height: 630, alt: 'JobLumin Career Plans' }],
  },
};

export default function CareerPlansLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
