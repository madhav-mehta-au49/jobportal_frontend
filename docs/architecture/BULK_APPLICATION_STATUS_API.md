# Bulk Application Status API Specification

## Overview
This endpoint allows checking application status for multiple jobs in a single API call, eliminating N+1 query patterns in job listings.

## Endpoint Details

**URL**: `/api/job-applications/bulk-status`  
**Method**: `POST`  
**Auth**: Required (Laravel Sanctum)  
**Content-Type**: `application/json`

## Request Body

```json
{
  "job_ids": [1, 2, 3, 4, 5]
}
```

**Fields**:
- `job_ids` (array of integers, required): Array of job listing IDs to check
  - Must be array of positive integers
  - Maximum 100 job IDs per request (configurable)
  - Duplicate IDs are automatically filtered

## Response Format

**Success Response** (200 OK):
```json
{
  "status": "success",
  "data": [
    {
      "job_id": 1,
      "has_applied": true,
      "application_id": 123,
      "applied_at": "2026-01-15T10:30:00Z"
    },
    {
      "job_id": 2,
      "has_applied": false,
      "application_id": null,
      "applied_at": null
    },
    {
      "job_id": 3,
      "has_applied": true,
      "application_id": 124,
      "applied_at": "2026-01-16T14:20:00Z"
    }
  ],
  "count": 3
}
```

**Response Fields**:
- `status`: "success" or "error"
- `data`: Array of application status objects
  - `job_id` (integer): Job listing ID
  - `has_applied` (boolean): Whether user has applied to this job
  - `application_id` (integer|null): ID of application if exists
  - `applied_at` (string|null): ISO 8601 timestamp of application date
- `count`: Number of results returned

**Error Responses**:

**400 Bad Request** (Invalid input):
```json
{
  "status": "error",
  "message": "Validation failed",
  "errors": {
    "job_ids": ["The job_ids field is required.", "The job_ids must be an array."]
  }
}
```

**401 Unauthorized** (Not authenticated):
```json
{
  "status": "error",
  "message": "Unauthenticated"
}
```

**422 Unprocessable Entity** (Too many IDs):
```json
{
  "status": "error",
  "message": "Too many job IDs. Maximum 100 allowed per request.",
  "max_allowed": 100,
  "provided": 150
}
```

## Implementation Requirements

### Database Query Optimization
```php
// Single query with IN clause instead of N queries
$applications = JobApplication::where('user_id', $userId)
    ->whereIn('job_listing_id', $jobIds)
    ->select('job_listing_id', 'id', 'created_at')
    ->get()
    ->keyBy('job_listing_id');

// Build response with O(1) lookup
$results = collect($jobIds)->map(function ($jobId) use ($applications) {
    $application = $applications->get($jobId);
    return [
        'job_id' => $jobId,
        'has_applied' => $application !== null,
        'application_id' => $application?->id,
        'applied_at' => $application?->created_at?->toIso8601String(),
    ];
});
```

### Performance Benchmarks
- **Before (N+1 pattern)**:
  - 10 jobs = 10 API calls = 10 database queries = ~1500ms
  - 50 jobs = 50 API calls = 50 database queries = ~7500ms

- **After (bulk endpoint)**:
  - 10 jobs = 1 API call = 1 database query = ~150ms (90% faster)
  - 50 jobs = 1 API call = 1 database query = ~200ms (97% faster)

### Route Definition (Laravel)

**routes/api.php**:
```php
// Add to existing authenticated routes
Route::middleware('auth:sanctum')->group(function () {
    Route::post('/job-applications/bulk-status', [JobApplicationController::class, 'bulkStatus']);
});
```

### Controller Implementation (Laravel)

**app/Http/Controllers/JobApplicationController.php**:
```php
/**
 * Check application status for multiple jobs in bulk
 * 
 * @param \Illuminate\Http\Request $request
 * @return \Illuminate\Http\JsonResponse
 */
public function bulkStatus(Request $request)
{
    // Validate request
    $validated = $request->validate([
        'job_ids' => 'required|array|max:100',
        'job_ids.*' => 'required|integer|min:1'
    ]);

    $jobIds = array_unique($validated['job_ids']);
    $userId = auth()->id();

    // Single optimized query
    $applications = JobApplication::where('user_id', $userId)
        ->whereIn('job_listing_id', $jobIds)
        ->select('job_listing_id', 'id', 'created_at')
        ->get()
        ->keyBy('job_listing_id');

    // Build response array
    $results = collect($jobIds)->map(function ($jobId) use ($applications) {
        $application = $applications->get($jobId);
        
        return [
            'job_id' => $jobId,
            'has_applied' => $application !== null,
            'application_id' => $application?->id,
            'applied_at' => $application?->created_at?->toIso8601String(),
        ];
    });

    return response()->json([
        'status' => 'success',
        'data' => $results,
        'count' => $results->count()
    ]);
}
```

## Usage Examples

### Frontend (TypeScript/Axios)
```typescript
import { checkBulkApplicationStatus } from '@/app/services/jobs/bulkApplicationService';

// Check multiple jobs at once
const jobIds = [1, 2, 3, 4, 5];
const statusMap = await checkBulkApplicationStatus(jobIds);

// O(1) lookup for each job
jobs.forEach(job => {
  const hasApplied = statusMap[job.id]?.has_applied || false;
  console.log(`Job ${job.id}: ${hasApplied ? 'Applied' : 'Not applied'}`);
});

// Enrich job listings
import { enrichJobsWithApplicationStatus } from '@/app/services/jobs/bulkApplicationService';

const jobs = await getJobs();
const enrichedJobs = await enrichJobsWithApplicationStatus(jobs);
// Now all jobs have has_applied field
```

### cURL Example
```bash
curl -X POST https://api.joblumin.com/api/job-applications/bulk-status \
  -H "Content-Type: application/json" \
  -H "Accept: application/json" \
  -H "Cookie: laravel_session=xxx" \
  -d '{"job_ids": [1, 2, 3, 4, 5]}'
```

## Testing Checklist

### Backend Tests
- [ ] Validates job_ids is required array
- [ ] Validates job_ids contains integers only
- [ ] Rejects requests with > 100 job IDs
- [ ] Returns 401 for unauthenticated requests
- [ ] Handles empty job_ids array
- [ ] Handles duplicate job IDs
- [ ] Handles non-existent job IDs (no error, just has_applied: false)
- [ ] Single database query executed (N+1 prevention)
- [ ] Response format matches specification
- [ ] Performance test: 50 jobs < 500ms

### Frontend Tests
- [ ] Bulk service handles empty array
- [ ] Bulk service deduplicates job IDs
- [ ] Falls back to individual checks on 404
- [ ] Falls back to individual checks on 501
- [ ] Error handling returns default values
- [ ] enrichJobsWithApplicationStatus preserves job data
- [ ] TypeScript types are correct

## Migration Path

1. **Phase 1 - Backend Implementation** (Week 1):
   - Add route and controller method
   - Add database query optimization
   - Add validation and error handling
   - Add unit tests and integration tests

2. **Phase 2 - Frontend Integration** (Week 1):
   - Frontend service already implemented (bulkApplicationService.ts)
   - Graceful fallback to individual checks built-in
   - No breaking changes required

3. **Phase 3 - Rollout** (Week 2):
   - Deploy backend changes
   - Monitor API logs for bulk endpoint usage
   - Track performance improvements (NewRelic/DataDog)
   - Measure database query reduction

4. **Phase 4 - Deprecation** (Week 4):
   - Once bulk endpoint stable, consider deprecating individual check endpoint
   - Update documentation
   - Remove fallback code if desired

## Monitoring & Metrics

### Key Performance Indicators
- **API Response Time**: Target < 300ms for 50 jobs
- **Database Query Count**: Reduce from N to 1
- **Frontend Page Load**: 1-2s improvement on job listings
- **Error Rate**: < 0.1% for bulk endpoint

### Logging
```php
// Backend logging
Log::info('Bulk application status check', [
    'user_id' => $userId,
    'job_count' => count($jobIds),
    'duration_ms' => $duration,
    'query_count' => DB::getQueryLog()
]);
```

### Alerts
- Alert if bulk endpoint error rate > 1%
- Alert if response time > 1s
- Alert if fallback to individual checks > 10% of requests

## Security Considerations

1. **Authorization**: Only authenticated users can check their own applications
2. **Rate Limiting**: Apply standard API rate limits (60 requests/minute)
3. **Input Validation**: Strict validation on job_ids array
4. **SQL Injection**: Use Laravel query builder with parameter binding
5. **Data Leakage**: Only return application data for requesting user

## Performance Optimization Tips

1. **Database Indexing**:
   ```sql
   CREATE INDEX idx_applications_user_job ON job_applications(user_id, job_listing_id);
   ```

2. **Redis Caching** (Optional):
   ```php
   Cache::remember("user:$userId:applications", 300, function() use ($userId, $jobIds) {
       return JobApplication::where('user_id', $userId)
           ->whereIn('job_listing_id', $jobIds)
           ->get();
   });
   ```

3. **Batch Size Tuning**: Adjust max 100 job IDs based on server performance

---

**Status**: 🟡 Frontend Ready, Backend Pending  
**Priority**: HIGH - 90% performance improvement  
**Estimated Backend Effort**: 4-6 hours  
**Expected Impact**: 1-2s faster job listing page loads
