# Garden plots — release notes

One garden now contains named plots with individual areas in rai. The editor adds/removes plots and calculates the garden total. Garden cards list the saved plots. Existing v6 snapshots and legacy imports remain accepted; editing an older garden initializes plot 1 with its existing area and only persists on save. Garden IDs and existing activity links are unchanged. No SQL migration is needed for the optional nested plots in the JSON snapshot.

Verification: npm ci, npm test (29/29), npm run build passed locally. Regression tests cover legacy gardens, JSON roundtrip, invalid plots/totals, and simulated service-worker offline navigation and cache replacement. Cache identifier advanced to suanjai-v2.2.4-garden-plots. No production services were accessed.

Remaining UAT: browser/mobile add, edit, cancel, remove and reload; staging Cloud sync/import/export and viewer permission; installed PWA offline launch and live update. Legacy records still link to gardens; selecting a plot in activities is outside this change.

Rollback: revert the UI/cache commit and publish a fresh cache identifier after owner approval. Export JSON first; retain snapshots containing plots. Older clients ignore nested plots and can overwrite them when editing gardens, so avoid mixed-version editing. No database rollback is required.

## Plot button refinement

Plot fields are grouped in bordered fieldsets. Compact red remove buttons sit at the top right of each plot; the green secondary add button has a separate footer and minimum-one-plot hint. Both controls have SVG icons, 44px minimum targets, and visible keyboard focus. Removing the final plot is disabled. Adding focuses the new name field; removing focuses the adjacent plot name.

Verification: npm ci, npm test (29/29), npm run build passed. Local browser checks confirmed the rendered controls, add/remove behavior, final-plot disabled state, and focus movement at the available narrow viewport. Cache advanced to suanjai-v2.2.4-garden-plot-controls; simulated offline/cache replacement tests passed. Remaining UAT: wider desktop and small phone layouts, installed PWA live update/offline launch. No deployment or remote push performed; owner requested local changes only. Rollback by reverting this refinement and using a fresh cache identifier; plot data format is unchanged.

## Activity plot dropdown

Activity entry now offers a native plot select populated from the selected garden, displaying plot name and rai. Changing gardens resets the selection. Resetting and editing activities and logging a planned task refresh the options; historical free text remains available as a legacy option when editing. Stored record.plot stays a string, preserving old backups and reports. Gardens without plots show a hint to add plots in garden management; selection remains optional.

Verification: npm ci; npm test 30/30; npm run build passed. Regression exercises selected-garden options, reset on garden switch, areas, legacy values, and gardens without plots. Local browser confirmed native select and empty-garden hint. Service-worker cache advanced to suanjai-v2.2.4-activity-plot-select; simulated offline launch/cache update passed. Remaining UAT: browser save/reopen with actual plots, staging sync, installed PWA update. Rollback: revert dropdown changes and bump cache; no data migration. Not deployed.

## Required activity plot

Activity entry/edit now requires a nonempty plot. The label uses an asterisk, the empty option prompts selection, native form validation and a submit guard both block blank plots with a Thai inline error. Reading/importing historical blank plots is unchanged; resaving those activities requires selecting a plot. Existing nonempty historical plot values remain available.

Verification: npm ci; npm test 36/36; npm run build passed locally. Regression invokes the submit handler with empty and whitespace plot values to verify rejection before any persistence. Simulated offline launch/cache replacement passed with cache suanjai-v2.2.4-required-activity-plot. Remaining UAT: browser save with selected plot and edit of historical blank record; installed PWA live update/offline launch. Rollback by reverting the required-field/guard change and advancing cache; no data migration. Not deployed.
