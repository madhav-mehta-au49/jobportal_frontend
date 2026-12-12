# Phase 0 — Current State Assessment & Audit

> **Date**: 2026-03-23  
> **Scope**: Full audit of the JobLumin Admin Panel (`/app/admin/`)  
> **Priority**: Reference — no code changes  

---

## 1. Admin Panel Module Inventory

| # | Module | Route | Pages | Status | Sidebar |
|---|--------|-------|-------|--------|---------|
| 1 | Dashboard | `/admin/dashboard` | 1 (list) | ✅ Fully Implemented | ✅ Visible |
| 2 | Bulk Resume Upload | `/admin/bulk-uploader` | 1 | ✅ Fully Implemented | ✅ Visible |
| 3 | Candidates | `/admin/candidates` | 4 (list/create/view/edit) | ✅ Fully Implemented | ✅ Visible |
| 4 | Companies | `/admin/companies` | 4 (list/create/view/edit) | ✅ Fully Implemented | ✅ Visible |
| 5 | Jobs | `/admin/jobs` | 5 (list/create/view/edit/bulk-upload) | ✅ Fully Implemented | ✅ Visible |
| 6 | Job Categories | `/admin/job-categories` | 4 (list/create/view/edit) | ✅ Fully Implemented | ✅ Visible |
| 7 | Users | `/admin/users` | 4 (list/role-filter/view/edit) | ✅ Fully Implemented | ✅ Visible |
| 8 | Payment Requests | `/admin/payment-requests` | 1 (list + modal) | ✅ Fully Implemented | ✅ Visible |
| 9 | Skills | `/admin/skills` | 2 (list+modal / view) | ⚠️ Broken edit link | ✅ Visible |
| 10 | Contacts | `/admin/contacts` | 1 (list) | ✅ Fully Implemented | ✅ Visible |
| 11 | Success Stories | `/admin/success-stories` | 1 (list + modal) | ✅ Fully Implemented | ✅ Visible |
| 12 | Blogs | `/admin/blogs` | 3 (list/add/edit) | ✅ Fully Implemented | ✅ Visible |
| 13 | Comments | `/admin/comments` | 1 (list) | ✅ Fully Implemented | ✅ Visible |
| 14 | Site Statistics | `/admin/settings/site-statistics` | 1 | ✅ Fully Implemented | ✅ Visible |
| 15 | Events | `/admin/events` | 1 (list + modal) | ✅ Code exists | ❌ Hidden (commented out) |
| 16 | Resources | `/admin/resources` | 1 (list + modal) | ✅ Code exists | ❌ Hidden (commented out) |
| 17 | Reports | `/admin/reports` | 1 (list + modal) | ✅ Code exists | ❌ Hidden (commented out) |
| 18 | Login | `/admin/login` | 1 (redirect) | ✅ Redirect to admin-auth | N/A |

**Total**: 37 files (35 page.tsx + 1 layout.tsx + 1 middleware.ts)

---

## 2. Shared Admin Components

| Component | Path | Used By |
|-----------|------|---------|
| `CreateUserModal` | `app/components/admin/CreateUserModal.tsx` | Users list, Users/[role] |
| `EditUserModal` | `app/components/admin/EditUserModal.tsx` | Users list, Users/[role] |
| `DeleteConfirmModal` | `app/components/admin/DeleteConfirmModal.tsx` | Users list, Users/[role] |
| `AdminLayout` (DUPLICATE) | `components/admin/AdminLayout.tsx` | **Unused** — real layout is `app/admin/layout.tsx` |

---

## 3. Admin Context & Services

| Resource | Path | Purpose |
|----------|------|---------|
| `AdminAuthContext` | `contexts/AdminAuthContext.tsx` | Admin authentication state |
| `adminSkillService` | `services/admin.ts` | Skills CRUD via axios |
| `adminReportService` | `services/admin.ts` | Review reports CRUD via axios |
| `candidateApi` | `app/services/candidate/candidateApi.ts` | Candidate create/edit |
| `eventService` | `app/services/events/eventService.ts` | Event CRUD via axios |
| `resourceService` | `app/services/resources/resourceService.ts` | Career resources CRUD |

---

## 4. API Pattern Usage

| Pattern | Page Count | Modules |
|---------|-----------|---------|
| Direct `fetch()` with `NEXT_PUBLIC_API_URL` | ~30 | Dashboard, Candidates (list), Comments, Companies (list/view), Contacts, Jobs, Job Categories, Skills (list/view), Success Stories, Users, Settings, Blogs |
| Next.js API route proxy (`/api/admin/*`) | 3 | Blogs (add/edit via `/api/admin/blogs`) |
| Axios service modules | 4 | Skills (via `adminSkillService`), Reports, Payment Requests (via `@/app/services/api`) |
| Custom hooks | 2 | Events (`useEvents`), Resources (`useCareerResources`) |
| `axios` direct | 1 | Companies create |

---

## 5. Backend Route Protection Status

| Route Group | Auth Guard | Status |
|-------------|-----------|--------|
| `admin/login` | None (public) | ✅ Correct |
| `admin/users`, `admin/companies`, `admin/payment-requests`, `admin/bulk-*`, `admin/site-settings` | `auth:admin` | ✅ Protected |
| `admin/blogs`, `admin/categories`, `admin/tags`, `admin/job-categories`, `admin/jobs`, `admin/contacts`, `admin/success-stories`, `admin/skills`, `admin/upload` | **None** (TEMPORARY routes unguarded) | 🔴 CRITICAL — Marked "TEMPORARY: Admin routes without auth for Phase 1 testing" at line 824 of `api.php` |
| `admin/comments` | **None** | 🔴 Unguarded comment management |
| `review-reports` | `auth:sanctum` + `admin` middleware | ✅ Protected |

---

## 6. Database Tables Without Admin CRUD

These database tables/models exist but have **no admin panel page**:

| Table | Model | Has Backend Routes? | Admin Panel? |
|-------|-------|-------------------|-------------|
| `job_applications` | `JobApplication` | ✅ Employer routes exist | ❌ No admin page |
| `wallets` | `Wallet` | ✅ User-facing routes | ❌ No admin page |
| `wallet_transactions` | `WalletTransaction` | ✅ User-facing routes | ❌ No admin page |
| `point_plans` | `PointPlan` | ✅ GET `/wallet/point-plans` | ❌ No admin CRUD |
| `invoices` / `invoice_items` | `Invoice` / `InvoiceItem` | ✅ User-facing | ❌ No admin page |
| `company_reviews` | `CompanyReview` | ✅ Public + employer | ❌ No admin moderation page |
| `job_alerts` | `JobAlert` | ✅ Candidate routes | ❌ No admin view |
| `chat_messages` | `ChatMessage` | ✅ Chat routes | ❌ No admin monitoring |
| `connection_requests` | `ConnectionRequest` | ✅ User routes | ❌ No admin view |
| `featured_packages` | `FeaturedPackage` | ❌ No routes | ❌ No admin CRUD |
| `payment_orders` | `PaymentOrder` | ✅ Wallet routes | ❌ No admin view |
| `candidate_profile_views` | `CandidateProfileView` | ✅ Tracking | ❌ No admin analytics |
| `employer_candidate_unlocks` | `EmployerCandidateUnlock` | ✅ Tracking | ❌ No admin analytics |
| `email_otps` | `EmailOtp` | ✅ Auth flows | ❌ No admin view |

---

## 7. Issues Found (Summary)

### 🔴 Critical
1. **Unprotected backend routes** — 10+ admin API endpoints running without `auth:admin` guard (line 824 of `api.php`, marked TEMPORARY)
2. **Auth inconsistency** — `users/[role]/page.tsx` uses `NEXT_PUBLIC_ADMIN_TOKEN` env var instead of `useAdminAuth` context

### 🟡 Medium
3. **Broken link** — Skills view page links to `/admin/skills/edit/{id}` which doesn't exist
4. **Broken link** — Users view page links to `/admin/users/{id}/edit` but actual path is `/admin/users/edit/{id}`
5. **Hidden modules** — Events, Resources, Reports are fully coded but commented out from sidebar
6. **Redundant middleware** — `app/admin/middleware.ts` checks cookies while `layout.tsx` checks `useAdminAuth` context

### 🟢 Low
7. **Design system inconsistency** — Payment Requests uses ShadCN UI; Companies edit uses `lucide-react`; rest uses `react-icons/fa` + raw Tailwind
8. **Error handling inconsistency** — Reports page uses `alert()` while all others use `react-hot-toast`
9. **External placeholder** — Success Stories uses `https://via.placeholder.com/40`
10. **Stale files** — `skills/page_current.tsx` (749 lines, unused), `components/admin/AdminLayout.tsx` (169 lines, unused duplicate)
11. **Duplicate admin route blocks** — `api.php` has 3 separate admin route groups (lines 111, 754, 824) with overlapping definitions

---

## 8. Icon Library Usage

| Library | Used In |
|---------|---------|
| `react-icons/fa` | Layout, Dashboard, Candidates, Comments, Companies (list/create/view), Contacts, Jobs, Job Categories, Skills, Success Stories, Users |
| `react-icons/md` | Layout sidebar icons |
| `react-icons/hi` | Layout (sidebar toggle) |
| `react-icons/fi` | Jobs create |
| `lucide-react` | Companies edit, Payment Requests |

---

## 9. File Counts

```
Admin pages (page.tsx):        35
Admin layout:                   1
Admin middleware:               1
Admin components:               3 (+ 1 unused duplicate)
Admin services:                 1 (services/admin.ts)
Admin-specific hooks:           0
Admin API route proxies:       15 files in app/api/admin/
Admin auth page:                1 (in app/admin-auth/)
```
