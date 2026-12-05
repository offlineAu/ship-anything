---
# Copy to reference-intelligence/analyses/<id>.md. Keep descriptions original and concise.
# Never paste page copy, assets or screenshots. Screenshots stay in .ship-anything/cache (gitignored).
# EVIDENCE RULE (checked by `refs validate`): every line starting with "Observed" ends with a pointer, e.g.
#   Observed (inspector): body font Inter 16px [evidence: inspection.json visual.desktop.body; desktop-fold.png]
#   Observed (docs, paraphrased): sort indicator on the active column only [evidence: docs https://example.com/table]
# Anything not backed by saved data, a screenshot you looked at, or a doc URL is "Inferred", never "Observed".
id: <kebab-case id matching the catalog entry>
product: <product name>
url: <https://...>
category: <key of reference-intelligence/schemas/taxonomy.yaml>
reference_type: <production-app | marketing-site | visual-inspiration | workflow-reference | technical-reference | motion-reference | component-reference>
source: <curated | official-site | official-docs | user-provided | agent-discovered | ...>
date_inspected: <YYYY-MM-DD>
---

# <Product name>: reference analysis

## Overview

| Field | Value |
|---|---|
| Product name | |
| URL | |
| Category / subcategory | |
| Reference type | |
| Source | |
| Date inspected | |
| Inspection method | inspector script / manual browser / public demo / docs / user-provided |
| Robots / policy check | allowed / not applicable (reason) |

## Availability and coverage

- Desktop: <observed | not seen>. Mobile: <observed | not seen>. Tablet: <observed | not seen>.
- Access level: <public | public-demo | docs-only | login-required>.

| Screen or page | Status (observed / inferred / not seen) | Surface and basis |
|---|---|---|
| | | |

## Visual characteristics

Palette roles, type (families, scale, weights), spacing rhythm, radius and shadow language, density,
imagery style. Quote measured values; say which came from the inspector.

## Layout patterns

## Interaction patterns

## Functional workflows

Task flows seen end to end (applications). Say where a step was inferred.

## Motion techniques

Label "observed (sampled)" or "observed (live)". Duration, easing, trigger (scroll-linked, scroll-triggered,
hover, load), reduced-motion handling.

## Technical stack (verified only)

| Technology | Evidence |
|---|---|
| | |

Inferred hypotheses (not facts): <list or none>.

## Useful components

## Strengths

## Weaknesses

## What can be learned

## What should NOT be copied

Logos, illustrations, photography, copy, exact layout composition, proprietary typefaces, code,
anything protected or distinctive to the brand.

## Relevance to the current project

Which task, audience and constraints this reference serves, and where it does not fit.

## Implementation guidance

Observed -> Lesson -> Do / Don't. One block per pattern.

### <Pattern name>
- **Observed:**
- **Lesson:**
- **Do:**
- **Don't:**

## Not verified

What this inspection could not establish (states, devices, flows, field performance, internals).

---

## Example (fictional, for illustration only)

> Product "Brewline", a fictional café POS. Not a real reference; values are invented to show the format.

**Overview.** id `brewline-example`; category `pos`; reference_type `production-app`; source `official-docs`;
inspected 2026-12-05 via a public demo and documentation walkthrough; access `public-demo`.

**Coverage.** Desktop (tablet-sized) observed in the demo; mobile not seen.

| Screen | Status | Surface and basis |
|---|---|---|
| Main sales screen | observed | public demo, 2026-12-05 |
| Modifiers | observed | public demo |
| Refund or void | inferred | docs page describes a manager PIN step; not seen live |
| Reports | not seen | no demo data |

**Visual characteristics.** Warm neutral background, one saturated action colour reserved for "Charge",
large rounded tiles (about 16px radius), 20px minimum gaps, numerals in a tabular face. (Illustrative.)

**Technical stack (verified only).** None identified. Hypothesis, not fact: component library with utility CSS.

**What can be learned.** One persistent cart column keeps totals visible while browsing categories.

**What should NOT be copied.** Its tile illustrations, wordmark and exact tile grid composition.

**Implementation guidance**
### Persistent cart with a single primary action
- **Observed:** Cart column stays fixed on the right; "Charge" is the only filled button on screen.
- **Lesson:** Reserving one accent for the commit action reduces mis-taps in a fast-paced setting.
- **Do:** Keep totals and the primary action visible at all times; size touch targets for gloved or hurried use.
- **Don't:** Reuse the accent colour on secondary tiles; don't copy the tile art or palette.

**Not verified.** Offline behaviour, receipts, permissions, mobile layout.
