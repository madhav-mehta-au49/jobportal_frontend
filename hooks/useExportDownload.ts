'use client';

import { useMutation } from '@tanstack/react-query';
import {
  exportPdf,
  exportWord,
} from '@/app/services/resume-builder/resumeBuilderApi';

/**
 * Trigger a browser download of a Blob.
 */
function downloadBlob(blob: Blob, filename: string) {
  const url = window.URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.URL.revokeObjectURL(url);
}

/**
 * Hook: Export and download a resume as PDF or Word document.
 *
 * Mutations accept `{ format, sessionId, templateId }`.
 */
export function useExportDownload() {
  return useMutation({
    mutationFn: async ({
      format,
      sessionId,
      templateId,
      accent,
      fontSize,
      margin,
      paper,
    }: {
      format: 'pdf' | 'word';
      sessionId: string;
      templateId: string;
      accent?: string;
      fontSize?: number;
      margin?: string;
      paper?: string;
    }) => {
      const blob =
        format === 'pdf'
          ? await exportPdf(sessionId, templateId, { accent, fontSize, margin, paper })
          : await exportWord(sessionId, templateId);
      downloadBlob(blob, format === 'pdf' ? 'resume.pdf' : 'resume.docx');
    },
  });
}
