# Phase 2 — Security Hardening (Auth & Route Protection)

> **Priority**: 🔴 Critical  
> **Estimated Effort**: 4–6 hours  
> **Dependencies**: None (can run parallel with Phase 1)  
> **Risk**: Medium (backend route changes can break frontend calls)

---

## Objective

Secure all admin API endpoints behind proper `auth:admin` middleware and standardize frontend authentication to use `AdminAuthContext` consistently.

---

## Tasks

### 2.1 Move Temporary Unauthenticated Routes Behind `auth:admin` Guard

**Problem**: At line 824 of `jobportalbackend/routes/api.php`, there is a block marked `TEMPORARY: Admin routes without auth for Phase 1 testing` that exposes critical admin CRUD operations **without authentication**.

**Affected routes** (all currently UNPROTECTED):
- `admin/blogs` — Full CRUD + toggle-status + statistics
- `admin/categories` — Full CRUD (blog categories) + options + statistics
- `admin/tags` — Full CRUD (blog tags) + options + statistics
- `admin/job-categories` — Full CRUD + toggle-status + sort order
- `admin/jobs` — Full CRUD + toggle-status + toggle-featured + statistics
- `admin/contacts` — Full CRUD + status update + statistics
- `admin/success-stories` — Full CRUD + toggle + order
- `admin/skills` — Full CRUD + toggle-status + statistics
- `admin/upload` — Image upload/delete/list

**Also unprotected**:
- `admin/comments` (line 1043) — Comment listing and approval
- `admin/blogs` (line 813) — Duplicate public blog listing

**File**: `jobportalbackend/routes/api.php`

**Steps**:
1. Move ALL routes from the temporary block (lines 824–884) into the `auth:admin` middleware group (line 115).
2. Move `admin/comments` routes (lines 1043–1045) into the same `auth:admin` group.
3. Remove the duplicate `Route::get('/admin/blogs', ...)` at line 813.
4. Remove the duplicate `admin/blogs/test` route block (lines 816–821).
5. Remove the duplicate admin auth block at lines 754–760 (overlapping with line 115 block).

**Frontend impact**: The admin panel already sends `Authorization: Bearer {admin_token}` via:
- `services/admin.ts` (axios interceptor adds token from `localStorage`)
- Direct `fetch()` calls using `localStorage.getItem('admin_token')`
- So moving routes behind `auth:admin` should work **if frontend already sends the token**.

**Validation**:
- Verify each admin page still loads after securing routes.
- Verify unauthenticated requests to admin endpoints return 401.

---

### 2.2 Fix Users/[role] Auth Pattern

**Problem**: `app/admin/users/[role]/page.tsx` uses `process.env.NEXT_PUBLIC_ADMIN_TOKEN` (an env var exposed to the browser) instead of `useAdminAuth` context for authentication.

**File**: `app/admin/users/[role]/page.tsx`  
**Line**: 56, 103

**Current code**:
```tsx
'Authorization': `Bearer ${process.env.NEXT_PUBLIC_ADMIN_TOKEN}`,
```

**Fix**: Use `localStorage.getItem('admin_token')` or the `useAdminAuth` hook, consistent with other admin pages:
```tsx
const token = typeof window !== 'undefined' ? localStorage.getItem('admin_token') : null;
// ...
'Authorization': `Bearer ${token}`,
```

Or better — refactor to use an admin API service/utility function that already handles token injection.

**Validation**:
- Users role-filtered page loads correctly with dynamic token.
- Page redirects to login when no token exists.

---

### 2.3 Remove or Fix Redundant Admin Middleware

**Problem**: `app/admin/middleware.ts` checks for an `admin_session` cookie that is **never set** by the current auth flow (which uses `localStorage` admin_token). Meanwhile, `app/admin/layout.tsx` handles auth via `useAdminAuth` context.

**File**: `app/admin/middleware.ts`

**Options**:
- **Option A** (recommended): Delete `app/admin/middleware.ts` — the layout already handles auth redirects client-side.
- **Option B**: Implement proper cookie-based admin sessions in both backend and frontend, then keep the middleware.

**Validation**:
- Admin panel should still redirect unauthenticated users to login.
- No middleware conflict with layout auth checks.

---

### 2.4 Consolidate Duplicate Admin Route Blocks in Backend

**Problem**: `api.php` has THREE separate admin route groups:
1. **Lines 111–178**: Main `auth:admin` protected group (Users, Companies, Bulk, Settings)
2. **Lines 754–760**: Duplicate `auth:sanctum` + `admin` middleware group (redundant logout/me/refresh)
3. **Lines 824–884**: Temporary unauthed group (blogs, jobs, skills, etc.)

Plus additional scattered routes at lines 813, 816–821, 1043–1045.

**Fix**: Merge all admin routes into a **single** `Route::prefix('admin')` block with `auth:admin` middleware, organized by module. Remove all duplicates.

**Validation**:
- Run `php artisan route:list --path=admin` to verify all routes are correctly registered.
- Test each admin panel page against the consolidated routes.

---

## Verification Checklist

- [ ] ALL admin API routes are behind `auth:admin` middleware (no temporary unauthed routes)
- [ ] No duplicate route definitions in `api.php`
- [ ] Users/[role] page uses consistent auth (not `NEXT_PUBLIC_ADMIN_TOKEN`)
- [ ] Redundant middleware removed or properly implemented
- [ ] `php artisan route:list --path=admin` shows clean, deduplicated routes
- [ ] Every admin page still loads and functions correctly
- [ ] Unauthenticated requests to admin APIs return 401
- [ ] `npm run build` passes (frontend)
- [ ] `php artisan test` passes (backend)
