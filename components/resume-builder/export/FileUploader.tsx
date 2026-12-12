'use client';
import React, { useRef, useState } from 'react';

interface FileUploaderProps {
  onFileSelected: (file: File) => void;
  isUploading?: boolean;
  error?: string | null;
}

const ALLOWED_TYPES = ['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'];
const MAX_SIZE = 5 * 1024 * 1024; // 5MB

export function ResumeFileUploader({ onFileSelected, isUploading = false, error }: FileUploaderProps) {
  const [dragOver, setDragOver] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const isTouchDevice = typeof window !== 'undefined' && 'ontouchstart' in window;

  const validateAndSelect = (file: File) => {
    setValidationError(null);
    if (!ALLOWED_TYPES.includes(file.type)) {
      setValidationError('Please upload a PDF or DOCX file.');
      return;
    }
    if (file.size > MAX_SIZE) {
      setValidationError('File size exceeds 5MB limit.');
      return;
    }
    onFileSelected(file);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault(); setDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file) validateAndSelect(file);
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) validateAndSelect(file);
  };

  const displayError = error || validationError;

  return (
    <div>
      <div
        onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
        onDragLeave={() => setDragOver(false)}
        onDrop={handleDrop}
        onClick={() => inputRef.current?.click()}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') inputRef.current?.click(); }}
        aria-label="Upload resume file"
        className={`border-2 border-dashed rounded-[var(--radius)] p-8 text-center cursor-pointer transition-colors
          ${dragOver ? 'border-teal-500 bg-teal-50' : 'border-gray-300 hover:border-teal-400 hover:bg-gray-50'}
          ${isUploading ? 'pointer-events-none opacity-60' : ''}`}
      >
        <input ref={inputRef} type="file" accept=".pdf,.doc,.docx" onChange={handleChange} className="hidden" aria-hidden="true" />
        {isUploading ? (
          <div className="space-y-3">
            <div className="animate-spin w-8 h-8 border-2 border-teal-600 border-t-transparent rounded-full mx-auto"></div>
            <p className="text-sm text-gray-600">Analyzing your resume...</p>
          </div>
        ) : (
          <>
            <div className="text-4xl mb-3">📄</div>
            <p className="text-sm font-medium text-gray-700 mb-1">
              {isTouchDevice ? 'Tap to upload your resume' : 'Drag & drop your resume here, or click to browse'}
            </p>
            <p className="text-xs text-gray-500">PDF or DOCX · Max 5MB</p>
            <p className="text-xs text-gray-400 mt-2">
              Your resume text will be analyzed by AI (OpenAI). Your data is sent securely and is not used for training.
              <a href="/privacy" className="text-teal-600 hover:text-teal-800 underline ml-1">Privacy Policy</a>
            </p>
          </>
        )}
      </div>
      {displayError && (
        <p className="mt-2 text-sm text-red-600" role="alert">{displayError}</p>
      )}
    </div>
  );
}
