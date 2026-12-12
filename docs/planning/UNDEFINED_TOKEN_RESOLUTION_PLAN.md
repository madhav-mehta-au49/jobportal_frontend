# Undefined Token Resolution Plan
## Senior Developer Analysis & Implementation Guide

**Created:** January 13, 2026  
**Severity:** CRITICAL - System-wide authentication failure (81% of authenticated features broken)  
**Affected Files:** 40 files with undefined token usage  

---

## 🏗️ CURRENT ARCHITECTURE ANALYSIS

### ✅ Correctly Implemented Cookie-Based Auth:
- **Backend**: Laravel Sanctum with dual auth support (`auth:sanctum` middleware)
- **Frontend Core**: `lib/api.ts` uses `credentials: 'include'` for httpOnly cookies
- **Auth Flow**: `/auth/login` → Laravel sets httpOnly cookie → Frontend uses cookies automatically

### ❌ Broken Token-Based Code:
- **40 files** attempt Bearer token auth but `token` variable undefined
- **Legacy code** from token-based auth migration not completed
- **Mixed patterns** causing authentication failures

---

## 🎯 RESOLUTION STRATEGY

### **Option A: Pure Cookie-Based (Recommended)**
Remove all Bearer token code, use httpOnly cookies exclusively via existing `lib/api.ts`

### **Option B: Dual Auth Implementation**  
Implement proper platform detection with cookies (web) + localStorage (mobile)

### **Option C: Hybrid Approach**
Keep existing cookie auth, add token fallback for specific use cases

---

## 📋 FILE-BY-FILE RESOLUTION PLAN

## 🔥 CRITICAL SERVICE FILES

### 1. `app/services/candidate/candidateApi.ts` - Priority 1
**Issues:** 7 undefined token instances  
**Current Pattern:**
```typescript
if (token) {
  headers['Authorization'] = `Bearer ${token}`;
}
```
**Fix Strategy:**
```typescript
// Option A: Remove token code, use apiClient (recommended)
const response = await apiClient.post('/candidates', apiData);

// Option B: Add proper token detection
const token = getAuthToken(); // Need to import/implement
if (token) {
  headers['Authorization'] = `Bearer ${token}`;
}
```
**Lines to Fix:** 264, 287, 334, 589, 629, 676, 691

---

## 🔥 ADMIN PANEL FILES

### 2. `app/admin/skills/page.tsx` - Priority 1  
**Issues:** 4 undefined token instances  
**Current Pattern:** Direct Bearer token usage without definition  
**Fix Strategy:**
```typescript
// Option A: Use existing API client
import { apiClient } from '@/app/services/api';
const response = await apiClient.get('/admin/skills');

// Option B: Add admin token helper
import { getAdminToken } from '@/lib/adminAuth';
const token = getAdminToken();
```

### 3. `app/admin/success-stories/page.tsx` - Priority 1
**Issues:** 5 undefined token instances  
**Fix Strategy:** Same as above admin pattern

### 4. `app/admin/settings/site-statistics/page.tsx` - Priority 2
**Issues:** 2 undefined token instances  
**Fix Strategy:** Same as above admin pattern

### 5. Admin Backup Files - Priority 3
- `app/admin/skills/page_backup.tsx`
- `app/admin/skills/page_current.tsx` 
- `app/admin/companies/page_backup.tsx`
**Fix Strategy:** Update or remove if unused

---

## 🔥 CONTEXT & HOOK FILES

### 6. `contexts/AdminAuthContext.tsx` - Priority 1
**Issues:** 2 undefined token instances  
**Current Issue:** Context uses token without state management  
**Fix Strategy:**
```typescript
// Add token state management
const [token, setToken] = useState<string | null>(null);

// Option A: Cookie-based
useEffect(() => {
  checkAuthStatus(); // Verify via /api/user endpoint
}, []);

// Option B: Token-based with localStorage
useEffect(() => {
  const storedToken = localStorage.getItem('admin_token');
  setToken(storedToken);
}, []);
```

### 7. `hooks/useEmployerWallet.ts` - Priority 2
**Issues:** 1 undefined token instance  
**Fix Strategy:**
```typescript
// Add token retrieval
const getAuthToken = () => {
  if (typeof window !== 'undefined') {
    return localStorage.getItem('auth_token');
  }
  return null;
};
```

---

## 🔥 COMPANY MANAGEMENT FILES

### 8. `app/companies/[companyId]/edit/page.tsx` - Priority 2
**Issues:** 1 undefined token instance  
**Fix Strategy:** Use existing `apiClient` or add token helper

### 9. `app/companies/[companyId]/page.tsx` - Priority 2  
**Issues:** 1 undefined token instance  
**Fix Strategy:** Use existing `apiClient` or add token helper

---

## 🔥 ADMIN COMPONENT FILES

### 10. `app/components/admin/EditUserModal.tsx` - Priority 2
### 11. `app/components/admin/CreateUserModal.tsx` - Priority 2
**Issues:** 1 undefined token instance each  
**Fix Strategy:**
```typescript
// Import admin auth helper
import { useAdminAuth } from '@/contexts/AdminAuthContext';
const { token } = useAdminAuth();
```

---

## 🛠️ IMPLEMENTATION PHASES

### **Phase 1: Critical System Restoration (Day 1)**
1. **Fix Service Files**
   - `candidateApi.ts` - Replace with `apiClient` calls
   - Test candidate profile creation/updates

2. **Fix Admin Context**  
   - `AdminAuthContext.tsx` - Add proper token state management
   - Verify admin authentication flow

### **Phase 2: Admin Panel Recovery (Day 2)**
3. **Admin Pages Mass Fix**
   - Create `lib/adminAuth.ts` helper
   - Update all admin pages to use helper
   - Test admin functionality

### **Phase 3: Company Features (Day 3)**  
4. **Company Management**
   - Fix company edit/view pages
   - Test company operations

5. **Admin Components**
   - Fix admin modals
   - Test user management

### **Phase 4: Testing & Validation (Day 4)**
6. **Integration Testing**
   - Test all authentication flows
   - Verify cookie-based auth works
   - Test admin panel functionality

---

## 🔧 IMPLEMENTATION HELPERS

### Create `lib/authHelpers.ts`:
```typescript
// Unified auth token management
export const getAuthToken = (): string | null => {
  if (typeof window === 'undefined') return null;
  
  // Try different token storage locations
  return localStorage.getItem('auth_token') || 
         localStorage.getItem('token') ||
         localStorage.getItem('admin_token');
};

export const getAdminToken = (): string | null => {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem('admin_token') || getAuthToken();
};

export const clearAllTokens = (): void => {
  if (typeof window === 'undefined') return;
  
  localStorage.removeItem('auth_token');
  localStorage.removeItem('token');
  localStorage.removeItem('admin_token');
};
```

### Create `lib/apiClientWithToken.ts`:
```typescript
// Fallback API client with token support
import { authenticatedFetch } from '@/lib/api';

export const apiWithToken = {
  async get(endpoint: string) {
    const token = getAuthToken();
    return authenticatedFetch(endpoint, {
      method: 'GET',
      headers: token ? { 'Authorization': `Bearer ${token}` } : {}
    });
  },
  
  async post(endpoint: string, data: any) {
    const token = getAuthToken();
    return authenticatedFetch(endpoint, {
      method: 'POST',
      headers: token ? { 'Authorization': `Bearer ${token}` } : {},
      body: JSON.stringify(data)
    });
  }
};
```

---

## 🧪 TESTING CHECKLIST

### **Cookie-Based Auth Tests:**
- [ ] Login via `/auth/login` sets httpOnly cookie
- [ ] `apiClient` calls include cookies automatically  
- [ ] Protected routes work without manual token handling

### **Token-Based Auth Tests (if implemented):**
- [ ] Mobile clients can use localStorage tokens
- [ ] Admin panel works with admin tokens
- [ ] Token expiry handled gracefully

### **Integration Tests:**
- [ ] Candidate profile creation works
- [ ] Admin panel fully functional
- [ ] Company management operations work
- [ ] No `ReferenceError: token is not defined` errors

---

## 🚨 MIGRATION RISK MITIGATION

1. **Backup Current Implementation**
   ```bash
   git branch backup-before-auth-fix
   git add -A && git commit -m "Backup before undefined token fixes"
   ```

2. **Gradual Rollout**
   - Fix 5 files at a time
   - Test after each batch
   - Monitor for new errors

3. **Rollback Plan**
   - Keep original files in backup branch
   - Document all changes made
   - Have quick revert strategy ready

---

## 📊 SUCCESS METRICS

- **Authentication Error Rate:** 81% → 0%
- **Functional Features:** 19% → 100%
- **Admin Panel Availability:** 0% → 100%
- **User Registration/Profile Updates:** Broken → Working

**Estimated Timeline:** 3-4 days for complete resolution  
**Resource Requirements:** 1 senior developer, access to backend logs  
**Testing Requirements:** Full authentication flow testing

---

## 🔗 RELATED FILES TO MONITOR

**Working Reference Files:**
- ✅ `lib/api.ts` - Cookie-based auth implementation
- ✅ `hooks/wallet/useWallet.ts` - Proper `getAuthToken()` usage  
- ✅ `services/companies/companyService.ts` - localStorage token pattern

**Dependencies:**
- Backend: `auth:sanctum` middleware (working)
- Frontend: `@/app/lib/authErrorHandler` (working)
- Cookies: `credentials: 'include'` pattern (working)

---

*This plan addresses the critical authentication failure affecting 40 files and provides a systematic approach to restore system functionality while maintaining the existing cookie-based architecture.*