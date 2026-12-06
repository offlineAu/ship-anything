# DESIGN.md: <product>

> Compatibility: Overview through Do's and Don'ts use the google-labs-code/design.md section names and order, unnumbered (spec `alpha`, @db977b3); Breakpoints sit inside Layout; Iconography, Accessibility and Approval are SHIP ANYTHING extensions placed after Do's and Don'ts; tokens may also be given as a fenced `yaml` block using DTCG-style `{group.token}` aliases.

> Owner: design-director. Status: DRAFT | APPROVED (date) | REVISED vN (date, reason).
> The single source for visual decisions. Tokens are normative; prose is guidance. Code and specs
> reference token names, never raw values. Token source: <tables in this file | path to token files>.
> Skill: `frontend-design-direction`. Checklists: `skills/frontend-design-direction/references/`.
> Worked example: `.ship-anything/templates/DESIGN.example.md`.

## Overview
- **Product and users:** who uses it, where, on which devices, in what situation.
- **Main job of the interface:** one sentence.
- **The one feeling:** the single impression the interface must leave (e.g. "calm control").
- **Personality (3 words):**
- **Browser support policy:** default Baseline widely available; write overrides here (e.g. "Safari 17.4+", "no polyfills", "allow Newly available features if feature-detected"). `modern-web-platform` reads this line.
- **Project type (from `ship-anything route`):**
- **References (2–4):** product or site, and what specifically to borrow.
- **Anti-references (2+):** what this must not look like, and why.
- **Generic-output check:** for each common pattern used (gradients, card rows, glass, glow,
  centred hero, oversized headings), the reason it fits this brief, or "not used".

## Colors
| Token | Light | Dark | Use |
|---|---|---|---|
| `--color-bg` | | | page background |
| `--color-surface` | | | cards, panels |
| `--color-text` | | | primary text |
| `--color-text-muted` | | | secondary text |
| `--color-accent` | | | primary action, active state |
| `--color-on-accent` | | | text and icons on accent |
| `--color-danger` / `--color-success` / `--color-warning` | | | status |
| `--color-border` | | | dividers (decorative) |
| `--color-border-strong` | | | input borders (≥ 3:1) |
| `--color-focus` | | | focus ring (≥ 3:1) |

Contrast results (tool + ratios) for every text/background pair, in both themes:

## Typography
- Families (source and license): display / text / mono.
- Type scale (ratio, sizes per step), line heights, weights, tracking.
- Responsive type rules (clamp ranges or per-breakpoint sizes).

## Layout
- Base unit and spacing scale.
- Grid: columns, gutters and margins per breakpoint; container widths.
- Density: comfortable vs compact (dashboards).

### Breakpoints and responsive behaviour
| Width | Layout changes (what moves, collapses or disappears, and why) |
|---|---|
| 390 | |
| 768 | |
| 1024 | |
| 1440 | |

## Elevation & Depth
Border vs shadow rules; elevation levels and what each one means.

## Shapes
Radii scale and where each applies.

## Motion & Micro-interaction
Principles (what motion is for here), duration and easing tokens, what animates and what
never does, scroll and 3D behaviour if any, reduced-motion alternatives.

## Voice & Content Strategy
Tone, button-verb rule, error-message pattern (cause + recovery), empty-state pattern,
capitalisation, number/date/currency formatting.

## Components
Buttons (variants, sizes), inputs and forms, cards and surfaces, navigation, tables, dialogs,
toasts. For each: anatomy, variants, and states (default, hover, focus-visible, active,
disabled, loading, error), using token names.

## Do's and Don'ts
Named rules that reviews can cite, e.g. "Rule: one accent action per view". At least five.

## Iconography and imagery
Icon set and size grid; illustration and photography rules; image aspect ratios; alt-text rules.

## Accessibility
WCAG 2.2 AA target; focus style; touch targets; reduced motion; content rules (headings, labels).

## Approval
- Approved by design-director on <date>; open risks:
- Rendered review (screenshots from frontend-qa-reviewer): <path, date, result>
