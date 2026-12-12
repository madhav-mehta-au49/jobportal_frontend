"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { GoogleOAuthProvider } from '@react-oauth/google';
import { useState, useEffect } from "react";
import { UserProvider } from "./user/contexts/UserContext";
import { AdminAuthProvider } from "@/contexts/AdminAuthContext";
import { AuthProvider } from "./contexts/AuthContext";
import { ToastProvider } from "./components/Toast";
import { ToastProvider as UIToastProvider } from "@/components/ui/use-toast";
import { JWTAuthProvider } from "./components/JWTAuthProvider";
import { AnalyticsProvider } from "./components/analytics/AnalyticsProvider";
import { GTMAnalyticsProvider } from "./components/analytics/GTMAnalyticsProvider";
import { interceptReactHotToast } from "./utils/toastInterceptor";
import CookieConsentWrapper from "./components/CookieConsentWrapper";
import AuthStateValidator from "./components/AuthStateValidator";

export default function Providers({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(() => new QueryClient());

  // Intercept react-hot-toast to prevent conflicts with custom toast system
  useEffect(() => {
    interceptReactHotToast();
  }, []);

  const googleClientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || '';

  return (
    <GoogleOAuthProvider clientId={googleClientId}>
      <QueryClientProvider client={queryClient}>
        <GTMAnalyticsProvider>
          <AnalyticsProvider>
            <AuthProvider>
              <AdminAuthProvider>
                <UserProvider>
                  <ToastProvider>
                    <UIToastProvider>
                      <JWTAuthProvider>
                        <AuthStateValidator />
                        {children}
                        <CookieConsentWrapper />
                      </JWTAuthProvider>
                    </UIToastProvider>
                  </ToastProvider>
                </UserProvider>
              </AdminAuthProvider>
            </AuthProvider>
          </AnalyticsProvider>
        </GTMAnalyticsProvider>
      </QueryClientProvider>
    </GoogleOAuthProvider>
  );
}
