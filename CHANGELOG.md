# Changelog
- 2.1.0 UI/UX redesign foundation: desktop sidebar navigation, responsive mobile navigation, updated typography/color tokens, redesigned Garden Management page with dynamic summary cards, garden cards and improved form layout. Existing business logic, data shape, Supabase sync and routes retained.
- 2.0.0 Codex-ready packaging: retain V2.0 app assets and schema, build-time environment config, Git/Vercel setup, handoff docs and static tests. No new business features or live deployment performed by this package.
- 2.0: Supabase login, snapshot persistence, revision conflict checks, offline pending sync.
- 1.6: calendar/reminders, recurring tasks, ICS.
- 1.5: garden performance comparison.
- 1.4: expenses, sales revenue and payment status.
- 1.3: customer deliveries and weekly/monthly analysis.
- 1.2: multiple orchards; 1.1: multiple ingredients; 1.0: core activities and harvest.

## Unreleased — Activity List
- Added รายการกิจกรรม after บันทึกกิจกรรม using the existing page navigation.
- Added garden-scoped Bangkok day/month summaries, latest harvest, debounced search, date/garden/type filters, sorting and pagination.
- Added desktop table, mobile cards, detail drawer and reuse of the activity editor for edit/duplicate. Edits preserve record IDs and return to the list with filters/page retained. Copies require confirmation through the normal save form before a fresh record is created.
- Delete uses the existing snapshot persistence and a confirmation dialog. Cloud write eligibility is checked before actions and the existing persistence guard remains authoritative.
- Activity expense links, author and status are absent from the baseline schema. Expense summary displays unavailable and unsupported table columns/filters are omitted.
- No database migration. Release requires staging integration, workspace/RLS verification, offline update and mobile device UAT.
- Removed the duplicate history page and navigation. Dashboard "ดูทั้งหมด" now opens Activity List scoped to the selected garden/month. Edit completion and cancellation return to Activity List.

## Unreleased — Customer Orders
- Replaced the customer landing page with the order directory and a separate create/edit page.
- Added optional Facebook/phone/walk-in contact channel, contact detail, shipping method and review/notes.
- New orders record เบอร์ช่อ and เบอร์รอง with independent weights and unit prices. Grade subtotals roll up to the existing delivery weight and weighted unit-price fields, preserving the snapshot v6 contract and financial reports.
- Legacy deliveries retain their original total-weight editing mode and unknown-price behavior.
- Default order listing covers all dates. Existing period/customer/garden filters, reports and CSV export remain available, with new order columns in CSV.
- Local browser verified create, reload, edit, mobile layout and accounting revenue. Automated coverage includes legacy data, grade arithmetic, validation and JSON roundtrip.
- No database migration. Separate staging sync/permission and offline-update UAT remain pending before release. Roll back the frontend to the previous release if necessary, preserving JSON backups and pending snapshots.

## Unreleased — Customer Orders UI V2
- Added list/analytics tabs with retained shared search, date, garden and customer filters.
- Added compact KPIs, desktop sticky-header table, mobile cards, detail dialog and client pagination (10/25/50).
- Added date presets and custom Thai-calendar boundaries. CSV exports the full filtered set.
- Preserved actual per-grade prices and unknown legacy prices. Revenue uses the existing order total function.
- Order product lines now support add/remove, optional product names and selectable เบอร์ช่อ/เบอร์รอง/คัดพิเศษ/เกรดปกติ. Multiple lines may share a grade. Legacy two-grade orders remain readable. Detail view and CSV retain every product line.

## Production release — 11 December 2026
- Activity recording now has a direct list shortcut and returns to Activity List after successful saves.
- Order editor highlights weight, gross sales, net amount and outstanding payment under สรุปยอดออร์เดอร์.
- Verified 26 automated tests, local build and local browser order create/edit/reload, multi-product totals, shared filters and responsive layouts at 390/768/1024/1440 px.
- Owner authorized production release. Live authenticated Cloud sync and offline-update UAT remain unverified. No schema migration is part of this release.
- Rollback target is the preceding Vercel production deployment dpl_CHvbweUbBZY6DZJ1vL5ZjvBXsQc3. Preserve data exports and pending snapshots when rolling back.
