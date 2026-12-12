# Phase 1 — Critical Bug Fixes & Broken Links

> **Priority**: 🔴 High  
> **Estimated Effort**: 2–4 hours  
> **Dependencies**: None  
> **Risk**: Low (localized fixes)

---

## Objective

Fix all broken navigation links and functional bugs in the admin panel that currently cause 404 errors or incorrect behavior.

---

## Tasks

### 1.1 Fix Users View → Edit Broken Link

**Problem**: Users view page (`app/admin/users/view/[id]/page.tsx`) links to `/admin/users/${user.id}/edit` but the actual edit page is at `/admin/users/edit/${id}`.

**File**: `app/admin/users/view/[id]/page.tsx`  
**Lines**: 116, 270

**Current code**:
```tsx
onClick={() => router.push(`/admin/users/${user.id}/edit`)}
```

**Fix**:
```tsx
onClick={() => router.push(`/admin/users/edit/${user.id}`)}
```

**Validation**:
- Navigate to `/admin/users/view/{id}` → click "Edit User" → should open edit page (not 404).

---

### 1.2 Fix Skills View → Edit Link (No Edit Page Exists)

**Problem**: Skills view page (`app/admin/skills/view/[id]/page.tsx`) links to `/admin/skills/edit/${skill.id}` but **no edit page exists at that path**. Skills are edited via inline modal on the list page.

**File**: `app/admin/skills/view/[id]/page.tsx`  
**Line**: 133

**Options** (choose one):
- **Option A**: Change the link to navigate to the list page (where the modal is): `/admin/skills` and open the edit modal with the skill's data pre-loaded.
- **Option B** (recommended): Create a dedicated edit page at `app/admin/skills/edit/[id]/page.tsx` to match the link pattern.
- **Option C**: Remove the "Edit Skill" button from the view page and only allow editing from the list page modal.

**Validation**:
- Navigate to `/admin/skills/view/{id}` → click "Edit Skill" → should work without 404.

---

### 1.3 Fix Reports Page — Replace `alert()` with `react-hot-toast`

**Problem**: Reports page (`app/admin/reports/page.tsx`) uses `alert()` for error/success messages while all other admin pages use `react-hot-toast`.

**File**: `app/admin/reports/page.tsx`  
**Lines**: 55, 63, 76, 87

**Current code**:
```tsx
alert('Failed to fetch reports. Please check your authentication.');
alert('Please provide resolution notes');
alert('Report resolved successfully');
alert('Failed to resolve report. Please try again.');
```

**Fix**: Replace with:
```tsx
import { toast } from 'react-hot-toast';
// ...
toast.error('Failed to fetch reports. Please check your authentication.');
toast.error('Please provide resolution notes');
toast.success('Report resolved successfully');
toast.error('Failed to resolve report. Please try again.');
```

**Validation**:
- Trigger each toast scenario → should show styled notification, not browser alert.

---

### 1.4 Fix Success Stories — External Placeholder Image

**Problem**: Success Stories page uses external `https://via.placeholder.com/40` as fallback image.

**File**: `app/admin/success-stories/page.tsx`

**Fix**: Replace with a local placeholder or a CSS-based avatar fallback (initials circle), consistent with how other modules handle missing images (e.g., the admin sidebar uses initials).

**Validation**:
- Success stories without images → should show local fallback, not load external resource.

---

## Verification Checklist

- [ ] Users view → Edit User button navigates to correct edit page
- [ ] Skills view → Edit Skill button works (no 404)
- [ ] Reports page shows toast notifications instead of browser alerts
- [ ] Success stories fallback images don't depend on external service
- [ ] `npm run lint` passes
- [ ] `npm run build` passes
