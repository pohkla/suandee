# Garden plots — release notes

One garden now contains named plots with individual areas in rai. The editor adds/removes plots and calculates the garden total. Garden cards list the saved plots. Existing v6 snapshots and legacy imports remain accepted; editing an older garden initializes plot 1 with its existing area and only persists on save. Garden IDs and existing activity links are unchanged. No SQL migration is needed for the optional nested plots in the JSON snapshot.

Verification: npm ci, npm test (29/29), npm run build passed locally. Regression tests cover legacy gardens, JSON roundtrip, invalid plots/totals, and simulated service-worker offline navigation and cache replacement. Cache identifier advanced to suanjai-v2.2.4-garden-plots. No production services were accessed.

Remaining UAT: browser/mobile add, edit, cancel, remove and reload; staging Cloud sync/import/export and viewer permission; installed PWA offline launch and live update. Legacy records still link to gardens; selecting a plot in activities is outside this change.

Rollback: revert the UI/cache commit and publish a fresh cache identifier after owner approval. Export JSON first; retain snapshots containing plots. Older clients ignore nested plots and can overwrite them when editing gardens, so avoid mixed-version editing. No database rollback is required.
