# Phase 3 — Design System Consistency & Component Consolidation

> **Priority**: 🟡 Medium  
> **Estimated Effort**: 6–10 hours  
> **Dependencies**: Phase 1 (bug fixes)  
> **Risk**: Low (visual changes, no logic changes)

---

## Objective

Standardize the admin panel's UI library usage, error handling, and data-fetching patterns so all pages follow the same conventions.

---

## Current Inconsistencies

| Area | Standard (majority) | Exceptions |
|------|---------------------|------------|
| **Icon Library** | `react-icons/fa` + `react-icons/md` | Companies edit → `lucide-react`; Payment Requests → `lucide-react`; Jobs create → `react-icons/fi` |
| **UI Components** | Raw Tailwind CSS | Payment Requests → ShadCN UI (`Card`, `Button`, `Badge`, `Input`, `Label`, `Textarea`) |
| **Toast/Notifications** | `react-hot-toast` | Reports → `alert()` (fixed in Phase 1) |
| **API Client** | Direct `fetch()` with manual token | Skills → `adminSkillService` (axios); Reports → `adminReportService` (axios); Events/Resources → custom hooks; Companies create → `axios` direct |
| **Date Formatting** | `@/utils/dateUtils` (some pages) | Many pages do inline date formatting |

---

## Tasks

### 3.1 Standardize Icon Library Usage

**Decision needed**: Choose ONE icon library for all admin pages.

**Recommended approach**: Keep `react-icons` (already used by 90% of pages) and replace `lucide-react` usage in:
- `app/admin/companies/[slug]/edit/page.tsx`
- `app/admin/payment-requests/page.tsx`

**Steps for each file**:
1. Identify all `lucide-react` icon imports.
2. Find equivalent `react-icons/fa` or `react-icons/md` icons.
3. Replace imports and usages.
4. Remove `lucide-react` from the file.

**Note**: If the decision is to keep ShadCN for Payment Requests (see 3.2), `lucide-react` is fine there since ShadCN uses it natively. In that case, only fix Companies edit.

---

### 3.2 Decide on UI Component Strategy

**Current state**: Payment Requests is the ONLY admin page using ShadCN UI components:
- `@/components/ui/card`, `button`, `badge`, `input`, `label`, `textarea`

All other pages use raw Tailwind CSS classes.

**Options**:
- **Option A (recommended)**: Standardize on raw Tailwind (current majority) — refactor Payment Requests to match.
- **Option B**: Migrate all admin pages to ShadCN UI — significant effort but better long-term.
- **Option C**: Leave as-is — accept inconsistency.

ShadCN components available: `avatar`, `badge`, `button`, `card`, `dialog`, `input`, `label`, `switch`, `table`, `tabs`, `textarea`, `use-toast`.

If choosing Option B, create reusable admin-specific wrapper components:
- `AdminTable` — consistent table with search, filter, pagination
- `AdminModal` — consistent modal for create/edit
- `AdminFormField` — consistent form input with label
- `AdminStatusBadge` — consistent status indicator

---

### 3.3 Create Centralized Admin API Service

**Problem**: Most admin pages (~30) use direct `fetch()` with manual token management:

```tsx
const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';
const token = localStorage.getItem('admin_token');
const response = await fetch(`${API_BASE_URL}/admin/..., {
  headers: { 'Authorization': `Bearer ${token}` }
});
```

Meanwhile, `services/admin.ts` already has a well-designed `createAdminAPI()` function with axios interceptors for token injection, error handling, and 401 detection.

**Steps**:
1. Extend `services/admin.ts` to export a generic `adminApi` instance for all admin pages.
2. Page by page, replace direct `fetch()` calls with the centralized `adminApi`.
3. This ensures consistent error handling, 401 redirect, and token management.

**Priority order** (most impactful first):
1. Dashboard
2. Users (all 4 pages)
3. Jobs (all 5 pages)
4. Companies (all 4 pages)
5. Candidates (all 4 pages)
6. Remaining pages

**Note**: This is a large refactor — do it incrementally, one module per session.

---

### 3.4 Standardize Date Formatting

**Problem**: Some pages import `@/utils/dateUtils`, others do inline date formatting.

**Steps**:
1. Audit which pages use `dateUtils` vs inline formatting.
2. Ensure all admin pages use `dateUtils` for consistent date display.

---

## Verification Checklist

- [ ] All admin pages use the same icon library (or intentional/documented exceptions)
- [ ] UI component usage is consistent (same pattern for tables, modals, forms)
- [ ] All pages use centralized API service (or migration is tracked/planned)
- [ ] Date formatting is consistent across all pages
- [ ] No visual regressions after changes
- [ ] `npm run lint` passes
- [ ] `npm run build` passes
