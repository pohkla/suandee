# SuanJai V2.2 — Private Membership & Production Migration

## Approved production decisions

- Product: SuanJai
- Production URL: https://suanjai.vercel.app
- Membership: Private — public self-registration must be disabled in Supabase Auth.
- First Super Admin: the existing Owner Auth account and existing workspace owner.
- Existing owner UUID, payload, revision, and Auth account must remain unchanged.

## Important current database state

The live database workspace table has already been renamed successfully:

- `public.suandee_workspaces` → `public.suanjai_workspaces`
- Existing owner and payload were verified after rename.
- Revision was `3`; payload version was `6`; gardens count was `1`; records count was `10`.
- RLS was verified enabled.
- The three original policies were renamed to `suanjai_select`, `suanjai_insert`, `suanjai_update`.
- Trigger and function were renamed to `suanjai_revision_guard`.

The application and remaining membership/admin objects must use the `suanjai_*` names. Do not restore or recreate the old `suandee_workspaces` table.

## Included changes in this package

1. `public/index.html`
   - Uses `suanjai_workspaces`, `suanjai_workspace_memberships`, and `suanjai_platform_admins`.
   - Keeps compatibility with the old browser cache/session namespace and copies existing values into the new `suanjai-v2.2` namespace on read. This avoids forcing the existing Owner to lose the local session/cache at first upgrade.
   - Keeps the local orchard data key unchanged to preserve offline data.
   - Hides public self-registration from the login screen.
2. `build.mjs` and `public/cloud-config.js`
   - Use `window.SUANJAI_CONFIG`.
   - Continue to expose only the Supabase URL and publishable key to the browser.
3. `supabase/migrations/001_initial_schema.sql`
   - Is now the SuanJai-named base schema.
   - Uses `CREATE TABLE IF NOT EXISTS` and replaces the expected policies/trigger/function for `suanjai_workspaces`.
   - On the already-migrated production database, it must not create a second workspace table.
4. `supabase/migrations/002_workspace_membership.sql`
   - Creates `suanjai_workspace_memberships` and `suanjai_workspace_invites`.
   - Backfills the existing Owner membership from `suanjai_workspaces` without changing the workspace payload or revision.
   - Adds membership-aware read/write policies and invitation/role RPCs.
5. `supabase/migrations/003_platform_admin.sql`
   - Creates `suanjai_platform_admins` and `suanjai_admin_audit_logs`.
   - Bootstraps exactly one pre-existing Owner as the first Super Admin using a manually supplied email.
6. `supabase/functions/admin-invite-user/index.ts`
   - Checks the caller against `suanjai_platform_admins` server-side.
   - Uses the service-role key only inside the Edge Function.
   - Creates an invite and sends Supabase's invitation email.

## Required deployment order

### A. Backup and maintenance window

1. Export a Supabase database backup.
2. Export the Owner's workspace JSON from the currently deployed app.
3. Keep the current Production deployment available for rollback.
4. Pause writes from the old frontend while applying migrations and deploying the matching frontend.
5. Do not delete or recreate the Owner Auth user.

### B. Apply database migrations

The existing production workspace table has already been renamed to `suanjai_workspaces`.

Run these files in order from Supabase SQL Editor:

1. `001_initial_schema.sql` — aligns the existing workspace table's base grants, policies, and revision trigger to the SuanJai schema. It is idempotent for the expected schema.
2. `002_workspace_membership.sql` — creates membership/invitation objects and backfills the existing Owner.
3. `003_platform_admin.sql` — replace `OWNER_EMAIL` with the exact email of the existing Owner, then run to bootstrap the first Super Admin.

Do not run an old SuanDee migration package against this database. Do not create a parallel `suandee_workspaces` table.

After each migration, verify the table, policies, triggers, membership backfill, and admin bootstrap before proceeding.

### C. Configure Supabase Auth

In Authentication settings:

- Disable public signups. Hiding the signup form in the frontend is not an access-control boundary.
- Keep Email provider enabled.
- Configure email confirmation and password policy.
- Site URL: `https://suanjai.vercel.app`
- Redirect allowlist: `https://suanjai.vercel.app/**`
- Add local development redirects only when needed.
- Configure the Invite User email template to use Supabase's `{{ .ConfirmationURL }}`.

### D. Deploy the Edge Function

Set Supabase Edge Function secrets:

- `SUPABASE_URL`
- `SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY` (server-side secret only)
- `APP_ORIGIN=https://suanjai.vercel.app`

Deploy:

```bash
supabase functions deploy admin-invite-user
```

Never place `SUPABASE_SERVICE_ROLE_KEY` in Vercel browser environment variables or `public/cloud-config.js`.

### E. Build and deploy frontend

Set Vercel Production environment variables:

- `SUPABASE_URL`
- `SUPABASE_PUBLISHABLE_KEY`

Then build and deploy to Preview first. Test with the existing Owner and a separate invited test account before promoting to Production.

## Important implementation boundaries

- The current schema supports one workspace per user.
- The invitation flow assumes a new email without an existing Auth account. Adding an existing Auth user is a separate workflow and is not implemented here.
- Account suspension/revocation of all active sessions and a full audit-log UI are not implemented in this increment.
- Public signup must be disabled in Supabase Auth, not merely hidden in HTML.
- The old local storage cache namespace is read as a compatibility fallback. The old values are not deleted during migration.

## Acceptance tests

1. Existing Owner signs in with the same Auth account.
2. Existing workspace data loads unchanged; verify Owner UUID, revision, gardens, records, and pending local changes.
3. Owner is recognized as the first Super Admin.
4. Anonymous users see Login and Forgot Password only.
5. A non-Super-Admin cannot call `admin-invite-user`.
6. Super Admin invites a new email and the recipient receives the Supabase invitation.
7. Recipient accepts the invitation and returns to `https://suanjai.vercel.app/?invite=...`.
8. Recipient is added to the intended workspace with the selected role.
9. Member can write; Viewer cannot write (UI and RLS).
10. A user outside the workspace cannot read or modify its data.
11. Existing Owner payload and revision remain unchanged by the membership/admin migrations.
12. Cloud sync, conflict resolution, logout, and recovery flow work.

## Validation status

This package has been updated to align the application and SQL object names with the already-renamed production workspace table. Static/build checks are performed locally. No SQL migration, Edge Function deployment, invitation email, or end-to-end test is executed against the live Supabase project by this package build. Treat Production as not yet complete until the operator runs the migrations and acceptance tests.
