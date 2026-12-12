# Bulk Candidate Download with Wallet Deduction Architecture

## Executive Summary
**Problem:** Bulk operations must respect wallet-based pricing model where each candidate view/download costs points based on experience level.

**Current System:**
- Resume downloads cost 5-20 points based on candidate experience
- First download of a candidate is charged, re-access is free
- Employers get 3 free downloads per day, then paid
- Experience-based pricing: Fresher (5), 0-2 yrs (5), 2-5 yrs (10), 5-10 yrs (15), 10+ yrs (20)

**Solution Approach:** Smart bulk operations with wallet pre-validation, cost estimation, and transactional integrity.

---

## Business Rules (20+ Years HR Platform Experience)

### 1. Wallet Deduction Logic
```
CANDIDATE ACCESS COST:
├── Already Downloaded → FREE (any time, unlimited re-access)
├── First Time Download:
│   ├── Free Daily Quota Available (3/day) → FREE
│   └── Quota Exhausted → PAID (experience-based)
│       ├── Fresher/0-2 years → 5 points
│       ├── 2-5 years → 10 points
│       ├── 5-10 years → 15 points
│       └── 10+ years → 20 points
└── Full Contact Details → Additional 5-10 points (optional premium)
```

### 2. Bulk Operation Scenarios

#### Scenario A: Search Results (20 candidates selected)
```
User Selection: 20 candidates from search
Cost Calculation:
- Check download history for each candidate
- Apply free daily quota (3 remaining)
- Calculate paid downloads with experience-based pricing

Example Breakdown:
├── Already Downloaded: 5 candidates → 0 points (FREE)
├── Free Quota Available: 3 candidates → 0 points (FREE)
└── New Paid Downloads: 12 candidates
    ├── 3 × Fresher (5 pts) = 15 points
    ├── 5 × 2-5 yrs (10 pts) = 50 points
    ├── 3 × 5-10 yrs (15 pts) = 45 points
    └── 1 × 10+ yrs (20 pts) = 20 points
    
TOTAL COST: 130 points
WALLET BALANCE: 200 points ✅ SUFFICIENT
```

#### Scenario B: Insufficient Balance (Partial Processing)
```
User Selection: 50 candidates
Total Cost: 480 points
Wallet Balance: 250 points ❌ INSUFFICIENT

Option 1: Reject entire operation
├── Error: "Insufficient balance"
└── Suggest: "Recharge wallet or reduce selection"

Option 2: Partial processing (RECOMMENDED for UX)
├── Process candidates within budget (250 points)
├── Download 28 candidates successfully
└── Display: "28/50 candidates downloaded. Recharge for remaining 22."
```

### 3. Best Practices from Top Platforms

**Naukri.com Approach:**
- Pre-calculate exact cost before action
- Show detailed cost breakdown (free vs paid)
- Allow filtering by "already downloaded"
- Provide bulk wallet recharge with discounts

**LinkedIn Recruiter Approach:**
- InMail credits system (similar to points)
- Warn before expensive actions
- Show remaining credits in real-time
- Monthly subscription with credit rollover

---

## Technical Implementation

### Phase 1: Cost Estimation API

**Endpoint:** `POST /api/employer/candidates/bulk-cost-estimate`

```php
// CandidateBulkService.php

public function estimateBulkCost(int $employerUserId, array $candidateIds): array
{
    $employer = User::findOrFail($employerUserId);
    $wallet = $employer->wallet;
    
    // Get download history for this employer
    $alreadyDownloaded = EmployerResumeDownload::where('employer_user_id', $employerUserId)
        ->whereIn('candidate_id', $candidateIds)
        ->pluck('candidate_id')
        ->toArray();
    
    // Get remaining free downloads for today
    $freeDownloadsRemaining = $this->getRemainingFreeDownloads($employerUserId);
    
    // Fetch candidates with experience data
    $candidates = Candidate::whereIn('id', $candidateIds)->get();
    
    $breakdown = [
        'already_downloaded' => [],
        'free_quota' => [],
        'paid_downloads' => [],
    ];
    
    $totalCost = 0;
    $freeUsed = 0;
    
    foreach ($candidates as $candidate) {
        if (in_array($candidate->id, $alreadyDownloaded)) {
            // Already downloaded - FREE
            $breakdown['already_downloaded'][] = [
                'candidate_id' => $candidate->id,
                'name' => $candidate->name,
                'cost' => 0,
            ];
            continue;
        }
        
        if ($freeUsed < $freeDownloadsRemaining) {
            // Use free daily quota
            $breakdown['free_quota'][] = [
                'candidate_id' => $candidate->id,
                'name' => $candidate->name,
                'cost' => 0,
            ];
            $freeUsed++;
            continue;
        }
        
        // Calculate paid download cost
        $experienceData = $this->parseExperienceFromCandidate($candidate);
        $cost = $experienceData['points'];
        
        $breakdown['paid_downloads'][] = [
            'candidate_id' => $candidate->id,
            'name' => $candidate->name,
            'experience_level' => $experienceData['level'],
            'experience_years' => $experienceData['years'],
            'cost' => $cost,
        ];
        
        $totalCost += $cost;
    }
    
    return [
        'success' => true,
        'data' => [
            'total_candidates' => count($candidateIds),
            'total_cost' => $totalCost,
            'wallet_balance' => $wallet->points_balance,
            'sufficient_balance' => $wallet->points_balance >= $totalCost,
            'shortfall' => max(0, $totalCost - $wallet->points_balance),
            'breakdown' => $breakdown,
            'summary' => [
                'already_downloaded_count' => count($breakdown['already_downloaded']),
                'free_quota_count' => count($breakdown['free_quota']),
                'paid_downloads_count' => count($breakdown['paid_downloads']),
            ],
        ],
    ];
}
```

**Response Example:**
```json
{
  "success": true,
  "data": {
    "total_candidates": 20,
    "total_cost": 130,
    "wallet_balance": 200,
    "sufficient_balance": true,
    "shortfall": 0,
    "breakdown": {
      "already_downloaded": [
        {"candidate_id": 101, "name": "John Doe", "cost": 0},
        {"candidate_id": 105, "name": "Jane Smith", "cost": 0}
      ],
      "free_quota": [
        {"candidate_id": 110, "name": "Amit Kumar", "cost": 0}
      ],
      "paid_downloads": [
        {
          "candidate_id": 120,
          "name": "Rajesh Singh",
          "experience_level": "2-5",
          "experience_years": 3.5,
          "cost": 10
        }
      ]
    },
    "summary": {
      "already_downloaded_count": 5,
      "free_quota_count": 3,
      "paid_downloads_count": 12
    }
  }
}
```

---

### Phase 2: Bulk Download with Wallet Deduction

**Endpoint:** `POST /api/employer/candidates/bulk-download`

```php
public function bulkDownload(
    int $employerUserId,
    array $candidateIds,
    array $options = []
): array {
    DB::beginTransaction();
    
    try {
        // Get cost estimate first
        $estimate = $this->estimateBulkCost($employerUserId, $candidateIds);
        
        if (!$estimate['data']['sufficient_balance']) {
            // Handle insufficient balance
            if ($options['allow_partial'] ?? false) {
                return $this->processPartialBulkDownload($employerUserId, $estimate);
            } else {
                throw new Exception(
                    "Insufficient wallet balance. Required: {$estimate['data']['total_cost']}, " .
                    "Available: {$estimate['data']['wallet_balance']}"
                );
            }
        }
        
        $results = [
            'successful' => [],
            'failed' => [],
            'total_points_deducted' => 0,
        ];
        
        $employer = User::findOrFail($employerUserId);
        $wallet = $employer->wallet;
        
        // Process each candidate
        foreach ($estimate['data']['breakdown']['paid_downloads'] as $paidDownload) {
            try {
                // Deduct points from wallet
                $wallet->decrement('points_balance', $paidDownload['cost']);
                
                // Create wallet transaction
                WalletTransaction::create([
                    'user_id' => $employerUserId,
                    'points' => $paidDownload['cost'],
                    'type' => 'spend',
                    'source' => 'bulk_resume_download',
                    'context' => [
                        'candidate_id' => $paidDownload['candidate_id'],
                        'candidate_name' => $paidDownload['name'],
                        'experience_level' => $paidDownload['experience_level'],
                        'bulk_operation' => true,
                    ],
                ]);
                
                // Create download record
                $candidate = Candidate::find($paidDownload['candidate_id']);
                $downloadRecord = EmployerResumeDownload::create([
                    'employer_user_id' => $employerUserId,
                    'candidate_id' => $paidDownload['candidate_id'],
                    'candidate_name' => $candidate->name,
                    'resume_url' => $candidate->resume_url,
                    'download_type' => 'paid',
                    'points_deducted' => $paidDownload['cost'],
                    'experience_level' => $paidDownload['experience_level'],
                    'download_source' => 'bulk_download',
                    'downloaded_at' => now(),
                ]);
                
                $results['successful'][] = [
                    'candidate_id' => $paidDownload['candidate_id'],
                    'download_id' => $downloadRecord->id,
                    'points_deducted' => $paidDownload['cost'],
                ];
                
                $results['total_points_deducted'] += $paidDownload['cost'];
                
            } catch (Exception $e) {
                $results['failed'][] = [
                    'candidate_id' => $paidDownload['candidate_id'],
                    'error' => $e->getMessage(),
                ];
            }
        }
        
        // Process free quota and already downloaded candidates
        foreach ($estimate['data']['breakdown']['free_quota'] as $freeDownload) {
            $this->createFreeDownloadRecord($employerUserId, $freeDownload['candidate_id']);
            $this->incrementUsedFreeDownloads($employerUserId);
        }
        
        foreach ($estimate['data']['breakdown']['already_downloaded'] as $existingDownload) {
            // Just track access, no download record needed
            $results['successful'][] = [
                'candidate_id' => $existingDownload['candidate_id'],
                'download_type' => 'reaccess',
                'points_deducted' => 0,
            ];
        }
        
        DB::commit();
        
        // Generate bulk download ZIP file (async job)
        dispatch(new GenerateBulkResumeZip($employerUserId, $candidateIds, $results));
        
        return [
            'success' => true,
            'message' => 'Bulk download initiated successfully',
            'data' => [
                'total_candidates' => count($candidateIds),
                'successful_downloads' => count($results['successful']),
                'failed_downloads' => count($results['failed']),
                'total_points_deducted' => $results['total_points_deducted'],
                'remaining_wallet_balance' => $wallet->fresh()->points_balance,
                'download_url' => null, // Will be updated by async job
                'job_id' => $results['job_id'] ?? null,
            ],
        ];
        
    } catch (Exception $e) {
        DB::rollBack();
        Log::error('Bulk download failed', [
            'employer_user_id' => $employerUserId,
            'error' => $e->getMessage(),
        ]);
        
        return [
            'success' => false,
            'message' => $e->getMessage(),
        ];
    }
}
```

---

### Phase 3: Frontend Confirmation UI

**Component:** `BulkDownloadConfirmation.tsx`

```typescript
interface CostEstimate {
  total_candidates: number;
  total_cost: number;
  wallet_balance: number;
  sufficient_balance: boolean;
  shortfall: number;
  breakdown: {
    already_downloaded: CandidateBreakdown[];
    free_quota: CandidateBreakdown[];
    paid_downloads: CandidateBreakdown[];
  };
  summary: {
    already_downloaded_count: number;
    free_quota_count: number;
    paid_downloads_count: number;
  };
}

const BulkDownloadConfirmation: React.FC = ({ 
  selectedCandidates,
  onConfirm,
  onCancel 
}) => {
  const [costEstimate, setCostEstimate] = useState<CostEstimate | null>(null);
  const [loading, setLoading] = useState(true);
  
  useEffect(() => {
    // Fetch cost estimate on mount
    fetchCostEstimate();
  }, [selectedCandidates]);
  
  const fetchCostEstimate = async () => {
    setLoading(true);
    const response = await candidateService.estimateBulkCost(
      selectedCandidates.map(c => c.id)
    );
    setCostEstimate(response.data);
    setLoading(false);
  };
  
  const handleConfirm = async () => {
    if (!costEstimate?.sufficient_balance) {
      // Show recharge modal
      openRechargeModal(costEstimate.shortfall);
      return;
    }
    
    await onConfirm();
  };
  
  return (
    <Dialog>
      <DialogHeader>
        <h3>Confirm Bulk Download</h3>
        <p>{selectedCandidates.length} candidates selected</p>
      </DialogHeader>
      
      {loading ? (
        <Spinner />
      ) : (
        <div className="space-y-4">
          {/* Cost Breakdown */}
          <Card>
            <CardHeader>
              <h4>Cost Breakdown</h4>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                <div className="flex justify-between">
                  <span className="text-green-600">
                    Already Downloaded (Free)
                  </span>
                  <span>{costEstimate.summary.already_downloaded_count}</span>
                </div>
                
                <div className="flex justify-between">
                  <span className="text-blue-600">
                    Free Daily Quota
                  </span>
                  <span>{costEstimate.summary.free_quota_count}</span>
                </div>
                
                <div className="flex justify-between">
                  <span className="text-orange-600">
                    Paid Downloads
                  </span>
                  <span>{costEstimate.summary.paid_downloads_count}</span>
                </div>
                
                <Separator />
                
                <div className="flex justify-between font-bold text-lg">
                  <span>Total Cost</span>
                  <span>{costEstimate.total_cost} points</span>
                </div>
                
                <div className="flex justify-between text-sm">
                  <span>Wallet Balance</span>
                  <span className={
                    costEstimate.sufficient_balance 
                      ? 'text-green-600' 
                      : 'text-red-600'
                  }>
                    {costEstimate.wallet_balance} points
                  </span>
                </div>
                
                {!costEstimate.sufficient_balance && (
                  <Alert variant="destructive">
                    <AlertDescription>
                      Insufficient balance! Need {costEstimate.shortfall} more points.
                    </AlertDescription>
                  </Alert>
                )}
              </div>
            </CardContent>
          </Card>
          
          {/* Detailed Breakdown Table */}
          <Accordion>
            <AccordionItem value="paid-details">
              <AccordionTrigger>
                View Paid Downloads Details ({costEstimate.summary.paid_downloads_count})
              </AccordionTrigger>
              <AccordionContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Candidate</TableHead>
                      <TableHead>Experience</TableHead>
                      <TableHead>Cost</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {costEstimate.breakdown.paid_downloads.map(item => (
                      <TableRow key={item.candidate_id}>
                        <TableCell>{item.name}</TableCell>
                        <TableCell>
                          {item.experience_years} years ({item.experience_level})
                        </TableCell>
                        <TableCell>{item.cost} points</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </AccordionContent>
            </AccordionItem>
          </Accordion>
        </div>
      )}
      
      <DialogFooter>
        <Button variant="outline" onClick={onCancel}>
          Cancel
        </Button>
        
        {costEstimate?.sufficient_balance ? (
          <Button onClick={handleConfirm}>
            Confirm & Download ({costEstimate.total_cost} points)
          </Button>
        ) : (
          <Button onClick={() => openRechargeModal(costEstimate.shortfall)}>
            Recharge Wallet (+{costEstimate.shortfall} points needed)
          </Button>
        )}
      </DialogFooter>
    </Dialog>
  );
};
```

---

## Database Schema Updates

### New Table: `bulk_download_jobs`
```sql
CREATE TABLE bulk_download_jobs (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    employer_user_id BIGINT UNSIGNED NOT NULL,
    total_candidates INT NOT NULL,
    successful_downloads INT DEFAULT 0,
    failed_downloads INT DEFAULT 0,
    total_points_deducted INT DEFAULT 0,
    status ENUM('processing', 'completed', 'failed') DEFAULT 'processing',
    download_url VARCHAR(500) NULL,
    zip_filename VARCHAR(255) NULL,
    expires_at TIMESTAMP NULL,
    metadata JSON NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    
    FOREIGN KEY (employer_user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_employer_status (employer_user_id, status),
    INDEX idx_created_at (created_at)
);
```

### Update `wallet_transactions` context
```json
{
  "candidate_id": 12345,
  "candidate_name": "Rajesh Kumar",
  "experience_level": "5-10",
  "download_source": "bulk_download",
  "bulk_operation": true,
  "bulk_job_id": 456
}
```

---

## Error Handling & Edge Cases

### 1. Insufficient Balance Mid-Transaction
```php
// Atomic transaction with rollback
DB::transaction(function () {
    // Check balance at start
    if ($wallet->points_balance < $totalCost) {
        throw new InsufficientBalanceException();
    }
    
    // Lock wallet row to prevent race conditions
    $wallet = Wallet::where('id', $wallet->id)->lockForUpdate()->first();
    
    // Deduct all points at once (safer than incremental)
    $wallet->decrement('points_balance', $totalCost);
    
    // Create all download records
    // If any fails, entire transaction rolls back
});
```

### 2. Race Condition: Multiple Bulk Downloads
```php
// Use pessimistic locking
$wallet = Wallet::where('user_id', $employerUserId)
    ->lockForUpdate()
    ->first();

// Check balance again after lock
if ($wallet->points_balance < $totalCost) {
    throw new InsufficientBalanceException();
}
```

### 3. Partial Download Handling
```php
// Option: Allow partial downloads within budget
if ($options['allow_partial'] && !$sufficientBalance) {
    $affordableCandidates = $this->getAffordableCandidates(
        $candidateIds,
        $wallet->points_balance
    );
    
    return $this->bulkDownload($employerUserId, $affordableCandidates);
}
```

---

## Updated OpenAPI Specification

```yaml
/employer/candidates/bulk-cost-estimate:
  post:
    tags:
      - Bulk Operations
    summary: Estimate Bulk Download Cost
    description: |
      Calculate exact cost for bulk candidate downloads including:
      - Already downloaded candidates (FREE)
      - Free daily quota usage (3/day)
      - Paid downloads with experience-based pricing
      
    requestBody:
      required: true
      content:
        application/json:
          schema:
            type: object
            required:
              - candidate_ids
            properties:
              candidate_ids:
                type: array
                items:
                  type: integer
                example: [101, 102, 103, 104, 105]
                
    responses:
      '200':
        description: Cost estimation successful
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/BulkCostEstimate'

/employer/candidates/bulk-download:
  post:
    tags:
      - Bulk Operations
    summary: Bulk Download Candidates
    description: |
      Download multiple candidates with wallet deduction.
      
      **Important:**
      - Pre-validates wallet balance
      - Deducts points based on experience level
      - Already downloaded candidates are FREE
      - Uses free daily quota first (3/day)
      - Creates wallet transactions for audit
      - Generates ZIP file with all resumes
      
    requestBody:
      required: true
      content:
        application/json:
          schema:
            type: object
            required:
              - candidate_ids
            properties:
              candidate_ids:
                type: array
                items:
                  type: integer
              allow_partial:
                type: boolean
                default: false
                description: Allow partial processing if insufficient balance
              include_contact_details:
                type: boolean
                default: true
                
    responses:
      '200':
        description: Bulk download initiated
        content:
          application/json:
            schema:
              type: object
              properties:
                success:
                  type: boolean
                message:
                  type: string
                data:
                  type: object
                  properties:
                    total_candidates:
                      type: integer
                    successful_downloads:
                      type: integer
                    failed_downloads:
                      type: integer
                    total_points_deducted:
                      type: integer
                    remaining_wallet_balance:
                      type: integer
                    download_url:
                      type: string
                      description: URL for ZIP file (available after processing)
                    job_id:
                      type: string
                      description: Track async job status
                      
      '400':
        description: Insufficient balance or invalid request
        content:
          application/json:
            schema:
              type: object
              properties:
                success:
                  type: boolean
                  example: false
                message:
                  type: string
                  example: "Insufficient wallet balance. Required: 480, Available: 250"
                data:
                  type: object
                  properties:
                    shortfall:
                      type: integer
                    recharge_url:
                      type: string

components:
  schemas:
    BulkCostEstimate:
      type: object
      properties:
        success:
          type: boolean
        data:
          type: object
          properties:
            total_candidates:
              type: integer
            total_cost:
              type: integer
            wallet_balance:
              type: integer
            sufficient_balance:
              type: boolean
            shortfall:
              type: integer
            breakdown:
              type: object
              properties:
                already_downloaded:
                  type: array
                  items:
                    $ref: '#/components/schemas/CandidateBreakdownItem'
                free_quota:
                  type: array
                  items:
                    $ref: '#/components/schemas/CandidateBreakdownItem'
                paid_downloads:
                  type: array
                  items:
                    $ref: '#/components/schemas/PaidDownloadItem'
            summary:
              type: object
              properties:
                already_downloaded_count:
                  type: integer
                free_quota_count:
                  type: integer
                paid_downloads_count:
                  type: integer
                  
    PaidDownloadItem:
      type: object
      properties:
        candidate_id:
          type: integer
        name:
          type: string
        experience_level:
          type: string
          enum: [fresher, "0-2", "2-5", "5-10", "10+"]
        experience_years:
          type: number
        cost:
          type: integer
```

---

## Implementation Checklist

### Backend (Priority 1)
- [ ] Create `CandidateBulkService.php`
- [ ] Implement `estimateBulkCost()` method
- [ ] Implement `bulkDownload()` with wallet deduction
- [ ] Create `GenerateBulkResumeZip` async job
- [ ] Add `bulk_download_jobs` migration
- [ ] Update `WalletTransaction` context for bulk operations
- [ ] Add API routes with authentication
- [ ] Write unit tests for wallet deduction logic
- [ ] Test race condition handling

### Frontend (Priority 2)
- [ ] Create `BulkDownloadConfirmation` component
- [ ] Implement cost estimation API call
- [ ] Add wallet balance display in header
- [ ] Create recharge wallet modal
- [ ] Add bulk selection UI in candidate list
- [ ] Show real-time cost updates on selection changes
- [ ] Implement download progress tracking
- [ ] Add error handling for insufficient balance

### Testing (Priority 3)
- [ ] Test with 0 wallet balance
- [ ] Test with partial balance
- [ ] Test with sufficient balance
- [ ] Test concurrent bulk downloads (race condition)
- [ ] Test free daily quota exhaustion
- [ ] Test already downloaded candidates (free reaccess)
- [ ] Test wallet transaction audit trail
- [ ] Load test: 100+ candidates bulk download

---

## Additional API Endpoints for Enhanced UX

### 1. Candidate Quick Summary for Hover Preview

**Endpoint:** `GET /api/candidates/{candidateId}/summary`

```php
// CandidateController.php

public function getSummary(int $candidateId): JsonResponse
{
    $candidate = Candidate::with(['skills' => function($query) {
        $query->limit(5); // Top 5 skills only
    }])->findOrFail($candidateId);
    
    $educationSummary = $candidate->educations()
        ->orderBy('end_date', 'desc')
        ->first();
    
    return response()->json([
        'status' => 'success',
        'data' => [
            'id' => $candidate->id,
            'name' => $candidate->name,
            'profile_picture' => $candidate->profile_picture,
            'headline' => $candidate->headline,
            'current_job_title' => $candidate->current_job_title,
            'current_company' => $candidate->current_company,
            'location' => $candidate->location,
            'experience_years' => $this->calculateExperienceYears($candidate),
            'top_skills' => $candidate->skills->pluck('name')->toArray(),
            'education_summary' => $educationSummary ? 
                "{$educationSummary->degree}, {$educationSummary->institution}" : null,
            'availability' => [
                'notice_period' => $candidate->notice_period,
                'willing_to_relocate' => $candidate->willing_to_relocate,
            ],
            'salary_info' => [
                'current_salary' => $candidate->current_salary,
                'desired_salary' => $candidate->desired_salary,
                'currency' => 'INR',
            ],
            'profile_completion' => $candidate->profile_completed_percentage,
            'last_active' => $candidate->updated_at,
            'is_shortlisted' => $this->checkIfShortlisted(auth()->id(), $candidateId),
            'is_contacted' => $this->checkIfContacted(auth()->id(), $candidateId),
            'match_score' => null, // Can be calculated if job_id provided
        ],
    ]);
}
```

**Response Time Optimization:**
- Cache summary data for 5 minutes using Redis
- Eager load only required relationships
- Return minimal fields (<2KB payload)
- Target response time: <100ms

**Caching Strategy:**
```php
use Illuminate\Support\Facades\Cache;

public function getSummary(int $candidateId): JsonResponse
{
    $cacheKey = "candidate_summary_{$candidateId}";
    
    $summary = Cache::remember($cacheKey, 300, function() use ($candidateId) {
        // Fetch and build summary
        return $this->buildCandidateSummary($candidateId);
    });
    
    return response()->json(['status' => 'success', 'data' => $summary]);
}
```

### 2. Check Download Status & Cost

**Endpoint:** `GET /api/candidates/{candidateId}/check-download-status`

```php
public function checkDownloadStatus(int $candidateId): JsonResponse
{
    $employerUserId = auth()->id();
    $candidate = Candidate::findOrFail($candidateId);
    
    // Check if already downloaded
    $existingDownload = EmployerResumeDownload::where('employer_user_id', $employerUserId)
        ->where('candidate_id', $candidateId)
        ->first();
    
    if ($existingDownload) {
        return response()->json([
            'status' => 'success',
            'data' => [
                'candidate_id' => $candidateId,
                'already_downloaded' => true,
                'download_cost' => 0,
                'download_type' => 'free_reaccess',
                'previous_download_date' => $existingDownload->downloaded_at,
                'has_resume' => !empty($candidate->resume_url),
            ],
        ]);
    }
    
    // Check free quota
    $freeDownloadsRemaining = $this->getRemainingFreeDownloads($employerUserId);
    
    if ($freeDownloadsRemaining > 0) {
        return response()->json([
            'status' => 'success',
            'data' => [
                'candidate_id' => $candidateId,
                'already_downloaded' => false,
                'download_cost' => 0,
                'download_type' => 'free_quota',
                'remaining_free_downloads' => $freeDownloadsRemaining,
                'has_resume' => !empty($candidate->resume_url),
            ],
        ]);
    }
    
    // Calculate paid download cost
    $experienceData = $this->parseExperienceFromCandidate($candidate);
    
    return response()->json([
        'status' => 'success',
        'data' => [
            'candidate_id' => $candidateId,
            'already_downloaded' => false,
            'download_cost' => $experienceData['points'],
            'download_type' => 'paid',
            'experience_level' => $experienceData['level'],
            'remaining_free_downloads' => 0,
            'has_resume' => !empty($candidate->resume_url),
        ],
    ]);
}
```

---

## Business Recommendations

### 1. DataTable Search Results Page

**Implementation Priority: HIGH**

Create a comprehensive search results page at `/companies/candidates/search` with:

**Features:**
- Advanced DataTable with sortable columns
- Multi-select checkboxes for bulk operations
- Fast hover preview cards (<100ms load time)
- Real-time cost calculation on selection
- Wallet balance display in header
- Inline download buttons with cost badges
- "Already Downloaded" indicators
- Match score column (if job context available)

**Columns:**
1. ☑️ Selection checkbox
2. 👤 Candidate (avatar + name + headline)
3. 💼 Experience (years + current title)
4. 🎯 Skills (top 3 + count badge)
5. 📍 Location (city + work type)
6. 💰 Salary (expected LPA)
7. ⏰ Availability (notice period badge)
8. 📊 Match Score (color-coded %)
9. ⚡ Actions (View, Shortlist, Download)

**Hover Card Content:**
```
┌─────────────────────────────────────┐
│ [Avatar] Name                  85% ← Match Score
│          Headline                   │
├─────────────────────────────────────┤
│ 💼 Senior Developer @ TCS          │
│    5.5 years experience             │
│ 📍 Bangalore (Open to relocate)    │
│ 🎓 B.Tech CS, IIT Bombay           │
│ ⏰ Notice Period: 30 days          │
│ 💰 Expected: ₹15L                  │
├─────────────────────────────────────┤
│ Top Skills:                         │
│ [React] [Node.js] [AWS] [Python]   │
├─────────────────────────────────────┤
│ Profile: 95% complete               │
│ Last Active: 2 days ago             │
├─────────────────────────────────────┤
│ [View Profile] [Download - 10 pts] │
└─────────────────────────────────────┘
```

**Performance Targets:**
- Initial page load: <2 seconds
- Hover card appearance: <100ms
- Search filter update: <500ms
- Bulk selection (100 candidates): <100ms
- Cost calculation (50 candidates): <200ms

### 2. Bulk Discount Pricing

**Recommendation:** Implement volume-based discounts to encourage bulk hiring

```php
// config/point_conversion.php

return [
    'bulk_discounts' => [
        'enabled' => true,
        'tiers' => [
            10 => 0.95,   // 5% off for 10-24 candidates
            25 => 0.90,   // 10% off for 25-49 candidates
            50 => 0.85,   // 15% off for 50-99 candidates
            100 => 0.80,  // 20% off for 100+ candidates
        ],
    ],
];

// CandidateBulkService.php

private function applyBulkDiscount(int $totalCost, int $candidateCount): int
{
    $discounts = config('point_conversion.bulk_discounts.tiers');
    
    foreach (array_reverse($discounts, true) as $threshold => $multiplier) {
        if ($candidateCount >= $threshold) {
            $discountedCost = (int) ceil($totalCost * $multiplier);
            $savings = $totalCost - $discountedCost;
            
            Log::info('Bulk discount applied', [
                'original_cost' => $totalCost,
                'discounted_cost' => $discountedCost,
                'savings' => $savings,
                'discount_percent' => (1 - $multiplier) * 100,
            ]);
            
            return $discountedCost;
        }
    }
    
    return $totalCost;
}
```

**UI Display:**
```typescript
// Show discount badge in bulk download modal
if (candidateCount >= 10) {
  const discount = getBulkDiscount(candidateCount);
  return (
    <Badge variant="success" className="ml-2">
      🎉 {discount}% Bulk Discount Applied!
    </Badge>
  );
}
```

### 3. Wallet Recharge Bonuses

**Recommendation:** Incentivize larger wallet recharges with bonus points

```
Recharge Packages:
┌─────────────┬──────────┬────────────┬─────────────┐
│ Package     │ Cost     │ Base Points│ Bonus Points│
├─────────────┼──────────┼────────────┼─────────────┤
│ Starter     │ ₹100     │ 100        │ 0 (1:1)     │
│ Basic       │ ₹500     │ 500        │ +50 (10%)   │
│ Popular     │ ₹1,000   │ 1,000      │ +150 (15%)  │
│ Professional│ ₹2,500   │ 2,500      │ +500 (20%)  │
│ Enterprise  │ ₹5,000   │ 5,000      │ +1,250 (25%)│
└─────────────┴──────────┴────────────┴─────────────┘

Best Value: ₹5,000 → 6,250 points (25% bonus) 🔥
```

**Implementation:**
```php
// app/Services/WalletRechargeService.php

const RECHARGE_PACKAGES = [
    'starter' => ['cost' => 100, 'points' => 100, 'bonus' => 0],
    'basic' => ['cost' => 500, 'points' => 500, 'bonus' => 50],
    'popular' => ['cost' => 1000, 'points' => 1000, 'bonus' => 150],
    'professional' => ['cost' => 2500, 'points' => 2500, 'bonus' => 500],
    'enterprise' => ['cost' => 5000, 'points' => 5000, 'bonus' => 1250],
];

public function processRecharge(User $user, string $package): array
{
    $packageDetails = self::RECHARGE_PACKAGES[$package];
    $totalPoints = $packageDetails['points'] + $packageDetails['bonus'];
    
    DB::transaction(function() use ($user, $packageDetails, $totalPoints) {
        // Process payment
        // ...
        
        // Credit points
        $user->wallet->increment('points_balance', $totalPoints);
        
        // Record transaction
        WalletTransaction::create([
            'user_id' => $user->id,
            'type' => 'purchase',
            'source' => 'wallet_recharge',
            'points' => $totalPoints,
            'amount' => $packageDetails['cost'],
            'currency' => 'INR',
            'context' => [
                'package' => $package,
                'base_points' => $packageDetails['points'],
                'bonus_points' => $packageDetails['bonus'],
            ],
        ]);
    });
    
    return ['success' => true, 'total_points' => $totalPoints];
}
```

### 4. Subscription Plans (Alternative Model)

**Recommendation:** Offer monthly subscriptions for high-volume recruiters

```
Monthly Subscription Plans:
┌────────────┬──────────┬─────────────┬──────────────────────────┐
│ Plan       │ Cost/Mo  │ Downloads   │ Features                 │
├────────────┼──────────┼─────────────┼──────────────────────────┤
│ Starter    │ ₹999     │ 50          │ • Basic search           │
│            │          │             │ • Email support          │
│            │          │             │ • Unlimited reaccess     │
├────────────┼──────────┼─────────────┼──────────────────────────┤
│ Growth     │ ₹2,999   │ 200         │ • Advanced search        │
│            │          │             │ • Priority support       │
│            │          │             │ • Saved searches (10)    │
│            │          │             │ • Analytics dashboard    │
├────────────┼──────────┼─────────────┼──────────────────────────┤
│ Professional│ ₹7,999  │ 1,000       │ • AI candidate matching  │
│            │          │             │ • Dedicated support      │
│            │          │             │ • Unlimited saved search │
│            │          │             │ • Team collaboration     │
│            │          │             │ • Custom reports         │
├────────────┼──────────┼─────────────┼──────────────────────────┤
│ Enterprise │ ₹19,999  │ Unlimited   │ • Everything in Pro      │
│            │          │             │ • Dedicated manager      │
│            │          │             │ • API access             │
│            │          │             │ • Custom integrations    │
│            │          │             │ • SLA guarantee          │
└────────────┴──────────┴─────────────┴──────────────────────────┘

Credits rollover to next month (max 2x limit)
```

**Hybrid Model:**
```php
// Allow subscription users to purchase additional credits
if ($user->hasActiveSubscription() && $user->monthlyQuotaExhausted()) {
    // Offer discounted top-up packs
    $topUpPacks = [
        '25_credits' => ['cost' => 200, 'points' => 250], // 25% bonus
        '50_credits' => ['cost' => 375, 'points' => 500], // 33% bonus
        '100_credits' => ['cost' => 700, 'points' => 1000], // 43% bonus
    ];
}
```

### 5. Smart Cost Optimization Suggestions

**Recommendation:** Help employers make cost-effective selections

```typescript
// CostOptimizationEngine.tsx

interface Suggestion {
  type: 'remove_candidates' | 'use_filters' | 'upgrade_plan';
  message: string;
  savings: number;
  action?: () => void;
}

function generateSmartSuggestions(
  selectedCandidates: Candidate[],
  totalCost: number,
  walletBalance: number
): Suggestion[] {
  const suggestions: Suggestion[] = [];
  
  // Suggestion 1: Remove expensive candidates
  const seniorCandidates = selectedCandidates
    .filter(c => c.experience_years >= 10)
    .sort((a, b) => b.download_cost - a.download_cost);
    
  if (seniorCandidates.length >= 3 && totalCost > 200) {
    const potentialSavings = seniorCandidates
      .slice(0, 3)
      .reduce((sum, c) => sum + c.download_cost, 0);
      
    suggestions.push({
      type: 'remove_candidates',
      message: `💡 Remove ${seniorCandidates.length} senior candidates (10+ yrs) to save ${potentialSavings} points`,
      savings: potentialSavings,
      action: () => deselectCandidates(seniorCandidates.slice(0, 3)),
    });
  }
  
  // Suggestion 2: Filter by already downloaded
  const alreadyDownloaded = selectedCandidates.filter(c => c.already_downloaded);
  if (alreadyDownloaded.length > 5) {
    suggestions.push({
      type: 'use_filters',
      message: `✨ ${alreadyDownloaded.length} candidates already downloaded. Consider excluding them from new searches.`,
      savings: 0,
    });
  }
  
  // Suggestion 3: Upgrade to subscription
  if (totalCost > 500 && !user.hasSubscription) {
    suggestions.push({
      type: 'upgrade_plan',
      message: `🚀 Your download cost (${totalCost} pts) exceeds ₹999/mo Growth plan (200 downloads). Consider upgrading!`,
      savings: totalCost - 999,
      action: () => router.push('/companies/subscription'),
    });
  }
  
  // Suggestion 4: Bulk discount notification
  if (selectedCandidates.length >= 10) {
    const discount = getBulkDiscountPercent(selectedCandidates.length);
    const savings = totalCost * (discount / 100);
    
    suggestions.push({
      type: 'use_filters',
      message: `🎉 Bulk discount active! You're saving ${savings} points (${discount}% off) on this download.`,
      savings: savings,
    });
  }
  
  return suggestions;
}

// Display in UI
function SuggestionAlert({ suggestion }: { suggestion: Suggestion }) {
  return (
    <Alert className="mb-4">
      <AlertDescription className="flex items-center justify-between">
        <span>{suggestion.message}</span>
        {suggestion.action && (
          <Button size="sm" variant="link" onClick={suggestion.action}>
            Apply
          </Button>
        )}
      </AlertDescription>
    </Alert>
  );
}
```

### 6. Real-Time Cost Tracker in DataTable

**Recommendation:** Show live cost updates as candidates are selected

```typescript
// CostTrackerWidget.tsx

function CostTrackerWidget({ selectedCandidates }: Props) {
  const [costBreakdown, setCostBreakdown] = useState(null);
  const [walletBalance, setWalletBalance] = useState(0);
  
  useEffect(() => {
    if (selectedCandidates.length > 0) {
      debouncedFetchCost();
    }
  }, [selectedCandidates]);
  
  const debouncedFetchCost = useMemo(
    () => debounce(async () => {
      const estimate = await candidateService.estimateBulkCost(
        selectedCandidates.map(c => c.id)
      );
      setCostBreakdown(estimate.data.data);
    }, 300),
    [selectedCandidates]
  );
  
  return (
    <Card className="sticky top-4">
      <CardHeader>
        <CardTitle className="text-sm">Selection Summary</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="flex justify-between text-sm">
          <span className="text-muted-foreground">Selected</span>
          <span className="font-bold">{selectedCandidates.length}</span>
        </div>
        
        {costBreakdown && (
          <>
            <Separator />
            
            <div className="space-y-2 text-xs">
              <div className="flex justify-between text-green-600">
                <span>Free (Already Downloaded)</span>
                <span>{costBreakdown.summary.already_downloaded_count}</span>
              </div>
              
              <div className="flex justify-between text-blue-600">
                <span>Free (Daily Quota)</span>
                <span>{costBreakdown.summary.free_quota_count}</span>
              </div>
              
              <div className="flex justify-between text-orange-600">
                <span>Paid Downloads</span>
                <span>{costBreakdown.summary.paid_downloads_count}</span>
              </div>
            </div>
            
            <Separator />
            
            <div className="flex justify-between items-center">
              <span className="font-medium">Total Cost</span>
              <span className="text-xl font-bold">
                {costBreakdown.total_cost} pts
              </span>
            </div>
            
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Wallet Balance</span>
              <span className={
                costBreakdown.sufficient_balance
                  ? "text-green-600 font-medium"
                  : "text-red-600 font-medium"
              }>
                {walletBalance} pts
              </span>
            </div>
            
            {!costBreakdown.sufficient_balance && (
              <Alert variant="destructive" className="text-xs">
                <AlertDescription>
                  Need {costBreakdown.shortfall} more points
                </AlertDescription>
              </Alert>
            )}
          </>
        )}
        
        <Button 
          className="w-full" 
          disabled={!costBreakdown?.sufficient_balance}
          onClick={() => initiateBulkDownload()}
        >
          Download All
        </Button>
      </CardContent>
    </Card>
  );
}
```

### 7. "Already Downloaded" Filter & Badge

**Recommendation:** Help employers avoid re-downloading candidates

```typescript
// Add filter option
<Checkbox
  id="exclude_downloaded"
  checked={filters.exclude_downloaded}
  onCheckedChange={(checked) => 
    setFilters({ ...filters, exclude_downloaded: checked })
  }
/>
<label htmlFor="exclude_downloaded" className="text-sm">
  Exclude already downloaded candidates
</label>

// Show badge in DataTable
function CandidateNameCell({ candidate }: Props) {
  return (
    <div className="flex items-center gap-2">
      <Avatar>...</Avatar>
      <div>
        <p className="font-medium">{candidate.name}</p>
        {candidate.already_downloaded && (
          <Badge variant="secondary" className="text-xs">
            ✓ Downloaded
          </Badge>
        )}
      </div>
    </div>
  );
}

// Backend filter
public function advancedSearch(Request $request)
{
    $query = Candidate::query();
    
    if ($request->exclude_downloaded) {
        $downloadedIds = EmployerResumeDownload::where('employer_user_id', auth()->id())
            ->pluck('candidate_id')
            ->toArray();
            
        $query->whereNotIn('id', $downloadedIds);
    }
    
    // ... rest of search logic
}
```

---

## Conclusion

This architecture ensures:
✅ **Transparent Pricing** - Users see exact costs before committing
✅ **Wallet Integrity** - Atomic transactions prevent double-charging
✅ **Business Logic** - Free reaccess, daily quotas, experience-based pricing
✅ **UX Excellence** - Clear breakdown, partial downloads, recharge prompts
✅ **Scalability** - Async processing for large bulk operations
✅ **Audit Trail** - Complete transaction history for compliance

**Next Steps:** Implement backend `estimateBulkCost()` and frontend confirmation modal.
