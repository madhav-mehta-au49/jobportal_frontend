import { NextResponse } from 'next/server';

export async function GET(request: Request) {
  // In real app, fetch stats from DB
  return NextResponse.json({
    totalJobs: 42,
    totalUsers: 100,
    totalApplications: 250,
  });
}
