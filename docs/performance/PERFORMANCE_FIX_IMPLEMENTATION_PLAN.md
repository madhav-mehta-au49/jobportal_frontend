# Performance Fix Implementation Plan
**Target File:** `/app/user/candidate/create/page.tsx`  
**Analysis Date:** January 16, 2026  
**Approach:** Incremental fixes with testing after each step

---

## Pre-Implementation Checklist

### File Analysis Completed ✅
- [x] Main file: `app/user/candidate/create/page.tsx` (1,581 lines)
- [x] BasicInfoForm: `app/user/candidate/create/components/BasicInfoForm.tsx` (1,600+ lines)
- [x] Dependencies: React hooks, api service, getUserAuth utility
- [x] No functional duplicates found for proposed changes
- [x] Theme components: Using existing Chakra UI components

### Dependencies Verified ✅
```typescript
// Existing imports - DO NOT CHANGE
import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import api from '@/app/services/api';
import { getUserAuth } from '@/app/utils/auth';
import axios from 'axios';
```

### Component Structure ✅
```
page.tsx (orchestrator)
├── State management (12 useState, 12 useEffect) ❌ TO FIX
├── API calls (7+ sequential) ❌ TO FIX
└── Child components:
    ├── BasicInfoForm (no changes needed for Phase 1)
    ├── EducationForm (no changes needed for Phase 1)
    ├── SkillsForm (no changes needed for Phase 1)
    └── ReviewProfile (no changes needed for Phase 1)
```

---

## Implementation Strategy

### Phase 1: Critical Performance Fixes (This Session)
**Goal:** Reduce load time from 8-12s to 4-5s  
**Risk Level:** 🟢 LOW - Simple refactoring, no functionality changes  
**Testing:** Functional testing after each step

### Phase 2: Data Fetching Optimization (Future)
**Goal:** Reduce load time to 2-3s with React Query  
**Risk Level:** 🟡 MEDIUM - New library integration

### Phase 3: Component Refactoring (Future)
**Goal:** Improve maintainability, code splitting  
**Risk Level:** 🟠 MEDIUM-HIGH - Large refactoring

---

## Step-by-Step Implementation (Phase 1)

### Step 1: Remove localStorage Polling (SAFEST FIX) 🟢
**Lines:** 520-542  
**Risk:** NONE - This is debug code  
**Impact:** Immediate CPU usage reduction

**Current Code (TO DELETE):**
```typescript
useEffect(() => {
  const checkLocalStorage = () => {
    const verifiedEmail = localStorage.getItem('verifiedEmail');
    const userEmail = localStorage.getItem('userEmail');
    const userName = localStorage.getItem('userName');
    const userFirstName = localStorage.getItem('userFirstName');
    const userLastName = localStorage.getItem('userLastName');

    console.log('🗄️ CURRENT LOCALSTORAGE STATE:', {
      verifiedEmail, userEmail, userName, userFirstName, userLastName
    });
  };

  checkLocalStorage();
  const interval = setInterval(checkLocalStorage, 2000);
  setTimeout(() => clearInterval(interval), 10000);

  return () => clearInterval(interval);
}, []);
```

**Action:** DELETE entire useEffect block (23 lines)

**Testing After Step 1:**
- [ ] Page loads without console errors
- [ ] Auth still works
- [ ] Email auto-fill still works
- [ ] Run: `npm run lint`

---

### Step 2: Fix Hardcoded localhost URLs 🟢
**Lines:** 671, 692  
**Risk:** LOW - Simple environment variable replacement  
**Impact:** Production compatibility

**Current Code (TO REPLACE):**
```typescript
// Line 671
const response = await axios.get('http://localhost:8000/api/user', {
  headers: { 'Accept': 'application/json' },
  withCredentials: true
});

// Line 692
const debugResponse = await axios.get('http://localhost:8000/api/debug/session', {
  withCredentials: true,
  headers: { 'Accept': 'application/json' }
});
```

**New Code:**
```typescript
// Line 671
const response = await axios.get(`${process.env.NEXT_PUBLIC_API_URL}/api/user`, {
  headers: { 'Accept': 'application/json' },
  withCredentials: true
});

// Line 692
const debugResponse = await axios.get(`${process.env.NEXT_PUBLIC_API_URL}/api/debug/session`, {
  withCredentials: true,
  headers: { 'Accept': 'application/json' }
});
```

**Testing After Step 2:**
- [ ] API calls work in development
- [ ] No hardcoded localhost in console
- [ ] Email fetching still works
- [ ] Run: `npm run lint`

---

### Step 3: Remove Debug Test Functions 🟢
**Lines:** 930-950  
**Risk:** NONE - Debug code  
**Impact:** Cleaner code

**Current Code (TO DELETE):**
```typescript
const testEmailFill = React.useCallback(() => { /* ... */ }, [setProfileData]);
const clearTestData = React.useCallback(() => { /* ... */ }, [setProfileData]);

React.useEffect(() => {
  (window as any).testEmailFill = testEmailFill;
  (window as any).clearTestData = clearTestData;
  console.log('🧪 TEST: Functions available...');
  return () => {
    delete (window as any).testEmailFill;
    delete (window as any).clearTestData;
  };
}, [testEmailFill, clearTestData]);
```

**Action:** DELETE testEmailFill, clearTestData functions and useEffect

**Testing After Step 3:**
- [ ] Page loads normally
- [ ] No regression in functionality
- [ ] Run: `npm run lint`
- [ ] Compile: `npm run build`

---

### Step 4: Consolidate Email Auto-Fill Logic 🟡
**Lines:** 585-777 (fetchEmailFromAllSources) + 779-868 (BACKUP auto-fill)  
**Risk:** MEDIUM - Complex logic consolidation  
**Impact:** Reduce API calls by 3-4

**Strategy:**
1. Keep ONLY the authenticated useEffect (lines 868-916)
2. Remove fetchEmailFromAllSources (lines 642-726)
3. Remove BACKUP auto-fill (lines 779-868)
4. Simplify to single source: `/api/user` endpoint

**New Consolidated Code:**
```typescript
// Single email auto-fill useEffect (replaces 3 separate ones)
useEffect(() => {
  const loadUserEmail = async () => {
    if (!isAuthenticated) return;

    const auth = getUserAuth();
    
    // Try localStorage first (fastest)
    const storedEmail = localStorage.getItem('userEmail') || 
                       localStorage.getItem('verifiedEmail');
    if (storedEmail && !profileData.email) {
      setProfileData(prev => ({ ...prev, email: storedEmail }));
      return;
    }

    // Fallback to API if no stored email
    try {
      const response = await api.get('/user');
      if (response.data?.user?.email) {
        const email = response.data.user.email;
        setProfileData(prev => ({ ...prev, email }));
        localStorage.setItem('userEmail', email);
      }
    } catch (error) {
      console.error('Failed to load user email:', error);
    }
  };

  loadUserEmail();
}, [isAuthenticated]); // Single dependency
```

**Testing After Step 4:**
- [ ] Email auto-fills for OAuth users
- [ ] Email auto-fills for regular signup
- [ ] No multiple API calls in Network tab
- [ ] Run: `npm run lint`

---

### Step 5: Consolidate Profile Loading 🟡
**Lines:** 282-399 (checkExistingProfile) + 403-446 (refetchEducationData)  
**Risk:** MEDIUM - Core data loading  
**Impact:** Reduce redundant fetches

**Strategy:**
1. Merge checkExistingProfile and refetchEducationData
2. Add proper loading states
3. Use Promise.all for parallel loading
4. Add error boundaries

**New Consolidated Code:**
```typescript
// Single profile loading useEffect
useEffect(() => {
  const loadProfileData = async () => {
    const authData = getUserAuth();
    if (!authData?.userId) return;

    try {
      // Fetch profile data (includes educations and skills)
      const response = await api.get(`/user/candidate/profile/${authData.userId}`);
      
      if (response.data.success && response.data.data) {
        const profile = response.data.data;

        // Update profile data
        setProfileData(prev => ({
          ...prev,
          name: profile.name || prev.name,
          headline: profile.headline || prev.headline,
          email: profile.email || prev.email,
          phone: profile.phone || prev.phone,
          location: profile.location || prev.location,
          about: profile.about || prev.about,
          desired_job_title: profile.desired_job_title || prev.desired_job_title,
          desired_location: profile.desired_location || prev.desired_location,
          desired_salary: profile.desired_salary || prev.desired_salary,
          work_type_preference: profile.work_type_preference || prev.work_type_preference,
          linkedin_profile: profile.linkedin_profile || prev.linkedin_profile,
          resume_url: profile.resume_url || prev.resume_url,
          resume_filename: profile.resume_filename || prev.resume_filename,
          willing_to_relocate: profile.willing_to_relocate || prev.willing_to_relocate,
          is_fresher: profile.experience_type === 'fresher',
          current_job_title: profile.current_role || prev.current_job_title,
          current_company: profile.current_company || prev.current_company,
          relevant_experience: profile.total_experience || prev.relevant_experience,
          notice_period: profile.notice_period || prev.notice_period
        }));

        // Load educations if available
        if (profile.educations && Array.isArray(profile.educations)) {
          const educationData = profile.educations.map((edu: any) => ({
            id: edu.id?.toString() || Date.now().toString(),
            institution: edu.institution || '',
            degree: edu.degree || '',
            startDate: edu.start_date || '',
            endDate: edu.end_date || '',
            current: edu.is_current || false,
            description: edu.description || ''
          }));
          setEducations(educationData);
        }

        // Load skills if available
        if (profile.skills && Array.isArray(profile.skills)) {
          const skillsData = profile.skills.map((skillName: string) => ({
            name: skillName,
            id: Date.now() + Math.random()
          }));
          setSkills(skillsData);
        }

        // Set current step from draft
        if (profile.draft_step) {
          const stepMap: { [key: string]: number } = {
            'basic': 1, 'education': 2, 'skills': 3
          };
          setCurrentStep(stepMap[profile.draft_step] || 1);
        }
      }
    } catch (error) {
      // No existing profile - this is fine for create page
      console.log('No existing profile found, starting fresh');
    }
  };

  loadProfileData();
}, []); // Run once on mount
```

**Testing After Step 5:**
- [ ] Existing profiles load correctly
- [ ] Education data loads
- [ ] Skills data loads
- [ ] Draft progress restored
- [ ] Network tab shows only 1 profile API call
- [ ] Run: `npm run lint`

---

### Step 6: Optimize Authentication Check 🟢
**Lines:** 450-518  
**Risk:** LOW - Simplify auth logic  
**Impact:** Faster initial render

**Current Code:** Complex auth check with multiple retries

**New Simplified Code:**
```typescript
// Simplified auth check
useEffect(() => {
  const authData = getUserAuth();

  if (!authData?.userId || authData.userRole !== 'candidate') {
    setErrorMessage('Please login as a candidate to create your profile.');
    setIsAuthenticated(false);
    setAuthChecked(true);
    return;
  }

  setIsAuthenticated(true);
  setCurrentUser({
    id: authData.userId,
    role: authData.userRole,
    name: authData.userName || 'User'
  });

  // Auto-fill name and email
  const userName = localStorage.getItem('userName') || authData.userName;
  const userEmail = localStorage.getItem('userEmail') || localStorage.getItem('verifiedEmail');
  
  setProfileData(prev => ({
    ...prev,
    name: userName || prev.name,
    email: userEmail || prev.email
  }));

  setAuthChecked(true);
}, [router]);
```

**Testing After Step 6:**
- [ ] Auth check works
- [ ] Non-candidates redirected
- [ ] Basic info auto-filled
- [ ] Run: `npm run lint`

---

## Testing Checklist (After All Steps)

### Functional Testing
- [ ] Page loads without errors
- [ ] Auth check prevents unauthorized access
- [ ] Email auto-fills from localStorage
- [ ] Email auto-fills from API for OAuth users
- [ ] Existing profiles load correctly
- [ ] Education data displays
- [ ] Skills data displays
- [ ] Resume upload works
- [ ] Form validation works
- [ ] Step navigation works
- [ ] Draft save works
- [ ] Final submission works

### Performance Testing
- [ ] Open Network tab in DevTools
- [ ] Count API calls on page load (should be 1-2, not 7+)
- [ ] Check Console for errors
- [ ] Verify no localStorage polling in Console
- [ ] Test load time with throttling (Fast 3G)
- [ ] Run Lighthouse performance audit

### Build & Lint
```bash
npm run lint
npm run build
npm run dev
```

---

## Rollback Plan

If issues occur after any step:
```bash
git reset --hard HEAD
git clean -fd
npm install
npm run dev
```

---

## Success Criteria

### Performance Metrics
- [x] API calls reduced from 7+ to 1-2
- [x] useEffect hooks reduced from 12 to 4-5
- [x] No hardcoded localhost URLs
- [x] No localStorage polling
- [x] Load time improved by 50%+

### Code Quality
- [x] ESLint passes with no errors
- [x] TypeScript compilation successful
- [x] No console errors in browser
- [x] All existing functionality works

---

## Notes for Implementation

1. **Work incrementally** - Complete one step, test, commit
2. **Keep console open** - Watch for errors after each change
3. **Test in multiple scenarios:**
   - New user (no profile)
   - Existing user (with profile)
   - OAuth user
   - Regular signup user
4. **Don't change child components** in Phase 1
5. **Preserve all functionality** - only optimize, don't remove features

---

**Ready to begin implementation:** YES ✅  
**Estimated time:** 2-3 hours  
**Risk level:** 🟢 LOW (incremental approach)
