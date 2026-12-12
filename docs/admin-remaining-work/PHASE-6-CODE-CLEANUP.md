# Phase 6 — Code Cleanup & Dead Code Removal

> **Priority**: 🟢 Low  
> **Estimated Effort**: 2–3 hours  
> **Dependencies**: Phase 1–4 (all fixes/activations done first)  
> **Risk**: Low (removing unused files/code)

---

## Objective

Remove stale files, dead code, duplicate components, and unused route definitions from the codebase.

---

## Tasks

### 6.1 Remove Stale Skills Page File

**File to delete**: `app/admin/skills/page_current.tsx` (749 lines)

**Reason**: This appears to be an old/backup version of the skills page. The active page is `app/admin/skills/page.tsx` (618 lines). The `page_current.tsx` file is never imported or routed to.

**Steps**:
1. Verify `page_current.tsx` is not imported anywhere:
   ```bash
   grep -r "page_current" nextdashboard/ --include="*.tsx" --include="*.ts"
   ```
2. Delete the file.

---

### 6.2 Remove Duplicate AdminLayout Component

**File to delete**: `components/admin/AdminLayout.tsx` (169 lines)

**Reason**: This is a separate admin layout component using `lucide-react` icons. The actual admin layout is `app/admin/layout.tsx` (311 lines) which is used by Next.js routing. The duplicate is never imported.

**Steps**:
1. Verify `components/admin/AdminLayout.tsx` is not imported anywhere:
   ```bash
   grep -r "components/admin/AdminLayout" nextdashboard/ --include="*.tsx" --include="*.ts"
   ```
2. Delete the file.
3. If the `components/admin/` directory becomes empty, remove it too.

---

### 6.3 Remove Duplicate/Stale Backend Route Definitions

**File**: `jobportalbackend/routes/api.php`

After Phase 2 consolidates admin routes, these blocks should be removed:

| Lines | Content | Action |
|-------|---------|--------|
| 813 | `Route::get('/admin/blogs', [BlogController::class, 'admin'])` | Delete — duplicate public blog list |
| 816–821 | `admin/blogs/test` route group | Delete — test routes |
| 754–760 | Duplicate `auth:sanctum` + `admin` block with `/logout`, `/me`, `/refresh` | Delete — already in main `auth:admin` block |
| 824–884 | `TEMPORARY: Admin routes without auth` | Already moved to `auth:admin` in Phase 2 — delete this block |

---

### 6.4 Remove Stale Backend Controller Files

**Files to review**:
- `app/Http/Controllers/Admin/AdminAuthController_new.php` — backup/variant
- `app/Http/Controllers/Admin/AdminAuthController_old.php` — backup/variant
- `app/Http/Controllers/Admin/AdminSkillController.php` — **empty file** (skills use `SkillController`)

**Steps**:
1. Verify `AdminAuthController_new.php` and `AdminAuthController_old.php` are not referenced:
   ```bash
   grep -r "AdminAuthController_new\|AdminAuthController_old" jobportalbackend/ --include="*.php"
   ```
2. Check if `AdminSkillController.php` has any content or is referenced.
3. Delete confirmed unused files.

---

### 6.5 Remove Stale Job Listing Controller Backups

**Files to review**:
- `app/Http/Controllers/JobListingController.php.bak`
- `app/Http/Controllers/JobListingController.php.new`
- `app/Http/Controllers/JobListingController.php.original`

These are backup files from previous refactors. Verify they're not referenced and delete.

---

### 6.6 Clean Up API Route File Comments

After all route consolidation, clean up:
- Remove `// TEMPORARY` comments
- Remove `// COMMENTED OUT FOR TESTING` comments
- Add clear section headers for each admin module group
- Ensure consistent formatting

---

## Verification Checklist

- [ ] `page_current.tsx` deleted with no broken imports
- [ ] Duplicate `AdminLayout.tsx` deleted
- [ ] No stale/test/duplicate route blocks in `api.php`
- [ ] No `.bak` / `.new` / `.original` / `_old` / `_new` controller files
- [ ] `npm run build` passes
- [ ] `php artisan route:list` shows clean output
- [ ] `php artisan test` passes
