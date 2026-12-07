# SuanDee — instructions for coding agents
- Baseline: V2.0 Cloud Edition, mobile-first Thai PWA. Preserve all existing modules, data formats, and Thai labels unless a change is explicitly requested.
- Read README.md, docs/REQUIREMENTS.md, docs/ARCHITECTURE.md, docs/DATABASE.md and docs/TEST_PLAN.md first.
- Work on a feature/fix branch. Keep changes focused; do not rewrite into a new framework without approval. Run npm test and npm run build. Add regression tests for changes.
- Never access, change, reset or seed production Supabase data for tests. Use a separate test project and test accounts; do not run SQL migrations against production without approval. Never commit secrets, user exports, sessions, service-role keys or passwords. Publishable keys are client-visible; use environment-specific config.
- Preserve RLS and account isolation. Do not bypass revision/conflict detection or silently discard pending data. Export/backup both snapshots before conflict resolution. Maintain compatibility with old JSON backups.
- Increment Service Worker cache version when changing cached assets; test update and offline launch. Do not cache auth/API responses.
- No production deploy/merge without owner approval. Use preview deployment and report tests actually run, failures, risks, and rollback plan. Update changelog and documentation.
- First milestone: V2.0.1 audit, complete deployment and UAT. Push notifications and multi-account sharing are future work, not implemented.
