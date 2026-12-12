# Phase 2: Parallel API Optimization Plan

## Current State (After Phase 1)
- **useEffect Hooks**: 4 (down from 12)
- **File Size**: 1,208 lines (down from 1,581)
- **Performance**: Sequential API calls still causing delay

## Remaining useEffect Hooks Analysis

### Hook 1: `checkExistingProfile` (Line 282)
```typescript
// Runs once on mount
// API Call: GET /user/candidate/profile/${authData.userId}
// Purpose: Load existing profile data, education, skills
// Dependencies: []
```

### Hook 2: `refetchEducationData` (Line 403)  
```typescript
// Runs when currentStep === 2
// API Call: GET /profiles/candidate/${auth.userId}
// Purpose: Refresh education data when navigating to education step
// Dependencies: [currentStep]
// Note: This is a duplicate API call - already loaded in Hook 1
```

### Hook 3: `checkAuthentication` (Line 450)
```typescript
// Runs once on mount
// No API calls - just validates localStorage/auth
// Has retry logic with setTimeout (3 attempts)
// Dependencies: [router]
// Note: This could be synchronous
```

### Hook 4: `autoFillUserData` (Line 520) ✅ Already Optimized
```typescript
// Runs when isAuthenticated changes
// API Call: GET /user (only if localStorage empty)
// Purpose: Fill email/name from API or localStorage
// Dependencies: [isAuthenticated]
// Status: Consolidated from 4 hooks, efficient fallback strategy
```

## Phase 2 Optimizations

### Step 2.1: Merge Hooks #1 and #3 with Parallel API Calls
**Goal**: Combine authentication validation + profile loading into one hook with parallel fetching

**Current Problem**:
- Hook #3 validates auth synchronously (no API)
- Hook #1 then makes API call to load profile
- These run sequentially, causing 1-2 second delay

**Solution**:
```typescript
useEffect(() => {
  const initializeProfile = async () => {
    // 1. Validate authentication (synchronous)
    const authData = getUserAuth();
    if (!authData?.userId || authData.userRole !== 'candidate') {
      setIsAuthenticated(false);
      setAuthChecked(true);
      return;
    }

    setIsAuthenticated(true);
    setCurrentUser({...});

    // 2. Parallel API calls with Promise.all
    try {
      const [profileResponse, userResponse] = await Promise.all([
        api.get(`/user/candidate/profile/${authData.userId}`).catch(() => null),
        api.get('/user').catch(() => null) // For email auto-fill
      ]);

      // Handle profile data
      if (profileResponse?.data?.success) {
        // Load profile, education, skills
      }

      // Handle user email
      if (userResponse?.data?.user?.email) {
        // Auto-fill email
      }
    } catch (error) {
      console.log('Non-critical: Profile fetch failed');
    }

    setAuthChecked(true);
  };

  initializeProfile();
}, [router]);
```

**Benefits**:
- 2 API calls reduced to 1 parallel batch
- Eliminates retry logic overhead (3 x 500ms timeouts)
- Combines auth validation + profile loading
- Faster time-to-interactive

### Step 2.2: Remove Hook #2 (refetchEducationData)
**Goal**: Eliminate redundant API call when navigating to step 2

**Current Problem**:
- Hook #2 refetches `/profiles/candidate/${userId}` on every step 2 visit
- This data is already loaded by Hook #1 on mount
- Causes unnecessary 500ms delay when navigating to education step

**Solution**:
- Remove Hook #2 entirely (lines 403-446)
- Education data persists in `educations` state from initial load
- If user navigates away and back, data is still there
- Only refetch if user explicitly clicks "Refresh" button (if needed)

**Benefits**:
- Eliminates 1 redundant API call
- Faster step navigation (no 500ms wait)
- Reduces server load

### Step 2.3: Final useEffect Count: 2
After Phase 2:
1. **initializeProfile** - Parallel auth check + profile load + email fetch
2. **autoFillUserData** - Already optimized email/name fallback

**Performance Gains**:
- Initial Load: 7+ API calls → 1-2 parallel calls
- Step Navigation: 1 refetch → 0 refetch
- Time to Interactive: 8-12s → 2-3s (estimated 70-80% improvement)

## Implementation Steps

1. ✅ Document optimization plan
2. Create new `initializeProfile` hook with Promise.all
3. Remove old hooks #1 and #3
4. Remove hook #2 (refetchEducationData)
5. Test:
   - OAuth login flow
   - Regular signup flow
   - Existing profile loading
   - Step navigation (1→2→3)
6. Validate with Network tab (Chrome DevTools)
7. Run linting
8. Git commit

## Testing Checklist
- [ ] OAuth Google login → auto-fills email/name
- [ ] OAuth LinkedIn login → auto-fills email/name  
- [ ] Regular signup → auto-fills email
- [ ] Existing profile loads correctly
- [ ] Education data persists on step 1→2→1→2 navigation
- [ ] Skills data persists on step navigation
- [ ] Resume upload works
- [ ] Network tab shows 1-2 API calls on page load (not 7+)
- [ ] Console logs show parallel fetching
- [ ] No authentication errors

## Risk Assessment
**Low Risk**: 
- Hooks being merged have independent functionality
- Using Promise.all().catch() ensures one failure doesn't break everything
- Auth validation remains synchronous (no API dependency)
- Education/skills state persists in React state (no refetch needed)

**Rollback Plan**:
- Git revert to commit ca9df86 if issues arise
- Incremental commits allow surgical rollback

## Expected Metrics
- **useEffect hooks**: 4 → 2 (50% reduction, 83% total reduction from 12)
- **Initial API calls**: 7+ → 1-2 (75-85% reduction)
- **Time to Interactive**: 8-12s → 2-3s (70-80% improvement)
- **Code removed**: 373 lines + ~80 more = 450+ lines total (28% file reduction)
