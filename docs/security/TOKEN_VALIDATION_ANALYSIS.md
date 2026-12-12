# Token Validation Analysis - Candidate Profile Shared Links

**Date**: January 25, 2026  
**Issue**: Token validation logic was accidentally removed during ISR conversion  
**Impact**: 🔴 CRITICAL - Shared profile links are broken  
**Status**: AWAITING FIX  
**Priority**: P0 - Must fix before deployment  

---

## Table of Contents
1. [Executive Summary](#executive-summary)
2. [Technical Overview](#technical-overview)
3. [Root Cause Analysis](#root-cause-analysis)
4. [Impact Assessment](#impact-assessment)
5. [Solution Design](#solution-design)
6. [Implementation Guide](#implementation-guide)
7. [Testing Strategy](#testing-strategy)
8. [Backend Integration](#backend-integration)

---

## Executive Summary

### What Happened?
During ISR (Incremental Static Regeneration) conversion cleanup, token validation logic for shared candidate profile links was accidentally removed with orphaned code.

### Business Impact
- ❌ Employers cannot securely share candidate profiles with colleagues
- ❌ Shared links have no expiry enforcement (security risk)
- ❌ No connection validation between employer and candidate
- ❌ Poor user experience for link recipients

### Quick Stats
- **Affected Feature**: Candidate profile sharing
- **Users Impacted**: All employers using share functionality
- **Security Risk**: HIGH - unauthorized access possible
- **Estimated Fix Time**: 30 minutes + 2 hours testing
- **Deployment Priority**: IMMEDIATE

---

## Technical Overview

### Purpose of Token Validation

The token parameter in `/user/candidate/[slug]?token=xxx&shared=true` enables **secure shared profile links** with these capabilities:

#### Core Features
1. **Secure Sharing**: Employers can share candidate profiles with colleagues/clients
2. **Temporary Access**: Recipients view profiles without login requirements
3. **Connection Validation**: Verifies legitimate employer-candidate relationship
4. **Time-Based Expiry**: Links expire after 24 hours for security

#### Token Architecture

**Modern Format (JSON)**
```typescript
const token = btoa(JSON.stringify({
  candidateId: 123,
  connectionId: 456,
  employerId: 789,
  expires: '2026-01-26T12:00:00Z',
  timestamp: '2026-01-25T12:00:00Z'
}));
```

**Legacy Format (String)**
```typescript
const token = btoa(`${candidateId}-${connectionId}-${timestamp}`);
```

#### Complete User Flow
```
┌─────────────────────────────────────────────────────────────┐
│ 1. Employer connects with candidate on platform             │
│ 2. Employer clicks "Share Profile" button in UI             │
│ 3. Backend generates secure token with:                     │
│    - Candidate ID + Connection ID + Employer ID             │
│    - 24-hour expiry timestamp                               │
│ 4. System generates shareable link:                         │
│    /user/candidate/john-doe?token=abc123&shared=true        │
│ 5. Recipient clicks link (no login required)                │
│ 6. Frontend validates token:                                │
│    ✓ Decode base64 token                                    │
│    ✓ Check expiry (< 24 hours old)                          │
│    ✓ Validate candidate ID matches profile slug             │
│    ✓ Verify connection exists between parties               │
│ 7a. If valid → Show unlocked candidate profile              │
│ 7b. If invalid → Show user-friendly error message           │
└─────────────────────────────────────────────────────────────┘
```



---

## Root Cause Analysis

### Timeline of Events

**Commit**: `d04c545` - "fix: Remove orphaned code from CandidateProfileClient.tsx"

#### What Was Supposed to Happen
- Remove old client-side fetch logic (`fetchData` useEffect) ✅ CORRECT
- Keep critical token validation logic ❌ FAILED

#### What Actually Happened
The token validation logic was nested inside the old `fetchData` function. When we removed lines 446-623 (the entire fetchData function), we also removed the embedded token validation (lines 317-405).

### Code Comparison

#### Before Removal (page.tsx.backup lines 317-405)
```typescript
if (isSharedLink && token) {
  try {
    // 1. Decode token
    const decodedToken = atob(token);
    let tokenData: any;
    
    try {
      // Modern JSON format
      tokenData = JSON.parse(decodedToken);
    } catch {
      // Legacy string format: "candidateId-connectionId-timestamp"
      const parts = decodedToken.split('-');
      tokenData = {
        candidateId: parts[0],
        connectionId: parts[1],
        expires: new Date(parseInt(parts[2]) + 24*60*60*1000).toISOString()
      };
    }
    
    // 2. Check expiry
    if (tokenData.expires && new Date(tokenData.expires) < new Date()) {
      setError('This profile link has expired. Please request a new one.');
      return;
    }
    
    // 3. Validate candidate ID
    const tempData = await getCandidateBySlug(slug);
    if (tempData.id.toString() !== tokenData.candidateId.toString()) {
      setError('Invalid profile link - candidate mismatch.');
      return;
    }
    
    // 4. Validate connection (if employer logged in)
    if (currentUserId && currentUserRole === 'employer' && tokenData.connectionId) {
      const connectionResponse = await fetch('/api/connections/validate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          candidate_id: tempData.id,
          employer_id: tokenData.employerId || employerId || currentUserId,
          connection_id: tokenData.connectionId
        })
      });
      
      if (!connectionResponse.ok) {
        setError('Access denied - no valid connection found.');
        return;
      }
    }
    
    logger.debug('✅ Valid shared profile link token');
  } catch (err) {
    logger.error('Token validation error:', err);
    setError('Invalid profile link.');
    return;
  }
}
```

#### After Removal (CandidateProfileClient.tsx lines 322-325)
```typescript
if (isSharedLink && token) {
  // Token validation logic preserved for shared links
  // (Keep existing shared link validation code here if needed)
  logger.debug('🔗 Processing shared profile link');
}
```

**Result**: Token extracted but never validated → ALL shared links bypass security!

### Why It Happened
1. Token validation was embedded inside `fetchData` function (poor code organization)
2. Cleanup focused on removing entire `fetchData` block (lines 446-623)
3. No explicit marker separating "remove this" vs "keep this" logic
4. Manual code review missed the nested validation logic

---

## Impact Assessment

### Functional Breakdown

| Feature | Status | Impact |
|---------|--------|--------|
| Token Decoding | ❌ Missing | No parsing of token data |
| Expiry Validation | ❌ Missing | Links never expire (security risk) |
| Candidate ID Check | ❌ Missing | Wrong profiles can be accessed |
| Connection Validation | ❌ Missing | Unauthorized access possible |
| Error Messaging | ❌ Missing | No user feedback on invalid links |

### Security Vulnerabilities

1. **No Expiry Enforcement**
   - Shared links work forever (intended: 24 hours)
   - Risk: Stale links provide ongoing unauthorized access

2. **No Connection Validation**
   - Any employer can access any candidate profile via shared link
   - Risk: Bypasses employer-candidate relationship checks

3. **No Candidate ID Validation**
   - Token from Profile A could work on Profile B
   - Risk: Data leakage across different candidates

### User Experience Issues

**Employer Perspective**
- Shares link with colleague/client
- Recipient reports "link doesn't work" or "shows wrong profile"
- Employer's reputation damaged

**Recipient Perspective**
- Clicks shared link
- No clear error if token is invalid/expired
- Confusion about why profile is/isn't visible

**System Perspective**
- Silent failures with no logging
- Difficult to debug support tickets
- No metrics on shared link usage

---

## Solution Design

### Architecture Options

#### ✅ Option 1: Client-Side Validation (RECOMMENDED)
Keep token validation in `CandidateProfileClient.tsx` useEffect

**Pros**
- ✅ Simple to implement (restore deleted code)
- ✅ Compatible with ISR architecture
- ✅ Validates after server render completes
- ✅ Can handle async connection validation
- ✅ Easy to test and debug

**Cons**
- ⚠️ Slight delay before validation (client-side JavaScript execution)
- ⚠️ Validation errors show after initial render

**Architecture Fit**
- Works perfectly with ISR pages
- Server Component renders profile data
- Client Component validates token and shows/hides based on result

#### ❌ Option 2: Server-Side Validation (COMPLEX)
Move token validation to `candidateSSR.ts`

**Pros**
- ✅ Validates before render
- ✅ Can return 404/403 for invalid tokens immediately

**Cons**
- ❌ Requires searchParams in Server Component
- ❌ More complex error handling
- ❌ **Breaks ISR caching** - each unique token = new cache entry
- ❌ Backend API call needed for connection validation (slower SSR)
- ❌ Difficult to handle async validation during render

**Why Not This?**
ISR pages are cached based on URL params. Since every shared link has a unique token, we'd cache every single shared link individually, defeating the purpose of ISR.

### Selected Approach: Option 1

**Implementation Strategy**
1. Restore token validation in `CandidateProfileClient.tsx` useEffect
2. Use `initialCandidate` prop (already provided by ISR)
3. Validate token client-side after component mount
4. Show error states if validation fails
5. Preserve ISR architecture (no breaking changes)



---

## Implementation Guide

### File Location
**Path**: `app/user/candidate/[slug]/CandidateProfileClient.tsx`  
**Target Lines**: 308-330 (current useEffect)

### Current Code (Broken)
```typescript
useEffect(() => {
  // Data is now pre-fetched server-side via initialCandidate prop
  // This effect only handles client-side state synchronization
  
  if (!initialCandidate) {
    setError('Invalid profile URL');
    setIsLoading(false);
    return;
  }

  const currentUserId = localStorage.getItem('userId');
  const currentUserRole = localStorage.getItem('userRole');

  // Special handling for shared profile links
  if (isSharedLink && token) {
    // Token validation logic preserved for shared links
    // (Keep existing shared link validation code here if needed)
    logger.debug('🔗 Processing shared profile link');
  }
  
  // ... rest of effect
```

### Fixed Code (Complete Implementation)
```typescript
useEffect(() => {
  // Data is now pre-fetched server-side via initialCandidate prop
  // This effect handles client-side state synchronization and token validation
  
  if (!initialCandidate) {
    setError('Invalid profile URL');
    setIsLoading(false);
    return;
  }

  const currentUserId = localStorage.getItem('userId');
  const currentUserRole = localStorage.getItem('userRole');

  // ========================================================================
  // CRITICAL: Shared Profile Link Token Validation
  // ========================================================================
  if (isSharedLink && token) {
    (async () => {
      try {
        logger.debug('🔗 Processing shared profile link with token:', token.substring(0, 20) + '...');
        
        // Step 1: Decode base64 token
        const decodedToken = atob(token);
        let tokenData: any;
        
        try {
          // Modern JSON format
          tokenData = JSON.parse(decodedToken);
          logger.debug('✅ Parsed JSON token:', tokenData);
        } catch (parseError) {
          // Legacy format: "candidateId-connectionId-timestamp"
          logger.debug('🔄 Handling legacy token format');
          const parts = decodedToken.split('-');
          if (parts.length >= 3) {
            tokenData = {
              candidateId: parts[0],
              connectionId: parts[1],
              timestamp: new Date(parseInt(parts[2])).toISOString(),
              expires: new Date(parseInt(parts[2]) + 24 * 60 * 60 * 1000).toISOString()
            };
          } else {
            throw new Error('Invalid token format');
          }
        }
        
        // Step 2: Check expiry (24 hours from creation)
        if (tokenData.expires && new Date(tokenData.expires) < new Date()) {
          logger.error('❌ Token expired:', tokenData.expires);
          setError('This profile link has expired. Please request a new one.');
          setIsLoading(false);
          return;
        }
        
        // Step 3: Validate candidate ID matches the profile
        const tokenCandidateId = tokenData.candidateId?.toString();
        const actualCandidateId = initialCandidate.id?.toString();
        
        if (tokenCandidateId !== actualCandidateId) {
          logger.error('❌ Candidate ID mismatch:', {
            token: tokenCandidateId,
            actual: actualCandidateId
          });
          setError('Invalid profile link - candidate mismatch.');
          setIsLoading(false);
          return;
        }
        
        // Step 4: Validate connection (if employer is logged in)
        if (currentUserId && currentUserRole === 'employer' && tokenData.connectionId) {
          try {
            const validationEmployerId = tokenData.employerId || employerId || currentUserId;
            
            const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api'}/connections/validate`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              credentials: 'include',
              body: JSON.stringify({
                candidate_id: initialCandidate.id,
                employer_id: validationEmployerId,
                connection_id: tokenData.connectionId
              })
            });
            
            if (!response.ok) {
              logger.error('❌ Connection validation failed');
              setError('Access denied - no valid connection found.');
              setIsLoading(false);
              return;
            }
            
            const data = await response.json();
            if (data.status !== 'success') {
              setError('Access denied - connection not authorized.');
              setIsLoading(false);
              return;
            }
            
            logger.debug('✅ Connection validated');
          } catch (err) {
            logger.error('Connection validation error:', err);
            setError('Unable to validate access permissions.');
            setIsLoading(false);
            return;
          }
        }
        
        logger.debug('✅ Valid shared profile link token - all checks passed');
      } catch (err) {
        logger.error('Token validation error:', err);
        setError('Invalid profile link.');
        setIsLoading(false);
        return;
      }
    })();
  }
  
  // ... rest of existing effect code
```

### Implementation Steps

1. **Backup Current File**
   ```bash
   cp app/user/candidate/[slug]/CandidateProfileClient.tsx \
      app/user/candidate/[slug]/CandidateProfileClient.tsx.pre-token-fix
   ```

2. **Replace Token Validation Block**
   - Locate lines 322-325 (placeholder comment)
   - Replace with complete implementation above
   - Ensure async IIFE wraps validation logic

3. **Verify No Breaking Changes**
   - Check that `initialCandidate` prop is used (not fetchData)
   - Confirm error states use `setError()` and `setIsLoading(false)`
   - Validate logger calls use correct format

4. **Lint and Build**
   ```bash
   npm run lint
   npm run build
   ```

---

## Testing Strategy

### Unit Tests

**File**: `__tests__/user/candidate/CandidateProfileClient.test.tsx`

```typescript
describe('Token Validation', () => {
  it('should accept valid JSON token', async () => {
    const validToken = btoa(JSON.stringify({
      candidateId: 123,
      expires: new Date(Date.now() + 24*60*60*1000).toISOString()
    }));
    
    const { result } = renderHook(() => useTokenValidation(validToken, candidate));
    await waitFor(() => expect(result.current.isValid).toBe(true));
  });

  it('should reject expired token', async () => {
    const expiredToken = btoa(JSON.stringify({
      candidateId: 123,
      expires: new Date(Date.now() - 1000).toISOString()
    }));
    
    const { result } = renderHook(() => useTokenValidation(expiredToken, candidate));
    await waitFor(() => expect(result.current.error).toContain('expired'));
  });

  it('should handle legacy token format', async () => {
    const timestamp = Date.now();
    const legacyToken = btoa(`123-456-${timestamp}`);
    
    const { result } = renderHook(() => useTokenValidation(legacyToken, candidate));
    await waitFor(() => expect(result.current.isValid).toBe(true));
  });

  it('should reject candidate ID mismatch', async () => {
    const invalidToken = btoa(JSON.stringify({
      candidateId: 999, // Wrong ID
      expires: new Date(Date.now() + 24*60*60*1000).toISOString()
    }));
    
    const candidate = { id: 123 };
    const { result } = renderHook(() => useTokenValidation(invalidToken, candidate));
    await waitFor(() => expect(result.current.error).toContain('mismatch'));
  });
});
```

### Integration Tests

**Manual Test Checklist**

| Test Case | Steps | Expected Result | Status |
|-----------|-------|----------------|--------|
| Valid token | 1. Generate token via backend<br>2. Visit link within 24h | ✅ Profile loads successfully | ⏸️ |
| Expired token | 1. Use token > 24h old<br>2. Visit link | ❌ "Link expired" error | ⏸️ |
| Invalid candidate ID | 1. Modify token candidateId<br>2. Visit link | ❌ "Candidate mismatch" error | ⏸️ |
| Legacy token format | 1. Generate old-style token<br>2. Visit link | ✅ Profile loads successfully | ⏸️ |
| No connection | 1. Use token with invalid connection<br>2. Visit as employer | ❌ "No valid connection" error | ⏸️ |
| Anonymous user | 1. Use valid token<br>2. Visit while logged out | ✅ Profile loads (skip connection check) | ⏸️ |
| Malformed token | 1. Use invalid base64<br>2. Visit link | ❌ "Invalid profile link" error | ⏸️ |

### E2E Tests (Playwright)

```typescript
// tests/e2e/shared-profile-links.spec.ts
test('employer can share candidate profile', async ({ page }) => {
  // Login as employer
  await loginAsEmployer(page);
  
  // Navigate to candidate profile
  await page.goto('/user/candidate/john-doe');
  
  // Click share button
  await page.click('[data-testid="share-profile-button"]');
  
  // Copy share link
  const shareLink = await page.locator('[data-testid="share-link"]').textContent();
  
  // Open in new context (simulate recipient)
  const context2 = await browser.newContext();
  const page2 = await context2.newPage();
  await page2.goto(shareLink);
  
  // Verify profile loaded
  await expect(page2.locator('[data-testid="candidate-name"]')).toContainText('John Doe');
});

test('expired token shows error', async ({ page }) => {
  // Use expired token
  const expiredToken = generateExpiredToken();
  await page.goto(`/user/candidate/john-doe?token=${expiredToken}&shared=true`);
  
  // Verify error message
  await expect(page.locator('[role="alert"]')).toContainText('expired');
});
```

---

## Backend Integration

### API Endpoints Required

#### 1. Generate Share Token
**Endpoint**: `POST /api/candidates/{id}/share-profile`  
**Auth**: Required (Employer only)  
**Purpose**: Generate secure shareable link with token

**Request**
```json
{
  "connection_id": 456
}
```

**Response**
```json
{
  "status": "success",
  "data": {
    "share_url": "/user/candidate/john-doe?token=eyJjYW5kaWRhdGVJ...&shared=true&connection=456",
    "expires_at": "2026-01-26T12:00:00Z",
    "token": "eyJjYW5kaWRhdGVJ...",
    "candidate_id": 123,
    "connection_id": 456
  }
}
```

**Backend Implementation** (Laravel)
```php
// app/Http/Controllers/CandidateController.php
public function shareProfile(Request $request, $candidateId)
{
    $validated = $request->validate([
        'connection_id' => 'required|integer|exists:connections,id'
    ]);
    
    // Verify employer owns this connection
    $connection = Connection::where('id', $validated['connection_id'])
        ->where('employer_id', Auth::id())
        ->where('candidate_id', $candidateId)
        ->firstOrFail();
    
    // Generate token
    $tokenData = [
        'candidateId' => (int)$candidateId,
        'connectionId' => $connection->id,
        'employerId' => Auth::id(),
        'timestamp' => now()->toIso8601String(),
        'expires' => now()->addDay()->toIso8601String()
    ];
    
    $token = base64_encode(json_encode($tokenData));
    
    // Get candidate slug
    $candidate = Candidate::findOrFail($candidateId);
    
    return response()->json([
        'status' => 'success',
        'data' => [
            'share_url' => "/user/candidate/{$candidate->slug}?token={$token}&shared=true&connection={$connection->id}",
            'expires_at' => $tokenData['expires'],
            'token' => $token,
            'candidate_id' => $candidateId,
            'connection_id' => $connection->id
        ]
    ]);
}
```

#### 2. Validate Connection
**Endpoint**: `POST /api/connections/validate`  
**Auth**: Required (Employer only)  
**Purpose**: Verify employer-candidate connection exists

**Request**
```json
{
  "candidate_id": 123,
  "employer_id": 789,
  "connection_id": 456
}
```

**Response**
```json
{
  "status": "success",
  "data": {
    "valid": true,
    "connection": {
      "id": 456,
      "employer_id": 789,
      "candidate_id": 123,
      "status": "connected",
      "created_at": "2026-01-20T10:00:00Z"
    }
  }
}
```

**Backend Implementation** (Laravel)
```php
// app/Http/Controllers/ConnectionController.php
public function validate(Request $request)
{
    $validated = $request->validate([
        'candidate_id' => 'required|integer',
        'employer_id' => 'required|integer',
        'connection_id' => 'required|integer'
    ]);
    
    $connection = Connection::where('id', $validated['connection_id'])
        ->where('candidate_id', $validated['candidate_id'])
        ->where('employer_id', $validated['employer_id'])
        ->where('status', 'connected') // Only active connections
        ->first();
    
    if (!$connection) {
        return response()->json([
            'status' => 'error',
            'message' => 'No valid connection found'
        ], 403);
    }
    
    return response()->json([
        'status' => 'success',
        'data' => [
            'valid' => true,
            'connection' => $connection
        ]
    ]);
}
```

### Backend Routes Configuration

**File**: `routes/api.php`

```php
// Candidate profile sharing (employer only)
Route::middleware(['auth:sanctum', 'role:employer'])->group(function () {
    Route::post('/candidates/{id}/share-profile', [CandidateController::class, 'shareProfile']);
});

// Connection validation (authenticated users)
Route::middleware('auth:sanctum')->group(function () {
    Route::post('/connections/validate', [ConnectionController::class, 'validate']);
});
```

### Database Schema

**Table**: `connections`
```sql
CREATE TABLE connections (
    id BIGINT UNSIGNED PRIMARY KEY AUTO_INCREMENT,
    employer_id BIGINT UNSIGNED NOT NULL,
    candidate_id BIGINT UNSIGNED NOT NULL,
    status ENUM('pending', 'connected', 'rejected', 'blocked') DEFAULT 'pending',
    created_at TIMESTAMP NULL,
    updated_at TIMESTAMP NULL,
    
    FOREIGN KEY (employer_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (candidate_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_employer_candidate (employer_id, candidate_id),
    INDEX idx_status (status)
);
```

### Environment Configuration

**Frontend** (`.env.local`)
```bash
# Backend API URL
NEXT_PUBLIC_API_URL=http://localhost:8000/api

# For OAuth callbacks (no /api suffix)
NEXT_PUBLIC_BASE_URL=http://localhost:8000
```

**Backend** (`.env`)
```bash
# Session domain for cookie sharing
SESSION_DOMAIN=.joblumin.com

# CORS allowed origins
CORS_ALLOWED_ORIGINS=https://www.joblumin.com

# CORS supports credentials
CORS_SUPPORTS_CREDENTIALS=true

# Sanctum stateful domains
SANCTUM_STATEFUL_DOMAINS=www.joblumin.com,joblumin.com
```

### Testing Backend Endpoints

#### Test Token Generation
```bash
# Login and get auth cookie
curl -X POST http://localhost:8000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email": "employer@test.com", "password": "password"}' \
  -c cookies.txt

# Generate share token
curl -X POST http://localhost:8000/api/candidates/123/share-profile \
  -H "Content-Type: application/json" \
  -b cookies.txt \
  -d '{"connection_id": 456}'

# Expected response
{
  "status": "success",
  "data": {
    "share_url": "/user/candidate/john-doe?token=eyJjYW5k...&shared=true",
    "expires_at": "2026-01-26T12:00:00Z"
  }
}
```

#### Test Connection Validation
```bash
curl -X POST http://localhost:8000/api/connections/validate \
  -H "Content-Type: application/json" \
  -b cookies.txt \
  -d '{
    "candidate_id": 123,
    "employer_id": 789,
    "connection_id": 456
  }'

# Expected response
{
  "status": "success",
  "data": {
    "valid": true,
    "connection": {...}
  }
}
```

---

## Deployment Checklist

### Pre-Deployment

- [ ] Implement token validation fix in frontend
- [ ] Add unit tests for token validation
- [ ] Add integration tests for shared links
- [ ] Verify backend endpoints exist and work
- [ ] Test with valid tokens
- [ ] Test with expired tokens
- [ ] Test with invalid tokens
- [ ] Test with legacy token format
- [ ] Test connection validation
- [ ] Update documentation

### Staging Deployment

- [ ] Deploy backend changes first
- [ ] Run backend migrations if needed
- [ ] Deploy frontend changes
- [ ] Run E2E tests on staging
- [ ] Verify CORS configuration
- [ ] Verify session domain configuration
- [ ] Test cross-domain cookies
- [ ] Manual smoke tests

### Production Deployment

- [ ] Backend deployment
  - [ ] Backup database
  - [ ] Deploy code
  - [ ] Run migrations
  - [ ] Verify API endpoints
  
- [ ] Frontend deployment
  - [ ] Build production bundle
  - [ ] Deploy to CDN/server
  - [ ] Verify ISR caching works
  - [ ] Test shared links in production

- [ ] Monitoring
  - [ ] Check error logs
  - [ ] Monitor token validation success rate
  - [ ] Track shared link usage
  - [ ] Alert on validation failures

### Rollback Plan

If critical issues found after deployment:

1. **Frontend Rollback**
   ```bash
   # Revert to previous commit
   git revert HEAD
   npm run build
   npm run deploy
   ```

2. **Backend Rollback**
   ```bash
   # Revert migration (if any)
   php artisan migrate:rollback
   
   # Revert code
   git revert HEAD
   composer install
   php artisan config:cache
   ```

3. **Communication**
   - Notify stakeholders
   - Update status page
   - Document issues found

---

## Metrics and Monitoring

### Key Metrics to Track

1. **Token Validation Success Rate**
   - Valid tokens vs invalid tokens
   - Target: >95% valid tokens

2. **Expiry Rates**
   - Tokens expired before use
   - Average time from generation to use
   - Target: <10% expired before use

3. **Connection Validation**
   - Successful vs failed connection checks
   - Target: >98% successful

4. **Error Rates by Type**
   - Expired tokens
   - Candidate ID mismatches
   - Connection validation failures
   - Malformed tokens

### Logging

**Frontend** (Browser Console)
```typescript
logger.debug('🔗 Processing shared profile link with token:', token.substring(0, 20) + '...');
logger.debug('✅ Parsed JSON token:', tokenData);
logger.error('❌ Token expired:', tokenData.expires);
logger.debug('✅ Valid shared profile link token - all checks passed');
```

**Backend** (Laravel Log)
```php
Log::info('Share token generated', [
    'candidate_id' => $candidateId,
    'employer_id' => Auth::id(),
    'connection_id' => $connection->id,
    'expires_at' => $tokenData['expires']
]);

Log::warning('Connection validation failed', [
    'candidate_id' => $request->candidate_id,
    'employer_id' => $request->employer_id,
    'connection_id' => $request->connection_id
]);
```

### Alerts

Set up monitoring alerts for:
- Token validation error rate > 5%
- Connection validation failures > 100/hour
- Share token generation failures
- API endpoint downtime

---

## Timeline and Priority

| Phase | Task | Duration | Priority | Status |
|-------|------|----------|----------|--------|
| 1 | Implement frontend fix | 30 min | 🔴 P0 | ⏸️ Pending |
| 2 | Write unit tests | 1 hour | 🔴 P0 | ⏸️ Pending |
| 3 | Integration testing | 2 hours | 🔴 P0 | ⏸️ Pending |
| 4 | Verify backend endpoints | 30 min | 🟠 P1 | ⏸️ Pending |
| 5 | Staging deployment | 1 hour | 🟠 P1 | ⏸️ Pending |
| 6 | Production deployment | 2 hours | 🟠 P1 | ⏸️ Pending |
| 7 | Monitoring & verification | Ongoing | 🟢 P2 | ⏸️ Pending |

**Total Estimated Time**: 7 hours  
**Must Complete By**: End of day (January 25, 2026)  
**Blocker**: None - ready to implement

---

## Conclusion

### Summary
Token validation is a **critical security feature** that was accidentally removed during ISR conversion cleanup. The feature enables secure sharing of candidate profiles with proper expiry and access controls.

### Impact Without Fix
- ❌ Major feature completely broken
- ❌ Security vulnerabilities (no expiry, no validation)
- ❌ Poor employer experience
- ❌ Unauthorized profile access possible

### Next Steps
1. ✅ Implement token validation fix immediately
2. ✅ Run comprehensive tests
3. ✅ Deploy to staging for validation
4. ✅ Deploy to production same day
5. ✅ Monitor metrics post-deployment

### Sign-Off

**Validated By**: Development Manager  
**Review Date**: January 25, 2026  
**Approval**: ⏸️ Awaiting Implementation  
**Deployment Window**: Same day (25 Jan 2026)

---

## Appendix

### A. Token Generation Example (Backend)

```php
// Generate modern JSON token
$tokenData = [
    'candidateId' => 123,
    'connectionId' => 456,
    'employerId' => 789,
    'timestamp' => now()->toIso8601String(),
    'expires' => now()->addDay()->toIso8601String()
];

$token = base64_encode(json_encode($tokenData));

// Result: eyJjYW5kaWRhdGVJZCI6MTIzLCJjb25uZWN0aW9uSWQ...
```

### B. Token Decoding Example (Frontend)

```typescript
// Decode and parse token
const decodedToken = atob(token);
const tokenData = JSON.parse(decodedToken);

console.log(tokenData);
// {
//   candidateId: 123,
//   connectionId: 456,
//   employerId: 789,
//   timestamp: "2026-01-25T10:00:00Z",
//   expires: "2026-01-26T10:00:00Z"
// }
```

### C. Legacy Token Format

```typescript
// Old format (deprecated but still supported)
const timestamp = Date.now();
const legacyToken = btoa(`${candidateId}-${connectionId}-${timestamp}`);

// Result: MTIzLTQ1Ni0xNzA2MTgyNTkwMDAw
```

### D. Error Messages Reference

| Error Code | Message | Cause | Solution |
|------------|---------|-------|----------|
| TOKEN_EXPIRED | "This profile link has expired..." | Token > 24h old | Request new share link |
| CANDIDATE_MISMATCH | "Invalid profile link - candidate mismatch" | Token ID ≠ Profile ID | Check correct profile URL |
| INVALID_CONNECTION | "Access denied - no valid connection found" | No employer-candidate connection | Establish connection first |
| MALFORMED_TOKEN | "Invalid profile link" | Base64 decode failed | Generate new token |
| CONNECTION_UNAUTHORIZED | "Access denied - connection not authorized" | Backend validation failed | Verify permissions |

---

**Document Version**: 2.0  
**Last Updated**: January 25, 2026  
**Next Review**: After deployment
