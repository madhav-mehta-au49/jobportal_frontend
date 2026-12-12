'use client';
import React from 'react';
import { cn } from '@/lib/utils';

interface ItemHelpers {
  onUpdate: <T>(updated: T) => void;
  onRemove: () => void;
}

interface DynamicListFormProps<T extends { id?: string }> {
  items: T[];
  onChange: (items: T[]) => void;
  renderItem: (item: T, index: number, helpers: ItemHelpers) => React.ReactNode;
  createItem: () => T;
  addButtonLabel: string;
  emptyState?: { icon?: React.ReactNode; title: string; description: string };
  maxItems?: number;
  itemTitle?: (item: T, index: number) => string;
}

export function DynamicListForm<T extends { id?: string }>({
  items, onChange, renderItem, createItem, addButtonLabel,
  emptyState, maxItems = 20, itemTitle
}: DynamicListFormProps<T>) {
  const [expandedIndex, setExpandedIndex] = React.useState<number | null>(null);
  const idCounter = React.useRef(0);

  const generateId = () => `item_${++idCounter.current}_${Date.now()}`;

  const handleAdd = () => {
    if (items.length >= maxItems) return;
    const newItem = { ...createItem(), id: generateId() };
    const newItems = [...items, newItem];
    onChange(newItems);
    setExpandedIndex(newItems.length - 1);
  };

  const handleRemove = (index: number) => {
    const newItems = items.filter((_, i) => i !== index);
    onChange(newItems);
    if (expandedIndex === index) setExpandedIndex(null);
    else if (expandedIndex !== null && expandedIndex > index) setExpandedIndex(expandedIndex - 1);
  };

  const handleUpdate = (index: number, updated: T) => {
    const newItems = [...items];
    newItems[index] = updated;
    onChange(newItems);
  };

  if (items.length === 0 && emptyState) {
    return (
      <div className="text-center py-12 bg-gray-50 rounded-[var(--radius)] border-2 border-dashed border-gray-200">
        {emptyState.icon && <div className="flex justify-center mb-3 text-gray-400">{emptyState.icon}</div>}
        <h3 className="text-lg font-medium text-gray-900 mb-1">{emptyState.title}</h3>
        <p className="text-sm text-gray-500 mb-4">{emptyState.description}</p>
        <button type="button" onClick={handleAdd}
          className="inline-flex items-center px-4 py-2 text-sm font-medium text-teal-700 bg-teal-50 border border-teal-200 rounded-[var(--radius)] hover:bg-teal-100">
          + {addButtonLabel}
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {items.map((item, index) => (
        <div key={item.id || index} className="bg-white border border-gray-200 rounded-[var(--radius)] overflow-hidden">
          <button
            type="button"
            onClick={() => setExpandedIndex(expandedIndex === index ? null : index)}
            aria-expanded={expandedIndex === index}
            aria-controls={`panel-${item.id || index}`}
            className="w-full flex items-center justify-between px-4 py-3 bg-gray-50 hover:bg-gray-100 text-left"
          >
            <span className="font-medium text-sm text-gray-700">
              {itemTitle ? itemTitle(item, index) : `Entry ${index + 1}`}
            </span>
            <div className="flex items-center gap-2">
              <span
                role="button"
                tabIndex={0}
                onClick={(e) => { e.stopPropagation(); handleRemove(index); }}
                onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); handleRemove(index); } }}
                className="text-red-500 hover:text-red-700 text-sm font-medium cursor-pointer"
                aria-label={`Remove entry ${index + 1}`}
              >
                Remove
              </span>
              <svg className={cn('w-4 h-4 text-gray-400 transition-transform', expandedIndex === index && 'rotate-180')}
                fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
              </svg>
            </div>
          </button>
          {expandedIndex === index && (
            <div id={`panel-${item.id || index}`} className="p-4 border-t border-gray-200">
              {renderItem(item, index, {
                onUpdate: (updated) => handleUpdate(index, updated as T),
                onRemove: () => handleRemove(index),
              })}
            </div>
          )}
        </div>
      ))}
      {items.length < maxItems && (
        <button type="button" onClick={handleAdd}
          className="w-full py-3 text-sm font-medium text-teal-600 border-2 border-dashed border-teal-200 rounded-[var(--radius)] hover:bg-teal-50 transition-colors">
          + {addButtonLabel}
        </button>
      )}
    </div>
  );
}
