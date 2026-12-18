---
name: exact-recreation-briefs
description: >-
  Writes and consumes pixel-exact build briefs for hero sections, sliders, scroll-driven
  pages and other motion-heavy single screens: design frame and scaling unit, asset crop
  maths, per-element numeric tables, measured or closed-form motion curves, load timeline,
  state and input model, responsive and reduced-motion rules, and numeric acceptance
  probes, with observed/inferred/unknown tags. Ships three maintainer-supplied exemplar
  briefs (slider, split-word slider, scroll state machine) and a review of their flaws.
  Use when a design agent must hand a frontend or motion agent a precise recreation or
  premium-motion brief, or when an implementer receives such a brief and must validate it.
license: MIT
metadata:
  category: design
  version: "0.1.0"
  agents: [design-director, frontend-agent, motion-agent, frontend-qa-reviewer]
---

# Exact recreation briefs

## Purpose

Turn a design direction or an authorized reference into a brief precise enough that a
different agent builds the same screen, and give the builder a way to check the brief
before building. The exemplars show the target level of specificity; the review shows
where even good briefs leave an implementer guessing.

## When to use

- A design agent hands off a hero, slider, split-headline, photo-plate or scroll-driven
  screen where geometry and motion timing matter.
- A user supplies or asks for an "exact", "pixel-perfect" or "match this reference" build.
- An implementer receives a brief with tables of numbers and must validate it first.

Do not use when:
- The screen is a standard app page and `DESIGN.md` tokens suffice — use
  `frontend-design-direction` and `frontend-development`.
- The target is a third-party product the user is not authorized to reproduce — write an
  original design brief from observations (`reference-inspection`), not an exact copy.
- No reference, assets or measurements exist yet — collect evidence first.

## Inputs

- The approved direction (`DESIGN.md`), the request, and any reference captures with their
  capture conditions (viewport, browser, scroll position, state).
- The asset inventory: source, dimensions, format, transparency, licence or permission.
- The stack: a single HTML file only if the user asked for it; otherwise the project's own.

## Procedure

1. **Pick the type.** `slider` (self-advancing or arrow-driven slides), `split-word`
   (headline cut around a product layer, sampled curves) or `state-machine` (input-driven
   states, photo plates, video as camera). Read only the closest exemplar from
   `references/exemplars/`, not all three.
2. **Collect evidence and assets.** Tag every value Observed (with a pointer), Inferred
   (with the reason) or Unknown. Verify each asset URL or file and its dimensions; never
   invent a host, a font file or a measurement.
3. **Draft from the template.** Fill `references/brief-template.md` for the chosen type.
   Show the arithmetic for derived numbers (crop percentages, cap-line placement, fit
   scales) so a reader can recompute them.
4. **Define motion as data.** Give each move as a measured table with an interpolation
   rule, or a closed-form formula with its end value forced exactly. State units for every
   offset (px versus frame units) and say what runs on interrupt and on cleanup.
5. **Specify states and input.** One state table, the lock rule, every trigger (wheel,
   touch, key, click) with thresholds, focus behaviour and what is announced.
6. **Lint the draft** against `references/exemplar-review.md`. Resolve or list each
   applicable pitfall; do not ship a brief with silent contradictions.
7. **Write acceptance probes.** Numeric checks at named viewports (bounding boxes, computed
   values, timings) plus boundary viewports for every media query.
8. **Hand off.** Save the brief under `docs/design/briefs/<name>.md` and list it in the
   task contract `inputs`. Name the exemplar used as a reference so the implementer can
   open it by path.
9. **Consumer side.** Before building, the implementer reads the brief, lists unknowns and
   assumptions in the agent report, flags contradictions to the orchestrator, builds the
   slice, then runs the probes. It does not silently fill a gap.

## Decision rules

| Situation | Action |
|---|---|
| Assets are not supplied or cannot be verified | List them as Unknown; propose local placeholders; do not guess URLs |
| A third-party host or proxy is the only asset source | Record licence and availability risk; require a local fallback |
| Brief conflicts with accessibility (contrast, autoplay, focus) | Fix in the brief or flag it; accessibility wins over exactness |
| Two sections contradict (units, breakpoints, timings) | Stop and ask the author; record the resolution |
| The frame, units or breakpoints differ between slides or modes | Add a boundary-viewport probe for each |
| The user asked for one HTML file but the repo has an app structure | Follow the repo; note the deviation |
| A number cannot be measured | Give a range and label it Inferred |

## Tools

- `references/brief-template.md` — canonical section template with the type switch.
- `references/exemplars/` — three supplied briefs, verbatim: `01-blendy-slider.md`,
  `02-berrywell-split-word.md`, `03-haldoren-laptop-dive.md`.
- `references/exemplar-review.md` — defects and ambiguities found in the exemplars, the
  invariant patterns, and the repo's default policies.
- `reference-inspection` for evidence capture; `motion-design` for motion tokens;
  `responsive-design` for breakpoints; `visual-regression` for screenshot comparison.

## Quality standards

- Every exact value has an evidence tag or is a stated assumption.
- Derived numbers show their arithmetic; units are explicit everywhere.
- Motion is reproducible: a table plus interpolation rule, or a formula with exact end value.
- Randomness is seeded or tabulated so a comparison can be exact.
- Exemplar hosts, asset URLs, fonts and copy are never reused for another product.
- Reduced-motion, mobile and keyboard behaviour are written, not implied.

## Common failures

- Copying an exemplar's asset URLs, brand names or copy into a new product.
- Smoothstep between measured knots, which stalls the motion at every knot.
- Mixed units (px with frame units) in one formula.
- Two layers at the same z-index, so order depends on the DOM.
- Media queries that disagree with another section at the same viewport.
- A "never re-host" rule beside a self-hosting or blob-fetch requirement.
- Autoplay with no pause control, or autoplay running under reduced motion.
- No acceptance section, or one that says "looks right".

## Outputs

- `docs/design/briefs/<name>.md` in the template's section order, with an Unknowns section.
- For implementers: an assumptions list and probe results in the agent report.

## Done when

- The brief passes the lint in `exemplar-review.md`, or each open item is listed.
- Assets, units, curves, states, input and probes are all specified or marked Unknown.
- The implementer's report lists its assumptions and the probe results with commands run.
