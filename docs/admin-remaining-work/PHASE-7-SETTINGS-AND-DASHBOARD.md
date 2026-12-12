# Phase 7 — Settings Expansion & Dashboard Enhancement

> **Priority**: 🟢 Low  
> **Estimated Effort**: 8–15 hours  
> **Dependencies**: Phase 5 (analytics data), Phase 3 (design system)  
> **Risk**: Low (additive features)

---

## Objective

Expand the admin settings module beyond Site Statistics and enhance the dashboard with richer data and interactivity.

---

## Tasks

### 7.1 Expand Settings Module

**Current state**: Only one settings page exists: `app/admin/settings/site-statistics/page.tsx` — toggles between real/mock homepage stats.

**Missing settings pages**:

| Setting | Route | Purpose |
|---------|-------|---------|
| General Settings | `/admin/settings/general` | Site name, logo, contact email, meta defaults |
| SEO Settings | `/admin/settings/seo` | Default meta title/description, robots.txt config, sitemap settings |
| Email Settings | `/admin/settings/email` | Email templates, notification preferences, SES bounce monitoring |
| Payment Settings | `/admin/settings/payment` | Cashfree/payment gateway config, currency, tax settings |
| Feature Flags | `/admin/settings/features` | Toggle platform features (chat, connections, job alerts, etc.) |

**Backend work needed**:
- `SiteSettingController` already has `index`, `update(key)`, `getHomepageStats`, `updateHomepageStats`.
- Extend `SiteSettingController` (or create new controllers) for each settings domain.
- The `site_settings` table can store key-value pairs for all settings.

**Frontend work needed**:
1. Create a settings layout with sub-navigation at `app/admin/settings/layout.tsx`.
2. Create individual pages for each setting group.
3. Add settings navigation as a collapsible submenu in the admin sidebar.

**Sidebar update** (replace single Settings entry with expandable group):
```tsx
{
  href: '/admin/settings',
  label: 'Settings',
  icon: <FaCogs />,
  color: 'bg-slate-500',
  children: [
    { href: '/admin/settings/general', label: 'General' },
    { href: '/admin/settings/site-statistics', label: 'Site Statistics' },
    { href: '/admin/settings/seo', label: 'SEO' },
    { href: '/admin/settings/email', label: 'Email' },
    { href: '/admin/settings/payment', label: 'Payment' },
    { href: '/admin/settings/features', label: 'Feature Flags' },
  ]
}
```

**Note**: This requires updating the sidebar rendering logic in `layout.tsx` to support nested menu items.

---

### 7.2 Enhance Dashboard with Charts & Widgets

**Current state**: Dashboard (`app/admin/dashboard/page.tsx`, 298 lines) shows:
- 5 stat cards (Total Users, Job Seekers, Employers, Total Jobs, Weekly Growth)
- Recent Users list
- Quick Actions panel

**Missing dashboard widgets**:

| Widget | Data Source | Type |
|--------|-----------|------|
| User Registration Trend | `/admin/users/statistics` (extend) | Line chart (7/30/90 days) |
| Job Posting Trend | `/admin/jobs/statistics` (extend) | Line chart |
| Active Job Categories | `/admin/job-categories` | Pie/donut chart |
| Application Flow Funnel | `/admin/job-applications/analytics` (new) | Funnel chart |
| Recent Activity Feed | Aggregate from all modules | Activity timeline |
| Revenue Overview | `wallet_transactions` aggregate | Bar chart |
| Top Companies | Companies by active jobs count | Ranked list |
| Platform Health | Error rates, API latency, queue status | Status indicators |

**Charting library**: Check if `recharts` or `chart.js` is already in `package.json`. If not:
```bash
npm install recharts
```
(Recharts is the most common choice for Next.js + React projects.)

**Backend work needed**:
1. Extend `AdminUserController@statistics` to include time-series data.
2. Add aggregate endpoints for dashboard widgets.
3. Consider caching dashboard stats (expensive queries).

**Frontend work needed**:
1. Install charting library.
2. Create reusable chart wrapper components in `app/components/admin/`:
   - `AdminLineChart.tsx`
   - `AdminPieChart.tsx`
   - `AdminBarChart.tsx`
   - `AdminStatCard.tsx` (extracted from current dashboard)
3. Restructure dashboard into a responsive grid layout.
4. Add date range selector for trend charts.

---

### 7.3 Admin Profile & Password Change

**Current state**: No page for the admin to change their own password or profile info.

**Backend**: `AdminAuthController@me` returns current admin info. Need:
- `PUT /admin/profile` — update name, email
- `PUT /admin/change-password` — change password (require current password)

**Frontend**:
1. Create `app/admin/settings/profile/page.tsx` — admin profile form.
2. Or add a profile dropdown in the header (click admin name → profile/password/logout).

---

### 7.4 Admin Activity Audit Log

**Current state**: No audit trail of admin actions.

**Backend work**:
1. Create `admin_activity_logs` migration/model.
2. Log admin actions (create/update/delete) via a global observer or middleware.
3. Create `GET /admin/activity-logs` endpoint with filters.

**Frontend work**:
1. Create `app/admin/activity-logs/page.tsx`:
   - Log entries with admin name, action, target resource, timestamp, IP
   - Filter by admin, action type, date range

---

## Verification Checklist

- [ ] Settings sub-pages created and accessible via sidebar
- [ ] Sidebar supports nested/expandable menu items
- [ ] Dashboard shows charts with real data
- [ ] Charting library installed and working
- [ ] Admin can change their profile/password
- [ ] Activity log captures and displays admin actions
- [ ] `npm run lint` + `npm run build` pass
- [ ] `php artisan test` passes
