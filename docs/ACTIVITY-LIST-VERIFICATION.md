# Activity List verification — 10 December 2026

## Changes
Files added are public/activity-list-model.js, public/activity-list.js and tests/activity-list.test.mjs.
Integration changes are in public/index.html, public/app-shell.css, public/sw.js, scripts/serve.mjs and tests/smoke.test.mjs.

The model computes summaries and filtered pages over the current workspace snapshot. The view reuses desc, thaiDate, editRecord, resetForm and persist. No new storage key, API or SQL migration is introduced. The account expense model has no activity foreign key, so no expense allocation or automatic transaction is inferred. Activity status and author metadata are also unavailable. Whole-snapshot permissions continue to apply, including viewer write rejection and suspended account RLS. Copying creates no record until the user saves the existing form.

## Verification
Browser local-only preview on port 8092 confirmed empty state, create, detail, edit with same record count, duplicate increasing count only after save, mobile cards and cancel-delete retaining records. No console errors were captured in those flows. Desktop 1440px and mobile 390px were exercised. Model tests cover Thai search and legacy details, combined filters, deterministic date sorting, pagination bounds and Bangkok midnight. Source-derived permission tests cover viewer, cache blocking, expired session and active operations, alongside the existing cloud integrity tests.

## Remaining integration checks
- On separate Supabase staging, verify two workspaces cannot read/write each other's activities and test all roles, suspension, expired session and conflicts.
- Run actual delete and reload with disposable staging records, including failure/retry cases.
- Create more than 100 activities and verify page sizes, date boundary filtering and edit-return at each page.
- Test tablet 850px, real iOS/Android keyboard, offline cached relaunch and Service Worker update.
- Simulate storage quota failure and corrupted cache, confirm error state and entered form data retention.
- Production-mode build validation uses dummy publishable configuration in automated tests. Live integration remains pending.

Rollback before deployment can restore the prior frontend release and cache version. Preserve user JSON backups and pending data. No database rollback is required by this feature.
