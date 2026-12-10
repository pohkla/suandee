# SuanJai V2.2.2 — Production Hardening

## What changed
- Standardized the build configuration to `window.SUANJAI_CONFIG`.
- Added `npm test`, `npm run build`, and `npm run dev`.
- Added corrupt-cache fail-closed behavior: malformed or invalid pending cache blocks automatic sync and data mutation instead of silently overwriting it.
- Added a logout mutation lock so persistence is rejected while logout is in progress.
- Conflict resolution now writes and verifies a complete local + cloud backup before applying either side. A failed backup aborts the resolution.
- Disabled the public signup handler in the UI; membership is invitation-only. Supabase Auth must also have public signups disabled in Dashboard settings.
- Updated the service-worker cache namespace and legacy cache cleanup.
- Hardened the admin invitation Edge Function with Origin validation and rollback if audit logging fails.
- Set the Super Admin bootstrap migration to the previously verified existing Owner email.

## Local verification
```powershell
npm install
npm test
npm run build
```

## Supabase production safety
- Do **not** run `001_initial_schema.sql` against the current Production database. The workspace table already exists and was renamed to `suanjai_workspaces`.
- Before running migration 002 or 003, inspect Supabase migration history and query `to_regclass()` for every table/function they create. Run each migration only if its objects are not already installed.
- Migration 003 bootstraps `phadungsak6126@gmail.com`; verify this is still the intended existing Owner before running it. It refuses to run if a platform admin already exists.
- Set Edge Function secrets `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, and `APP_ORIGIN=https://suanjai.vercel.app`. Never place the service-role key in frontend config.
- Disable public signups in Supabase Auth. Invitation emails are sent by the Edge Function.
- Configure Auth Site URL and Redirect URLs for the production domain and any Preview domain used for testing.

## Important scope
Automated tests validate local cache integrity, logout mutation blocking, conflict backup guards, syntax/assets, and build configuration. They do not prove live Supabase RLS, SMTP delivery, Edge Function deployment, or Production data correctness. Those require Preview/UAT with the actual Supabase project.
