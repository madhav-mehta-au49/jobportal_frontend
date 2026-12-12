import React from 'react';
import { ConnectionsDashboard } from '../../../components/ConnectionsDashboard';
import LinkedInMessagingWorking from '../../../components/LinkedInMessagingWorking';
import Header from '@/app/web/components/header';
import SubHeader from '@/components/subheader';
import { EmployeeHeader } from '@/components/EmployeeHeader';
import Footer from '@/components/footer';

const ConnectionsPage: React.FC = () => {
  return (
    <>
      <Header />
      <EmployeeHeader />
      <SubHeader />
      
      <div className="min-h-screen bg-gray-50">
        {/* Combined approach: Keep the standard dashboard with LinkedIn messaging */}
        <ConnectionsDashboard />
        {/* LinkedIn-style messaging interface - Working Version with Mock Data */}
        <div className="mt-8">
          <LinkedInMessagingWorking />
        </div>
      </div>
      
      <Footer />
    </>
  );
};

export default ConnectionsPage;