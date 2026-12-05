# Inspector verification

Date: 2026-12-05. Script: `skills/reference-inspection/scripts/inspect-site.mjs` v0.1.0.
Environment: Node v24, `playwright@1.65.2` located through `PLAYWRIGHT_MODULE_PATH` (a benchmark project's
install, nothing installed globally), Chromium 159 from the local Playwright cache, macOS.
All commands run from a scratch directory with `--out` pointing at scratch space (nothing committed).

## Results

| # | Command (abridged) | Exit | Result |
|---|---|---|---|
| 1 | `--url https://example.com --summary` | 0 | 200, 3 viewports. Text `#000000`, link `#0000ee`, html background `#eeeeee`, system-ui 16px/25.6px. No h1, no nav, no motion, 0 console errors. Verified tech: Cloudflare (cf-ray header). Screenshots non-blank. |
| 2 | `--url https://linear.app --summary` | 0 | 200, 3 viewports. Inter Variable, h1 64px/64px w510 (letter-spacing -1.4px), dark palette (`#08090a` page, `#f7f8f8` text, `#f79ce0` accent text), container 1436px, 436 `:root` custom properties, reduced-motion rule present, transitions 0.1s/0.16s with `cubic-bezier(0.25, 0.46, 0.45, 0.94)`, 2 scroll-snap elements, 3 fixed/sticky. Scroll sampling: 2 tracked elements changed opacity (inside a product mock). Verified: Next.js, React (fiber property on DOM), Cloudflare. h1 64 -> 56 -> 38px and nav links 7 -> 6 -> 3 across viewports. Lab: FCP 2124 ms, LCP 4020 ms, 3.1 MB. Screenshots reviewed: desktop fold and mobile full-page render correctly. |
| 3 | `--url https://www.apple.com/airpods-pro/ --viewports desktop,mobile --summary` | 0 | 200. SF Pro Display/Text, h2 64px w600, container 1260px, 10 videos, 6 scroll-snap elements, reduced-motion rule present. Scroll sampling: 9 of 39 tracked elements changed, several with 5 distinct transform and opacity values (scroll-linked pattern), plus a discrete two-value case. Verified technology: none found (no hard signal). 54 failed requests were recorded (likely aborted media requests; not investigated). h1 28px -> 21px. |
| 4 | `--url https://www.shopify.com/ --viewports desktop,mobile --summary` | 0 | Redirected to `/ph`; robots re-checked for the final URL. Shopify-Inter, h1 96px w300 (letter-spacing -1.92px), dark hero, container 1260px, reduced-motion rule present, CSS animations `mc-slot`, `mc-strip` etc. Verified: Cloudflare only. Inferred (flagged as such): Tailwind-style utility classes. `window.Shopify` was not present on this marketing site, so no Shopify claim was made. Nav 43 -> 2 visible links. |
| 5 | `--url "https://www.google.com/search?q=test"` | 4 | `REFUSED: robots.txt disallows /search?q=test for * (disallow: /search)`. Page never loaded; no output directory created. |
| 6 | `--url https://no-such-host-ship-anything.invalid/` | 5 | `cannot reach ... (robots.txt fetch failed: ENOTFOUND). Nothing was loaded.` |
| 7 | no arguments | 2 | `--url is required` plus usage. |
| 8 | `PLAYWRIGHT_MODULE_PATH=` (empty) from a directory with no Playwright | 3 | Prints the fix (`npm i -D playwright && npx playwright install chromium` in a scratch directory) and every location tried. |
| 9 | Local test server (`localhost`) returning 403 and a Cloudflare-style "Just a moment..." body | 5 | `BLOCKED: ... status 403; title "Just a moment..."; markers {"cfChallenge":true}`. `inspection.json` written with `blocked: true`. |
| 10 | Same local server, path disallowed in its `robots.txt` | 4 | Refused before loading. |

No live site returned a challenge, so the blocked path (9) was exercised with a local fixture, not a real
Cloudflare deployment. Real challenge pages with different markup may not match the detection patterns.

## Politeness accounting (honest)

The target was at most 2 page loads per site. Actuals: linear.app 3 (default three viewports in one run),
apple.com 3 and shopify.com 3 (two viewports, plus one extra desktop-only run each made only to read the exit
code, which was an avoidable mistake), example.com several (a trivial IANA page). The script itself now waits
2.5 s between viewport navigations. Use `--viewports desktop,mobile` for live sites.

## Bugs found and fixed during testing

- The palette missed `html` and `body` backgrounds (example.com showed no backgrounds); both are now included.
- Nav labels concatenated mega-menu text; labels now use the first line of visible text.
- Fully rounded radii printed as `3.35544e+07px`; now `9999px (pill)`.
- The meta description was not collected; now read from `meta[name=description]` or `og:description`.

## What the script cannot verify

- Anything needing clicks, logins, forms or consent flows: menus, tabs, modals, checkout, authenticated app screens.
- Scroll motion between sampled steps, easing of JS-driven animation, GPU or canvas effects; sampling reports
  that something changed, not how it was authored. Only the first viewport is scroll-sampled.
- Technology without a hard signal: bundled or closed-scope libraries are invisible (Apple showed none).
  Absence of a signal is not evidence of absence.
- The "menu button" heuristic can match hidden-at-this-width or in-page mock UI buttons (Linear reported one on desktop).
- Colour counts reflect the first 5000 DOM nodes; wide-gamut colours are clamped to sRGB; gradients and images are not sampled.
- Performance is one unthrottled lab run; request counts include aborted media requests.
- Cross-origin stylesheets are unreadable, so reduced-motion detection can miss rules there.
- Geo-redirects and cookie banners affect what is seen (the Philippine storefront was served here).
- Terms of service are not machine-checkable; the script enforces robots.txt only.
