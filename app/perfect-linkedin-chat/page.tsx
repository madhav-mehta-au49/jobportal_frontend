'use client';

import React, { useEffect, useState, Suspense } from 'react';
import { logger } from '@/app/lib/logger';
import { useSearchParams } from 'next/navigation';
import PerfectLinkedInChat from '../../components/PerfectLinkedInChat';

function PerfectLinkedInChatContent() {
  const searchParams = useSearchParams();
  const [targetUserId, setTargetUserId] = useState<number | undefined>();

  useEffect(() => {
    const targetUserIdParam = searchParams.get('targetUserId');
    const connectionIdParam = searchParams.get('connectionId');
    
    if (targetUserIdParam) {
      setTargetUserId(parseInt(targetUserIdParam));
    }
    
    // Log for debugging
    logger.debug('Chat page parameters:', {
      targetUserId: targetUserIdParam,
      connectionId: connectionIdParam,
      targetName: searchParams.get('targetName')
    });
  }, [searchParams]);

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Perfect LinkedIn Chat Implementation */}
      <PerfectLinkedInChat 
        targetUserId={targetUserId}
        className="h-screen"
      />
    </div>
  );
}

export default function PerfectLinkedInChatPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin h-8 w-8 border-2 border-blue-600 border-t-transparent rounded-full mx-auto mb-4"></div>
          <p className="text-gray-600">Loading chat...</p>
        </div>
      </div>
    }>
      <PerfectLinkedInChatContent />
    </Suspense>
  );
}