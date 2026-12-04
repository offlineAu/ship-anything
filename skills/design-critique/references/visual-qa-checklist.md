# Visual QA checklist (Track B, deterministic)

Run each check per page, per width (1440, 1024, 768, 390; plus 320 for dense layouts), per
theme. Record **tool, command or script, raw result, pass/fail**. A failed check becomes a
finding at the severity shown; judgment cannot downgrade it. Snippets assume Playwright with
`page` open; adapt to the host browser tool.

## 1. Horizontal overflow — major (blocker if it hides a primary action)

No page-level sideways scroll at any width.

```js
await page.evaluate(() => ({
  doc: document.documentElement.scrollWidth, view: document.documentElement.clientWidth,
  offenders: [...document.querySelectorAll('body *')]
    .filter(e => e.getBoundingClientRect().right > document.documentElement.clientWidth + 1)
    .slice(0, 10).map(e => e.tagName + (e.id ? '#' + e.id : '') + '.' + [...e.classList].join('.')),
}));
```

Pass: `doc <= view`. Intentional inner scroll regions (a data table inside its own scroll
container) pass if they are keyboard scrollable and labelled.

## 2. Contrast of rendered text — major

Measured on the rendered page, not from tokens, because overlays, opacity and images change
the result.

- Run axe with the `color-contrast` rule (`@axe-core/playwright`, `withRules(['color-contrast'])`).
- Text over images or gradients: axe marks these "incomplete". Sample the darkest and lightest
  background pixel behind the text from a screenshot and compute the ratio with the WCAG
  relative-luminance formula.
- Thresholds: 4.5:1 normal text; 3:1 large text (≥ 24 px, or ≥ 18.66 px bold); 3:1 for
  input borders, focus indicators and meaningful icons.

## 3. Focus visibility — major

- Tab through the page from the top. Each stop must show a visible indicator; record the
  number of stops and any without one.
- Script check per focused element: compare computed `outline`, `box-shadow` and `border`
  with and without focus. No difference means no visible focus.
- The indicator must contrast ≥ 3:1 with adjacent colors and must not be hidden by sticky
  headers or `overflow: hidden` parents.
- Dialogs: focus moves in, stays trapped, returns to the trigger on close.

## 4. Touch targets — major on mobile widths, minor elsewhere

```js
await page.$$eval('a,button,input,select,textarea,[role=button],[tabindex]:not([tabindex="-1"])',
  els => els.map(e => { const r = e.getBoundingClientRect();
    return { el: e.outerHTML.slice(0, 80), w: Math.round(r.width), h: Math.round(r.height) }; })
  .filter(t => t.w > 0 && (t.w < 24 || t.h < 24)));
```

Pass: ≥ 24×24 CSS px or the WCAG 2.5.8 spacing exception; primary touch actions ≥ 44×44
at 390 px. Inline text links in sentences are exempt.

## 5. Layout shift — major if CLS > 0.1 on a primary page, minor if 0.05–0.1

```js
await page.addInitScript(() => { window.__cls = 0;
  new PerformanceObserver(l => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__cls += e.value; })
    .observe({ type: 'layout-shift', buffered: true }); });
// load, wait for network idle and fonts, interact as a user would, then:
await page.evaluate(() => window.__cls);
```

This is a lab measurement on Chromium; state the device emulation and throttling. Also watch
for spinner swaps that resize buttons and late-loading images without reserved space.

## 6. Console errors and failed requests — blocker if a journey breaks, else major

- Collect `console` messages of type `error` and `pageerror` events for every page.
- Collect responses with status ≥ 400 and `requestfailed` events.
- Hydration or key warnings in development builds are minor unless they change what renders.

## 7. Supporting checks (run when in scope)

- **Reduced motion:** emulate `prefers-reduced-motion: reduce`; non-essential motion stops,
  nothing becomes invisible or stuck mid-transition.
- **Zoom / reflow:** 320 CSS px width (or 400 % zoom at 1280) without loss of content.
- **Dark theme:** repeat checks 1–4.
- **Text resize:** long strings and 200 % text do not clip labels or buttons.
- **Images:** every content image has dimensions or `aspect-ratio`, and alt text matches the rules
  in DESIGN.md.

## Recording template

```
| Page | Width | Theme | Check | Tool | Result | Pass |
|---|---|---|---|---|---|---|
| /invoices | 390 | light | overflow | playwright evaluate | doc 512 / view 390 | no |
```
