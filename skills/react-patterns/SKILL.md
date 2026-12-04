---
name: react-patterns
description: >-
  Applies impact-ranked React engineering patterns to React, Next.js and Remix/React Router
  code: removes data-fetching waterfalls, cuts bundle size, places server/client boundaries
  (RSC, Next App Router) correctly, controls re-renders, replaces boolean-prop explosions
  with composition, wires forms and validation, adds error boundaries and Suspense, keeps
  hydration safe and uses Radix/shadcn primitives accessibly. Use only when react, next or
  remix is detected in package.json and the task builds, reviews or fixes React components
  or data fetching.
license: MIT
metadata:
  category: software-engineering
  version: "0.1.0"
  agents: [frontend-agent]
---

# React patterns

## Purpose

Make React code fast and correct by fixing the costliest problems first: waterfalls and
bundle weight before memoisation. Keep the project's existing choices and back every
performance claim with a measurement.

## When to use

Activation is stack-gated. The skill router (`ship-anything route`, rules in
`.ship-anything/routing.yaml`) enables this skill **only** when `react`, `next`,
`@remix-run/react` or `react-router` is found in a `package.json` (root, `apps/*` or
`packages/*`). Do not load it by keyword alone.

- Building, reviewing or fixing React components, hooks, routes, loaders, server
  components or actions: performance, hydration errors, bundles, forms.

Do not use when:
- The project uses Vue, Svelte, Angular, Solid or plain HTML. React rules do not transfer;
  use `frontend-development`.
- The task is framework-neutral (stack choice, routing model, rendering mode). Use
  `frontend-development` first; it routes here for React specifics.
- The task is a cross-stack performance investigation. Use `performance-optimization`.

## Inputs

- `package.json` and lockfile: React version, framework and router, React Compiler on or
  off, data, form and validation libraries, UI primitives (Radix, shadcn, Base UI, React Aria).
- Task contract, API contract and `DESIGN.md`.
- Existing lint config (`eslint-plugin-react-hooks`, `jsx-a11y`) and test setup.

## Procedure

Work through the categories in order of impact. The terse rule list with ids is in
`references/react-review-rules.md`.

1. **Detect the setup.** Note React version, whether Server Components are in use (`app/`
   in Next.js), whether React Compiler is on, and the existing data and form libraries.
   Use those; do not add a second one.
2. **Waterfalls (critical).** Find sequential `await`s and parent-then-child fetches. Start
   independent requests together (`Promise.all`), hoist fetching to the route loader or
   server component, preload data on intent (hover, route prefetch), and stream slow parts
   behind `Suspense` instead of blocking the page.
3. **Bundle size (critical).** Analyse the bundle. Avoid barrel imports of large
   libraries, lazy-load heavy or interaction-only components (`next/dynamic`,
   `React.lazy`), and guard server-only modules with the `server-only` package.
4. **Server/client boundaries (high, RSC only).** Keep components server by default; add
   `'use client'` at the smallest interactive leaf. Pass serialisable props only. Fetch on
   the server where the data is needed and dedupe per request. Validate inputs and check
   authorisation inside every Server Action; actions are public endpoints.
5. **Re-render control (medium).** Derive values during render instead of syncing state in
   effects; keep state close to where it is used; split contexts that change at different
   rates; use stable keys (never array index for reorderable lists); memoise only where a
   profiler shows cost and the compiler is not already doing it. Use `useTransition` or
   `useDeferredValue` for expensive updates driven by input.
6. **Composition (medium).** Replace growing sets of boolean props with compound
   components, explicit variants or children slots. Lift shared state into a provider used
   by the compound parts.
7. **Forms and validation.** One schema (zod, valibot) shared by client and server; client
   validation for feedback, server validation for trust. Use the project's form library or
   the framework's form actions (`useActionState`, `useFormStatus` on React 19). Pending
   state disables duplicate submits; server errors map to fields; input is kept on failure.
8. **Errors and Suspense.** Route-level error boundaries (`error.tsx`, route `ErrorBoundary`)
   plus boundaries around independent widgets so one failure does not blank the page.
   Every boundary offers retry. Suspense fallbacks are content-shaped and sized to prevent CLS.
9. **Hydration safety.** No `Date.now()`, `Math.random()`, `window`, `localStorage` or
   locale-dependent formatting in server-rendered output unless the value is passed from the
   server or rendered after mount. Use `useId` for ids. Use `suppressHydrationWarning` only on
   the single element whose difference is intentional (e.g. a timestamp).
10. **Accessible primitives.** When Radix, shadcn or another headless library is present,
    use its Dialog, Menu, Select, Tabs instead of hand-rolled ones; keep `asChild` on real
    buttons or links; title every dialog; keep focus styles.
11. **Prove it.** Typecheck, lint (`react-hooks` rules on), tests and production build.
    For performance changes, before/after numbers (bundle size, React Profiler, Lighthouse)
    with conditions.

## Decision rules

| Situation | Decision |
|---|---|
| Two independent fetches awaited in sequence | Start both, then await together |
| Child component fetches data its parent could request | Hoist to loader/server component or preload in parallel |
| Heavy library used on one route or after a click | Dynamic import at that boundary |
| Component needs state or browser APIs | Client leaf; parent stays a server component |
| State is derivable from props or other state | Compute in render; no `useEffect` + `setState` |
| React Compiler enabled | Do not add `useMemo`/`useCallback`/`memo` by habit; profile first |
| Component has 3+ boolean props that are mutually exclusive modes | Variant prop or compound components |
| Booleans are independent toggles (e.g. `disabled`, `required`) | Keep them; composition is not required (see known exceptions) |
| Mutation needs immediate feedback and is low risk | `useOptimistic` or query-cache optimistic update with rollback |
| Server-only secret or DB client imported in a shared module | Move behind `server-only`; fail the build if imported by a client |

**Known exceptions (upstream corrections).** PyModel/react-frontend-skills documents eight
factual corrections to Vercel's rules in `UPSTREAM.md`; treat them as overrides. Two are
recorded in our research report: `useEffectEvent` does **not** return a stable function
(do not put it in dependency arrays or pass it to children as a stable callback), and the
"avoid boolean props" composition rule applies only to mutually exclusive mode flags. For
the other six, read `UPSTREAM.md` at the pinned commit before applying the related Vercel
rule; do not guess their content.

## Tools

- Bundle analyzers (`@next/bundle-analyzer`, `vite-bundle-visualizer`), React Profiler,
  Lighthouse, `web-vitals`, `eslint-plugin-react-hooks`, `jsx-a11y`, Testing Library,
  Playwright, `@axe-core/playwright`.
- Optional upstream installs: `vercel-agent-skills` (react-best-practices,
  composition-patterns) and, per library used, `react-frontend-skills-pymodel` skills such
  as `tanstack-query`, `nuqs`, `react-hook-form`, `zod`; `shadcn-skill` when
  `components.json` exists (see `.ship-anything/registry.yaml` for pins and security notes).
- Related skills: `frontend-development` (and its production checklist),
  `performance-optimization`, `accessibility-engineering`, `dashboard-ui`, `commerce-ux`.
- Attribution: concepts re-expressed in our own words from vercel-labs/agent-skills (MIT per
  README and frontmatter; no LICENSE file in the repo) `skills/react-best-practices/SKILL.md`
  (impact-ranked categories), `skills/composition-patterns/SKILL.md` and
  `command.md` of `skills/web-design-guidelines` (hydration safety, locale) @ 5a37a63;
  PyModel/react-frontend-skills (MIT) `UPSTREAM.md` @ d21b8fc (corrections listed as known
  exceptions); shadcn-ui/ui (MIT) `skills/shadcn/SKILL.md` @ 05e7346 (use existing
  primitives first). No upstream rule text is copied.

## Quality standards

- No sequential awaits of independent data; no client fetch that could be done on the server
  or in the loader for the initial view.
- No server-only code or secrets in client bundles; Server Actions validate input and check auth.
- Real data from the real API; no hardcoded arrays for backend features, simulated saves or
  fake auth; mocks (MSW, fixtures) only in isolated dev, test or Storybook code.
- Every data view handles loading, empty, error, success, disabled and permission-denied.
- No hydration warnings in the console on changed routes.
- `react-hooks` lint passes without disabled rules added by this change.
- Performance claims include before/after measurements and conditions.

## Common failures

- Effects that copy props into state; `useMemo` everywhere while a waterfall costs seconds.
- `'use client'` on a layout, or a barrel import, pulling large trees into the bundle.
- `<Button primary secondary danger ghost>` with impossible combinations.
- Client-only validation; one top-level error boundary that blanks the page.
- `new Date().toLocaleString()` during SSR; a `div` overlay replacing a Radix Dialog.

## Outputs

- Code changes within `owns:` globs, with tests.
- Review findings as `file:line — rule id — impact — fix`, grouped by file and ordered by
  impact (format in `references/react-review-rules.md`).
- Before/after measurements for performance work; agent report per
  `.ship-anything/templates/agent-report.md`.

## Done when

- No critical or high findings remain open, or each open one is documented with a reason.
- Typecheck, lint, tests and production build pass; changed routes load in a browser with
  no hydration or console errors.
- Status no higher than TESTED (`.ship-anything/policies/status-model.md`).
