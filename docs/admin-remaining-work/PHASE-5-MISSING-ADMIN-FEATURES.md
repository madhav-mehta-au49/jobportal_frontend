# Phase 5 — Missing Admin Features (New Modules)

> **Priority**: 🟡 Medium–Low  
> **Estimated Effort**: 20–40 hours (depends on scope selection)  
> **Dependencies**: Phase 2 (security), Phase 3 (design system decisions)  
> **Risk**: Medium (new page + backend work)

---

## Objective

Build admin pages for important platform features that currently have **no admin-level visibility or management**. These are data models and backend routes that exist but lack admin interfaces.

---

## Priority Matrix

| Module | Business Impact | Backend Exists? | Effort | Priority |
|--------|----------------|----------------|--------|----------|
| Job Applications Management | 🔴 High — core platform flow | ✅ Employer routes (no admin) | Medium | P1 |
| Wallet & Transactions | 🔴 High — financial oversight | ✅ User routes | Medium | P1 |
| Point Plans Management | 🟡 Medium — pricing control | ✅ GET only (no admin CRUD) | Low | P2 |
| Company Reviews Moderation | 🟡 Medium — content quality | ✅ Public + employer routes | Medium | P2 |
| Job Alerts Monitoring | 🟢 Low — operational insight | ✅ Candidate routes | Low | P3 |
| Analytics Dashboard | 🟡 Medium — business intelligence | Partial (scattered) | High | P2 |
| Featured Packages Management | 🟡 Medium — monetization | ❌ No routes | Medium | P2 |
| Chat/Messaging Monitoring | 🟢 Low — support/compliance | ✅ User routes | Medium | P3 |
| Connection Monitoring | 🟢 Low — network health | ✅ User routes | Low | P3 |
| Invoice Management | 🟡 Medium — financial records | ✅ User routes | Low | P2 |

---

## Priority 1 — Must Have

### 5.1 Job Applications Admin Page

**Why**: Job applications are the core transaction of the platform. Admin needs to view, search, and intervene in application flows.

**Backend routes already exist** (employer-scoped):
```
GET    /job-applications             → JobApplicationController@index
GET    /job-applications/{id}        → JobApplicationController@show
GET    /job-applications/{id}/status-history → statusHistory
PUT    /job-applications/{id}        → update
DELETE /job-applications/{id}        → destroy
POST   /job-applications/bulk-status → bulkUpdateStatus
GET    /job-applications/analytics   → analytics
```

**Backend work needed**:
1. Create admin-specific routes under `auth:admin` that give cross-company access to all applications.
2. Or create an `AdminJobApplicationController` that wraps existing logic without company-scope filtering.

**Frontend work needed**:
1. Create `app/admin/job-applications/page.tsx` — list page with:
   - Search by candidate name, job title, company
   - Filter by status (pending/shortlisted/rejected/hired)
   - Filter by date range
   - Pagination
   - Quick view modal with application details
2. Create `app/admin/job-applications/[id]/page.tsx` — detail view with:
   - Application details + resume
   - Status history timeline
   - Ability to update status (admin override)

**Sidebar entry**:
```tsx
{ href: '/admin/job-applications', label: 'Job Applications', icon: <FaClipboardList />, color: 'bg-emerald-600' }
```

---

### 5.2 Wallet & Transactions Admin Page

**Why**: Financial oversight — admin needs to view all wallet balances, transaction history, and spending patterns.

**Backend routes** (user-scoped, need admin wrappers):
```
GET /wallet/balance         → WalletController
GET /wallet/transactions    → WalletController
GET /wallet/point-plans     → getPointPlans (public)
```

**Backend work needed**:
1. Create admin endpoints:
   - `GET /admin/wallets` — list all wallets with user info
   - `GET /admin/wallets/{userId}/transactions` — transaction history for a user
   - `GET /admin/wallet-stats` — aggregate stats (total points in circulation, top spenders, etc.)
   - `PUT /admin/wallets/{userId}/adjust` — admin adjustment (add/deduct points with reason)

**Frontend work needed**:
1. Create `app/admin/wallets/page.tsx` — overview page:
   - Summary cards (total users with wallets, total points, avg balance)
   - Wallet list with user name, balance, last transaction
   - Filter: balance range, user role, activity status
2. Create `app/admin/wallets/[userId]/page.tsx` — user wallet detail:
   - Transaction history table
   - Manual adjustment form

**Sidebar entry**:
```tsx
{ href: '/admin/wallets', label: 'Wallets', icon: <FaWallet />, color: 'bg-green-600' }
```

---

## Priority 2 — Should Have

### 5.3 Point Plans CRUD

**Why**: Admin needs to manage pricing tiers for the wallet system.

**Current state**: Only `GET /wallet/point-plans` exists (read-only for public display).

**Backend work needed**:
1. Create `AdminPointPlanController` with full CRUD.
2. Register under `auth:admin`:
   ```php
   Route::apiResource('point-plans', AdminPointPlanController::class);
   Route::post('point-plans/{id}/toggle-active', ...);
   ```

**Frontend work needed**:
1. Create `app/admin/point-plans/page.tsx` — list + inline modal CRUD:
   - Plan name, price, points, discount percentage
   - Active/inactive toggle
   - Sort order

---

### 5.4 Company Reviews Moderation

**Why**: Admin needs to moderate company reviews for quality, spam, and abuse.

**Backend routes** (partially exist):
```
GET    /companies/{id}/reviews      → CompanyReviewController@index
PATCH  /companies/{id}/reviews/{id}/approve → approve
```

**Backend work needed**:
1. Admin endpoint to list ALL reviews (not company-scoped):
   - `GET /admin/company-reviews` — with filters (status, rating, date)
   - `PUT /admin/company-reviews/{id}/moderate` — approve/reject/flag

**Frontend work needed**:
1. Create `app/admin/company-reviews/page.tsx`:
   - List all reviews with company name, reviewer, rating, content preview
   - Filter by moderation status, rating range
   - Quick approve/reject actions
   - View full review in modal

---

### 5.5 Invoice Management Admin Page

**Why**: Financial record-keeping — view all generated invoices.

**Backend routes** (user-scoped):
```
GET /wallet/invoices             → getInvoices
GET /wallet/invoices/{id}/download → downloadInvoice  
GET /wallet/bills/{id}/download  → downloadBill
```

**Backend work needed**:
1. `GET /admin/invoices` — list all invoices across users
2. `GET /admin/invoices/{id}` — invoice detail

**Frontend work needed**:
1. Create `app/admin/invoices/page.tsx`:
   - Invoice list with user, amount, date, status
   - Download link
   - Filter by date range, amount range

---

### 5.6 Featured Packages Management

**Why**: Manage monetization packages for featured job listings.

**Current state**: Model `FeaturedPackage` exists, table `featured_packages` exists, but NO backend routes.

**Backend work needed**:
1. Create `AdminFeaturedPackageController` with full CRUD.
2. Register routes under `auth:admin`.

**Frontend work needed**:
1. Create `app/admin/featured-packages/page.tsx`:
   - List packages with name, price, duration, features
   - CRUD via modal
   - Active/inactive toggle

---

### 5.7 Analytics Dashboard Enhancement

**Why**: The current dashboard only shows basic stats. Admin needs deeper analytics.

**Backend data available**:
- User statistics: `GET /admin/users/statistics`
- Company statistics: `GET /admin/companies/statistics`
- Job statistics: `GET /admin/jobs/statistics`
- Blog statistics: `GET /admin/blogs/statistics`
- Skills analytics: `GET /skills/analytics`
- Job application analytics: `GET /job-applications/analytics`
- Candidate profile views: `candidate_profile_views` table
- Employer resume downloads: `employer_resume_downloads` table

**Frontend work needed**:
1. Enhance `app/admin/dashboard/page.tsx` or create `/admin/analytics/page.tsx`:
   - Charts (line/bar) for user growth over time
   - Job posting trends
   - Application conversion rates
   - Top companies by job postings
   - Top skills in demand
   - Revenue/wallet transaction trends

**Library suggestion**: Use `recharts` or `chart.js` (check if already in dependencies).

---

## Priority 3 — Nice to Have

### 5.8 Job Alerts Monitoring

View all job alerts configured by candidates:
- `GET /admin/job-alerts` — list all alerts with candidate info, criteria, frequency
- Read-only view for operational insight

### 5.9 Chat/Messaging Monitoring

Admin view of messaging activity for support/compliance:
- `GET /admin/chats` — list chat rooms with participant info, message count
- View individual threads (read-only)

### 5.10 Connection Activity Monitoring

View connection request patterns:
- `GET /admin/connections` — list connection requests with status, dates
- Stats on acceptance rate, popular connectors

---

## Verification Checklist

For each new module:
- [ ] Backend controller exists with proper admin middleware
- [ ] Routes registered under `auth:admin`
- [ ] Frontend page follows admin panel conventions (icon lib, error handling, API pattern)
- [ ] Sidebar entry added to `layout.tsx`
- [ ] Pagination, search, and filter work
- [ ] `npm run lint` + `npm run build` pass
- [ ] `php artisan test` passes
