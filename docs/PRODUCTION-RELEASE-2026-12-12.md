# Production release — garden plots, order stock and accounting dashboard

Owner requested production release on 12 December 2026 after reviewing the change summary. The connected repository is pohkla/suanjai; its default and existing production branch is main (there is no master branch). The Vercel target is the existing suanjai project in the phadungsak team, serving suanjai.vercel.app.

Scope: multiple plots per garden with calculated total area; required activity plot dropdown; garden/plot/grade inventory limits per order line; mixed-garden reporting; full-width balanced order forms; compact four-tab accounting dashboard; expense unit กระสอบ. Preserve v6/legacy snapshots, pending writes, access controls and sync/conflict guards. No database migration or production database action is part of this release.

Local verification: npm ci, 46/46 tests, local build, desktop/tablet/mobile checks, filtered CSV, receivable navigation, custom/year ranges, pagination and cached launch with the local server unavailable. See docs/ACCOUNTING-DASHBOARD-V2.md, docs/ORDER-STOCK.md and docs/GARDEN-PLOTS.md for details and remaining device/staging UAT. Real Supabase integration and installed-device PWA behavior have not been newly verified; the owner has requested release with those limitations disclosed.

Delivery path: commit only reviewed source/tests/docs to the feature branch, open a draft PR, verify Vercel Preview/checks, make the PR ready and merge into main under this owner authorization. Never push directly to main. Verify the production deployment's commit and public app assets after completion. Exclude the unrelated untracked public/login-orchard_old.png and all synthetic screenshots/fixtures.

Rollback target before release: https://suanjai-7sldfk6x7-phadungsak.vercel.app (production commit 47d09bdf480ab3caccea0607884597db25a2a778). If the new build fails it must not replace the current production deployment. For a runtime regression, use the prior production deployment while preparing a revert PR with a fresh shell-cache identifier. Export JSON/pending work first; older clients must not edit new mixed-garden orders. No SQL rollback is needed.
