import { NextResponse } from 'next/server';
import { logger } from '@/app/lib/logger';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';
const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://joblumin.com';

// ponytail: backend /sitemap-lms-courses.xml doesn't exist yet (07-seo-strategy §7.3),
// so page through the public catalog. Capped at 20 pages (1000 courses) — raise with catalog.
const MAX_PAGES = 20;
const PER_PAGE = 50;

interface CourseCard {
  slug: string;
}

async function fetchCourses(): Promise<CourseCard[]> {
  const courses: CourseCard[] = [];
  let page = 1;

  while (page <= MAX_PAGES) {
    let res: Response;
    try {
      res = await fetch(
        `${API_BASE_URL}/lms/courses?per_page=${PER_PAGE}&page=${page}&sort=newest`,
        { next: { revalidate: 3600 } }
      );
    } catch (err) {
      logger.error(`LMS sitemap fetch failed (page ${page}):`, err);
      break;
    }

    if (!res.ok) {
      logger.warn(`LMS courses API returned ${res.status} on page ${page}`);
      break;
    }

    const data = (await res.json()) as { data: CourseCard[]; meta?: { last_page: number; current_page: number } };
    const items = data?.data ?? [];
    courses.push(...items);

    const lastPage = data?.meta?.last_page ?? page;
    if (page >= lastPage) {
      break;
    }
    page += 1;
  }

  return courses;
}

export async function GET() {
  const courses = await fetchCourses();
  const today = new Date().toISOString().split('T')[0];

  const urlset = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>${SITE_URL}/courses</loc>
    <lastmod>${today}</lastmod>
    <changefreq>daily</changefreq>
    <priority>0.8</priority>
  </url>
  ${courses
    .map(
      (c) => `  <url>
    <loc>${SITE_URL}/courses/${c.slug}</loc>
    <lastmod>${today}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.7</priority>
  </url>`
    )
    .join('\n')}
</urlset>`;

  return new NextResponse(urlset, {
    status: 200,
    headers: {
      'Content-Type': 'application/xml; charset=UTF-8',
      'Cache-Control': 'public, max-age=3600, s-maxage=3600',
    },
  });
}

export const revalidate = 43200;
