# SuanJai (สวนใจ) — instructions for coding agents

- Stable baseline is V2.2.4 Private Membership Edition, tag v2.2.4 on main. Work in D:/black/Project/suanjai. Leave the separate D:/black/Project/suandee project untouched.
- Start with docs/HANDOFF-V2.2.4.md, CHANGELOG-V2.2.4.md and README-V2.2.3-TH.md. README.md, ROADMAP.md and some architecture/test notes describe older releases. Check current code before applying historical instructions.
- Check status, branch and origin before updating. Protect uncommitted files. Use a feature/fix branch and PR. Never push directly to main. Production merge or deployment requires project owner approval.
- Preserve Thai labels, SuanJai / สวนใจ branding, existing modules, garden data, v6 snapshots, old JSON imports, legacy storage keys and pending writes. Preserve revision checks and verified two-sided conflict backups. Keep scope focused and obtain requirements before changing business logic or frameworks.
- Keep public signup disabled in Supabase Auth. Only an active Super Admin can create accounts with initial passwords, without email invitations. Preserve self-service password changes. New owners get new workspaces. Assign admin/member/viewer to a selected workspace.
- Enforce workspace isolation and suspension on the server with RLS and restricted RPCs. Keep service-role credentials inside trusted backend code. Never store or log passwords, or commit secrets, user exports or sessions.
- Use local-only preview by default and a separate test Supabase project for integration. Never reset, drop, seed or test against production. Never rerun migrations 001–004 there. Add a new migration for schema changes. Any production database operation needs explicit authorization.
- Run npm ci, npm test and npm run build. Add regression coverage for changed behavior. For cached asset changes bump the service worker cache version and test offline launch and update. Keep Auth/API responses outside the shell cache.
- Document release changes, actual verification, remaining UAT and rollback plan before requesting release approval.
