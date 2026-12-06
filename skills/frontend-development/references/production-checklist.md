# Frontend production checklist

Read when: finishing any frontend task before reporting it TESTED, or reviewing a frontend
for release (gate G8). Skip when: the change has no user-facing code.
Produces: a pass / fail / not-applicable list with evidence (command output, test name,
screenshot path) for each item. An item without evidence is not a pass.

## 1. Real data

- [ ] Every view reads from the real API or data layer, in the environment it targets.
- [ ] No hardcoded arrays, objects or JSON files stand in for backend features in
      production code paths.
- [ ] No fake metrics, charts, counts, reviews or activity presented as business data.
- [ ] Mocks (MSW handlers, fixtures, Storybook stories, seed data) live only in isolated
      dev, test or preview code and are not imported by production entry points.
      Check: `grep -rn "mock\|fixture\|faker" src/` and review each hit's import graph.
- [ ] API responses validated at the boundary (schema or generated types).

## 2. States

For every data view and every mutation:

- [ ] Loading (delayed indicator, content-shaped skeleton, no layout shift).
- [ ] Empty, by cause: first use, no results (with clear filters), cleared.
- [ ] Error, with a plain-language cause and retry; region-level, not whole-page.
- [ ] Success; for mutations, shown only after the server confirms.
- [ ] Disabled, with a visible reason.
- [ ] Permission-denied (403) distinct from signed-out (401).
- [ ] Element states: default, hover, focus-visible, active, disabled, loading.

## 3. Validation

- [ ] Client validation for feedback; server validation for trust; same rules (shared schema
      where the stack allows).
- [ ] Errors next to fields, in text, linked with `aria-describedby`; an error summary on submit.
- [ ] User input preserved after validation and network errors.
- [ ] Submits idempotent: disabled while pending, safe on double-click and retry.

## 4. Errors and retry

- [ ] Network failure, timeout, 4xx and 5xx each handled; no unhandled promise rejections.
- [ ] Retries are user-triggered or bounded with backoff; non-idempotent requests are not
      retried automatically.
- [ ] Error boundaries per route and per independent widget.
- [ ] Errors reported to the project's logging/monitoring, without secrets or personal data.
- [ ] Offline or session-expired behaviour defined (keep input, re-authenticate, return).

## 5. Auth and permissions

- [ ] Session comes from the real identity provider; no client-only "logged in" flags or
      hardcoded users or roles.
- [ ] Every permission is enforced by the API; the UI hides or disables, it does not secure.
- [ ] Protected routes redirect to sign-in and return afterwards.
- [ ] No tokens in `localStorage` unless the threat model accepts it; prefer httpOnly cookies.
- [ ] No data sent to the client that the user's role may not see.

## 6. Accessibility basics (WCAG 2.2 AA)

- [ ] Semantic elements and landmarks; one `h1`; ordered headings.
- [ ] Full keyboard operation; visible focus; focus not hidden by sticky UI (2.4.11).
- [ ] Labels on all inputs; `autocomplete` tokens on personal-data fields.
- [ ] Contrast: text 4.5:1, large text and UI components 3:1.
- [ ] Targets ≥ 24×24 CSS px or spaced (2.5.8); drag has a single-pointer alternative (2.5.7).
- [ ] Dynamic updates announced (`role="status"` / `aria-live`); dialogs trap and return focus.
- [ ] `prefers-reduced-motion` respected.
- [ ] axe-core run on changed routes with zero critical or serious violations; output saved.

## 7. Responsive widths

- [ ] Checked at 375, 768, 1280 and 1440+ CSS px (and 320 px for reflow, 1.4.10).
- [ ] No page-level horizontal scroll; tables use column priority or contained scroll.
- [ ] Touch targets and thumb-zone placement on small screens; `inputmode` on numeric fields.
- [ ] Usable at 200% zoom.
- [ ] Screenshots saved per width for changed routes.

## 8. Performance budgets

- [ ] LCP ≤ 2.5 s, INP ≤ 200 ms, CLS ≤ 0.1 (good thresholds, p75); state lab or field,
      device and network profile.
- [ ] LCP image prioritised, responsive and not lazy-loaded; other images lazy and sized.
- [ ] JS budget agreed in the task contract and checked with a bundle analyzer or
      `size-limit`; no unplanned large dependencies.
- [ ] No request waterfalls on the initial view.
- [ ] Fonts: subset, `font-display`, metric-compatible fallback to avoid CLS.

## 9. No placeholders or fake functionality in production paths

- [ ] No lorem ipsum, "Coming soon" buttons, dead links (`href="#"`) or no-op handlers.
- [ ] No `setTimeout` simulating saves, payments, uploads or sends.
- [ ] No fake auth, fake payment success or test-mode payments without a visible banner.
- [ ] No placeholder images, stock avatars or sample names in production data.
- [ ] Feature flags hide unfinished work rather than shipping stubs.
- [ ] Every button and link does what its label says, verified in the browser.

## 10. Build and type checks

- [ ] Typecheck passes (`tsc --noEmit` or the framework's check).
- [ ] Lint passes with no new disabled rules.
- [ ] Unit, component and end-to-end tests pass; new behaviour has tests.
- [ ] Production build succeeds; no secrets or server-only modules in client bundles
      (check env var prefixes such as `NEXT_PUBLIC_`, `VITE_`, `PUBLIC_`).
- [ ] Changed routes loaded from the production build (or preview) with no console errors
      or hydration warnings.
- [ ] Commands and outputs recorded in the agent report.

## Field-tested additions (from SHIP ANYTHING benchmarks)

- [ ] **Hydration races:** input typed or clicks made before the page finishes hydrating are not lost. Either
      forms work without JS (progressive enhancement) or inputs stay disabled until hydrated. Test by typing
      immediately after load with CPU throttling.
- [ ] **Dev vs production differences:** framework protections that only run in production builds (e.g.
      SvelteKit's CSRF origin check doesn't run under `vite dev`; dev proxies rewrite `Host`/`Origin`) are
      tested against the production build, and dev mode still works (sign-in through the dev proxy).
- [ ] **Ports and origins are configurable:** `PORT`/`ORIGIN` (or equivalent) documented; a busy default
      port doesn't break `dev` or `start`.
- [ ] **Adversarial states:** out-of-range or stale URL params clamp or show an empty state; session expiry
      mid-form keeps the draft and says why; a slow refetch shows a busy state instead of stale rows under new
      filters; a backend outage shows "can't reach the server", not a silent sign-out.
- [ ] **Failed submissions:** when a form POST fails (network or 5xx), the user stays on the form with their
      input kept, the message distinguishes "couldn't reach us" from a server error, and says whether the
      action (order, payment, save) happened. No full-page error that discards the form.
- [ ] **Focus after actions:** after add/remove, submit, stepper limits and radio-group changes, focus stays on
      or moves to a sensible element, never `<body>`.
- [ ] **Capability links and cookies:** anything that grants access without a login (confirmation pages,
      magic links, order lookups) uses unguessable random tokens or signed values, never a raw id; lookup
      endpoints are rate-limited. Test with a forged or never-issued value.
- [ ] **Forms without JavaScript:** a form that needs JS says so or is hidden; it never falls back to a GET that puts
      an email or other personal data in the URL, history and logs (`method="post"` with an `action`, or no form).
- [ ] **No enumeration:** signup, waitlist, login, reset and lookup responses are identical (status, body, timing
      class) for existing and new records; a 201-versus-200 difference tells anyone who is already registered.
- [ ] **Brute-force limits belong to the target, not the session:** PIN, password and approval attempts are limited per
      account (or per approver) with a lockout that survives logging in again. A per-session limit let a signed-in
      user guess a 4-digit manager PIN in about 5 minutes by re-authenticating. Don't let failed attempts flood the
      audit view either (aggregate or cap them).
- [ ] **Global key handlers don't steal input:** a keypad or shortcut listening on `document` must ignore keystrokes
      aimed at inputs, textareas and selects; digits typed in a reason field filled a PIN pad in a real build.
- [ ] **Money boundary cases:** 100% discounts and zero totals can still be closed and reported (a comped check that
      can only be voided loses the comp record); refunds reduce the totals, the payment-method split and top items
      in reports; customer-facing receipts never print internal reasons.
- [ ] **Native platform first:** for dialogs, popovers, tooltips, tables, forms and validation, dark mode, view transitions, scroll
      effects and images, the matching Modern Web Guidance guides were retrieved before coding (`modern-web-platform`), the native
      feature is used where Baseline allows, non-Baseline features keep a fallback per the browser-support policy, and any
      dependency or polyfill added instead has a stated reason. Guide ids are recorded in `decisions.md`.

