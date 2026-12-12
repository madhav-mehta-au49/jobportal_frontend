/**
 * Polling Activity Indicator Component
 * 
 * Development tool to monitor polling activity in real-time.
 * Press Ctrl+Shift+P to toggle visibility.
 * 
 * Shows:
 * - Active polling streams
 * - Number of subscribers per stream
 * - In-flight requests
 * - Last fetch times
 */

'use client';

import { useEffect, useState } from 'react';
import { logger } from '@/app/lib/logger';
import { centralizedPollingService } from '@/app/services/centralizedPollingService';

export function PollingActivityIndicator() {
  const [stats, setStats] = useState<any>(null);
  const [show, setShow] = useState(false);

  useEffect(() => {
    // Only show in development
    if (process.env.NODE_ENV !== 'development') return;

    // Update stats every second
    const interval = setInterval(() => {
      const currentStats = centralizedPollingService.getStats();
      setStats(currentStats);
    }, 1000);

    // Toggle with Ctrl+Shift+P
    const handleKeyPress = (e: KeyboardEvent) => {
      if (e.ctrlKey && e.shiftKey && e.key === 'P') {
        setShow(prev => !prev);
        logger.debug('🔄 Polling Activity Indicator toggled');
      }
    };

    window.addEventListener('keydown', handleKeyPress);

    return () => {
      clearInterval(interval);
      window.removeEventListener('keydown', handleKeyPress);
    };
  }, []);

  if (!show || !stats) return null;

  const hasActivity = stats.activePolling.length > 0 || stats.inFlightRequests.length > 0;

  return (
    <div className="fixed bottom-4 right-4 bg-black/90 text-white p-4 rounded-lg text-xs font-mono z-[9999] shadow-2xl border border-gray-700 max-w-md">
      <div className="flex items-center justify-between mb-3">
        <div className="font-bold text-sm flex items-center gap-2">
          <span className={`inline-block w-2 h-2 rounded-full ${hasActivity ? 'bg-green-500 animate-pulse' : 'bg-gray-500'}`}></span>
          Polling Monitor
        </div>
        <button 
          onClick={() => setShow(false)}
          className="text-gray-400 hover:text-white text-lg leading-none"
        >
          ×
        </button>
      </div>
      
      <div className="space-y-2">
        {/* Active Polling */}
        <div className="border-b border-gray-700 pb-2">
          <div className="text-gray-400 mb-1">Active Streams:</div>
          {stats.activePolling.length > 0 ? (
            <div className="pl-2 space-y-1">
              {stats.activePolling.map((stream: string) => (
                <div key={stream} className="flex items-center gap-2">
                  <span className="inline-block w-1.5 h-1.5 rounded-full bg-blue-500"></span>
                  <span className="text-blue-300">{stream}</span>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-gray-500 pl-2">None</div>
          )}
        </div>

        {/* Subscribers */}
        <div className="border-b border-gray-700 pb-2">
          <div className="text-gray-400 mb-1">Subscribers:</div>
          {Object.keys(stats.subscriberCounts).length > 0 ? (
            <div className="pl-2 space-y-1">
              {Object.entries(stats.subscriberCounts).map(([key, count]) => (
                <div key={key} className="flex justify-between">
                  <span className="text-green-300">{key}:</span>
                  <span className="text-yellow-300">{count as number}</span>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-gray-500 pl-2">None</div>
          )}
        </div>

        {/* In-Flight Requests */}
        <div className="border-b border-gray-700 pb-2">
          <div className="text-gray-400 mb-1">In-Flight Requests:</div>
          {stats.inFlightRequests.length > 0 ? (
            <div className="pl-2 space-y-1">
              {stats.inFlightRequests.map((req: string) => (
                <div key={req} className="flex items-center gap-2">
                  <span className="inline-block w-1.5 h-1.5 rounded-full bg-yellow-500 animate-pulse"></span>
                  <span className="text-yellow-300">{req}</span>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-gray-500 pl-2">None</div>
          )}
        </div>

        {/* Last Fetch Times */}
        <div className="pb-1">
          <div className="text-gray-400 mb-1">Last Fetch:</div>
          {Object.keys(stats.lastFetchTimes).length > 0 ? (
            <div className="pl-2 space-y-1 text-[10px]">
              {Object.entries(stats.lastFetchTimes).map(([key, time]) => (
                <div key={key} className="flex justify-between gap-2">
                  <span className="text-purple-300 truncate">{key}:</span>
                  <span className="text-gray-400">{new Date(time as string).toLocaleTimeString()}</span>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-gray-500 pl-2">None</div>
          )}
        </div>
      </div>

      {/* Instructions */}
      <div className="mt-3 pt-2 border-t border-gray-700 text-[10px] text-gray-500">
        Press <kbd className="px-1 py-0.5 bg-gray-800 rounded text-gray-300">Ctrl+Shift+P</kbd> to toggle
      </div>
    </div>
  );
}
