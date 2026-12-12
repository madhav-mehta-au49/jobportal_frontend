import { NextRequest, NextResponse } from 'next/server';
import { JobService } from '@/app/services/jobs/jobService';

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const query = searchParams.get('query') || '';
  try {
    // Use quickSearch to search jobs by title/description
    const jobs = await JobService.quickSearch(query);
    return NextResponse.json({ results: jobs });
  } catch (error) {
    return NextResponse.json({ results: [], error: 'Failed to fetch jobs' }, { status: 500 });
  }
}
