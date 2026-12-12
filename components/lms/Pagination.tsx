'use client';

import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { PaginationMeta } from '@/types/lms';

interface PaginationProps {
  meta: PaginationMeta;
  onPageChange: (page: number) => void;
}

/** Numbered pages with ellipsis, capped at ~7 buttons. */
function pageItems(current: number, last: number): Array<number | '…'> {
  if (last <= 7) {
    return Array.from({ length: last }, (_, i) => i + 1);
  }

  const pages: Array<number | '…'> = [1];

  if (current <= 4) {
    pages.push(2, 3, 4, 5, '…', last);
  } else if (current >= last - 3) {
    pages.push('…', last - 4, last - 3, last - 2, last - 1, last);
  } else {
    pages.push('…', current - 1, current, current + 1, '…', last);
  }

  return pages;
}

const Pagination: React.FC<PaginationProps> = ({ meta, onPageChange }) => {
  const { current_page, last_page } = meta;

  if (last_page <= 1) {
    return null;
  }

  const btn = (page: number, active: boolean) =>
    `inline-flex h-9 min-w-9 items-center justify-center rounded-md px-2 text-sm font-medium transition-colors ${
      active
        ? 'bg-teal-600 text-white'
        : 'text-gray-600 hover:bg-teal-50 hover:text-teal-700'
    }`;

  return (
    <nav aria-label="Pagination" className="mt-8 flex items-center justify-center gap-1.5">
      <button
        type="button"
        aria-label="Previous page"
        disabled={current_page <= 1}
        onClick={() => onPageChange(current_page - 1)}
        className={`${btn(current_page, false)} disabled:cursor-not-allowed disabled:opacity-40`}
      >
        <ChevronLeft className="h-4 w-4" />
      </button>

      {pageItems(current_page, last_page).map((item, i) =>
        item === '…' ? (
          <span key={`ellipsis-${i}`} aria-hidden="true" className="px-1 text-sm text-gray-400">
            …
          </span>
        ) : (
          <button
            key={item}
            type="button"
            aria-label={`Page ${item}`}
            aria-current={item === current_page ? 'page' : undefined}
            onClick={() => onPageChange(item)}
            className={btn(item, item === current_page)}
          >
            {item}
          </button>
        )
      )}

      <button
        type="button"
        aria-label="Next page"
        disabled={current_page >= last_page}
        onClick={() => onPageChange(current_page + 1)}
        className={`${btn(current_page, false)} disabled:cursor-not-allowed disabled:opacity-40`}
      >
        <ChevronRight className="h-4 w-4" />
      </button>
    </nav>
  );
};

export default Pagination;
