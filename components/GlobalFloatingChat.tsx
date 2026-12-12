'use client';

import React from 'react';
import FloatingLinkedInChat from './FloatingLinkedInChat';

interface GlobalFloatingChatProps {
  children?: React.ReactNode;
  className?: string;
}

const GlobalFloatingChat: React.FC<GlobalFloatingChatProps> = ({ children, className = '' }) => {
  return (
    <>
      {children}
      <FloatingLinkedInChat />
    </>
  );
};

export default GlobalFloatingChat;