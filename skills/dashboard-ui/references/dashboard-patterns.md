# Dashboard patterns

Read when: building or reviewing tables, filters, KPI cards, charts, panel forms or state
coverage in a data-dense app. Skip when: the screen has no data regions.
Produces: concrete layout, table, filter, chart and state decisions.

Concepts adapted in our own words from gabros20/frontend-skill (MIT, @ 8aa25ea),
shadcn-ui/ui (MIT, @ 05e7346), vercel-labs/agent-skills (MIT per README, @ 5a37a63) and
emilkowalski/skills (MIT, @ f2a50de). Timings below are starting points, not standards;
tune them against the real API and record what you chose.

## 1. Layout shell

- Sidebar: sections grouped, current item marked with `aria-current="page"`, collapsible to
  icons on medium widths (icons keep text labels via `aria-label` or tooltip), a drawer on
  mobile. Persist collapse state per user.
- Top bar: workspace or tenant switcher, search, notifications, account menu. Not a second nav.
- Page header: `h1` title, one primary action, secondary actions in an overflow menu,
  period/scope selector, then the filter bar. Breadcrumbs for nested detail views.
- Content grid: KPI row → primary visual → table. Most important region top-left in LTR.
- Keep the shell mounted across route changes; only the content area should show loading.

## 2. Density and numbers

- One table row height per density; align it with control heights from `DESIGN.md`.
- `font-variant-numeric: tabular-nums` on every changing number (tables, KPIs, counters,
  timers) so width stays constant. Right-align numeric columns; align decimals.
- Format with `Intl.NumberFormat` / `Intl.DateTimeFormat` in the user's locale. State the
  timezone for any period. Abbreviate (1.2k) only with the exact value in a tooltip or title.
- Truncate long text with an ellipsis and expose the full value (title, tooltip, detail view).

## 3. Tables

| Concern | Rule |
|---|---|
| Semantics | Real `<table>` with `<th scope="col">`, or a grid following the ARIA APG grid pattern only if cells are interactive |
| Sorting | Header is a `<button>`; `aria-sort` on the `<th>`; one default sort stated in the UI; server-side when the data is paged |
| Filtering | Filter bar above the table; active filters shown as removable chips; "Clear all" |
| Pagination | Cursor for live/append-heavy data; offset when users jump to page N; show range and total if the API returns it |
| Virtualisation | Only for long client lists; keep row height predictable; preserve keyboard focus and screen-reader row count (`aria-rowcount`, `aria-rowindex`) |
| Column priority | Each column gets priority 1–3. Below ~768 px hide priority 3, below ~480 px hide 2 or switch to a stacked card per row; never hide the identifier or the primary action |
| Sticky | Header row sticky; first (identifier) column sticky when horizontally scrolling inside the table container |
| Row actions | A labelled menu button per row ("Actions for Invoice 1042"); destructive items last and styled as such |
| Bulk actions | Checkbox column with select-all for the page; offer "select all N matching" only if the API supports it; the bar states the count and the scope |
| Row click | If the row opens detail, also provide a real link in the identifier cell |
| Export | Exports run on the server against the same filters; the UI shows progress and the result, never a client-side dump of the current page labelled "all" |

## 4. Filters and URL state

- Query params are the source of truth: `?status=open&sort=-created&cursor=…&period=30d`.
- Parse and validate params at the boundary; invalid values fall back to defaults and the
  URL is corrected with `replace`, not `push`.
- Use `push` for deliberate navigation (page, tab) and `replace` for typing in filters.
- Debounce free-text filters (around 250–400 ms) and cancel in-flight requests on change.
- Saved views store the query string, not a copy of the data.

## 5. KPI cards

Each card: label, value with unit, period, comparison (optional) and source/freshness.

- Comparison states its basis ("vs previous 30 days") and direction meaning (is down good?).
- Freshness: "Updated 5 min ago" from the API's timestamp, not the client clock.
- Allowed: real metrics from the API, or a clearly labelled demo in a non-production
  preview build. Forbidden: hardcoded values, random sparklines, "sample" numbers in
  production routes, totals computed from one page of a paged list.
- If a metric is loading, show a skeleton the size of the value. If it failed, show an
  inline error with retry for that card only.

## 6. Charts

| Question | Chart | Avoid |
|---|---|---|
| Change over time | Line (area only for one cumulative series) | Pie, 3D |
| Compare categories | Horizontal bar, sorted | Radar for most cases |
| Part of whole, ≤ 5 parts | Stacked bar or a single bar with labels | Pie with many slices |
| Distribution | Histogram, box plot | Line |
| Relationship of two measures | Scatter | Dual-axis line without clear labelling |
| One number | The number (KPI card) | A gauge |

- Title states the question; axes labelled with units; zero baseline for bars.
- Colour from a categorical palette with ≥ 3:1 contrast against the background; also use
  labels, patterns or direct labelling so meaning is not colour-only (WCAG 1.4.1, 1.4.11).
- Accessible alternative: "View as table" toggle with the same data, or a summary in text
  ("Revenue rose from X to Y between dates"), computed from data, not written by hand.
- Tooltips reachable by keyboard or the data reachable elsewhere.
- Respect `prefers-reduced-motion` for chart entrance animation.

## 7. Forms in panels and dialogs

- Side panel (sheet): edit a row while keeping the table visible; unsaved-changes guard on close.
- Dialog: create, confirm destructive or irreversible actions; focus moves in and returns
  to the trigger; Escape closes; the confirm button names the action ("Delete 3 invoices").
- Type-to-confirm only for high-impact irreversible actions.
- Server errors map back to fields; general errors appear at the top of the form and are
  announced (`role="alert"`).
- Submits are idempotent (disable while pending, idempotency key for creates if the API supports it).

## 8. Permission-aware UI

- Read permissions from the real session/claims endpoint. No hardcoded `isAdmin = true`.
- Hide navigation to whole sections the role can never access; disable in-context actions
  with a tooltip or helper text explaining why and who can grant access.
- The API is the enforcement point. Handle 401 (re-authenticate, keep the return URL) and
  403 (permission-denied state for that region) distinctly.
- Do not send data to the client that the role may not see and then hide it with CSS.

## 9. Optimistic vs confirmed updates

| Mutation | Mode | Failure handling |
|---|---|---|
| Toggle, star, rename, reorder | Optimistic | Restore previous value, toast with cause and retry, announce via `aria-live` |
| Create row | Confirmed (or optimistic with a pending row marker) | Keep form input, show field errors |
| Delete reversible | Optimistic with undo window, or soft delete | Restore row |
| Delete irreversible, billing, permission change, sends email | Confirmed | Row-level pending, then success only after 2xx |

Never show "Saved" before the server responds. Never fake a save with a timeout.

## 10. State taxonomy per data region

| State | What to render |
|---|---|
| Loading, fast | Nothing (avoid flicker) for roughly the first 150–300 ms |
| Loading, slow | Content-shaped skeleton; once shown keep it roughly ≥ 300–500 ms |
| Loading, long and measurable | Determinate progress with label |
| Refetching | Keep current data, subtle indicator; do not blank the table |
| Empty: first use | Explain what appears here, primary action to create the first item |
| Empty: no results | Show active filters, "Clear filters" action |
| Empty: cleared | Confirmation and undo where possible |
| Error | Cause in plain language, retry, keep any filters; region-level, not page-level |
| Permission-denied | What is restricted and who can grant access |
| Disabled | Visible reason |
| Success | The data; for mutations, confirmation after server response |

Element states (default, hover, focus-visible, active, disabled, loading) apply to every
control inside these regions.

## 11. Review checklist

- [ ] Every region has an endpoint; no hardcoded data in production imports.
- [ ] KPIs: definition, period, timezone, source/freshness.
- [ ] Tables: sort semantics, filter chips, URL state, column priority at 375 px, bulk scope stated.
- [ ] Charts: titled by question, units, non-colour encoding, table/text alternative.
- [ ] Permissions enforced server-side; 401 and 403 handled distinctly.
- [ ] Optimistic updates roll back; no "Saved" before the server confirms.
- [ ] All states in section 10 present per region; screenshots captured.
- [ ] Tabular numerals; no CLS when data loads.
