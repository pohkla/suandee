# SuanDee V2.1 — UI/UX Design System

## Design direction
Nature-inspired Modern SaaS Dashboard. The approved garden-management mockup is stored at `docs/design/suandee-v2.1-approved-mockup.png`.

## Principles
- Preserve V2.0 data contracts, business rules, routes, local storage, Supabase Auth, RLS and snapshot sync.
- Redesign presentation incrementally; do not migrate framework or database as part of this milestone.
- Use clear Thai typography, generous spacing, accessible contrast and responsive layouts.
- Reuse the shared CSS tokens and existing component patterns.

## Tokens
- Primary green: `#245C35`
- Dark green: `#163D29`
- Secondary green: `#4C8B43`
- Light green: `#E8F2D8`
- Cream background: `#F7F4E9`
- Surface: `#FFFFFF`
- Primary text: `#25332A`
- Secondary text: `#737B73`
- Border: `#E4E7DC`
- Danger: `#DC5555`
- Card radius: 16–20px; button radius: 10–12px; input radius: 10px.
- Font stack: Anuphan, IBM Plex Sans Thai, system Thai sans-serif fallbacks.

## Layout
- Desktop (>=900px): 250px fixed dark-green sidebar, top header offset to the right, fluid main content.
- Tablet/mobile (<900px): compact bottom navigation; main content uses full width.
- Small mobile (<=600px): one-column forms and vertical garden cards.

## Garden Management
- Page heading and primary add action.
- Dynamic summary: garden count, total area, distinct fruit names (comma-separated input values).
- Form: two columns on desktop; garden name and area on left, fruit and location on right/full row as appropriate; one column on mobile.
- Garden cards: placeholder thumbnail, name, active status, activity/expense counts, area, fruit/location, overview/edit/delete actions.
- Keep existing deletion restrictions for gardens with related records and preserve the last-garden constraint.

## Future page redesign order
Dashboard, Activity Records, History, Customer & Delivery, Finance, Calendar & Tasks, Data Management. Apply shared tokens and patterns without changing their data contracts.
