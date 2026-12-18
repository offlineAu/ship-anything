# Exemplar review

Review of the three supplied briefs in `exemplars/` (reviewed 2026-12). Checks were done by
hand against the briefs' own numbers; none was compared with a rendered build, and the
assets were not fetched. Use this file as the lint for a new brief.

## Shared structure (invariants)

All three open with a one-paragraph summary and a stack constraint, then assets, fonts,
tokens, a 1440 × 900 scaling system, measured layers, motion, controls, responsive rules and
reduced motion. They use a centred design frame with one unit plus a separate edge-pinned
UI unit, "never slice the sheet" crops, numeric tables per element, and white text.
Differences: exemplar 1 drives motion from a measured table, 2 from closed-form WAAPI curves,
3 from photo plates and a speed-ramped video inside a state machine.

## What to copy (patterns, not content)

- Design frame plus one scale unit; separate unit for fixed UI.
- Sprite-sheet crops with the formula stated (percent form is sturdier).
- Layer sandwiches (a layer between two halves of a headline) with an explicit z-order.
- Formula-driven text fitting with the arithmetic shown.
- Tables of delay, duration, motion and easing for the load sequence, plus failsafes.
- One state table with a busy lock for input-driven pages.
- Per-mode pose maths for a camera frame, with a separate mobile pose.

## Defects to avoid, by exemplar

### 01 Blendy slider
- Smoothstep between 15 measured knots has zero slope at every knot; the 0.546 to 0.62
  segment jumps coverage 0.246 to 0.825 in about 70 ms. Use piecewise-linear or monotone
  cubic interpolation, and say how the table was measured.
- The parallax finish is vague: "t keeps counting past 1" is vestigial because k reaches 1
  at t ≈ 0.92, before the 970 ms end.
- Mobile: "nudged 8 px" has no unit context; many fruit pieces would be clipped; landscape
  viewports between 700 and 820 px wide are unspecified.
- Autoplay runs longer than 5 s with no pause control and keeps running under reduced motion.
- White text on the yellow backdrop is roughly 1.4:1; only a text shadow is offered.
- Third-party image proxy and unverifiable font URLs; "one HTML file" conflicts with local
  WOFF2 files unless fonts are embedded.
- Random bob durations and delays make screenshot comparison inexact.
- No evidence tags and no acceptance section tied to measurement.

### 02 Berrywell split-word slider
- `y0` is in px while `L` is in frame units; the implementer must convert by `f`.
- "Previous" has no formula for the new bowls arriving from above.
- "Peek in at about 0.15 s" does not fit the stated 120 ms delay and curve (about 68% of the
  travel is done by then).
- `--c` switches at 470 ms while the background is still fading until 700 ms.
- The media query uses commas as OR: a near-square portrait window stays desktop, and
  844 × 390 is stacked here but desktop in exemplar 1. At 844 × 390 the stacked page scrolls,
  which breaks "nothing overflows".
- The name stays "Berry Bowl / Ruby" on every slide while the bowls' aria-labels change.
- Autoplay is off under reduced motion here, on in exemplar 1.
- Wheel gating (380 ms quiet, 520 ms cadence) will probably double-step during trackpad
  inertia; it also needs a non-passive listener.
- `viewport-fit=cover` without safe-area insets; two failsafes (2.5 s, 5 s) not distinguished.
- The proxy returns 2600 px wide while the crop maths assumes a 3504 px source; only Google
  Fonts CSS URLs are given, so self-hosting needs a download step.

### 03 Haldoren laptop dive
- Quality comes from the generated assets; every registered number (screen rectangle,
  crop offsets, badge card) breaks if the assets are regenerated, and the assets are not
  included.
- `max(1.2, ...)` in the playback-rate formula is dead code (the minimum is 1.8); the clip
  plays in about 1.70 s, close to the stated 1.72 s.
- Two layers share z 6 (script and video); order depends on the DOM.
- `textLength` with `lengthAdjust` overrides the −6 px letter-spacing; at 1440 × 900 the
  wordmark is squeezed about 10% horizontally.
- Very wide viewports (for example 2560 × 900) crop the laptop out of the hero.
- Mobile formulas name `navH` and `uiBottom` the wrong way round.
- `--n` has no floor, so nav text can fall to about 7 px at 844 × 390.
- Hero mask is hard-edged; the unmasked cutout extends above the frame.
- "Do not download or re-host" conflicts with the blob fetch and self-hosted fonts;
  `crossOrigin='anonymous'` needs CORS on the video host and is probably unnecessary.
- Case videos are third-party previews with no licence stated; the man is AI-generated and
  the brief says "no real people" without saying so.
- Input: a 900 ms wheel lock does not stop trackpad inertia; Firefox line-mode deltas pass
  the 18 threshold; touch ignores axis dominance; Space and arrow handlers must ignore
  focused buttons and links; hidden buttons stay focusable; case changes are not announced;
  `contacts` and `discuss` link nowhere; no handling for a rejected `play()`; resize
  during a transition is unspecified.
- No acceptance checklist and no evidence section.
- Three full-size masked layers plus blur is a performance risk on mobile.
- A 720p video frame matched to a 2048 px still may show a sharpness pop.

## Policy defaults (used unless the brief says otherwise)

- Autoplay: pausable, stops under reduced motion, never longer than 5 s without a control.
- Reduced motion: no timeline, no bobbing, state changes swap instantly; gestures still work.
- Randomness: seeded or tabulated.
- Third-party hosts: allowed only with a verified licence and a local fallback.
- Units: every offset names its unit; frame-unit and px values are never mixed in one formula.
- Floors: 11 px text, 24 px tap targets.
- Boundary tests: every media query is probed on both sides.

## Pre-handoff lint (answer each for a new brief)

1. Is every number tagged or a stated assumption?
2. Do all sections agree on units, breakpoints and timings?
3. Is every z-index unique where order matters?
4. Does every curve have an interpolation rule and an exact end value?
5. Are interrupt, cleanup and both directions specified?
6. Are assets verified, licensed and given a local fallback?
7. Do motion, autoplay and contrast follow the policy defaults?
8. Are acceptance probes numeric, with named viewports and boundary cases?
9. Are unknowns listed rather than guessed?
