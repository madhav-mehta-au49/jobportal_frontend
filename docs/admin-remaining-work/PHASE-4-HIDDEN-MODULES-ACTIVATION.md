# Phase 4 — Hidden Modules Activation (Events, Resources, Reports)

> **Priority**: 🟡 Medium  
> **Estimated Effort**: 3–5 hours  
> **Dependencies**: Phase 2 (routes must be secured first)  
> **Risk**: Low (code already exists, just needs activation + validation)

---

## Objective

Three fully-coded admin modules are hidden from the sidebar navigation. Validate they work correctly, fix any issues, and activate them.

---

## Module Status

| Module | Page | Backend Routes | Service | Hook | Ready? |
|--------|------|---------------|---------|------|--------|
| Events | `app/admin/events/page.tsx` (417 lines) | `EventController` imported but **no admin routes registered** | `eventService.ts` ✅ | `useEvents.ts` ✅ | ⚠️ Need backend routes |
| Resources | `app/admin/resources/page.tsx` (428 lines) | `CareerResourceController` imported but **no admin routes registered** | `resourceService.ts` ✅ | `useCareerResources.ts` ✅ | ⚠️ Need backend routes |
| Reports | `app/admin/reports/page.tsx` (403 lines) | `review-reports` routes exist (line 770–771, under `auth:sanctum` + `admin`) | `adminReportService` in `services/admin.ts` ✅ | N/A | ✅ Ready (after Phase 1 alert→toast fix) |

---

## Tasks

### 4.1 Activate Reports Module

**Status**: Fully functional — just hidden from sidebar.

**Pre-requisite**: Phase 1 Task 1.3 (replace `alert()` with `toast`) must be completed first.

**Steps**:
1. **Uncomment sidebar entry** in `app/admin/layout.tsx` (around line 156):
   ```tsx
   // { 
   //   href: '/admin/reports', 
   //   label: 'Review Reports', 
   //   icon: <FaFlag className="w-5 h-5" />,
   //   color: 'bg-red-500'
   // },
   ```
2. Add the `FaFlag` import to the imports at the top of `layout.tsx`.
3. Test the Reports page:
   - Load `/admin/reports` → should show report listing.
   - Filter by status (pending/resolved).
   - Resolve a report with different actions (dismiss/remove_review/warn_user).

**Backend routes** (already exist and are protected):
```
GET  /review-reports       → CompanyReviewController@getReports
POST /review-reports/{id}/resolve → CompanyReviewController@resolveReport
```

**Validation**:
- [ ] Reports page loads and displays data.
- [ ] Filter by status works.
- [ ] Resolve action works with toast feedback.

---

### 4.2 Set Up Events Module Backend Routes

**Status**: Frontend page + service + hook exist. Backend controller (`EventController`) exists but **admin CRUD routes are NOT registered** in `api.php`.

**Steps**:

1. **Check EventController methods**:
   ```bash
   grep "public function" jobportalbackend/app/Http/Controllers/Api/EventController.php
   ```

2. **Register admin event routes** in `api.php` inside the `auth:admin` group:
   ```php
   // Events CRUD
   Route::apiResource('events', \App\Http\Controllers\Api\EventController::class);
   Route::post('events/{id}/toggle-featured', [\App\Http\Controllers\Api\EventController::class, 'toggleFeatured']);
   ```

3. **Verify** the eventService API base URL matches the registered routes.

4. **Uncomment sidebar entry** in `app/admin/layout.tsx`:
   ```tsx
   // { 
   //   href: '/admin/events', 
   //   label: 'Manage Events', 
   //   icon: <FaCalendarAlt className="w-5 h-5" />,
   //   color: 'bg-lime-500'
   // },
   ```

5. Add `FaCalendarAlt` import.

6. **Test the Events page**:
   - Load `/admin/events` → should show events listing.
   - Create a new event via modal.
   - Edit an existing event.
   - Delete an event.

**Validation**:
- [ ] Events page loads with data from backend.
- [ ] CRUD operations work through the modal.
- [ ] Featured toggle works.

---

### 4.3 Set Up Resources Module Backend Routes

**Status**: Frontend page + service + hook exist. Backend controller (`CareerResourceController`) exists but **admin CRUD routes are NOT registered** in `api.php`. Only a stub `/resources/featured` exists (returns hardcoded data at line 182).

**Steps**:

1. **Check CareerResourceController methods**:
   ```bash
   grep "public function" jobportalbackend/app/Http/Controllers/Api/CareerResourceController.php
   ```

2. **Register admin resource routes** in `api.php` inside the `auth:admin` group:
   ```php
   // Career Resources CRUD
   Route::apiResource('career-resources', \App\Http\Controllers\Api\CareerResourceController::class);
   Route::post('career-resources/{id}/toggle-featured', [\App\Http\Controllers\Api\CareerResourceController::class, 'toggleFeatured']);
   ```

3. **Verify** the resourceService API base URL matches the registered routes.

4. **Uncomment sidebar entry** in `app/admin/layout.tsx`:
   ```tsx
   // { 
   //   href: '/admin/resources', 
   //   label: 'Career Resources', 
   //   icon: <FaBookOpen className="w-5 h-5" />,
   //   color: 'bg-violet-500'
   // },
   ```

5. Add `FaBookOpen` import.

6. **Remove the hardcoded stub** at line 182–219 of `api.php` (fake `/resources/featured` route).

7. **Test the Resources page**:
   - Load `/admin/resources` → should show resources listing.
   - Create a new resource via modal.
   - Edit/delete resources.

**Validation**:
- [ ] Resources page loads with real backend data.
- [ ] CRUD operations work through the modal.
- [ ] Featured toggle works.
- [ ] Hardcoded stub removed.

---

## Files Modified

| File | Changes |
|------|---------|
| `nextdashboard/app/admin/layout.tsx` | Uncomment 3 sidebar items, add icon imports |
| `jobportalbackend/routes/api.php` | Add event + resource routes in `auth:admin` group, remove fake stub |
| `nextdashboard/app/admin/reports/page.tsx` | Already fixed in Phase 1 (alert→toast) |

---

## Verification Checklist

- [ ] Reports page is visible in sidebar and fully functional
- [ ] Events page is visible in sidebar with working CRUD
- [ ] Resources page is visible in sidebar with working CRUD
- [ ] All new routes are behind `auth:admin` middleware
- [ ] Hardcoded `/resources/featured` stub removed
- [ ] `npm run build` passes
- [ ] Backend route list is clean (`php artisan route:list --path=admin`)
