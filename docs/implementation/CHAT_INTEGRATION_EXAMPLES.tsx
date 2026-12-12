// Example: How to integrate the LinkedIn Chat System into your existing layout

import React from 'react';
import { FloatingLinkedInChat } from '@/components/chat';

// Option 1: Add to your main layout component
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <div className="min-h-screen bg-gray-50">
          {/* Your existing header */}
          <header className="bg-white shadow-sm border-b">
            <nav className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              {/* Navigation content */}
            </nav>
          </header>

          {/* Your existing content */}
          <main className="flex-1">
            {children}
          </main>

          {/* Your existing footer */}
          <footer className="bg-white border-t">
            {/* Footer content */}
          </footer>

          {/* LinkedIn Chat System - Only shows for authenticated users */}
          <FloatingLinkedInChat />
        </div>
      </body>
    </html>
  );
}

// Option 2: Add to specific pages only
export default function HomePage() {
  return (
    <div className="min-h-screen bg-gray-50">
      {/* Your page content */}
      <div className="max-w-7xl mx-auto px-4 py-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-8">
          Welcome to our Job Portal
        </h1>
        
        {/* Your existing content */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {/* Content cards */}
        </div>
      </div>

      {/* LinkedIn Chat System */}
      <FloatingLinkedInChat />
    </div>
  );
}

// Option 3: Conditionally show based on user type
export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const [userRole, setUserRole] = useState<string>('');

  useEffect(() => {
    setUserRole(localStorage.getItem('userRole') || '');
  }, []);

  return (
    <div className="min-h-screen bg-gray-50">
      {children}
      
      {/* Only show chat for candidates and employers */}
      {(userRole === 'candidate' || userRole === 'employer') && (
        <FloatingLinkedInChat />
      )}
    </div>
  );
}

// Option 4: Replace existing chat with new LinkedIn-style system
export default function MessagingPageUpgrade() {
  // Remove your old chat components and replace with:
  return (
    <div className="h-screen">
      <LinkedInMessagingPage />
    </div>
  );
}

// Option 5: Custom positioning and styling
export default function CustomIntegration() {
  return (
    <div className="relative min-h-screen">
      {/* Your content */}
      <div className="pb-20"> {/* Add bottom padding to avoid overlap */}
        {/* Page content */}
      </div>

      {/* Custom positioned chat */}
      <FloatingLinkedInChat className="bottom-6 right-6" />
    </div>
  );
}