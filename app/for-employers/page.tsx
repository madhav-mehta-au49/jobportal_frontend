import { Metadata } from 'next';
import Navigation from './components/Navigation';
import HeroSection from './components/HeroSection';
import ProblemsSection from './components/ProblemsSection';
import SolutionsSection from './components/SolutionsSection';
import FeaturesSection from './components/FeaturesSection';

// ISR: Static marketing content, revalidate every 24 hours
export const revalidate = 86400;

export const metadata: Metadata = {
  title: 'For Employers | JobLumin - Hire Top Talent',
  description: 'Discover how JobLumin helps employers find and hire top talent. Post jobs, search candidates, and streamline your recruitment process.',
  keywords: ['employer hiring', 'post jobs', 'recruitment platform', 'talent acquisition', 'JobLumin for employers'],
  openGraph: {
    title: 'For Employers | JobLumin',
    description: 'Hire top talent with JobLumin. Post jobs, search candidates, and streamline recruitment.',
    type: 'website',
    url: 'https://www.joblumin.com/for-employers',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'For Employers | JobLumin',
    description: 'The smarter way to hire. Post jobs and find top talent on JobLumin.',
  },
  alternates: {
    canonical: 'https://www.joblumin.com/for-employers',
  },
  robots: {
    index: true,
    follow: true,
  },
};
import VideoSection from './components/VideoSection';
import TestimonialsSection from './components/TestimonialsSection';
import BlogSection from './components/BlogSection';
import FAQSection from './components/FAQSection';
import HorizontalSignupSection from './components/HorizontalSignupSection';
import Footer from '../../components/footer';

export default function EmployerFunnelPage() {
  return (
    <div className="min-h-screen bg-white overflow-x-hidden">
      <Navigation />
      <HeroSection />
      <ProblemsSection />
      <SolutionsSection />
      <FeaturesSection />
      <VideoSection />
      <TestimonialsSection />
      <BlogSection />
      <FAQSection />
      <HorizontalSignupSection />
      <Footer />
    </div>
  );
}