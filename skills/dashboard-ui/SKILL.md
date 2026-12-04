---
name: dashboard-ui
description: >-
  Designs and builds data-dense authenticated app screens (admin panels, SaaS dashboards,
  analytics, internal tools): layout shells, tables with sorting, filtering, pagination or
  virtualisation, URL-backed filters, KPI cards bound to real metrics, accessible charts,
  panel and dialog forms, permission-aware UI, optimistic versus confirmed updates and a
  complete state matrix per data region. Use when a product has authenticated data views
  such as tables over ~50 rows, KPI cards, charts, filters, bulk actions or admin settings.
license: MIT
metadata:
  category: design
  version: "0.1.0"
  agents: [frontend-agent, ux-agent, design-director]
---

# Dashboard UI

## Purpose

Make data-heavy screens fast to scan, honest about what they show and safe to act on.
Every number comes from the real backend; every region handles loading, empty, error,
success, disabled and permission-denied. Density is a feature, with clear hierarchy.

## When to use

- Admin panels, SaaS dashboards, analytics, CRMs, back-office and internal tools: screens
  with data tables, KPI cards, charts, filter bars, bulk actions or settings panels.
- Reviewing a dashboard for density, state coverage or fake data.

Do not use when:
- The product's visual direction or tokens are undecided. Get `DESIGN.md` from the design
  director first (`ui-ux-design` / design-direction work), then apply it here.
- The surface is a marketing site, storefront or checkout. Use `ui-ux-design` or `commerce-ux`.
- The task is a generic flow or state-machine spec with no data density. Use `interaction-design`.
- The task is only a performance or accessibility audit. Use `performance-optimization` or
  `accessibility-engineering`.

## Inputs

- Task contract with acceptance criteria and `owns:` globs; `DESIGN.md` tokens and components.
- API contract or schema for each data region: fields, pagination model (offset or cursor),
  sort and filter parameters the server supports, error shapes, rate limits.
- Role and permission model (which roles can read, create, edit, delete, export).
- Metric definitions for every KPI: formula, period, timezone, source system, freshness.
- Expected data volumes (rows per table, points per chart) and target devices.

## Procedure

1. **Inventory regions.** For each screen list the data regions (KPI row, table, chart,
   side panel) and the endpoint behind each. A region with no real endpoint is out of
   scope until one exists; do not fill it with a hardcoded array.
2. **Choose the shell.** Sidebar for 5+ sections, top bar for fewer; page header with
   title, primary action, period selector and filters. Only content changes on navigation.
3. **Set density.** One row height and type scale from `DESIGN.md`. Tabular numerals
   (`font-variant-numeric: tabular-nums`), right-aligned, so values keep their width.
4. **Build tables** per `references/dashboard-patterns.md`: server-side sort, filter and
   pagination when the server supports them; virtualise only long client-side lists;
   declare column priority so low-priority columns collapse first on narrow widths; row
   actions in a labelled menu; bulk actions in a bar that appears on selection and states
   how many rows are affected.
5. **Put filters in the URL.** Filters, sort, page or cursor, active tab and period live in
   query parameters so reload, back/forward and shared links restore the view. Debounce
   text filters; never refetch on every keystroke without it.
6. **Bind KPIs to real metrics.** Each card shows value, unit, period ("Last 30 days, UTC"),
   comparison basis when shown, and a source or last-updated hint. If a metric is not
   available from the backend, omit the card. Never ship invented numbers, trends or
   sparklines as business data.
7. **Choose charts by question** (trend over time → line; comparison of categories → bar;
   part of whole with few parts → stacked bar; distribution → histogram). Give each chart a
   text title stating the question, axis labels with units, and an accessible alternative:
   a data table toggle or a visually hidden summary. Do not encode meaning in colour alone.
8. **Forms in panels and dialogs.** Short edits in a side panel (keeps table context);
   focused creation or destructive confirmation in a dialog. Validate on the client for
   feedback and on the server for trust; keep input on failure; disable submit only while
   pending, with a visible reason.
9. **Permission-aware UI.** Hide or disable actions the role cannot perform, and explain
   disabled ones. UI visibility is not security: the API must enforce every permission,
   and a 403 from the server renders a permission-denied state, not a crash.
10. **Decide optimistic vs confirmed** per mutation using the table below. Optimistic
    updates must roll back and announce on failure; confirmed updates show pending state
    on the affected row only.
11. **Cover every state** per region: loading, empty, error with retry, success, disabled,
    permission-denied.
12. **Verify in a browser** against the real API (or a seeded dev database) at 1440, 1024, 768, 390
    and 320 px; record screenshots of each state you could trigger and list the
    ones you could not.

## Decision rules

| Situation | Decision |
|---|---|
| Server supports sort/filter/paging | Do it server-side; client only reflects URL state |
| Fewer than ~200 rows already loaded | Client-side sort and filter is fine |
| Thousands of rows, user scans continuously (logs, feeds) | Virtualise with fixed or measured row heights; keep header sticky |
| User needs a stable position or a total count | Paginate (cursor for live data, offset for static) |
| Low-risk, reversible, high-success mutation (toggle, rename, reorder) | Optimistic with rollback and announcement |
| Money, permissions, deletes, external side effects | Confirmed: wait for the server, then update |
| Metric has no backend source | Remove the card; never placeholder a number |
| Chart has fewer than ~3 points or one category | Show the number, not a chart |
| Action forbidden for role | Hide if irrelevant to the role; disable with a reason if users expect it |

- Empty states differ by cause (first use, no results, cleared, error, permission) and
  loading differs by duration (none, skeleton, determinate progress). A single generic
  "No data" or page-wide spinner is a defect. Taxonomy and timings: the reference, section 10.

## Tools

- Existing table, virtualiser and chart libraries (TanStack Table/Virtual, Recharts,
  ECharts, Vega-Lite); new ones only through the orchestrator. URL state via router
  search params (or `nuqs`); server state via the project's query cache or loaders.
- shadcn primitives when `components.json` exists: dashboards compose Sidebar + Card +
  Chart + Table (`shadcn-skill` in `.ship-anything/registry.yaml`).
- Related skills: `interaction-design`, `accessibility-engineering`,
  `performance-optimization`, `frontend-development` (its production checklist),
  `react-patterns` when React is detected.
- Attribution: concepts re-expressed in our own words from gabros20/frontend-skill (MIT,
  `state-completeness.md` in its `skills/frontend` references @ 8aa25ea: two-layer state model,
  empty-state taxonomy, loading by duration); shadcn-ui/ui (MIT, `skills/shadcn/SKILL.md`
  @ 05e7346: page composition from primitives, semantic tokens); vercel-labs/agent-skills
  (MIT per README, `skills/react-best-practices/SKILL.md` @ 5a37a63: re-render rules);
  emilkowalski/skills (MIT, @ f2a50de: width-stable numbers). No upstream text is copied.

## Quality standards

- Every displayed number traces to an API field or a documented metric definition.
- No hardcoded arrays standing in for backend features; mocks only in isolated dev, test
  or preview code (fixtures, MSW handlers, Storybook), never imported by production routes.
- No simulated saves: a success toast appears only after the server confirms.
- No fake auth: role checks read the real session; the API enforces them.
- Each region has loading, empty, error, success, disabled and permission-denied states.
- Filters, sort and paging survive reload and back navigation.
- Tables usable at 390 px (and 320) without page-level horizontal scroll (column priority or card
  layout); keyboard can reach sort headers, row menus and bulk actions.
- Charts have a text alternative; contrast meets WCAG 2.2 AA; targets ≥ 24×24 CSS px (2.5.8).
- No layout shift when data arrives (reserved heights, skeletons sized like content).

## Common failures

- Demo KPIs ("$48.2k revenue, +12%") left in production because the endpoint was not built.
- Client-side sort on the current page only, presented as sorting the whole dataset.
- Filters held in component state, lost on reload or when opening a row and going back.
- Optimistic delete with no rollback, leaving phantom rows after a server error.
- Hiding the Delete button and skipping the server-side permission check.
- One page-wide spinner, so a slow chart blocks a ready table.
- Charts with no units or period, colour-only series, numbers that jitter in width.

## Outputs

- Screen and region inventory with endpoints, states and permission rules (in `docs/ux/` or
  the task report).
- Implemented shell, tables, filters, KPIs, charts and forms within `owns:` globs, with tests.
- Screenshots per width and per reachable state; list of states not exercised.
- Agent report per `.ship-anything/templates/agent-report.md`.

## Done when

- Every region reads from the real API and every KPI has a documented definition and period.
- All six states are implemented per region and the reachable ones are shown in screenshots.
- URL state restores the view after reload; permissions are enforced by the API and
  rendered correctly in the UI.
- Typecheck, lint, tests and build pass; browser check at four widths has no console errors.
- Status no higher than TESTED (`.ship-anything/policies/status-model.md`).
