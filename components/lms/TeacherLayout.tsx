'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  LayoutDashboard,
  BookOpen,
  Banknote,
  Menu,
  X,
  GraduationCap,
  LogOut,
  Home,
  BadgeCheck,
  ChevronDown,
  Bell,
  Search,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '@/app/contexts/AuthContext';
import { teacherApi } from '@/services/lms';
import type { ApiError } from '@/types/lms';

interface TeacherLayoutProps {
  children: React.ReactNode;
  title?: string;
  subtitle?: string;
}

/** Nav groups — DESIGN: sectioned sidebar (MENU / ACCOUNT) with uniform 40px rows. */
const navGroups: Array<{
  label: string;
  items: Array<{ name: string; href: string; icon: React.ComponentType<{ className?: string }>; badge?: string }>;
}> = [
  {
    label: 'Menu',
    items: [
      { name: 'Dashboard', href: '/teacher', icon: LayoutDashboard },
      { name: 'Courses', href: '/teacher/courses', icon: BookOpen },
      { name: 'Payouts', href: '/teacher/payouts', icon: Banknote },
    ],
  },
];

/** Teacher dashboard shell — session auth + teacher-role gate. Styled per the Stitch design. */
const TeacherLayout: React.FC<TeacherLayoutProps> = ({ children, title, subtitle }) => {
  const pathname = usePathname();
  const router = useRouter();
  const { isAuthenticated, isLoading, user, logout } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [checkingRole, setCheckingRole] = useState(true);
  const checkedRef = useRef(false);

  const isActive = (href: string) => pathname === href || pathname.startsWith(href + '/');

  const handleLogout = async () => {
    try {
      await logout();
    } catch {
      /* logout clears local state regardless */
    }
    router.push('/');
  };

  // Auth gate: unauthenticated → login (with return path).
  useEffect(() => {
    if (isLoading) return;
    if (!isAuthenticated) {
      const returnTo = encodeURIComponent(pathname);
      router.replace(`/login?redirect=${returnTo}`);
    }
  }, [isAuthenticated, isLoading, pathname, router]);

  // Teacher-role gate: only approved teachers may use the dashboard.
  useEffect(() => {
    if (isLoading || !isAuthenticated || checkedRef.current) return;
    checkedRef.current = true;

    const verify = async () => {
      try {
        const application = await teacherApi.getApplication();

        if (!application) {
          toast.error('You are not a teacher yet.');
          router.replace('/teacher/register');
          return;
        }
        if (application.status !== 'approved') {
          if (application.status === 'rejected') {
            toast.error(application.rejection_reason || 'Your application was rejected.');
          } else {
            toast.error('Your application is under review.');
          }
          router.replace('/teacher/register');
          return;
        }
      } catch (err) {
        const apiError = err as ApiError;
        if (apiError?.status === 403 || apiError?.code === 'lms_teacher_not_approved') {
          toast.error('You are not an approved teacher yet.');
          router.replace('/teacher/register');
        }
      } finally {
        setCheckingRole(false);
      }
    };

    verify();
  }, [isAuthenticated, isLoading, router]);

  if (isLoading || !isAuthenticated || checkingRole) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f9fafb]">
        <div className="flex flex-col items-center gap-3">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-[#0d9488] border-t-transparent" />
          <p className="text-sm text-gray-500">Checking teacher access…</p>
        </div>
      </div>
    );
  }

  const sidebar = (
    <div className="flex h-full flex-col">
      {/* Brand header */}
      <div className="mb-6 flex items-center gap-3 px-2 py-2">
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#0d9488] text-white shadow-sm">
          <GraduationCap className="h-5 w-5" />
        </div>
        <div className="flex flex-col">
          <span className="text-lg font-bold leading-tight text-gray-900">JobLumin</span>
          <span className="text-xs text-gray-500">Instructor Portal</span>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 space-y-6 overflow-y-auto pt-1">
        {navGroups.map((group) => (
          <div key={group.label}>
            <div className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-wider text-gray-500">
              {group.label}
            </div>
            <div className="space-y-1">
              {group.items.map((item) => {
                const Icon = item.icon;
                const active = isActive(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setSidebarOpen(false)}
                    className={`flex h-10 items-center gap-3 rounded-lg px-3 text-sm font-medium transition-all duration-150 ${
                      active
                        ? 'border-l-4 border-[#0d9488] bg-teal-50 text-[#0d9488]'
                        : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                    }`}
                  >
                    <Icon className={`h-5 w-5 ${active ? 'text-[#0d9488]' : 'text-gray-400'}`} />
                    <span className="flex-1">{item.name}</span>
                    {item.badge && (
                      <span className="rounded-full bg-gray-100 px-2 py-0.5 text-xs font-semibold text-gray-600">
                        {item.badge}
                      </span>
                    )}
                  </Link>
                );
              })}
            </div>
          </div>
        ))}

        {/* ACCOUNT */}
        <div>
          <div className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-wider text-gray-500">Account</div>
          <div className="space-y-1">
            <Link
              href="/teacher/application"
              onClick={() => setSidebarOpen(false)}
              className="flex h-10 items-center gap-3 rounded-lg px-3 text-sm font-medium text-gray-600 hover:bg-gray-50 hover:text-gray-900"
            >
              <BadgeCheck className="h-5 w-5 text-[#0d9488]" />
              <span className="flex-1">Application status</span>
              <span className="flex items-center gap-1 rounded-full border border-teal-200 bg-teal-50 px-2 py-0.5 text-xs font-semibold text-teal-700">
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#0d9488]" />
                Approved
              </span>
            </Link>
            <Link
              href={user?.is_employer ? '/companies/dashboard' : '/'}
              onClick={() => setSidebarOpen(false)}
              className="flex h-10 items-center gap-3 rounded-lg px-3 text-sm font-medium text-gray-600 hover:bg-gray-50 hover:text-gray-900"
            >
              <Home className="h-5 w-5 text-gray-400" />
              {user?.is_employer ? 'Employer Dashboard' : 'Back to website'}
            </Link>
          </div>
        </div>
      </nav>

      {/* Footer: logout */}
      <div className="mt-auto border-t border-gray-200 pt-4">
        <button
          type="button"
          onClick={handleLogout}
          className="flex h-10 w-full items-center gap-3 rounded-lg px-3 text-sm font-semibold text-red-600 transition-colors hover:bg-red-50"
        >
          <LogOut className="h-5 w-5 text-red-400" />
          Log Out
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#f9fafb] text-gray-900">
      {/* Desktop sidebar */}
      <aside className="fixed top-0 left-0 z-40 hidden h-screen w-[264px] shrink-0 select-none border-r border-gray-200 bg-white shadow-sm lg:static lg:block">
        <div className="flex h-full flex-col p-4">{sidebar}</div>
      </aside>

      {/* Mobile drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-black/30" onClick={() => setSidebarOpen(false)} aria-hidden="true" />
          <div className="absolute inset-y-0 left-0 w-[264px] bg-white p-4 shadow-xl">
            <div className="mb-2 flex justify-end">
              <button type="button" aria-label="Close sidebar" onClick={() => setSidebarOpen(false)}>
                <X className="h-5 w-5 text-gray-500" />
              </button>
            </div>
            {sidebar}
          </div>
        </div>
      )}

      {/* Main column */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-gray-200 bg-white px-6 shadow-sm">
          <div className="flex items-center gap-3">
            <button
              type="button"
              aria-label="Open sidebar"
              className="lg:hidden"
              onClick={() => setSidebarOpen(true)}
            >
              <Menu className="h-6 w-6 text-gray-600" />
            </button>
            <div>
              {title && <h2 className="text-xl font-bold text-gray-900">{title}</h2>}
              {subtitle && <p className="mt-0.5 text-sm text-gray-500">{subtitle}</p>}
            </div>
          </div>

          <div className="hidden items-center gap-4 lg:flex">
            <div className="relative w-64">
              <Search className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                placeholder="Search courses, students…"
                className="w-full rounded-lg border border-gray-200 bg-gray-50 py-1.5 pr-3 pl-9 text-sm text-gray-900 placeholder:text-gray-400 focus:border-[#0d9488] focus:ring-1 focus:ring-[#0d9488] focus:outline-none"
              />
            </div>
            <button
              type="button"
              aria-label="Notifications"
              className="relative flex h-9 w-9 items-center justify-center rounded-lg text-gray-500 hover:bg-gray-50 hover:text-gray-900"
            >
              <Bell className="h-5 w-5" />
              <span className="absolute top-2 right-2 h-2 w-2 rounded-full bg-[#0d9488]" />
            </button>
            <div className="flex items-center gap-3 border-l border-gray-200 pl-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-teal-100 text-sm font-semibold text-[#0d9488]">
                {user?.name?.charAt(0)?.toUpperCase() ?? 'T'}
              </div>
              <div className="flex flex-col text-left">
                <span className="flex items-center gap-1.5 text-sm font-bold text-gray-900">
                  {user?.name ?? 'Teacher'}
                  <span className="h-2 w-2 rounded-full bg-[#0d9488]" title="Online" />
                </span>
                <span className="text-xs text-gray-500">Approved Instructor</span>
              </div>
              <ChevronDown className="h-4 w-4 text-gray-400" />
            </div>
          </div>
        </header>

        <main className="flex-1 overflow-auto">
          <div className="p-6">{children}</div>
        </main>
      </div>
    </div>
  );
};

export default TeacherLayout;