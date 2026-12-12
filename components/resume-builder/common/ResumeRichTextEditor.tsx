'use client';
import React, { useEffect, useRef } from 'react';

interface ResumeRichTextEditorProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  height?: string;
  label?: string;
}

/**
 * Simple rich text editor built on contentEditable + execCommand.
 * Reliable bullets/numbers (insertUnorderedList / insertOrderedList),
 * constrained box (fixed height + internal scroll), no Quill quirks.
 */
export function ResumeRichTextEditor({
  value,
  onChange,
  placeholder = 'Write your content...',
  height = '200px',
  label,
}: ResumeRichTextEditorProps) {
  const ref = useRef<HTMLDivElement>(null);
  const lastEmitted = useRef(value);
  const mounted = useRef(false);

  // Initialize on mount (avoid React re-writing the DOM and jumping the cursor).
  useEffect(() => {
    if (!mounted.current) {
      mounted.current = true;
      if (ref.current) ref.current.innerHTML = value || '';
      lastEmitted.current = value;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Sync external value changes (e.g., session load) without clobbering typing.
  useEffect(() => {
    if (!mounted.current) return;
    if (ref.current && value !== lastEmitted.current) {
      ref.current.innerHTML = value || '';
      lastEmitted.current = value;
    }
  }, [value]);

  const emit = () => {
    const html = ref.current?.innerHTML || '';
    lastEmitted.current = html;
    onChange(html);
  };

  const exec = (cmd: string) => {
    ref.current?.focus();
    document.execCommand(cmd);
    emit();
  };

  const toolBtn = (title: string, cmd: string, content: React.ReactNode) => (
    <button
      type="button"
      title={title}
      aria-label={title}
      onMouseDown={(e) => e.preventDefault()}
      onClick={() => exec(cmd)}
      className="w-8 h-8 inline-flex items-center justify-center rounded text-sm text-gray-700 hover:bg-gray-200 transition-colors"
    >
      {content}
    </button>
  );

  return (
    <div className="resume-rte-simple">
      {label && <label className="block text-sm font-medium text-gray-700 mb-1">{label}</label>}
      <div className="border border-gray-300 rounded-[var(--radius)] bg-white overflow-hidden focus-within:border-teal-500 focus-within:ring-1 focus-within:ring-teal-500">
        {/* Toolbar */}
        <div className="flex items-center gap-0.5 px-2 py-1.5 border-b border-gray-200 bg-gray-50">
          {toolBtn('Bold', 'bold', <b className="text-[15px]">B</b>)}
          {toolBtn('Italic', 'italic', <i className="text-[15px]">I</i>)}
          {toolBtn('Underline', 'underline', <u className="text-[15px]">U</u>)}
          <span className="w-px h-5 bg-gray-200 mx-1.5" />
          {toolBtn('Bullet list', 'insertUnorderedList', (
            <svg viewBox="0 0 18 18" className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="1.6">
              <line x1="7" x2="15" y1="6" y2="6" /><circle cx="3.5" cy="6" r="1" fill="currentColor" />
              <line x1="7" x2="15" y1="12" y2="12" /><circle cx="3.5" cy="12" r="1" fill="currentColor" />
            </svg>
          ))}
          {toolBtn('Numbered list', 'insertOrderedList', (
            <svg viewBox="0 0 18 18" className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="1.6">
              <text x="1" y="8" fontSize="6" fontWeight="700">1</text>
              <line x1="6" x2="15" y1="6" y2="6" />
              <text x="1" y="14" fontSize="6" fontWeight="700">2</text>
              <line x1="6" x2="15" y1="12" y2="12" />
            </svg>
          ))}
        </div>
        {/* Editable area */}
        <div
          ref={ref}
          contentEditable
          suppressContentEditableWarning
          data-placeholder={placeholder}
          onInput={emit}
          onBlur={emit}
          className="rte-body"
          style={{ minHeight: height, maxHeight: 240, overflowY: 'auto', padding: '10px 12px' }}
        />
      </div>
      <style jsx global>{`
        .resume-rte-simple .rte-body {
          font-size: 14px;
          line-height: 1.6;
          color: #111827;
          outline: none;
          overflow-wrap: break-word;
          word-wrap: break-word;
          white-space: pre-wrap;
        }
        .resume-rte-simple .rte-body:empty::before {
          content: attr(data-placeholder);
          color: #9ca3af;
          pointer-events: none;
        }
        .resume-rte-simple .rte-body ul {
          list-style: disc !important;
          padding-left: 1.4em !important;
          margin: 4px 0 !important;
        }
        .resume-rte-simple .rte-body ol {
          list-style: decimal !important;
          padding-left: 1.4em !important;
          margin: 4px 0 !important;
        }
        .resume-rte-simple .rte-body li { margin-bottom: 2px; }
        .resume-rte-simple .rte-body p { margin: 0 0 6px 0; }
      `}</style>
    </div>
  );
}