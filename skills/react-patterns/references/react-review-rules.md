# React review rules

Read when: reviewing or writing React/Next.js/Remix code. Skip when: no React in package.json.
Produces: findings as `file:line — id — impact — fix`, grouped by file, critical first.

Categories and ordering adapted from vercel-labs/agent-skills react-best-practices and
composition-patterns (@ 5a37a63, MIT per README). Exceptions from PyModel/react-frontend-skills
`UPSTREAM.md` (@ d21b8fc, MIT). Wording is our own. Fix higher categories first.

## CRITICAL — async (waterfalls)

- `async-parallel` Independent awaits run together (`Promise.all`/`allSettled`).
- `async-hoist` Initial-view data is fetched in the loader/server component, not in child effects.
- `async-preload` Start fetches on intent (hover, focus, route prefetch) when the next view is predictable.
- `async-stream` Slow, non-critical regions stream behind `Suspense`; fast regions are not blocked by them.
- `async-defer-await` Await only where the value is needed; start the promise earlier.
- `async-no-effect-fetch` No `useEffect` fetch for data the framework or query library can load.

## CRITICAL — bundle

- `bundle-no-barrel` Import large libraries from specific entry points, not barrel files.
- `bundle-dynamic` Heavy, below-the-fold or interaction-only components load dynamically.
- `bundle-third-party` Analytics/chat/widgets load after hydration or on interaction.
- `bundle-server-only` DB clients, secrets and server SDKs import `server-only`.
- `bundle-measure` Size checked with an analyzer before and after; guard with a budget.

## HIGH — server (RSC / App Router; skip if not used)

- `server-default` Components are server components unless they need state, effects or browser APIs.
- `server-client-leaf` `'use client'` at the smallest interactive leaf, not at layouts.
- `server-serialisable` Props crossing to client are serialisable; no functions except Server Actions.
- `server-action-auth` Every Server Action validates input and checks authorisation itself.
- `server-dedupe` Per-request dedupe of repeated reads (`React.cache` or the framework equivalent).
- `server-minimal-props` Pass only the fields the client component uses.

## MEDIUM — re-render

- `rerender-derive` Derive in render; no effect that only copies props/state into state.
- `rerender-colocate` State lives in the lowest common owner.
- `rerender-split-context` Separate fast-changing and slow-changing context values.
- `rerender-keys` Stable unique keys; no index keys for reorderable or filterable lists.
- `rerender-transition` Expensive updates from typing use `useTransition`/`useDeferredValue`.
- `rerender-memo-measured` `memo`/`useMemo`/`useCallback` only where profiled and not handled by React Compiler.
- `rerender-functional-update` Use functional `setState` when the new state depends on the old.

## MEDIUM — composition

- `comp-variants` Mutually exclusive modes become one variant prop or separate components.
- `comp-compound` Related parts share state through a compound component and provider.
- `comp-children` Prefer children/slots over render-config props for layout.
- `comp-no-prop-drilling` More than ~3 levels of pass-through props → context or composition.

## MEDIUM — forms

- `form-schema-shared` One schema validates on client and server.
- `form-pending` Pending state disables duplicate submits.
- `form-server-errors` Server errors map to fields; general errors announced (`role="alert"`).
- `form-keep-input` Input survives failed submissions.
- `form-labels` Every input has a programmatic label; errors via `aria-describedby`.

## MEDIUM — errors and Suspense

- `err-route-boundary` Each route has an error boundary with retry.
- `err-widget-boundary` Independent widgets have their own boundary.
- `err-fallback-sized` Suspense fallbacks match content size (no CLS).
- `err-no-swallow` Errors are logged/reported, not silently caught.

## MEDIUM — hydration

- `hyd-no-nondeterminism` No `Date.now()`, `Math.random()`, `window`, storage reads in SSR output.
- `hyd-locale` Locale/timezone formatting uses explicit locale and timezone or runs after mount.
- `hyd-use-id` Generated ids use `useId`.
- `hyd-suppress-narrow` `suppressHydrationWarning` only on the one intentional element.
- `hyd-valid-nesting` Valid HTML nesting (no `<div>` in `<p>`, no nested `<a>`).

## MEDIUM — accessible primitives (when Radix/shadcn/headless libs present)

- `a11y-use-primitive` Use the library's Dialog/Menu/Select/Tabs/Popover; no hand-rolled overlays.
- `a11y-dialog-title` Every dialog has a title (visually hidden if needed) and description.
- `a11y-aschild` `asChild` wraps a real interactive element (`button`, `a`).
- `a11y-focus-visible` Focus styles kept; no `outline: none` without a replacement.
- `a11y-icon-label` Icon-only buttons have an accessible name.

## LOW — misc

- `misc-effect-cleanup` Effects with subscriptions/timers clean up; fetches abort on unmount.
- `misc-strict-types` No `any` on API boundaries; responses validated.
- `misc-no-dangerous-html` No `dangerouslySetInnerHTML` with untrusted input.

## Production-first (blocking regardless of category)

- `prod-real-data` Views read from the real API; no hardcoded arrays standing in for backend features.
- `prod-no-fake-save` No `setTimeout` "saved" toasts; success only after the server confirms.
- `prod-no-fake-auth` Session from the real provider; no client-only `isLoggedIn = true`.
- `prod-mocks-isolated` MSW/fixtures only in dev, test or Storybook entry points.
- `prod-states` Loading, empty, error, success, disabled, permission-denied per data view.

## Known exceptions (override upstream rules)

| Upstream rule area | Correction | Source |
|---|---|---|
| `useEffectEvent` usage | It does not return a stable function; never list it in deps or pass it down as a stable callback | PyModel `UPSTREAM.md` @ d21b8fc |
| Composition: avoid boolean props | Applies to mutually exclusive mode flags only; independent booleans are fine | PyModel `UPSTREAM.md` @ d21b8fc |
| Six further corrections | Listed in `UPSTREAM.md`; read them at the pinned commit before applying the affected Vercel rule | PyModel `UPSTREAM.md` @ d21b8fc |

## Output format

```
src/app/orders/page.tsx
  12  async-parallel   CRITICAL  getOrders and getStats awaited in sequence → Promise.all
  40  bundle-dynamic   CRITICAL  Chart library imported eagerly → dynamic import below fold
src/components/Button.tsx
   8  comp-variants    MEDIUM    primary/secondary/ghost booleans → variant prop
```
