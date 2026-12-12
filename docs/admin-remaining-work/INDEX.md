# JobLumin Admin Panel — Remaining Work Plan

> **Generated**: 2026-03-23  
> **Scope**: Complete audit and phased plan for the admin panel at `nextdashboard/app/admin/`  
> **Backend**: `jobportalbackend/` (Laravel)

---

## Quick Summary

| Stat | Count |
|------|-------|
| Total admin pages (implemented) | 35 |
| Hidden but coded modules | 3 (Events, Resources, Reports) |
| Broken links | 2 (Skills edit, Users edit) |
| Unprotected backend routes | 10+ endpoints (TEMPORARY block) |
| Database tables without admin CRUD | 14 |
| Stale/dead files to clean up | 5+ |

---

## Phase Overview

| Phase | Title | Priority | Effort | Dependencies |
|-------|-------|----------|--------|-------------|
| **[Phase 0](PHASE-0-CURRENT-STATE-ASSESSMENT.md)** | Current State Assessment & Audit | 📖 Reference | — | — |
| **[Phase 1](PHASE-1-CRITICAL-BUG-FIXES.md)** | Critical Bug Fixes & Broken Links | 🔴 High | 2–4 hrs | None |
| **[Phase 2](PHASE-2-SECURITY-HARDENING.md)** | Security Hardening (Auth & Route Protection) | 🔴 Critical | 4–6 hrs | None |
| **[Phase 3](PHASE-3-DESIGN-SYSTEM-CONSISTENCY.md)** | Design System Consistency & Component Consolidation | 🟡 Medium | 6–10 hrs | Phase 1 |
| **[Phase 4](PHASE-4-HIDDEN-MODULES-ACTIVATION.md)** | Hidden Modules Activation (Events, Resources, Reports) | 🟡 Medium | 3–5 hrs | Phase 2 |
| **[Phase 5](PHASE-5-MISSING-ADMIN-FEATURES.md)** | Missing Admin Features (New Modules) | 🟡 Medium | 20–40 hrs | Phase 2, 3 |
| **[Phase 6](PHASE-6-CODE-CLEANUP.md)** | Code Cleanup & Dead Code Removal | 🟢 Low | 2–3 hrs | Phase 1–4 |
| **[Phase 7](PHASE-7-SETTINGS-AND-DASHBOARD.md)** | Settings Expansion & Dashboard Enhancement | 🟢 Low | 8–15 hrs | Phase 5, 3 |

**Total estimated effort**: 45–83 hours

---

## Execution Order (Recommended)

```
Week 1:  Phase 1 (Bug Fixes) + Phase 2 (Security) — run in parallel
Week 2:  Phase 4 (Activate Hidden Modules) + Phase 6 (Cleanup)
Week 3:  Phase 3 (Design System Decisions + Initial Standardization)
Week 4+: Phase 5 (New Features — P1 items first: Job Applications, Wallets)
Week 6+: Phase 7 (Settings, Dashboard, Audit Log)
Ongoing: Phase 5 P2/P3 items as capacity allows
```

---

## Critical Issues (Fix First)

1. **🔴 SECURITY**: 10+ admin API routes exposed without auth (Phase 2, Task 2.1)
2. **🔴 SECURITY**: `users/[role]` page uses env var for auth instead of context (Phase 2, Task 2.2)
3. **🟡 BROKEN**: Skills view → edit link goes to 404 (Phase 1, Task 1.2)
4. **🟡 BROKEN**: Users view → edit link uses wrong path pattern (Phase 1, Task 1.1)

---

## File Index

```
docs/admin-remaining-work/
├── INDEX.md                              ← this file
├── PHASE-0-CURRENT-STATE-ASSESSMENT.md   ← full audit
├── PHASE-1-CRITICAL-BUG-FIXES.md        ← broken links, alert→toast
├── PHASE-2-SECURITY-HARDENING.md         ← route auth, middleware
├── PHASE-3-DESIGN-SYSTEM-CONSISTENCY.md  ← icon libs, UI components, API pattern
├── PHASE-4-HIDDEN-MODULES-ACTIVATION.md  ← events, resources, reports
├── PHASE-5-MISSING-ADMIN-FEATURES.md     ← job apps, wallets, reviews, analytics
├── PHASE-6-CODE-CLEANUP.md              ← dead files, stale routes
└── PHASE-7-SETTINGS-AND-DASHBOARD.md    ← settings expansion, charts, audit log
```

---

## How to Use This Plan

1. Start with **Phase 0** to understand current state.
2. Execute **Phase 1 + 2** immediately (critical fixes + security).
3. Each phase file contains:
   - Objective
   - Detailed tasks with file paths, line numbers, and code snippets
   - Validation steps
   - Verification checklist
4. After each phase, run lint + build + test and commit.
5. Phase 5 tasks are prioritized (P1/P2/P3) — start with P1 items.
