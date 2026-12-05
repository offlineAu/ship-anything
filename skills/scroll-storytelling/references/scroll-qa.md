# Scroll storytelling QA

What `frontend-qa-reviewer` (or whoever verifies) must check before a scroll story is
accepted. Each check needs evidence: a screenshot or video path, a trace, or command
output. Record the browser, viewport and throttling for every result.

## Checks

| # | Check | How | Pass when |
|---|---|---|---|
| 1 | Forward scroll | Screenshot at each scene-table boundary (0%, row ends, 100%) | Each matches its row in the scene table |
| 2 | Reverse scroll | Scroll to the end, then back to each boundary; screenshot again | Same as forward at every boundary; no stuck or doubled elements |
| 3 | Jump and resume | Load with a hash or `scrollTo` mid-story; reload mid-story | Correct state for that position, no replay from the start |
| 4 | Resize | Resize between desktop and mobile widths, and rotate a mobile emulation | Pins and progress recompute; no gaps, overlap or wrong start points |
| 5 | Reduced motion | Emulate `prefers-reduced-motion: reduce` | Static frames shown in order; no scrub, pin or smoothing; all content readable |
| 6 | No JS | Disable JavaScript | All story content visible in order |
| 7 | No WebGL | Disable WebGL or force context loss | Poster/static frames replace the canvas; no blank areas or errors |
| 8 | Input methods | Wheel, trackpad, touch (mobile emulation), Space/Page Down/arrows, in-page anchor links, Tab through focusable content | Page always moves; focus never lands on hidden or off-screen content; no scroll trapping |
| 9 | Reachability | From the top, reach the footer and CTA with keyboard and with a single fast fling | Nothing requires finishing the sequence to reach content |
| 10 | Route change | Navigate away and back twice in an SPA | No duplicated triggers, listeners or canvases; memory returns near baseline |
| 11 | Mobile fps | DevTools Performance, mobile emulation, 4–6× CPU throttle, scroll the whole story | Frame budget met, or dropped frames reported with the trace path |
| 12 | Layout shift | Performance trace or `web-vitals` during load and scroll | No CLS introduced by the story (≤ 0.1 overall) |
| 13 | Production build | Inspect the built page | No debug markers or dev overlays |

## Automation hints

- Playwright: `page.mouse.wheel(0, delta)` or `page.evaluate(() => window.scrollTo(0, y))`,
  then wait for the frame (`page.waitForFunction` on a progress attribute the app exposes,
  or two `requestAnimationFrame` ticks), then screenshot. Avoid fixed sleeps.
- Reduced motion: `page.emulateMedia({ reducedMotion: 'reduce' })`.
- No JS: a context with `javaScriptEnabled: false`.
- Store screenshots as `<section>-<pct>-<forward|reverse>.png`, open each one, and describe it.
- Visual baselines for key frames belong in `visual-regression`; keep animations paused or
  progress-pinned when capturing them.

## Report

List each check with pass/fail, evidence path, environment, and for failures the scene
table row affected and a proposed fix contract.

## Added after an independent review of a motion-heavy build
- **Run axe in the default (animated) mode, not only under reduced motion.** Text revealed by scroll often sits at
  very low opacity until its beat; a visitor who pauses mid-reveal sees it, and `color-contrast` fails (e.g. words at
  0.15 opacity measured 1.5:1). Test at several scroll positions, after the intro. Fix by keeping unrevealed text
  above a legible opacity, or reveal with transform and a mask instead of near-zero opacity.
- **Focus after every transition:** skipping an intro, submitting a form whose button disables itself while busy, and
  page-transition curtains all dropped focus to `<body>` in a real build. Move focus to a sensible element explicitly.

