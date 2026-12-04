# Design quality checklist: what an approvable DESIGN.md contains

Open this at step 11 of `frontend-design-direction`. Every item is answered **yes**, or marked
**n/a** with a reason. Any **no** blocks approval. Section names follow
`.ship-anything/templates/DESIGN.md`.

## Header

- [ ] Status line shows DRAFT, APPROVED (date) or REVISED vN (date, reason).
- [ ] Owner and the token source are named (file path, or "tables in this file").

## Overview

- [ ] Users described concretely: role, setting, device, frequency, state of mind.
- [ ] The interface's main job is stated in one sentence.
- [ ] The one feeling (2–3 words) and a three-word personality.
- [ ] 2–4 references, each with the specific thing borrowed.
- [ ] 2+ anti-references, each with why.
- [ ] Generic-output check answered item by item (`generic-output-check.md`).
- [ ] Project type from `ship-anything route` recorded.

## Colors

- [ ] Semantic tokens for at least: bg, surface, text, text-muted, accent, on-accent, border,
      a 3:1 border for inputs, focus, danger, success, warning.
- [ ] Values for light and dark (or a stated reason for a single theme).
- [ ] Every text/background pair has a ratio to two decimals and passes: ≥ 4.5:1 normal text,
      ≥ 3:1 large text (≥ 24 px, or ≥ 18.66 px bold).
- [ ] Non-text UI that must be perceived (input borders, focus ring, icons that carry meaning)
      ≥ 3:1 against adjacent colors. Decorative dividers are labelled decorative.
- [ ] Tool or script used is named.
- [ ] Meaning never depends on color alone (status has text or icon too).

## Typography

- [ ] Families for display, text and mono (as needed) with source and license; fallbacks listed.
- [ ] Scale with sizes per step, line heights, weights in use, tracking where changed.
- [ ] Reading measure (characters per line) for long text.
- [ ] Number rules where figures matter (tabular figures, alignment, formatting locale).
- [ ] Responsive rule: clamp ranges or per-breakpoint sizes.

## Layout

- [ ] Base unit and spacing scale as tokens.
- [ ] Grid: columns, gutters, margins and container widths per breakpoint.
- [ ] Density stated (comfortable / compact) and where each applies.
- [ ] Breakpoint table: every row says what changes and why, at 390, 768, 1024 and 1440 at least.
- [ ] Minimum supported width stated (320 for dense layouts).

## Elevation & Depth / Shapes

- [ ] Border vs shadow strategy; elevation levels and what each one means.
- [ ] Radii scale and where each step applies.

## Motion & Micro-interaction

- [ ] What motion is for in this product, and what never animates.
- [ ] Duration and easing tokens.
- [ ] Reduced-motion behaviour for every animated element type.

## Voice & Content Strategy

- [ ] Tone in a sentence, button-verb rule, error-message pattern, capitalisation rule.

## Components

- [ ] Each core component lists variants and states (default, hover, focus-visible, active,
      disabled, loading, error) using token names, not raw values.
- [ ] Touch targets ≥ 24×24 CSS px everywhere, 44×44 for primary touch actions.

## Do's and Don'ts

- [ ] At least five named rules an implementer or reviewer can cite.

## Accessibility

- [ ] WCAG 2.2 AA target; focus style token; heading and label rules.

## Approval

- [ ] Approved by design-director with date and open risks.
- [ ] Decision logged in `.ship-anything/state/decisions.md`.
- [ ] Placeholder for the rendered review (path, date, result) present.

## Smell test (answer honestly)

- Would this DESIGN.md read wrong if the product name were swapped for a competitor's?
- Could an implementer build a list page, a settings page and an empty state from it
  without asking a question?
- Is there a single value in a component spec that is not a token?
