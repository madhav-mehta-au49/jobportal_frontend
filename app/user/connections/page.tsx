import React from 'react';
import LinkedInMessagingWorking from '../../../components/LinkedInMessagingWorking';
import Header from '@/app/web/components/header';
import SubHeader from '@/components/subheader';
import { EmployeeHeader } from '@/components/EmployeeHeader';
import Footer from '@/components/footer';

export default function UserConnectionsPage() {
  return (
    <>
      <Header />
      <EmployeeHeader />
      <SubHeader />
      
      <div className="min-h-screen bg-gray-50">
        <div className="container mx-auto px-4 py-8">
          <h1 className="text-3xl font-bold mb-6">My Connections</h1>
          {/* LinkedIn-style messaging interface for user connections */}
          <LinkedInMessagingWorking />
        </div>
      </div>
      
      <Footer />
    </>
  );
}