import { NextRequest, NextResponse } from 'next/server';
import { execFile } from 'child_process';
import { promisify } from 'util';
import { writeFileSync, readFileSync, unlinkSync, mkdirSync } from 'fs';
import { tmpdir } from 'os';
import { join } from 'path';
import { logger } from '@/app/lib/logger';

const exec = promisify(execFile);
const FRONTEND_DIR = process.env.FRONTEND_DIR || '/home/hyluminix/frontend';

/**
 * Export a resume as PDF by rendering the SAME preview HTML through headless
 * Chromium (Playwright), so the PDF matches the on-screen preview exactly.
 */
export async function POST(request: NextRequest) {
  const { sessionId, templateId, accent, fontSize, margin, paper } = await request.json().catch(() => ({}));

  if (!sessionId) {
    return NextResponse.json({ error: 'session_id required' }, { status: 400 });
  }

  let html: string | null = null;
  try {
    const backend = (process.env.NEXT_PUBLIC_API_URL || 'https://api.joblumin.com/api').replace(/\/$/, '');
    const preview = await fetch(`${backend}/resume-builder/preview`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({
        session_id: sessionId,
        template_id: templateId || 'modern',
        accent: accent || '#0D9488',
        font_size: fontSize || 10.5,
        margin: margin || 'compact',
        paper: paper || 'a4',
      }),
    });
    const json = await preview.json().catch(() => ({}));
    html = json?.data?.html || null;
  } catch (e: any) {
    logger.error('Export: failed to fetch preview HTML', e);
  }

  if (!html) {
    return NextResponse.json({ error: 'Could not generate resume HTML' }, { status: 500 });
  }

  const stamp = Date.now();
  const tmp = tmpdir();
  const htmlPath = join(tmp, `resume-${stamp}.html`);
  const pdfPath = join(tmp, `resume-${stamp}.pdf`);

  try {
    writeFileSync(htmlPath, html);
    await exec('/usr/bin/node', [join(FRONTEND_DIR, 'scripts/html2pdf.js'), htmlPath, pdfPath], {
      timeout: 45000,
    });
    const pdf = readFileSync(pdfPath);
    return new NextResponse(new Uint8Array(pdf), {
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': 'attachment; filename="resume.pdf"',
        'Content-Length': pdf.length.toString(),
      },
    });
  } catch (e: any) {
    logger.error('Export: PDF conversion failed', e);
    return NextResponse.json({ error: 'PDF conversion failed: ' + e.message }, { status: 500 });
  } finally {
    try { unlinkSync(htmlPath); unlinkSync(pdfPath); } catch {}
  }
}