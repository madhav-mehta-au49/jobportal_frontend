<?php

namespace App\Http\Controllers;

use App\Models\JobListing;
use App\Models\JobApplication;
use App\Models\Company;
use App\Models\Candidate;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Cache;

class StatsController extends Controller
{
    /**
     * Get general statistics for homepage
     */
    public function homepage(): JsonResponse
    {
        try {
            // Cache stats for 5 minutes to improve performance
            $stats = Cache::remember('homepage_stats', 300, function () {
                return [
                    'total_jobs' => JobListing::where('status', 'active')->count(),
                    'total_companies' => Company::count(), // No status filter since companies table doesn't have status column
                    'total_candidates' => Candidate::whereHas('user')->count(),
                    'success_rate' => $this->calculateSuccessRate(),
                    'featured_jobs_count' => JobListing::where('status', 'active')
                                                      ->where('featured', true)
                                                      ->where(function($query) {
                                                          $query->whereNull('featured_end_date')
                                                                ->orWhere('featured_end_date', '>', now());
                                                      })
                                                      ->count(),
                    'applications_this_month' => JobApplication::whereMonth('applied_at', now()->month)
                                                              ->whereYear('applied_at', now()->year)
                                                              ->count(),
                    'new_jobs_this_week' => JobListing::where('status', 'active')
                                                     ->where('created_at', '>=', now()->subWeek())
                                                     ->count(),
                    'active_employers' => Company::whereHas('jobListings', function($q) {
                                                    $q->where('status', 'active');
                                                })
                                                ->count(),
                ];
            });

            return response()->json([
                'status' => 'success',
                'data' => $stats
            ]);
        } catch (\Exception $e) {
            \Log::error('Error fetching homepage stats: ' . $e->getMessage());
            
            // Return fallback stats in case of error
            return response()->json([
                'status' => 'success',
                'data' => [
                    'total_jobs' => 0,
                    'total_companies' => 0,
                    'total_candidates' => 0,
                    'success_rate' => 0,
                    'featured_jobs_count' => 0,
                    'applications_this_month' => 0,
                    'new_jobs_this_week' => 0,
                    'active_employers' => 0,
                ]
            ]);
        }
    }

    /**
     * Calculate success rate based on job applications
     */
    private function calculateSuccessRate(): float
    {
        $totalApplications = JobApplication::count();
        
        if ($totalApplications === 0) {
            return 0;
        }

        $successfulApplications = JobApplication::whereIn('status', [
            'hired', 
            'accepted', 
            'offer_accepted',
            'completed'
        ])->count();

        $successRate = ($successfulApplications / $totalApplications) * 100;
        
        // Round to 1 decimal place and ensure it's at least 1% if there are successful applications
        return $successfulApplications > 0 ? max(1, round($successRate, 1)) : 0;
    }

    /**
     * Get detailed platform statistics (for admin or detailed views)
     */
    public function detailed(): JsonResponse
    {
        try {
            $stats = Cache::remember('detailed_stats', 600, function () {
                $totalJobs = JobListing::count();
                $activeJobs = JobListing::where('status', 'active')->count();
                $totalCompanies = Company::count();
                $activeCompanies = Company::where('status', 'active')->count();
                $totalCandidates = Candidate::whereHas('user')->count();
                $totalApplications = JobApplication::count();
                
                // Jobs by status
                $jobsByStatus = JobListing::select('status', DB::raw('count(*) as count'))
                    ->groupBy('status')
                    ->pluck('count', 'status')
                    ->toArray();

                // Applications by status
                $applicationsByStatus = JobApplication::select('status', DB::raw('count(*) as count'))
                    ->groupBy('status')
                    ->pluck('count', 'status')
                    ->toArray();

                // Monthly job postings (last 12 months)
                $monthlyJobs = JobListing::select(
                        DB::raw('DATE_FORMAT(created_at, "%Y-%m") as month'),
                        DB::raw('count(*) as count')
                    )
                    ->where('created_at', '>=', now()->subMonths(12))
                    ->groupBy('month')
                    ->orderBy('month')
                    ->get();

                // Monthly applications (last 12 months)
                $monthlyApplications = JobApplication::select(
                        DB::raw('DATE_FORMAT(applied_at, "%Y-%m") as month'),
                        DB::raw('count(*) as count')
                    )
                    ->where('applied_at', '>=', now()->subMonths(12))
                    ->groupBy('month')
                    ->orderBy('month')
                    ->get();

                return [
                    'overview' => [
                        'total_jobs' => $totalJobs,
                        'active_jobs' => $activeJobs,
                        'total_companies' => $totalCompanies,
                        'active_companies' => $activeCompanies,
                        'total_candidates' => $totalCandidates,
                        'total_applications' => $totalApplications,
                        'success_rate' => $this->calculateSuccessRate(),
                    ],
                    'breakdowns' => [
                        'jobs_by_status' => $jobsByStatus,
                        'applications_by_status' => $applicationsByStatus,
                    ],
                    'trends' => [
                        'monthly_jobs' => $monthlyJobs,
                        'monthly_applications' => $monthlyApplications,
                    ]
                ];
            });

            return response()->json([
                'status' => 'success',
                'data' => $stats
            ]);
        } catch (\Exception $e) {
            \Log::error('Error fetching detailed stats: ' . $e->getMessage());
            
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to fetch statistics'
            ], 500);
        }
    }
}
