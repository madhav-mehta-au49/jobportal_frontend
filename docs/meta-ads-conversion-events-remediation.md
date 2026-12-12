# Meta Ads Conversion Events — Remediation Plan

> Frontend: `nextdashboard` (Next.js App Router, joblumin.com)
> Scope: 5 Meta (Facebook) Pixel conversion events — **CompleteRegistration, Contact, Purchase, SubmitApplication, Subscribe**
> Base pixel already hardcoded and loaded on every page via `components/MetaPixelScript.tsx` (root layout `<head>`).

---

## 1. Standard development guidelines (apply to every change)

1. **Fire only on verified success.** Events must be placed inside the success branch of the API call / handler that confirms the conversion (e.g. after `response.ok`, after `await` resolves). Never on page load, on submit-before-response, or on failure.
2. **Reuse the existing analytics library — do NOT create new analytics code.**
   - Browser + GA4 with dedup: `trackMeta*` wrappers in `app/lib/analytics/events.ts` (re-exported from `@/app/lib/analytics`).
   - FB-only helpers: `trackFB*` in `app/lib/analytics/facebookPixel.ts`.
3. **Always pass dedup.** Use `trackMeta*` wrappers (they generate an `event_id` for pixel/CAPI dedup). Never fire raw `(window as any).fbq(...)` in new code.
4. **No stubs, no assumptions.** Read the target file before editing; use variables/functions/components that already exist in that file's scope.
5. **Prefer updating/replacing/removing over creating.** No new helper files. No new components. The only new artifact permitted is this plan document.
6. **One conversion = one event.** Remove wrong/duplicate/premature event calls (see per-event sections).
7. **Do not touch working CAPI blocks.** Existing signup flows already fire browser pixel **+** server-side CAPI (`/api/analytics/facebook-conversion`). Leave those untouched unless a section says otherwise.
8. After editing, run a targeted type check / build sanity (see §7).

---

## 2. Foundation fix (do FIRST, before all other agents)

### `app/lib/analytics/events.ts` — double-fire bug
Every `trackMeta*` function (e.g. `trackMetaCompleteRegistration`, `trackMetaContact`, `trackMetaPurchase`, `trackMetaSubmitApplication`, `trackMetaSubscribe`, `trackMetaLead`, `trackMetaViewContent`, `trackMetaSearch`, `trackMetaInitiateCheckout`, `trackMetaAddPaymentInfo`, `trackMetaAddToWishlist`) currently:
1. calls the FB helper with an `eventID`, then
2. calls `trackEvent(...)` which fires **both** GA4 **and a second, non-deduped FB event** (the event name is in `standardFBEvents`, `events.ts:173-178`).

**Fix:** replace the `trackEvent('X', ...)` leg with the GA4-only `trackGA4Event('X', ...)` (already imported as `trackGA4Event` at `events.ts:6` and used in `trackEvent`). Net result per wrapper: FB fires exactly once (with `event_id`) + GA4 fires once.

**Files owned by this agent:** `app/lib/analytics/events.ts` only.
**Checklist:** [ ] Verify `trackGA4Event` is imported. [ ] Update all 12 `trackMeta*` wrappers. [ ] No signature changes (callers unaffected). [ ] `app/lib/analytics/index.ts` re-exports unchanged.

---

## 3. Event 1 — CompleteRegistration

| # | Flow | File (line anchor) | Current state | Action | Owner |
|---|------|--------------------|---------------|--------|-------|
| CR1 | `/signup` email/OTP | `app/signup/page.tsx:475` | ✅ fires on verified success (fbq + CAPI) | **Keep**; add Google path (CR6) | — |
| CR2 | `/candidate-resume-signup` | `app/candidate-resume-signup/page.tsx:377` (+335-361) | ⚠️ fires only in "good data" branch; incomplete-data branch logs in + `return` **before** the event | **FIX** — fire event before the early `return` (line ~361) | A7 |
| CR3 | `/for-employers` HeroSection | `app/for-employers/components/HeroSection.tsx:359` | ✅ correct (fbq + CAPI) | **Keep** | — |
| CR4 | `/for-employers` HorizontalSignupSection | `app/for-employers/components/HorizontalSignupSection.tsx:255` | ❌ missing | **ADD** in `if (registerResponse.ok)` success block | A3 |
| CR5 | `/for-candidates` HeroSection | `app/for-candidates/components/HeroSection.tsx:321` | ❌ missing | **ADD** in success block | A4 |
| CR6 | `/for-candidates` HorizontalSignupSection | `app/for-candidates/components/HorizontalSignupSection.tsx:255` | ❌ missing | **ADD** in success block | A5 |
| CR7 | `AuthModal` signup mode | `components/AuthModal.tsx:250` | ❌ missing | **ADD** in `handleCreateAccount` after register success (signup mode only) | A6 |
| CR8 | Google OAuth (in-app) | `app/components/GoogleSignInButton.tsx:57` | ❌ missing | **ADD** via optional `trackRegistration` prop, wired from `/signup` (NOT `/login`) | A8 |
| CR9 | `/login` page | `app/login/page.tsx:140` | ❌ **WRONG** — fires `trackFBCompleteRegistration` on LOGIN | **REMOVE** lines 140-143 (keep `LOGIN_SUCCESS` event) | A2 |

**Data to use:** `content_name` = `'HR Employer Signup'` (employer) or `'Candidate Signup'` (candidate); `status: 'completed'`. Registration method only if already in scope.
**Guideline:** use `trackMetaCompleteRegistration` (browser + GA4, dedup). Do not copy the 25-line raw fbq+CAPI blocks.

---

## 4. Event 2 — Contact

| # | Flow | File (line anchor) | Current state | Action | Owner |
|---|------|--------------------|---------------|--------|-------|
| C1 | Global contact form | `app/contact/ContactFormClient.tsx:87` | ✅ fires on verified success (`response.ok && result.success === true`, line 72) | **Keep**; optionally switch `trackFBContact` → `trackMetaContact` for GA4 parity + dedup, and enrich `content_name` with `formData.category` | A9 |
| C2 | Connect (company/candidate profiles) | `components/ConnectButtonSimple.tsx:192` (success ~195) + `components/ConnectButton.tsx:105` | ❌ missing | **ADD** `trackMetaContact` after success (`setStatus('pending_sent')` / await resolves) | A10 |
| C3 | Connect from candidate list cards | `app/user/components/candidates/list/CandidateCard.tsx:95,120` | ❌ missing | **ADD** `trackMetaContact` after success | A11 |
| C4 | Candidate contact unlock (paid) | `hooks/useContactUnlockModal.ts:107` | ❌ missing | **ADD** `trackMetaContact` after unlock POST resolves | A11 |
| — | Employer/candidate signup funnels | — | — | **DO NOT** add Contact here (they are CompleteRegistration) | — |

**Guideline:** use `trackMetaContact({ content_name: '<flow> - <name>', content_category: 'company' | 'candidate' | 'contact' })`.

---

## 5. Event 3 — Purchase

| # | Flow | File (line anchor) | Current state | Action | Owner |
|---|------|--------------------|---------------|--------|-------|
| P1 | UPI-QR manual top-up | `app/payment/page.tsx:163` | ❌ fires `trackFBPurchase` **before admin verification** (submission only) | **REMOVE** the `trackFBPurchase` (lines 163-169). Keep `InitiateCheckout`/`AddPaymentInfo` (already present). | A12 |
| P2 | Cashfree redirect | `app/payment/page.tsx:198` | ❌ fires `trackFBPurchase` on SDK redirect, **before** `/wallet/cashfree/status` verification | **REMOVE** the `trackFBPurchase` (lines 198-204). | A12 |
| P3 | Cashfree verified success | `app/wallet/payment/success/page.tsx:55` (`status === 'PAID'`) | ❌ no event | **ADD** `trackMetaPurchase` inside the verified `PAID` block (canonical single Purchase point) | A13 |
| P4 | `/payment/success` (orphan) | `app/payment/success/page.tsx:60` | ✅ verified `PAID` (unreachable route) | **Leave as-is** (defensive, verified). Do not duplicate. | — |

**Guideline:** single verified `Purchase` per transaction. Data for P3: `content_ids: [orderData.order_id]`, `content_type: 'wallet_topup'`, `value: parseFloat(orderData.amount)`, `currency: orderData.currency || 'INR'`, `num_items: 1`, `order_id: orderData.order_id`.

---

## 6. Event 4 — SubmitApplication

| # | Flow | File (line anchor) | Current state | Action | Owner |
|---|------|--------------------|---------------|--------|-------|
| S1 | AutoApply engine (covers job detail, `/jobs` listing, saved jobs, candidate profile) | `app/components/jobs/AutoApplyHandler.tsx:781` (genuine success) + `:288,327` (false "already applied") | ⚠️ `jobApplicationSubmitted` dispatched on already-applied paths → false conversions; genuine success at :820 | **Centralize** `trackMetaSubmitApplication` at genuine success (right after `await JobApplicationService.submitApplication(...)` resolves, ~:782). Already-applied paths must NOT trigger conversions. | A14 |
| S2 | Public job detail | `app/jobs/[jobId]/[jobSlug]/JobDetailClient.tsx:344` | ✅ fires but duplicated by S1 central + recursion re-dispatch at :339 | **REMOVE** the `trackFBSubmitApplication` (covered centrally); **REMOVE** the re-dispatch CustomEvent (:339-342) to stop recursion. Same removal in legacy copy `app/user/jobs/[jobId]/[jobSlug]/JobDetailClient.tsx:344`. | A14 |
| S3 | Standalone apply form | `app/user/jobs/apply/[jobapply]/page.tsx:171` | ❌ GA4 custom event only (`application_submitted`), no standard SubmitApplication | **ADD** `trackMetaSubmitApplication` after `await submitApplication(...)` succeeds (:168) | A14 |
| S4 | `/jobs` listing quick apply | `app/user/jobs/page.tsx:457` | ❌ no standard event (covered by S1 central) | **Verify only** — no code change needed | A14 |
| S5 | Saved jobs / candidate profile | `app/user/candidate/saved-jobs/page.tsx:214`, `app/user/candidate/[slug]/CandidateProfileClient.tsx:272` | GA4 custom event only (covered by S1 central) | **Verify only** — keep custom GA4 events, do not add duplicate standard event | A14 |

**Guideline:** use `trackMetaSubmitApplication({ content_name: 'Job Application - <job.title>', content_category: 'job_application', job_id: String(job.id), company_name: job.company?.name || 'Unknown' })`. `job` data is in scope inside `submitDirectApplication`.

---

## 7. Event 5 — Subscribe

| # | Flow | File (line anchor) | Current state | Action | Owner |
|---|------|--------------------|---------------|--------|-------|
| SU1 | Job alert widget (job detail + job cards) | `components/widgets/JobAlertWidget.tsx:69` (`await JobService.createJobAlert(...)` resolves) | ❌ no analytics | **ADD** `trackMetaSubscribe({ content_name: 'job_alert:<jobTitle>', value: 0 })` after success (:69-72) | A15 |
| SU2 | Job alert modal (jobs sidebar) | `app/components/modals/SimpleJobAlertModal.tsx:46` | ❌ no analytics | **ADD** `trackMetaSubscribe({ content_name: 'job_alert_general', value: 0 })` after success (:46) | A15 |

**Guideline:** `trackMetaSubscribe` self-guards on `window`/config; safe to call after an awaited success. Do NOT instrument wallet "Premium Job Alerts" (feature does not create a real subscription) or points purchase (that is `Purchase`).

---

## 8. Verification

After all agents complete, run from `nextdashboard/`:
- `node ./node_modules/typescript/lib/tsc.js --noEmit` — confirm no NEW errors in the edited files (pre-existing errors in unrelated files are acceptable/known).
- `npm run lint` (optional; may surface pre-existing issues).
- Grep sanity checks:
  - `trackFBCompleteRegistration` must NOT appear in `app/login/page.tsx`.
  - `trackFBPurchase` must NOT appear in `app/payment/page.tsx`.
  - `trackMetaSubmitApplication` appears in `AutoApplyHandler.tsx` exactly once.
  - `trackMetaSubscribe` appears in `JobAlertWidget.tsx` and `SimpleJobAlertModal.tsx` once each.
  - `trackMetaCompleteRegistration` appears in the 4 new signup flows + Google OAuth path.
  - `trackMetaContact` appears in connect/unlock flows + contact form.
  - `trackMetaPurchase` appears in `app/wallet/payment/success/page.tsx` once.

---

## 9. Agent orchestration map (15 agents)

Foundation first (sequential), then the rest in parallel. No two agents edit the same file.

| Agent | Event | Files owned | Task summary |
|-------|-------|-------------|--------------|
| A1 | foundation | `app/lib/analytics/events.ts` | Fix `trackMeta*` double-fire (use `trackGA4Event`) |
| A2 | CompleteRegistration | `app/login/page.tsx` | Remove wrong CompleteRegistration on login |
| A3 | CompleteRegistration | `app/for-employers/components/HorizontalSignupSection.tsx` | Add on verified employer register |
| A4 | CompleteRegistration | `app/for-candidates/components/HeroSection.tsx` | Add on verified candidate register |
| A5 | CompleteRegistration | `app/for-candidates/components/HorizontalSignupSection.tsx` | Add on verified candidate register |
| A6 | CompleteRegistration | `components/AuthModal.tsx` | Add in `handleCreateAccount` (signup mode) |
| A7 | CompleteRegistration | `app/candidate-resume-signup/page.tsx` | Fire event in incomplete-data branch before return |
| A8 | CompleteRegistration | `app/components/GoogleSignInButton.tsx`, `app/signup/page.tsx` | Add gated registration event for Google signup |
| A9 | Contact | `app/contact/ContactFormClient.tsx` | Verify/enrich to `trackMetaContact` |
| A10 | Contact | `components/ConnectButtonSimple.tsx`, `components/ConnectButton.tsx` | Add on connect success |
| A11 | Contact | `app/user/components/candidates/list/CandidateCard.tsx`, `hooks/useContactUnlockModal.ts` | Add on connect + unlock success |
| A12 | Purchase | `app/payment/page.tsx` | Remove premature Purchase calls (UPI + Cashfree) |
| A13 | Purchase | `app/wallet/payment/success/page.tsx` | Add verified Purchase on PAID |
| A14 | SubmitApplication | `app/components/jobs/AutoApplyHandler.tsx`, `app/jobs/[jobId]/[jobSlug]/JobDetailClient.tsx`, `app/user/jobs/[jobId]/[jobSlug]/JobDetailClient.tsx`, `app/user/jobs/apply/[jobapply]/page.tsx` | Centralize event at genuine success; remove duplicates/recursion; add to standalone apply |
| A15 | Subscribe | `components/widgets/JobAlertWidget.tsx`, `app/components/modals/SimpleJobAlertModal.tsx` | Add on verified job-alert success |
