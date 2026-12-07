# SuanDee (สวนดี) — V2.0 Cloud Edition
ระบบบริหารจัดการสวนผลไม้แบบ mobile-first PWA ภาษาไทย — baseline สำหรับ GitHub/Codex

## Run locally
Requires Node.js 20+ (no npm dependencies).
```sh
npm test
npm run dev
```
Open http://127.0.0.1:8080. Default is local preview, without login/cloud. For integration set both environment variables in your shell (use test Supabase only); `.env.example` is documentation and is not automatically loaded.

## Vercel deployment
Connect this repo to the existing `suandee` Vercel project, production branch `main`, root `.`, framework Other. `vercel.json` defines build `npm run build`, output `dist`, no install command. Only six web assets are published. Set `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY` in Vercel Settings > Environment Variables, Production scope for the existing Supabase project, Preview scope for a separate test project. Production builds fail if either value is missing. Preview without both values runs local-only. Redeploy after env changes. Never use secret/service_role keys in client config. The build generates a public `dist/cloud-config.js`; keys are not embedded in this repository.

## Database & login
Existing production schema was run by owner; do not reset it. For a NEW test Supabase project only, run `supabase/migrations/001_initial_schema.sql` in SQL Editor. Create confirmed test accounts via Auth > Users. Disable public signup if not needed. See docs/DATABASE.md and docs/TEST_PLAN.md. Export existing JSON before migrating data. The app does not implement self-signup/reset password.

## Release status
V2.0 is an integration baseline, not production-certified. Prior Vercel deployment was incomplete (missing three assets); Git-based deployment must include all six. Previous mock browser tests were reported as passed; actual Supabase RLS/login, mobile/offline and multi-device UAT remain unverified. `npm test` here checks static assets and build only. Read AGENTS.md and ROADMAP.md for Codex handoff. docs/LEGACY_SETUP_TH.txt is the historical V2.0 guide; use this README for the new build and config process.

## Creating owner accounts as an administrator

Set SUPABASE_SECRET_KEY (an sb_secret_ key) and SUANDEE_ADMIN_USER_ID (the existing administrator's user UUID) as server-side Vercel environment variables. Disable public signups in Supabase Auth for an admin-only rollout. In the app the administrator signs in, opens จัดการข้อมูล, and uses เพิ่มผู้ใช้งาน to set an owner's email and initial password. The function verifies the signed-in user with Supabase before creating a confirmed account. The owner uses that email and password in the normal login form. The secret key belongs only in Vercel server configuration.

Verify the flow in an isolated Supabase test project with separate administrator and owner accounts before rollout.
