import React from 'react';
import Link from 'next/link';
import { ChevronRight, Home } from 'lucide-react';

export interface BreadcrumbItem {
  name: string;
  href?: string;
  current?: boolean;
}

interface BreadcrumbProps {
  items: BreadcrumbItem[];
  className?: string;
}

const Breadcrumb: React.FC<BreadcrumbProps> = ({ items, className = '' }) => {
  if (!items || items.length === 0) {
    return null;
  }

  return (
    <nav aria-label="Breadcrumb" className={`flex ${className}`}>
      <ol role="list" className="flex items-center space-x-2">
        {/* Home icon */}
        <li>
          <div>
            <Link
              href="/"
              className="text-gray-400 hover:text-gray-500 transition-colors duration-200"
              aria-label="Go to homepage"
            >
              <Home className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </li>

        {items.map((item, index) => (
          <li key={index}>
            <div className="flex items-center">
              <ChevronRight 
                className="h-4 w-4 text-gray-300 mr-2" 
                aria-hidden="true"
              />
              {item.href && !item.current ? (
                <Link
                  href={item.href}
                  className="text-sm font-medium text-gray-500 hover:text-gray-700 transition-colors duration-200"
                  aria-current={item.current ? 'page' : undefined}
                >
                  {item.name}
                </Link>
              ) : (
                <span
                  className={`text-sm font-medium ${
                    item.current
                      ? 'text-gray-700 dark:text-gray-200'
                      : 'text-gray-500 dark:text-gray-400'
                  }`}
                  aria-current={item.current ? 'page' : undefined}
                >
                  {item.name}
                </span>
              )}
            </div>
          </li>
        ))}
      </ol>
    </nav>
  );
};

export default Breadcrumb;
