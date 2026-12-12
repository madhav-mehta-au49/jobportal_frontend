"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { FiChevronRight } from "react-icons/fi";

interface BreadcrumbItem {
  label: string;
  href?: string; // Made optional - no href means non-clickable
  isClickable: boolean;
}

const SubHeader: React.FC = () => {
  const pathname = usePathname();

  /**
   * BREADCRUMB SOLUTION OVERVIEW:
   * 
   * This component solves the 404 error problem by:
   * 1. Maintaining a whitelist of clickable routes that actually have pages
   * 2. Maintaining a blacklist of routes that should never be clickable
   * 3. Detecting dynamic parameters (like IDs) and making them non-clickable
   * 4. Rendering non-clickable breadcrumbs as plain text with visual indicators
   * 
   * Examples of how this works:
   * - /jobs → "Home > Jobs" (both are clickable)
   * - /user/candidate/mehta-madhav → "Home > User Area > Candidate Profile > #mehta-madhav" (only Home is clickable)
   * - /dashboard/chat/123 → "Home > Dashboard > Chat > #123" (Home and Dashboard are clickable)
   * - /profile → "Home > Profile" (both are clickable)
   */

  // Define routes that should be clickable (have actual pages)
  const clickableRoutes = new Set([
    '/',
    '/dashboard',
    '/jobs',
    '/user/billing',
    '/user/candidate/create',
    '/user/candidate/edit',
    '/user/candidate/saved-jobs',
    '/user/employer/create',
    '/user/connections',
    '/user/notifications',
    '/dashboard/connections',
    '/profile',
    '/saved-jobs',
    '/resume-builder',
    '/companies',
    '/candidates',
    '/blog',
    '/about',
    '/contact',
    '/auth',
    '/login',
    '/signup',
    '/wallet',
    '/web',
    '/career-plans',
    '/career-plans/appointments'
  ]);

  // Define routes that should never be clickable (intermediate routes)
  const nonClickableRoutes = new Set([
    '/user',
    '/user/candidate', // This is a dynamic route base, not directly accessible
    '/user/employer', // This is also a route base, only /user/employer/create exists
    '/dashboard/chat', // Chat itself is not clickable, only specific chat rooms
    '/api',
    '/admin-auth',
    '/test-auth'
  ]);

  // Define custom labels for specific routes
  const customLabels: Record<string, string> = {
    '/': 'Home',
    '/dashboard': 'Dashboard',
    '/user': 'User Area',
    '/jobs': 'My Jobs',
    '/user/billing': 'Billing',
    '/user/candidate': 'Candidate Profile',
    '/user/employer': 'Employer Profile',
    '/user/connections': 'Connections',
    '/user/notifications': 'Notifications',
    '/dashboard/chat': 'Chat',
    '/dashboard/connections': 'Dashboard Connections',
    '/saved-jobs': 'Saved Jobs',
    '/resume-builder': 'Resume Builder',
    '/web': 'Public Site'
  };

  // Check if a path segment looks like a dynamic parameter (numeric ID, UUID, etc.)
  const isDynamicParameter = (segment: string): boolean => {
    // Check for numeric IDs
    if (/^\d+$/.test(segment)) return true;
    // Check for UUIDs
    if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(segment)) return true;
    // Check for other common dynamic patterns (you can extend this)
    if (segment.length > 10 && /^[a-zA-Z0-9-_]+$/.test(segment)) return true;
    return false;
  };

  // Generate breadcrumbs based on current path
  const generateBreadcrumbs = (): BreadcrumbItem[] => {
    if (!pathname) return [];
    const segments = pathname.split('/').filter(Boolean);
    if (segments.length === 0) {
      return [{ label: 'Home', href: '/', isClickable: true }];
    }

    const breadcrumbs: BreadcrumbItem[] = [{ label: 'Home', href: '/', isClickable: true }];
    let currentPath = '';
    
    segments.forEach((segment, index) => {
      currentPath += `/${segment}`;
      
      // Check if this is a dynamic parameter
      if (isDynamicParameter(segment)) {
        breadcrumbs.push({
          label: `#${segment}`,
          isClickable: false
        });
        return;
      }

      // Use custom label if available, otherwise format the segment
      const label = customLabels[currentPath] || segment
        .replace(/-/g, ' ')
        .replace(/\b\w/g, (char) => char.toUpperCase());

      // Determine if this path should be clickable
      const isClickable = clickableRoutes.has(currentPath) && !nonClickableRoutes.has(currentPath);
      
      breadcrumbs.push({
        label,
        href: isClickable ? currentPath : undefined,
        isClickable
      });
    });

    return breadcrumbs;
  };

  const breadcrumbs = generateBreadcrumbs();

  return (
    <nav className="hidden sm:block border-b border-gray-200 bg-white py-2 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Breadcrumbs Only */}
        {breadcrumbs.length > 1 && (
          <div className="py-2 text-sm">
            <nav className="flex" aria-label="Breadcrumb">
              <ol className="flex items-center space-x-1">
                {breadcrumbs.map((crumb, index) => {
                  const isLast = index === breadcrumbs.length - 1;
                  return (
                    <li key={crumb.href || `non-clickable-${index}`}>
                      <div className="flex items-center">
                        {index > 0 && (
                          <FiChevronRight className="h-4 w-4 text-gray-400 mx-1" />
                        )}
                        {crumb.isClickable && crumb.href ? (
                          <Link
                            href={crumb.href}
                            className={`${
                              isLast
                                ? 'text-gray-700 font-medium'
                                : 'text-gray-500 hover:text-gray-700 transition-colors'
                            }`}
                            aria-current={isLast ? 'page' : undefined}
                          >
                            {crumb.label}
                          </Link>
                        ) : (
                          <span
                            className={`${
                              isLast
                                ? 'text-gray-700 font-medium'
                                : 'text-gray-400 cursor-not-allowed'
                            } ${crumb.label.startsWith('#') ? 'italic' : ''}`}
                            aria-current={isLast ? 'page' : undefined}
                            title={
                              crumb.label.startsWith('#') 
                                ? 'Dynamic parameter - not a navigable page'
                                : 'This section is not directly accessible'
                            }
                          >
                            {crumb.label}
                          </span>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ol>
            </nav>
          </div>
        )}
      </div>
    </nav>
  );
};

export default SubHeader;
