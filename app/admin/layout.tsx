"use client";
import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter, usePathname } from 'next/navigation';
import { FaTachometerAlt, FaUsers, FaBlog, FaSignOutAlt, FaBars, FaTimes, FaCogs, FaStar, FaEnvelope, FaCreditCard, FaBriefcase, FaBuilding, FaUserTie, FaComments, FaFileUpload, FaTags, FaSpinner, FaChevronDown, FaHome, FaGraduationCap } from 'react-icons/fa';
import { HiOutlineMenuAlt3 } from 'react-icons/hi';
import { MdDashboard, MdBusiness, MdWork, MdPeople, MdArticle, MdMessage, MdPayment, MdSettings, MdStar, MdUpload, MdCategory, MdWorkspacePremium, MdEventAvailable, MdAnalytics, MdMenuBook, MdPayments, MdPerson, MdAccountBalanceWallet, MdFilterAlt } from 'react-icons/md';
import { toast } from 'react-hot-toast';
import { useAdminAuth } from '@/contexts/AdminAuthContext';

const isPathActive = (pathname: string, href: string) =>
  pathname === href || pathname.startsWith(href + '/');

const COURSES_CHILD_HREFS = ['/admin/lms/courses', '/admin/lms/categories', '/admin/lms/coupons'];

const isCoursesRoute = (pathname: string) =>
  COURSES_CHILD_HREFS.some((href) => isPathActive(pathname, href));

interface AdminSidebarChild {
  href: string;
  label: string;
}

interface AdminSidebarGroupItem {
  label: string;
  icon: React.ReactNode;
  color: string;
  children: AdminSidebarChild[];
}

interface AdminSidebarLinkItem {
  href: string;
  label: string;
  icon: React.ReactNode;
  color: string;
}

type AdminSidebarItem = AdminSidebarGroupItem | AdminSidebarLinkItem;

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const router = useRouter();
  const pathname = usePathname();
  const [coursesMenuOpen, setCoursesMenuOpen] = useState(() => isCoursesRoute(pathname));
  const { admin, logout, isLoading, isAuthenticated } = useAdminAuth();

  // Redirect to login if not authenticated
  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.push('/admin-auth/login');
    }
  }, [isLoading, isAuthenticated, router]);

  const handleLogout = async () => {
    try {
      await logout();
      toast.success('Logged out successfully');
    } catch (error) {
      toast.error('Error during logout');
    }
  };

  // Show loading while checking authentication
  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-gray-100">
        <div className="text-center">
          <FaSpinner className="animate-spin text-4xl text-teal-600 mx-auto mb-4" />
          <p className="text-gray-600">Loading admin dashboard...</p>
        </div>
      </div>
    );
  }

  // Don't render if not authenticated
  if (!isAuthenticated || !admin) {
    return null;
  }

  const menuItems: AdminSidebarItem[] = [
    {
      href: '/admin/dashboard',
      label: 'Dashboard',
      icon: <MdDashboard className="w-5 h-5" />,
      color: 'bg-blue-500'
    },
    {
      href: '/admin/bulk-uploader',
      label: 'Bulk Resume Upload',
      icon: <MdUpload className="w-5 h-5" />,
      color: 'bg-green-500'
    },
    {
      href: '/admin/candidates',
      label: 'Manage Candidates',
      icon: <MdPeople className="w-5 h-5" />,
      color: 'bg-purple-500'
    },
    {
      href: '/admin/companies',
      label: 'Manage Companies',
      icon: <MdBusiness className="w-5 h-5" />,
      color: 'bg-indigo-500'
    },
    {
      href: '/admin/jobs',
      label: 'Manage Jobs',
      icon: <MdWork className="w-5 h-5" />,
      color: 'bg-teal-500'
    },
    {
      href: '/admin/jobs/bulk-upload',
      label: 'Bulk Job Upload',
      icon: <FaFileUpload className="w-5 h-5" />,
      color: 'bg-blue-600'
    },
    {
      href: '/admin/campus',
      label: 'Campus Recruitment',
      icon: <FaGraduationCap className="w-5 h-5" />,
      color: 'bg-teal-600'
    },
    {
      href: '/admin/job-categories',
      label: 'Job Categories',
      icon: <MdCategory className="w-5 h-5" />,
      color: 'bg-orange-500'
    },
    {
      href: '/admin/users',
      label: 'Manage Users',
      icon: <FaUsers className="w-5 h-5" />,
      color: 'bg-pink-500'
    },
    {
      href: '/admin/payment-requests',
      label: 'Payment Requests',
      icon: <MdPayment className="w-5 h-5" />,
      color: 'bg-yellow-500'
    },
    {
      href: '/admin/career-plan-purchases',
      label: 'Career Plan Purchases',
      icon: <MdWorkspacePremium className="w-5 h-5" />,
      color: 'bg-yellow-600'
    },
    {
      href: '/admin/career-plan-appointments',
      label: 'Career Plan Appointments',
      icon: <MdEventAvailable className="w-5 h-5" />,
      color: 'bg-amber-600'
    },
    {
      href: '/admin/skills',
      label: 'Manage Skills',
      icon: <MdSettings className="w-5 h-5" />,
      color: 'bg-gray-500'
    },
    {
      href: '/admin/contacts',
      label: 'Contact Messages',
      icon: <MdMessage className="w-5 h-5" />,
      color: 'bg-cyan-500'
    },
    {
      href: '/admin/leads',
      label: 'Leads',
      icon: <FaUserTie className="w-5 h-5" />,
      color: 'bg-teal-600'
    },
    {
      href: '/admin/conversations',
      label: 'Conversations',
      icon: <FaComments className="w-5 h-5" />,
      color: 'bg-indigo-600'
    },
    {
      href: '/admin/success-stories',
      label: 'Success Stories',
      icon: <MdStar className="w-5 h-5" />,
      color: 'bg-amber-500'
    },
    {
      href: '/admin/blogs',
      label: 'Manage Blogs',
      icon: <MdArticle className="w-5 h-5" />,
      color: 'bg-emerald-500'
    },
    {
      href: '/admin/comments',
      label: 'Manage Comments',
      icon: <FaComments className="w-5 h-5" />,
      color: 'bg-rose-500'
    },
    {
      href: '/admin/settings/site-statistics',
      label: 'Site Statistics',
      icon: <FaCogs className="w-5 h-5" />,
      color: 'bg-slate-500'
    },
    {
      href: '/admin/email-analytics',
      label: 'Email Analytics',
      icon: <FaEnvelope className="w-5 h-5" />,
      color: 'bg-rose-600'
    },
    // LMS module
    {
      href: '/admin/lms',
      label: 'Analytics',
      icon: <MdAnalytics className="w-5 h-5" />,
      color: 'bg-teal-600'
    },
    {
      label: 'Courses',
      icon: <MdMenuBook className="w-5 h-5" />,
      color: 'bg-teal-600',
      children: [
        { href: '/admin/lms/courses', label: 'Manage courses' },
        { href: '/admin/lms/courses/new', label: 'Add new course' },
        { href: '/admin/lms/categories', label: 'Course category' },
        { href: '/admin/lms/coupons', label: 'Coupons' },
      ],
    },
    {
      label: 'Enrollments',
      icon: <MdPeople className="w-5 h-5" />,
      color: 'bg-teal-600',
      children: [
        { href: '/admin/lms/enrollments', label: 'Enrollment history' },
        { href: '/admin/lms/enrollments/new', label: 'New enrollment' },
      ],
    },
    {
      label: 'Instructors',
      icon: <MdPerson className="w-5 h-5" />,
      color: 'bg-teal-600',
      children: [
        { href: '/admin/lms/teachers', label: 'Manage instructors' },
        { href: '/admin/lms/teachers/new', label: 'Add new instructor' },
        { href: '/admin/lms/payouts', label: 'Instructor payout' },
        { href: '/admin/lms/instructor-settings', label: 'Instructor settings' },
        { href: '/admin/lms/applications', label: 'Applications' },
      ],
    },
    {
      label: 'Students',
      icon: <MdPeople className="w-5 h-5" />,
      color: 'bg-teal-600',
      children: [
        { href: '/admin/lms/students', label: 'Manage students' },
        { href: '/admin/lms/students/new', label: 'Add student' },
      ],
    },
    {
      href: '/admin/lms/payments',
      label: 'Payments',
      icon: <MdPayments className="w-5 h-5" />,
      color: 'bg-teal-600'
    },
    {
      href: '/admin/lms/payouts',
      label: 'Payouts',
      icon: <MdAccountBalanceWallet className="w-5 h-5" />,
      color: 'bg-teal-600'
    },
    {
      href: '/admin/lms/settings',
      label: 'Settings',
      icon: <MdSettings className="w-5 h-5" />,
      color: 'bg-teal-600'
    },
    {
      href: '/admin/lms/funnels',
      label: 'Funnels',
      icon: <MdFilterAlt className="w-5 h-5" />,
      color: 'bg-teal-600'
    },
    // Commented out modules as requested
    // { 
    //   href: '/admin/events', 
    //   label: 'Manage Events', 
    //   icon: <FaCalendarAlt className="w-5 h-5" />,
    //   color: 'bg-lime-500'
    // },
    // { 
    //   href: '/admin/resources', 
    //   label: 'Career Resources', 
    //   icon: <FaBookOpen className="w-5 h-5" />,
    //   color: 'bg-violet-500'
    // },
    // { 
    //   href: '/admin/reports', 
    //   label: 'Review Reports', 
    //   icon: <FaFlag className="w-5 h-5" />,
    //   color: 'bg-red-500'
    // },
  ];

  const getPageTitle = () => {
    for (const item of menuItems) {
      if ('children' in item) {
        const child = item.children.find((c) => c.href === pathname);
        if (child) return child.label;
      } else if (item.href === pathname) {
        return item.label;
      }
    }
    return pathname.startsWith('/admin/lms') ? 'LMS' : 'Admin Dashboard';
  };

  return (
    <div className="flex h-screen bg-gray-100 overflow-hidden">
      {/* Mobile Overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black bg-opacity-50 z-40 xl:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`flex flex-col bg-white border-r border-gray-200 shadow-sm transition-all duration-300 ease-in-out xl:translate-x-0 ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'
          } ${sidebarCollapsed ? 'w-16' : 'w-64'} fixed xl:relative inset-y-0 left-0 z-50 xl:z-auto`}
      >
        {/* Sidebar Header */}
        <div className="flex items-center justify-between h-16 px-6 border-b border-gray-200 bg-white">
          {!sidebarCollapsed && (
            <div className="flex items-center space-x-3">
              <span className="font-semibold text-gray-900 text-lg">Admin Panel</span>
            </div>
          )}
          <button
            onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
            className="hidden xl:flex p-2 rounded-lg hover:bg-gray-100 transition-all duration-200"
          >
            <HiOutlineMenuAlt3 className="w-5 h-5 text-gray-600" />
          </button>
          <button
            onClick={() => setSidebarOpen(false)}
            className="xl:hidden p-2 rounded-lg hover:bg-gray-100 transition-all duration-200"
          >
            <FaTimes className="w-5 h-5 text-gray-600" />
          </button>
        </div>

        {/* Admin Info */}
        {!sidebarCollapsed && (
          <div className="p-4 border-b border-gray-200 bg-gray-50">
            <div className="flex items-center space-x-3">
              <div className="relative">
                <div className="w-10 h-10 bg-blue-600 rounded-full flex items-center justify-center">
                  <span className="text-white font-medium text-sm">
                    {admin?.name?.charAt(0)?.toUpperCase() || 'A'}
                  </span>
                </div>
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-gray-900 truncate">
                  {admin?.name || 'Administrator'}
                </p>
                <p className="text-xs text-gray-500 truncate">Admin</p>
              </div>
            </div>
          </div>
        )}

        {/* Navigation */}
        <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
          {menuItems.map((item) => {
            if ('children' in item) {
              const isGroupActive = item.children.some((child) => isPathActive(pathname, child.href));
              return (
                <div key={item.label}>
                  <button
                    type="button"
                    onClick={() => setCoursesMenuOpen(!coursesMenuOpen)}
                    className={`group flex items-center w-full px-3 py-2 text-sm font-medium rounded-lg transition-all duration-200 ${isGroupActive
                        ? 'bg-blue-600 text-white shadow-sm'
                        : 'text-gray-700 hover:text-gray-900 hover:bg-gray-100'
                      }`}
                    title={sidebarCollapsed ? item.label : undefined}
                    aria-expanded={coursesMenuOpen}
                  >
                    <span className={`${isGroupActive ? 'text-white' : 'text-gray-500 group-hover:text-gray-700'} transition-colors duration-200`}>
                      {item.icon}
                    </span>
                    {!sidebarCollapsed && (
                      <>
                        <span className="ml-3 flex-1 truncate text-left">{item.label}</span>
                        <FaChevronDown
                          className={`w-3.5 h-3.5 transition-transform duration-200 ${coursesMenuOpen ? 'rotate-180' : ''} ${isGroupActive ? 'text-white' : 'text-gray-400'}`}
                        />
                      </>
                    )}
                  </button>
                  {!sidebarCollapsed && coursesMenuOpen && (
                    <div className="mt-1 ml-11 space-y-1 border-l border-gray-200 pl-3">
                      {item.children.map((child) => {
                        const isChildActive = isPathActive(pathname, child.href);
                        return (
                          <Link
                            key={child.href}
                            href={child.href}
                            onClick={() => setSidebarOpen(false)}
                            className={`block px-3 py-1.5 text-sm font-medium rounded-lg transition-all duration-200 ${isChildActive
                                ? 'bg-blue-100 text-blue-700'
                                : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
                              }`}
                          >
                            {child.label}
                          </Link>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            }

            const isActive = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setSidebarOpen(false)}
                className={`group flex items-center px-3 py-2 text-sm font-medium rounded-lg transition-all duration-200 ${isActive
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'text-gray-700 hover:text-gray-900 hover:bg-gray-100'
                  }`}
                title={sidebarCollapsed ? item.label : undefined}
              >
                <span className={`${isActive ? 'text-white' : 'text-gray-500 group-hover:text-gray-700'} transition-colors duration-200`}>
                  {item.icon}
                </span>
                {!sidebarCollapsed && (
                  <span className="ml-3 truncate">{item.label}</span>
                )}
              </Link>
            );
          })}
        </nav>

        {/* Logout Button */}
        <div className="p-4 border-t border-white/10">
          <button
            onClick={handleLogout}
            className="group flex items-center w-full px-4 py-3 text-sm font-semibold text-gray-700 hover:text-white hover:bg-gradient-to-r hover:from-red-500 hover:to-pink-600 rounded-2xl transition-all duration-300 transform hover:scale-105 hover:shadow-lg"
            title={sidebarCollapsed ? 'Logout' : undefined}
          >
            <FaSignOutAlt className="w-5 h-5 text-gray-500 group-hover:text-white transition-all duration-300" />
            {!sidebarCollapsed && (
              <span className="ml-4 truncate font-medium">Sign Out</span>
            )}
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col bg-transparent">
        {/* Top Navigation */}
        <header className="bg-white/80 backdrop-blur-xl border-b border-white/20 h-20 flex items-center justify-between px-6 sm:px-8 shadow-sm">
          {/* Mobile menu button */}
          <button
            onClick={() => setSidebarOpen(true)}
            className="xl:hidden p-3 rounded-2xl hover:bg-blue-50 transition-all duration-200 shadow-sm"
          >
            <FaBars className="w-6 h-6 text-gray-700" />
          </button>

          {/* Breadcrumb or Title */}
          <div className="flex items-center space-x-4">
            <div className="flex items-center space-x-3">
              <div className="w-3 h-3 bg-gradient-to-r from-blue-500 to-purple-500 rounded-full"></div>
              <h1 className="text-2xl sm:text-3xl font-bold bg-gradient-to-r from-gray-800 to-gray-600 bg-clip-text text-transparent">
                {getPageTitle()}
              </h1>
            </div>
          </div>

          {/* Right side actions */}
          <div className="flex items-center space-x-6">
            <div className="hidden sm:flex items-center space-x-3 bg-gradient-to-r from-blue-50 to-indigo-50 px-4 py-2 rounded-2xl">
              <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></div>
              <span className="text-sm font-medium text-gray-700">
                {admin?.name}
              </span>
            </div>
            <div className="text-xs text-gray-500 font-medium">
              {new Date().toLocaleDateString('en-US', {
                weekday: 'short',
                month: 'short',
                day: 'numeric'
              })}
            </div>
          </div>
        </header>

        {/* Main Content Area */}
        <main className="flex-1 overflow-auto bg-transparent">
          <div className="h-full p-6 sm:p-8">
            <div className="max-w-full">
              {children}
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}