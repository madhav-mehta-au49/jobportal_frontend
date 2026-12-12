import { NextRequest, NextResponse } from 'next/server';
import { companyService } from '@/app/services/companies/companyService';
import { logger } from '@/app/lib/logger';

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  // Support both ?query= and ?search= for robustness
  const search = searchParams.get('search') || searchParams.get('query') || '';
  try {
    // Use getCompanies with search param for search
    const companies = await companyService.getCompanies({ search, limit: 10 });
    // Log the raw response for debugging
    logger.debug('Company search API raw response:', companies);
    // Try to normalize to an array of companies
    const results = Array.isArray(companies.data) ? companies.data : companies;
    return NextResponse.json({ results });
  } catch (error) {
    logger.error('Company search API error:', error);
    return NextResponse.json({ results: [], error: 'Failed to fetch companies' }, { status: 500 });
  }
}
