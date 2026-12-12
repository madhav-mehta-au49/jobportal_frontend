import React from 'react';
import Header from '@/app/web/components/header';
import SubHeader from '@/components/subheader';
import { EmployeeHeader } from '@/components/EmployeeHeader';
import Footer from '@/components/footer';

export default function ConnectionDemoPage() {
  return (
    <>
      <Header />
      <EmployeeHeader />
      <SubHeader />
      
      <div className="container mx-auto px-4 py-8">
        <h1 className="text-3xl font-bold mb-6">Connection Demo</h1>
        <p className="text-gray-600">This is a demo page for testing connection functionality.</p>
      </div>
      
      <Footer />
    </>
  );
}