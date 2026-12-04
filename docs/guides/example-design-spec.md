> Illustrative example: "Ledgerline" is a fictional product, written to show what a specific, approvable DESIGN.md looks like.

# DESIGN.md: Ledgerline

> Owner: design-director. Status: APPROVED (2026-11-30). Template: `.ship-anything/templates/DESIGN.md`.
> Tokens are normative; prose is guidance. Token source: `tokens/ledgerline.tokens.json` (DTCG
> 2025.10 format), exported to CSS custom properties in `src/styles/tokens.css`. Code cites token names only.

## Overview

- **Product and users:** Ledgerline is invoicing and payment follow-up for accounting firms of
  2–25 people. Daily users are bookkeepers and practice managers at a desk, on a 24–27" monitor
  beside a spreadsheet, in sessions of 1–3 hours, often at month end under deadline. Partners
  check overdue totals on a phone between client meetings.
- **Main job of the interface:** show which invoices need action today and let the user act on
  each in one or two steps, without losing their place in a long list.
- **The one feeling:** quiet precision.
- **Personality:** exact, unhurried, trustworthy.
- **Project type:** `saas-dashboard` (from `ship-anything route`).
- **References:**
  - Printed ledger paper: ruled rows, right-aligned figures, a single ink color for emphasis.
  - Stripe Dashboard payments list: right-aligned tabular amounts and a status column that
    reads with or without color.
  - Linear: keyboard-first list navigation (`j`/`k`, `x` to select) and a command menu.
- **Anti-references:**
  - Consumer budgeting apps with confetti, gradients and large illustrated empty states: they
    signal play, and our users are handling clients' money.
  - Generic admin templates with a stat-tile row over everything: our users act on rows, and
    four big numbers push the overdue list below the fold.
- **Generic-output check** (from `skills/frontend-design-direction/references/generic-output-check.md`):
  - Purple/indigo gradient: not used.
  - Near-black with acid accent: not used. Dark theme exists for late month-end sessions, with a muted green accent.
  - Cream + serif + clay: partly. Source Serif 4 is used only for the invoice document preview
    and PDF, because users compare the screen with what the client receives. The app background is
    cool paper white (`color.bg`), the accent is ledger green, never clay.
  - Glassmorphism, glow: not used.
  - Centred hero + three cards: not used (no marketing surface in this scope).
  - Everything in cards: not used. Lists use ruled rows; cards only for the invoice detail side panel.
  - Bento grid: not used.
  - Stat-tile row: one summary strip only (Overdue, Due this week, Paid this month), because each
    figure filters the list below when clicked.
  - Decorative eyebrows and numbered markers: not used.
  - One geometric sans everywhere: not used; IBM Plex Sans chosen for its tabular figures and
    distinct `1`/`l`/`I`.
  - Emoji icons, 3D blobs: not used. Scroll reveals and card hover lifts: not used.

## Colors

| Token (DTCG path → CSS) | Light | Dark | Use |
|---|---|---|---|
| `color.bg` → `--color-bg` | `#F7F8F6` | `#111614` | page background |
| `color.surface` → `--color-surface` | `#FFFFFF` | `#19201D` | list, panels, inputs |
| `color.text` → `--color-text` | `#1B2420` | `#E6ECE8` | primary text, amounts |
| `color.text-muted` → `--color-text-muted` | `#56625C` | `#A3AFA8` | labels, dates, metadata |
| `color.accent` → `--color-accent` | `#1F6B52` | `#5FC29B` | primary action, selected row marker, links |
| `color.on-accent` → `--color-on-accent` | `#FFFFFF` | `#0B1A13` | text on accent buttons |
| `color.accent-subtle` → `--color-accent-subtle` | `#E3F0EA` | `#1C3329` | selected row background |
| `color.danger` → `--color-danger` | `#B3261E` | `#FF8A80` | overdue, destructive |
| `color.success` → `--color-success` | `#2D6A36` | `#7BCF8A` | paid |
| `color.warning` → `--color-warning` | `#8A5A00` | `#F2B65A` | due within 7 days |
| `color.border` → `--color-border` | `#D5DAD6` | `#2C3632` | row rules (decorative) |
| `color.border-strong` → `--color-border-strong` | `#7D8782` | `#6B7771` | input and checkbox borders |
| `color.focus` → `--color-focus` | `#2251C9` | `#8AB4FF` | focus ring |

**Contrast results.** Computed with a Python script implementing the WCAG 2.x relative-luminance
formula (sanity-checked against known values: `#767676` on `#FFFFFF` = 4.54, white on black =
21.00). Thresholds: 4.5 normal text, 3.0 large text and non-text UI.

| Pair | Light | Dark | Needs | Result |
|---|---|---|---|---|
| text on bg | 14.94 | 15.26 | 4.5 | pass |
| text on surface | 15.91 | 13.85 | 4.5 | pass |
| text-muted on bg | 5.98 | 8.06 | 4.5 | pass |
| text-muted on surface | 6.37 | 7.31 | 4.5 | pass |
| accent (links) on surface | 6.40 | 7.65 | 4.5 | pass |
| accent on bg | 6.00 | 8.42 | 4.5 | pass |
| on-accent on accent (button label) | 6.40 | 8.26 | 4.5 | pass |
| text on accent-subtle (selected row) | 13.58 | 11.27 | 4.5 | pass |
| text-muted on accent-subtle | 5.43 | 5.95 | 4.5 | pass |
| accent on accent-subtle | 5.46 | 6.22 | 4.5 | pass |
| danger on surface | 6.54 | 7.27 | 4.5 | pass |
| danger on bg | 6.14 | 8.01 | 4.5 | pass |
| success on surface | 6.51 | 8.80 | 4.5 | pass |
| success on bg | 6.11 | 9.69 | 4.5 | pass |
| warning on surface | 5.93 | 9.18 | 4.5 | pass |
| warning on bg | 5.56 | 10.11 | 4.5 | pass |
| border-strong on surface (inputs) | 3.71 | 3.56 | 3.0 | pass |
| border-strong on bg | 3.48 | 3.92 | 3.0 | pass |
| focus on surface | 6.80 | 7.94 | 3.0 | pass |
| focus on bg | 6.38 | 8.75 | 3.0 | pass |
| border on surface | 1.42 | 1.33 | none | decorative only; never the sole boundary of a control |

Status is never color alone: every status shows a word ("Overdue 12 days") and an icon.

**Token file excerpt** (DTCG 2025.10 shapes; confirm against the pinned spec version before linting):

```json
{
  "color": {
    "ink":    { "$type": "color", "$value": { "colorSpace": "srgb", "components": [0.106, 0.141, 0.125], "hex": "#1b2420" } },
    "text":   { "$type": "color", "$value": "{color.ink}" }
  },
  "space":    { "4": { "$type": "dimension", "$value": { "value": 16, "unit": "px" } } },
  "duration": { "quick": { "$type": "duration", "$value": { "value": 120, "unit": "ms" } } }
}
```

## Typography

- **Families** (all SIL Open Font License 1.1, self-hosted from the Google Fonts releases):
  - Text and UI: **IBM Plex Sans** 400/500/600, `font-variant-numeric: tabular-nums` on every
    amount, date and invoice number. Fallback: `system-ui, sans-serif` with `size-adjust` tuned to
    limit layout shift.
  - Figures in exports and code-like IDs: **IBM Plex Mono** 400.
  - Invoice document preview and PDF only: **Source Serif 4** 400/600.
- **Scale** (ratio 1.2 from 16 px, rounded): `font.size.xs` 13 / `sm` 14 / `md` 16 / `lg` 19 /
  `xl` 23 / `2xl` 28 / `3xl` 33 px. Line height 1.5 for body, 1.25 for headings, 1.3 for table rows.
- **Weights:** 400 body, 500 labels and amounts, 600 headings and totals. No 700+.
- **Measure:** 60–72 characters for notes and emails; tables are exempt.
- **Numbers:** amounts right-aligned, currency symbol and code from the firm's locale via
  `Intl.NumberFormat`; negative amounts show a minus sign and `color.danger`, never parentheses alone.
- **Responsive:** page titles `clamp(23px, 2.2vw + 14px, 33px)`; body stays 16 px at every width;
  table text 14 px at ≥ 1024, list text 16 px below.

## Layout

- **Spacing** (base 4 px): `space.1` 4, `space.2` 8, `space.3` 12, `space.4` 16, `space.6` 24,
  `space.8` 32, `space.12` 48, `space.16` 64.
- **Grid:** 12 columns, gutter `space.6`, page margin `space.4` (< 768) / `space.8` (≥ 768).
  Content max width 1440 px; reading views 720 px.
- **Density:** compact for invoice and client lists (row height 40 px at ≥ 1024); comfortable
  for settings and forms (field gap `space.6`). Users can switch lists to comfortable (48 px rows).

### Breakpoints and responsive behaviour

| Width | Layout changes (what and why) |
|---|---|
| 320 | Minimum supported. Summary strip wraps to one figure per line; no horizontal page scroll. |
| 390 | Invoice table becomes a stacked list: client and amount on line 1, status and due date on line 2, because partners on phones scan "who owes what". Bulk actions move to a bottom bar shown after selection. Side navigation becomes a bottom tab bar (Invoices, Clients, Search, More). |
| 768 | Table returns with 4 columns (Client, Amount, Status, Due); invoice detail opens as a full-height sheet instead of a side panel, so the list stays at full width. |
| 1024 | Full table (adds Number, Issued, Last reminder); persistent left navigation (232 px); detail opens as a 400 px side panel next to the list so users keep their place. |
| 1440 | Content stops widening at 1440; extra width goes to margins, not to longer rows, to keep row scanning short. |

## Elevation & Depth

Structure comes from rules and spacing, not shadows. Level 0: page and lists, separated by
`color.border` rules. Level 1: side panel and sheets, `shadow.1` (0 1px 2px, ink at 12 %).
Level 2: menus, popovers and toasts, `shadow.2` (0 4px 16px, ink at 16 %). Dialogs add a scrim
(`color.text` at 40 % light / 60 % dark). Nothing else casts a shadow.

## Shapes

`radius.sm` 4 px for inputs, buttons, badges and checkboxes; `radius.md` 8 px for panels,
menus and dialogs; `radius.full` for avatars only. Table rows are square.

## Motion & Micro-interaction

- **Purpose:** feedback and orientation only. Motion confirms an action happened (row marked
  paid, reminder sent) or shows where something came from (panel slides from the selected row's side).
- **Tokens:** `duration.quick` 120 ms (hover, press, checkbox), `duration.base` 200 ms (panel,
  sheet, toast), `duration.slow` 320 ms (the one orchestrated moment). `easing.standard`
  `cubic-bezier(0.2, 0, 0, 1)` for entering, `easing.exit` `cubic-bezier(0.4, 0, 1, 1)` for leaving.
- **The one orchestrated moment:** when an invoice is marked paid, its status badge changes and
  the overdue total in the summary strip counts down over `duration.slow`.
- **Never animates:** amounts while loading, table sorting, page transitions, scroll position, skeletons
  (static, no shimmer).
- **Reduced motion:** all transitions become instant opacity changes at `duration.quick`; the
  total updates without counting.

## Voice & Content Strategy

Plain, specific and calm. Buttons start with a verb and name the object ("Send reminder", "Mark
paid"). Errors say what happened and what to do ("Reminder not sent: the client has no email.
Add one in Client details."). Empty states say why the list is empty and offer the next step.
Sentence case everywhere. Dates as "4 Dec 2026" in tables; relative ("in 3 days") only next to
due status.

## Components

- **Button:** primary (`color.accent` bg, `color.on-accent` text), secondary (`color.surface`,
  `color.border-strong` border), ghost (text only), danger (`color.danger`). Heights 32 (table
  toolbar) and 40 px; 44 px minimum at < 768. States: hover darkens 8 % via a token step;
  focus-visible 2 px `color.focus` ring with 2 px offset; active; disabled (text-muted, no
  pointer events, still focusable when it explains why via tooltip); loading keeps width and
  shows a 16 px spinner.
- **Input:** 40 px, `radius.sm`, `color.border-strong` border, label above, help text below in
  `color.text-muted`, error text in `color.danger` with icon, linked by `aria-describedby`.
- **Invoice table:** sticky header; checkbox column; amounts right-aligned in tabular figures;
  status badge = icon + word; row hover `color.bg`; selected row `color.accent-subtle` plus a
  3 px `color.accent` left marker; sort on Amount, Due and Client.
- **Summary strip:** three figures, each a button that filters the table; active filter shown
  with an underline in `color.accent` and `aria-pressed`.
- **Side panel / sheet, dialog, toast:** per Elevation; dialogs trap focus and return it;
  toasts announce politely and include Undo for "Mark paid" for 8 seconds.

## Do's and Don'ts

- **Rule: amounts align right** in tabular figures, everywhere.
- **Rule: one accent action per view.** Other actions are secondary or ghost.
- **Rule: status is word + icon + color**, never color alone.
- **Rule: keep the user's place.** Opening, closing or acting on an invoice never resets
  scroll, selection or filters.
- **Rule: no horizontal page scroll** at any supported width.
- **Rule: serif is for documents.** Source Serif 4 appears only on the invoice preview and PDF.
- **Don't** add tiles, charts or illustrations that do not filter or explain the list.

## Iconography and imagery

Phosphor Icons (MIT), regular weight, 16 px in tables and 20 px elsewhere, on a 4 px grid. No
illustrations in the app; empty states use a single 20 px icon and text. Firm logos on
invoices are user-uploaded, shown at a fixed 48 px height. Decorative icons get `aria-hidden`;
icons without visible text get an accessible name.

## Accessibility

WCAG 2.2 AA. Focus ring per `color.focus` on every interactive element. Targets ≥ 24×24 CSS px,
≥ 44×44 for primary touch actions below 768 px. Full keyboard operation of the invoice list
(`j`/`k`, `x`, `Enter`, `Esc`) with shortcuts listed under `?`. One `h1` per page; every input
has a visible label. Reduced motion per Motion.

## Approval

- Approved by design-director on 2026-11-30. Open risks: firm brand colors on invoice PDFs are
  user-supplied and may fail contrast; the PDF generator warns and offers the nearest passing shade.
- Rendered review (screenshots from frontend-qa-reviewer): pending, to be recorded under
  `reports/frontend-qa/<date>/critique.md`.
