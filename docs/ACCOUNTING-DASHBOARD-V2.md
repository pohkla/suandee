# Accounting dashboard V2 — local review

## Result and scope

The บัญชี page now shows one active tab, four summary cards and a shared compact filter bar. The default is the current month and all accessible gardens. Tabs are ภาพรวม, เปรียบเทียบสวน, ค่าใช้จ่าย and การขายและรับชำระ. Existing sidebar, mobile navigation, SuanJai branding and workspace access remain in place.

No schema migration, dependency, Auth/RLS change or deployment is involved. Existing v6 snapshots, legacy orders, local storage names, pending writes and revision/conflict backup paths are unchanged. This is a presentation refactor; original `deliveryTotal`, `deliveryDue`, `paymentLabel`, `comparisonRows`, `validExpense` and `persist` remain the authoritative business paths.

## Files and functions

| File | Responsibility |
| --- | --- |
| `public/index.html` | Accounting sections and dialog markup; `financeRangeValue` and `financeRows` use the new shared ranges; `renderFinance` delegates to the dashboard. `openExpense`/`closeExpense` reuse the original form in a native dialog, retaining permission checks. Comparison sorting adds margin and omits ranking tiles for one garden. |
| `public/finance-model.js` | Pure date ranges, previous periods, chart buckets, view summaries, category grouping, local filters and recent transaction ordering. Existing net-sale and debt functions are injected rather than duplicated. |
| `public/finance-dashboard.js` | Tabs and keyboard navigation, KPI rendering, grouped bars, expense donut, pagination, dialogs, debt shortcut, filtered CSV exports and loading/error/empty presentation. No additional network requests. |
| `public/finance-dashboard.css` | Page-scoped tokens, layout, table-to-list mobile presentation, charts, focusable controls and responsive breakpoints. |
| `scripts/serve.mjs`, `public/sw.js` | Local serving and precaching of the added files, including versioned URLs. Cache: `suanjai-v2.2.4-accounting-v2-r2`. Auth/API cache handling is unchanged. |
| `tests/finance.test.mjs`, smoke/offline tests | Model and controller regressions, syntax/build/assets and cache replacement checks. |

Earlier changes to gardens/order layout remain on the same feature branch and are documented separately in `GARDEN-PLOTS.md` and `ORDER-STOCK.md`.

## Preserved calculations

- Revenue is priced sales after discounts; unpriced orders are counted separately. Expenses come only from expense records, without also counting activity inputs.
- Estimated profit is revenue minus recorded expenses. The UI explains that depreciation, tax and inventory valuation are not included.
- Receivables use the existing remaining-payment calculation and are explicitly limited to sales within the selected date range. Clicking the card opens all outstanding/partially paid sales in that scope.
- Multi-garden orders retain the existing per-garden allocation of discounts/payments introduced by the order-source change. The comparison tab uses the selected date range but always compares all workspace gardens, with an explicit explanation.
- Previous comparisons show a dash for a zero previous value. Monthly buckets cover the final days of the month; custom ranges never lose partial first/last periods.
- Local expense/sales filters affect their lists and CSVs, not the global KPI cards. Expense and transaction dialogs paginate 10 records per page. Recent transactions show at most five records.

## Actual verification — 12 December 2026

- `npm ci` passed; no packages added.
- `npm test` passed **46/46**. Added coverage verifies old accounting totals, unpriced sales, discounts, partial payments, multi-garden totals, zero/empty comparisons, leap dates, custom/previous ranges, bucket boundaries, category grouping, tabs/keyboard/debt shortcut, read failure versus loading, and filtered exports.
- `npm run build` passed in local mode. Smoke tests also build with dummy test Cloud values and verify that production build refuses missing configuration; no live production connection was made.
- Isolated loopback preview on port 8088 used synthetic data only, imported through the regular JSON UI. The existing preview on port 8080 was restarted to serve the added assets. No real user data was imported or changed.
- Browser totals with the synthetic fixture: revenue **฿48,500**, expenses **฿18,200**, estimated profit **฿30,300**, paid **฿43,500**, receivable **฿5,000**, and **one** unpriced order excluded from revenue.
- Verified expense pagination (10 + 2), search for ปุ๋ย (4 records / ฿8,900), downloaded CSV contents matching those four records, debt-card navigation to one partially paid order, arrow-key tab navigation, persistent global filter, all-garden comparison while filtering one garden, year scope and custom range (8–14 December: revenue ฿11,200 / expense ฿4,100), invalid range messaging, expense editor opening/cancellation and combined transaction dialog filtering/pagination.
- Desktop at 1440px and mobile at 390px were inspected and captured; tablet at 900px was also inspected with a two-column KPI layout and no document overflow. Mobile document width equalled the viewport with no page overflow; its tab strip intentionally scrolls horizontally. Temporary viewport overrides were reset. Browser console showed no errors after the checks.
- Stopped the isolated preview server and reloaded the app from the service-worker cache, then opened บัญชี and verified the correct totals/one active panel. Restored the server afterward. This proves the local cached shell path with the backend unavailable; it is not a live Cloud-offline or installed-device PWA test.

Screenshots are external local review artifacts, not repository assets or production sample data. The synthetic fixture stays outside the repository.

## Remaining UAT before owner release approval

1. Staging Owner/Admin/Member/Viewer permissions, suspended accounts, two workspaces and two-device pending/conflict flows with the redesigned page open.
2. Save/edit/delete real-shaped expense entries in staging, order/payment updates, downloaded CSVs opened in the target spreadsheet app and a broader range of long/large financial values.
3. Installed PWA launch/update on Android/iOS; Cloud session startup when genuinely offline. Loading/error UI is covered by isolated controller tests; no live Supabase error was deliberately induced.
4. Assistive-technology and real-device checks on the target devices. Desktop/tablet/mobile viewport checks and screenshots are not a substitute for those checks.

## Rollback

Export JSON from every device with pending work before a release. Revert the accounting UI/model/controller/assets and serving changes together, retain all snapshots/pending data, and publish a fresh service-worker cache and stylesheet identifier. No SQL rollback is required. If rolling back the entire branch, also follow the order-source rollback notes: old clients must not edit new mixed-garden orders. Merge/deployment still requires project-owner approval. Nothing has been pushed, merged or deployed in this task.

## Expense unit addition

Added กระสอบ alongside ถุง in the expense unit selector. Existing free-text unit storage/validation and quantity × unit-price calculation remain unchanged. Verified the option exists and an expense using กระสอบ passes validation after a JSON roundtrip. npm ci, npm test (46/46), npm run build and the simulated offline/cache replacement checks passed. Shell cache advanced to suanjai-v2.2.4-accounting-v2-r3. Remaining UAT: save/reopen on the target device. Rollback: remove the option and advance cache; retain any existing กระสอบ unit values. Not deployed.
