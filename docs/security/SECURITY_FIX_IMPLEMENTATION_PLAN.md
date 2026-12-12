# 🔒 Security Fix Implementation Plan

**Date**: 6 January 2026  
**Priority**: CRITICAL  
**Status**: ⏳ AWAITING APPROVAL  
**Estimated Time**: 8-12 hours  

---

## 📋 Executive Summary

**Problem**: 58+ files still reference `localStorage.getItem('auth_token')` creating security vulnerabilities and broken functionality.

**Solution**: Systematically replace localStorage token usage with httpOnly cookie-based authentication across all files.

**Approach**: 
- Phased implementation (Critical → High → Medium → Low priority)
- Small, tested increments
- Commit after each phase
- Validation and testing after each change

---

## 🎯 Implementation Phases

### Phase 1: Critical API Services (PRIORITY 1) 🔴
**Impact**: Prevents API call failures  
**Estimated Time**: 2-3 hours  
**Files**: 11 service files

### Phase 2: Company Dashboard & Admin (PRIORITY 2) 🟠
**Impact**: Restores employer and admin functionality  
**Estimated Time**: 3-4 hours  
**Files**: 15 files

### Phase 3: User Pages & Components (PRIORITY 3) 🟡
**Impact**: Fixes candidate features  
**Estimated Time**: 2-3 hours  
**Files**: 20 files

### Phase 4: Utilities & Cleanup (PRIORITY 4) 🟢
**Impact**: Code consistency and maintenance  
**Estimated Time**: 1-2 hours  
**Files**: 12 files

---

## 📊 Detailed File-by-File Plan

### PHASE 1: CRITICAL API SERVICES (11 Files)

#### 1.1 `app/services/jobs/jobService.ts`
**Current Issues**: 
- Line 27: `localStorage.getItem('auth_token')` in interceptor
- Line 31: Setting `Authorization: Bearer ${token}` header

**Changes Required**:
```typescript
// ❌ REMOVE
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('auth_token');
  if (token) {
    config.headers['Authorization'] = `Bearer ${token}`;
  }
  return config;
});

// ✅ REPLACE WITH
api.interceptors.request.use((config) => {
  // httpOnly cookies sent automatically via withCredentials: true
  // No manual token handling needed
  return config;
});
```

**Testing**: Test job listing, job search, job details

---

#### 1.2 `app/services/jobs/jobApplicationService.ts`
**Current Issues**:
- Line 14: `getAuthToken()` function reading localStorage
- Line 31-32: Multiple localStorage token reads
- Line 35: Setting Authorization header

**Changes Required**:
```typescript
// ❌ REMOVE entire getAuthToken function
const getAuthToken = (): string | null => {
  if (typeof window !== 'undefined') {
    return localStorage.getItem('auth_token');
  }
  return null;
};

// ❌ REMOVE from interceptor
const authToken = localStorage.getItem('auth_token');
const token = localStorage.getItem('token');
config.headers.Authorization = `Bearer ${bearerToken}`;

// ✅ REPLACE WITH
api.interceptors.request.use((config) => {
  // Ensure credentials are included
  config.withCredentials = true;
  
  // CSRF token handling (keep this)
  if (typeof window !== 'undefined') {
    const csrfToken = document.cookie
      .split('; ')
      .find(row => row.startsWith('XSRF-TOKEN='))
      ?.split('=')[1];
    if (csrfToken) {
      config.headers['X-XSRF-TOKEN'] = decodeURIComponent(csrfToken);
    }
  }
  return config;
});
```

**Testing**: Test job application submission, application status

---

#### 1.3 `app/services/candidates/candidateService.ts`
**Current Issues**:
- Line 19: `localStorage.getItem('auth_token')` in interceptor
- Line 23: Setting Authorization header

**Changes Required**:
```typescript
// ❌ REMOVE
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('auth_token');
  if (token) {
    config.headers['Authorization'] = `Bearer ${token}`;
  }
  return config;
});

// ✅ REPLACE WITH
api.interceptors.request.use((config) => {
  // httpOnly cookies sent automatically via withCredentials: true
  return config;
});
```

**Testing**: Test candidate search, candidate profile viewing

---

#### 1.4 `app/services/jobs/jobCategoryService.ts`
**Current Issues**: Similar to jobService.ts

**Changes Required**:
- Remove localStorage token retrieval from interceptor
- Keep withCredentials: true
- Remove Authorization header setting

**Testing**: Test job category filtering

---

#### 1.5 `app/services/jobs/interviewService.ts`
**Current Issues**: Similar pattern

**Changes Required**:
- Update interceptor to remove localStorage reads
- Ensure withCredentials is set

**Testing**: Test interview scheduling features

---

#### 1.6 `app/services/candidate/candidateApi.ts`
**Current Issues**: 3 references to localStorage tokens

**Changes Required**:
- Update API client configuration
- Remove token reads
- Ensure credentials included

**Testing**: Test candidate API operations

---

#### 1.7 `app/services/userStatusService.ts`
**Current Issues**: 2 references

**Changes Required**:
- Update axios interceptor
- Remove localStorage dependency

**Testing**: Test user status updates

---

#### 1.8 `app/services/connectionService.ts`
**Current Issues**: 1 reference

**Changes Required**:
- Remove token from interceptor
- Use withCredentials

**Testing**: Test connection requests

---

#### 1.9 `services/billingService.ts`
**Current Issues**: 3 references

**Changes Required**:
- Update all API calls to use credentials
- Remove Authorization headers with localStorage tokens

**Testing**: Test billing operations, wallet

---

#### 1.10 `services/connectionService.ts`
**Current Issues**: 1 reference

**Changes Required**:
- Update interceptor

**Testing**: Test connection features

---

#### 1.11 `app/services/webSocketService.ts`
**Current Issues**: Token used for WebSocket auth

**Changes Required**:
- Investigate WebSocket authentication mechanism
- May need backend changes for cookie-based WS auth

**Testing**: Test real-time notifications

---

### PHASE 2: COMPANY DASHBOARD & ADMIN (15 Files)

#### 2.1 `app/companies/hooks/useCompanyReviews.ts`
**Current Issues**: 4 references across multiple functions

**Changes Required**:
- Line 93: Remove `const token = localStorage.getItem('auth_token')`
- Line 185: Remove token retrieval
- Line 248, 283: Remove Authorization headers
- Update all fetch calls to use `credentials: 'include'`

**Testing**: Test company review submission, editing, deletion

---

#### 2.2 `app/companies/components/dashboard/BulkUploadTab.tsx`
**Current Issues**: 1 reference in getAuthToken function

**Changes Required**:
```typescript
// ❌ REMOVE
const getAuthToken = () => {
  return localStorage.getItem('auth_token');
};

// ✅ REPLACE all fetch calls with
fetch(url, {
  credentials: 'include',
  headers: {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
  }
});
```

**Testing**: Test bulk job upload feature

---

#### 2.3 `app/companies/components/dashboard/CompanyJobList.tsx`
**Current Issues**: 1 reference

**Changes Required**:
- Remove token retrieval
- Add credentials: 'include' to fetch

**Testing**: Test company job listing display

---

#### 2.4 `app/companies/[companyId]/edit/page.tsx`
**Current Issues**: 3 references

**Changes Required**:
- Remove all localStorage token reads
- Update all API calls to use credentials

**Testing**: Test company profile editing

---

#### 2.5 `app/companies/[companyId]/page.tsx`
**Current Issues**: 1 reference

**Changes Required**:
- Remove token check
- Use AuthContext for authentication state

**Testing**: Test company profile viewing

---

#### 2.6 `app/companies/create/page.tsx`
**Current Issues**: 3 references

**Changes Required**:
- Lines where token is retrieved for API calls
- Update to use credentials: 'include'

**Testing**: Test company creation flow

---

#### 2.7 `app/admin/blogs/add/page.tsx`
**Current Issues**: 8 references (highest count)

**Changes Required**:
- Remove all token retrievals
- Update all API calls (image upload, blog creation, etc.)
- Ensure all fetch calls use credentials: 'include'

**Testing**: Test blog creation, image upload

---

#### 2.8 `app/admin/blogs/[id]/edit/page.tsx`
**Current Issues**: 5 references

**Changes Required**:
- Update fetch calls for blog editing
- Remove Authorization headers

**Testing**: Test blog editing, deletion

---

#### 2.9 `app/admin/blogs/page.tsx`
**Current Issues**: 2 references

**Changes Required**:
- Update blog listing API calls

**Testing**: Test admin blog listing

---

#### 2.10-2.15 Admin Pages (Various)
- `app/admin/job-categories/page_backup.tsx` (4 refs)
- `app/admin/jobs/page_backup.tsx` (3 refs)
- `app/admin/jobs/[id]/page.tsx` (1 ref)
- `app/admin/candidates/[slug]/page.tsx` (2 refs)
- `app/admin/page.tsx` (1 ref)

**Changes Required**: Similar pattern - remove tokens, add credentials

**Testing**: Test respective admin features

---

### PHASE 3: USER PAGES & COMPONENTS (20 Files)

#### 3.1 `app/user/candidate/create/page.tsx`
**Current Issues**: 7 references

**Changes Required**:
- Remove all localStorage token reads
- Update all API calls for candidate profile creation
- Use AuthContext for auth state

**Testing**: Test candidate profile creation wizard

---

#### 3.2 `app/user/candidate/[slug]/page.tsx`
**Current Issues**: 4 references

**Changes Required**:
- Update profile viewing API calls
- Remove token-based access checks

**Testing**: Test candidate profile viewing

---

#### 3.3 `app/user/candidate/edit/page.tsx`
**Current Issues**: Multiple references

**Changes Required**:
- Update profile editing API calls
- Remove localStorage dependencies

**Testing**: Test candidate profile editing

---

#### 3.4 `app/user/candidate/saved-jobs/page.tsx`
**Current Issues**: 1 reference

**Changes Required**:
- Update saved jobs API call

**Testing**: Test saved jobs feature

---

#### 3.5 `app/user/candidate/create/components/BasicInfoForm.tsx`
**Current Issues**: 2 references

**Changes Required**:
- Remove token checks
- Use AuthContext

**Testing**: Test basic info form

---

#### 3.6 `app/user/candidate/create/components/EditBasicInfoForm.tsx`
**Current Issues**: 1 reference

**Changes Required**:
- Similar to BasicInfoForm

**Testing**: Test edit form

---

#### 3.7 `app/components/EmailVerification.tsx`
**Current Issues**: 2 references

**Changes Required**:
- Update email verification API calls

**Testing**: Test email verification flow

---

#### 3.8 `app/components/jobs/AutoApplyHandler.tsx`
**Current Issues**: 1 reference

**Changes Required**:
- Update auto-apply API call

**Testing**: Test auto-apply feature

---

#### 3.9 `app/components/SocialShareModal.tsx`
**Current Issues**: 1 reference

**Changes Required**:
- Update share tracking API

**Testing**: Test social sharing

---

#### 3.10-3.20 Remaining Components
- `app/components/AuthStateValidator.tsx` (1 ref)
- `components/EmployeeHeader.tsx` (3 refs)
- `components/NotificationDebugPanel.tsx` (3 refs - debug, lower priority)
- `components/ConnectButtonSimple.tsx` (3 refs)
- Various other components

**Changes Required**: Remove token checks, use AuthContext

**Testing**: Test respective features

---

### PHASE 4: UTILITIES & CLEANUP (12 Files)

#### 4.1 `app/utils/auth-validation.ts`
**Current Issues**: 3 references

**Changes Required**:
```typescript
// ❌ REMOVE or UPDATE
export const isAuthenticated = () => {
  const token = localStorage.getItem('auth_token');
  return !!token;
};

// ✅ REPLACE WITH
export const isAuthenticated = () => {
  // Check AuthContext or localStorage UI state
  const isAuth = localStorage.getItem('isAuthenticated');
  return isAuth === 'true';
};

// Or better: Deprecate and use AuthContext directly
```

**Testing**: Check all places using this utility

---

#### 4.2 `app/utils/downloadHelpers.ts`
**Current Issues**: 3 references

**Changes Required**:
- Update download API calls to use credentials
- Remove Authorization headers

**Testing**: Test file downloads (resume, etc.)

---

#### 4.3 `app/utils/auth.ts`
**Current Issues**: 1 reference in legacy code

**Changes Required**:
- Check if it's in deprecated function
- Remove or update

**Testing**: Ensure no breakage

---

#### 4.4 Hooks Files
- `hooks/useJWTExpiry.ts` (3 refs)
- `hooks/wallet/useWallet.ts` (1 ref)
- `hooks/useEmployerWallet.ts` (1 ref)
- `hooks/useRealtimeCompanyNotifications.ts` (1 ref)

**Changes Required**:
- Update to use AuthContext
- Remove direct localStorage token access

**Testing**: Test respective features

---

#### 4.5 Marketing Pages (Low Priority)
- `app/for-employers/components/HorizontalSignupSection.tsx` (1 ref)
- `app/for-employers/components/HeroSection.tsx` (1 ref)
- `app/for-candidates/components/*` (2 refs)

**Changes Required**:
- Update auth state checks
- Use AuthContext

**Testing**: Visual check of marketing pages

---

#### 4.6 Debug/Test Components (Lowest Priority)
- `app/test-auth/page.tsx` (1 ref)
- `components/DebugAuth.tsx` (1 ref)
- `components/NotificationDebugPanel.tsx` (3 refs)

**Changes Required**:
- Update or remove debug code

**Testing**: Optional - these are debug tools

---

## 🔄 Implementation Workflow

### For Each File:

1. **Analyze**
   - Read current implementation
   - Identify all localStorage token references
   - Check if axios/fetch is used
   - Identify testing requirements

2. **Plan Changes**
   - Determine exact lines to modify
   - Plan replacement code
   - Identify dependencies

3. **Implement**
   - Make minimal, focused changes
   - Preserve existing functionality
   - Ensure credentials: 'include' is set
   - Remove Authorization headers

4. **Validate**
   - Check for TypeScript errors
   - Run linting
   - Verify compilation

5. **Test**
   - Test specific functionality
   - Check browser console for errors
   - Verify API calls succeed

6. **Commit**
   - Commit changes with descriptive message
   - Push to repository

### After Each Phase:

1. **Full Testing**
   - Test all features in the phase
   - Check for regressions
   - Verify cookies are sent

2. **Deployment**
   - Deploy to staging/production
   - Monitor for errors
   - Check user reports

3. **Documentation**
   - Update progress tracker
   - Note any issues found
   - Document solutions

---

## 📈 Progress Tracker

### Phase 1: Critical API Services
- [ ] 1.1 app/services/jobs/jobService.ts
- [ ] 1.2 app/services/jobs/jobApplicationService.ts
- [ ] 1.3 app/services/candidates/candidateService.ts
- [ ] 1.4 app/services/jobs/jobCategoryService.ts
- [ ] 1.5 app/services/jobs/interviewService.ts
- [ ] 1.6 app/services/candidate/candidateApi.ts
- [ ] 1.7 app/services/userStatusService.ts
- [ ] 1.8 app/services/connectionService.ts
- [ ] 1.9 services/billingService.ts
- [ ] 1.10 services/connectionService.ts
- [ ] 1.11 app/services/webSocketService.ts

**Commits After Phase 1**: 1-2 commits (group related services)

### Phase 2: Company Dashboard & Admin
- [ ] 2.1 app/companies/hooks/useCompanyReviews.ts
- [ ] 2.2 app/companies/components/dashboard/BulkUploadTab.tsx
- [ ] 2.3 app/companies/components/dashboard/CompanyJobList.tsx
- [ ] 2.4 app/companies/[companyId]/edit/page.tsx
- [ ] 2.5 app/companies/[companyId]/page.tsx
- [ ] 2.6 app/companies/create/page.tsx
- [ ] 2.7 app/admin/blogs/add/page.tsx
- [ ] 2.8 app/admin/blogs/[id]/edit/page.tsx
- [ ] 2.9 app/admin/blogs/page.tsx
- [ ] 2.10-2.15 Other admin pages

**Commits After Phase 2**: 2-3 commits (company dashboard, admin blogs, other admin)

### Phase 3: User Pages & Components
- [ ] 3.1-3.9 User candidate pages
- [ ] 3.10-3.20 User components

**Commits After Phase 3**: 2-3 commits

### Phase 4: Utilities & Cleanup
- [ ] 4.1-4.6 All utility files

**Commits After Phase 4**: 1 commit

---

## 🧪 Testing Strategy

### Automated Testing
- [ ] Run TypeScript compilation after each file
- [ ] Run ESLint after each phase
- [ ] Check for console errors in browser

### Manual Testing Priority
1. **Critical Features** (After Phase 1):
   - Job search and listing
   - Job application submission
   - Candidate search

2. **Dashboard Features** (After Phase 2):
   - Company dashboard access
   - Job posting
   - Bulk upload
   - Admin panel access
   - Blog management

3. **User Features** (After Phase 3):
   - Candidate profile creation
   - Profile editing
   - Saved jobs
   - Applications tracking

4. **Utilities** (After Phase 4):
   - File downloads
   - Wallet operations
   - Notifications

### Test Checklist (For Each Phase)
- [ ] No TypeScript errors
- [ ] No console errors in browser
- [ ] API calls return 200 (not 401)
- [ ] httpOnly cookie sent in Network tab
- [ ] No Authorization: Bearer headers
- [ ] Features work as expected

---

## ⚠️ Risk Mitigation

### Risks
1. **Breaking existing functionality**: Fixed by incremental testing
2. **Missing edge cases**: Fixed by thorough code review
3. **Backend compatibility**: Already verified - backend uses httpOnly cookies
4. **WebSocket authentication**: May need special handling

### Mitigation Strategies
1. Small, focused changes per file
2. Test after every change
3. Commit frequently for easy rollback
4. Keep communication open for issues
5. Deploy phase by phase

---

## 📝 Commit Message Template

```
fix(security): Remove localStorage token from [component/service name]

Phase [X]: [Description]

Changes:
- Removed localStorage.getItem('auth_token') from [location]
- Updated API calls to use credentials: 'include'
- Removed Authorization: Bearer headers
- [Any other specific changes]

Testing: [What was tested]

Part of: Security Fix Implementation Plan
Ref: SECURITY_AUDIT_REMAINING_ISSUES.md
```

---

## ✅ Success Criteria

### Phase 1 Complete
- [ ] All API service files updated
- [ ] No localStorage token references in services
- [ ] All service tests pass
- [ ] Job and candidate features working

### Phase 2 Complete
- [ ] Dashboard and admin files updated
- [ ] Employer features working
- [ ] Admin features working
- [ ] No broken functionality

### Phase 3 Complete
- [ ] User pages updated
- [ ] Candidate features working
- [ ] Profile creation/editing working

### Phase 4 Complete
- [ ] All utilities updated
- [ ] Code consistent across codebase
- [ ] No remaining localStorage token references

### Overall Success
- [ ] Zero localStorage.getItem('auth_token') references
- [ ] All features functional
- [ ] No console errors
- [ ] Security vulnerability eliminated
- [ ] httpOnly cookies working correctly

---

## 🚀 Ready for Approval

**Estimated Total Time**: 8-12 hours  
**Estimated Commits**: 6-10 commits  
**Risk Level**: Medium (with mitigation in place)  
**Rollback Plan**: Git revert per phase  

**Recommendation**: Approve and proceed with Phase 1

---

## 📞 Questions Before Starting?

1. Should we proceed phase by phase with approval between each phase?
2. Any specific features that are highest priority to fix first?
3. Any environments (staging/production) to deploy to between phases?
4. Any specific testing requirements beyond what's outlined?

---

**Status**: ⏳ AWAITING YOUR APPROVAL TO PROCEED

**Once approved**, I will:
1. Start with Phase 1 (Critical API Services)
2. Fix files one by one with testing
3. Commit after related groups
4. Report progress and any issues
5. Wait for approval before next phase

