'use client'

import { useUser } from '@/app/user/contexts/UserContext';
import { EmployeeHeader } from '@/components/EmployeeHeader';

export default function AuthenticatedHeaderClient() {
  const { isAuthenticated } = useUser();
  
  if (!isAuthenticated) {
    return null;
  }
  
  return (
    <div className="relative z-40">
      <EmployeeHeader />
    </div>
  );
}