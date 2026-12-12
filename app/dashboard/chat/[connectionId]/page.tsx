import React from 'react';
import { ChatPage } from '../../../../components/ChatInterface';
import Header from '@/app/web/components/header';
import SubHeader from '@/components/subheader';
import { EmployeeHeader } from '@/components/EmployeeHeader';
import Footer from '@/components/footer';

interface ChatPageProps {
  params: Promise<{
    connectionId: string;
  }>;
}

const ChatPageComponent: React.FC<ChatPageProps> = async ({ params }) => {
  const { connectionId } = await params;
  
  return (
    <>
      <Header />
      <EmployeeHeader />
      <SubHeader />
      
      <ChatPage connectionId={connectionId} />
      
      <Footer />
    </>
  );
};

export default ChatPageComponent;
