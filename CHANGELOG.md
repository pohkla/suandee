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
