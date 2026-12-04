# Scroll architecture

Loaded from `scroll-storytelling` when planning or building. Concepts credited in the
skill's Attribution line; the text here is our own.

## 1. Scene table (write before code)

| # | Scroll range | What changes | Why (message) | Reduced-motion frame | Mobile variant |
|---|---|---|---|---|---|
| 1 | 0–15% of section | Product fades in, centred | Introduce the object | Static hero image | Same, smaller |
| 2 | 15–45% | Camera orbits 90°, label A appears | Show the hidden side | Image of side view + label A | Two still frames, no orbit |
| 3 | 45–80% | Exploded view, parts labelled | Explain the internals | Exploded diagram | Diagram, no animation |
| 4 | 80–100% | Reassemble, CTA pinned | Hand off to action | Assembled image + CTA | CTA, no pin |

Rules: ranges are contiguous and don't overlap; every row has a message; every row has a
reduced-motion frame; the last row ends on readable content, not a blank or a loader.

## 2. Progress model

- Each section exposes one progress value `p` in 0–1, computed from cached offsets:
  `p = clamp((scrollY - sectionTop) / (sectionHeight - viewportHeight), 0, 1)`.
- Rows map sub-ranges of `p` to local progress: `local = clamp((p - start) / (end - start), 0, 1)`.
- Everything visual is a pure function of `local`. This makes reverse scroll correct by
  construction: there is no "played" state to undo.
- Cache `sectionTop`, `sectionHeight` and `viewportHeight` on load, on resize (debounced)
  and after fonts/images settle. Never call `getBoundingClientRect` inside the scroll path.
- When a DOM box and a WebGL object must line up, round both values the same way
  (`Math.round` on the same input) or they drift half a pixel apart.

## 3. One driver

| Project has | Driver |
|---|---|
| GSAP | `gsap.ticker`; if Lenis is also used, Lenis is advanced from the ticker (`autoRaf: false`, `gsap.ticker.add(t => lenis.raf(t * 1000))`, `gsap.ticker.lagSmoothing(0)`, and `lenis.on('scroll', ScrollTrigger.update)`) |
| Lenis without GSAP | Lenis's own raf; other code subscribes to `lenis.on('scroll', …)` |
| R3F | `useFrame`; read progress from a ref, never from React state |
| None | One shared `requestAnimationFrame` scheduler; components register callbacks |

Check the installed versions' docs for exact option names before wiring.

## 4. Pinning

- Structure: `<section style="height: 300vh"><div style="position: sticky; top: 0; height: 100vh">…</div></section>`.
- Ancestors: `overflow: clip` instead of `overflow: hidden` (hidden creates a scroll
  container and breaks sticky). Check `transform` or `contain` on ancestors too.
- Use `100svh`/`100dvh` thoughtfully on mobile where the URL bar resizes the viewport;
  prefer `svh` for pin heights to avoid jumps.
- JS pinning (ScrollTrigger `pin`) only when sticky can't express it; record why.

## 5. Lenis integration rules (only when justified)

- One instance per page; include the library's recommended CSS.
- Leave touch scrolling native unless there's a tested reason to change it.
- Nested scroll areas (modals, menus, code blocks) opt out so they scroll natively.
- SPA navigation: stop inertia before the route changes, reset scroll before the router
  restores position, and lock or stop during long page transitions; start again after.
- Reduced motion: turn smoothing off but keep the scroll-sync callbacks running so
  scroll-linked state still updates.
- Anchor links and keyboard scrolling must still work; test them.

## 6. Image-sequence scrolling

- Frames: AVIF/WebP, sized for the display box at the clamped DPR, not source resolution.
- Memory: a decoded frame costs about width × height × 4 bytes. 150 frames at 1920×1080 is
  roughly 1.2 GB decoded, which mobile browsers won't hold. Keep a window of decoded frames
  around the current one and close the rest (`ImageBitmap.close()`).
- Preload in stages: first frame (as the poster and LCP-safe image), then every 8th, every
  4th, then the rest, so scrubbing is coarse-but-correct early. Load only when the section
  is near the viewport.
- Draw to one `<canvas>` with `drawImage` from the nearest loaded frame; size the canvas
  backing store to `cssSize × min(devicePixelRatio, 2)`.
- Mobile: fewer frames (every 2nd or 3rd) and smaller dimensions, or a short muted video
  with a poster. Scrubbing `video.currentTime` needs an all-keyframe encode to avoid stalls.
- Fallback: the poster frame plus the scene table's static frames.

## 7. Scroll-linked Three.js / R3F scenes

- Scroll progress writes to a ref or store; the render loop reads it. No React re-render per scroll event.
- Map rows to scene state: camera position/target, object transforms, material uniforms,
  and animation clips scrubbed by setting time (`action.time = local * clip.duration`
  with the action paused, or `mixer.setTime`).
- Damp toward the target value in the frame loop for smoothness instead of adding a
  second smoothing library.
- Pause rendering when the canvas is offscreen (IntersectionObserver → stop the loop, or
  R3F `frameloop="demand"` and `invalidate()` on progress change).
- Budgets, disposal, DPR and no-WebGL fallback follow `threejs-production`.

## 8. Cleanup checklist

- Every trigger, timeline, observer and listener created in a component is reverted on unmount
  (`useGSAP` with `scope`, `gsap.context().revert()`, `observer.disconnect()`).
- Smooth scroll destroyed or stopped on route change if it is page-scoped.
- Frame callbacks cancelled; canvases and textures disposed.
- Debug markers stripped from production.
