# Exact-recreation brief template

Derived from three maintainer-supplied exemplars (`exemplars/`). Keep the section order; drop
a section only when its type does not apply. Replace bracketed fields with observed or
supplied facts, and keep Unknown items visible.

Types: **slider** (S), **split-word** (W: S plus a layered headline and sampled curves),
**state-machine** (M: input-driven states, photo plates, video as camera).

Tag convention: `[O: pointer]` observed, `[I: reason]` inferred, `[U]` unknown.

```text
# [Name] — [one-line screen description]: build brief

[Summary: the visual in two or three sentences; the motion in one; the stack constraint.
 State "fictional brand" only if true. State the stack the repo uses.]

## 1. Assets            (all types)
- Table: key, source (URL or path), dimensions, format, transparency, licence/permission,
  verified (how and when).
- Crop or placement formula with arithmetic (pixel form or percent form). Percent form
  survives a proxy that changes pixel size, but needs a fixed aspect ratio: state it.
- Fallback for every third-party host. No unverified hosts.

## 2. Fonts             (all types)
- Family, weight, role, source file, display strategy, preload list. Self-hosting needs a
  download step: say who performs it.

## 3. Tokens            (all types)
- Colours (with contrast checks for text on each backdrop), shadows, derived colours (state
  the colour-mix or formula), body rules (overflow, touch-action).

## 4. Scaling units     (all types)
- Design frame size, the single unit and its formula, the separate UI unit with clamp or
  floor, and the stacked/mobile unit. Say which elements use which.
- Minimum text size and tap-target size.

## 5. Layers and layout (all types)
- Z-order table with no ties.
- Per-element table: x, y, w, h, rotation, mirror, layer, evidence tag.
- Text fitting rule, if any, with arithmetic for each variant.

## 6. Idle motion       (S, W)
- Amplitude, duration range, delay range; seed or table so results are reproducible.

## 7. Motion engine     (S, W, M)
- Curve definitions: measured table plus interpolation rule, or closed form with exact end.
- Sampling helper if keyframes are generated (step, easing between samples).
- Units for every offset (px or frame units).

## 8. Load timeline     (all types)
- Table: element, delay, duration, motion, easing. Hidden-state class and failsafe timers
  (name each failsafe and what it does).

## 9. State transitions (S, W, M)
- State table: states, triggers, locks, interrupt rule, cleanup list.
- Both directions of every transition, with formulas.
- Autoplay arithmetic if present.

## 10. Input model      (M, and S with gestures)
- Wheel (units, thresholds, lock, inertia handling), touch (axis dominance, distance), keys
  (what happens when a button has focus), pointer, click.
- Focus order, what is announced on state change, which controls are inert when hidden.

## 11. Responsive or stacked layout (all types)
- Media queries with the exact boolean logic. Per-mode units and offsets with units stated.
- Boundary-viewport list: each side of every query.

## 12. Reduced motion   (all types)
- What stops, what stays, whether autoplay runs (repo default: it does not), whether
  gestures animate.

## 13. Accessibility    (all types)
- Contrast on every backdrop, focus-visible, autoplay pause control (needed above 5 s),
  aria for live regions and hidden slides, link destinations.

## 14. Acceptance probes (all types)
- Numeric checks at named viewports: bounding boxes, computed styles, timings.
- Screenshot comparison points and the capture conditions.

## 15. Evidence and unknowns (all types)
- Tag summary per section, open questions, assumptions the implementer may make.
```
