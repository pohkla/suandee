# SuanJai V2.2.1 — Production Alignment

- Aligned all Supabase database object names in migrations and the Edge Function to `suanjai_*`.
- Updated frontend REST calls to `suanjai_workspaces`, `suanjai_workspace_memberships`, and `suanjai_platform_admins`.
- Updated build-time browser config to `window.SUANJAI_CONFIG`.
- Added read-through compatibility for the previous `suandee-v2:<project-url>:` browser session, workspace selection, and pending data cache. Legacy keys are retained rather than deleted during migration.
- Kept the legacy local orchard data key `suandee_orchard_v1` unchanged to avoid losing offline data.
- Updated product-facing export names to SuanJai.
- Updated deployment documentation for the already-renamed Production workspace table.

Validation performed:
- `npm run build` — passed (local preview build).
- Inline application JavaScript `node --check` — passed.
- `build.mjs` `node --check` — passed.
- Static scan — no remaining legacy `suandee_*` database object references in migrations or Edge Function.

Not performed:
- No live SQL migration was run.
- No Supabase Edge Function was deployed.
- No invitation email or live Auth flow was tested.
- No live Production end-to-end test was run.
