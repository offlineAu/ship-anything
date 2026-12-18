# Interface reconstruction prompt guide

Use this guide to turn an accessible reference into a detailed, build-ready implementation
prompt. The three exemplar briefs in `skills/exact-recreation-briefs/references/exemplars/`
(Blendy slider, Berrywell split-word slider, Haldoren scroll state machine) are the model for
specificity: they describe assets, fonts, tokens, measured geometry, layers, motion, controls,
responsive behavior, reduced motion, and observable acceptance checks. Their known flaws and
the repo's default policies are in `skills/exact-recreation-briefs/references/exemplar-review.md`.
For hero, slider, scroll-driven and other motion-heavy screens, agents use the
`exact-recreation-briefs` skill and its `references/brief-template.md` instead of the frames
below, which cover dashboards, customer apps and e-commerce.

This guide creates prompts from evidence. It does not claim an unseen interface has been
decoded. If no reference URL, screenshots, recording, or authorized test account is supplied,
use the frames below as collection plans and leave the unknowns as questions.

Use exact-recreation prompts only for the user's own product, an explicitly authorized
target, or supplied assets/screens the user has rights to reproduce. For a competitor or
other third-party product, turn observations into an original design brief; do not reproduce
its distinctive composition, brand, copy, or assets.

## Evidence rules

- Inspect only public surfaces, user-supplied captures, or accounts and systems the user is
  authorized to access. Do not bypass sign-in, paywalls, bot checks, or access controls.
- Do not submit real purchases, payments, messages, destructive actions, or production forms.
  Stop before the final action. Use a sandbox/test account when a journey requires submission.
- Tag each detail as **Observed** (directly visible or measured), **Inferred** (reasoned from
  observed behavior), or **Unknown**. Give observed details a screenshot, URL, viewport,
  state, timestamp, or measurement pointer.
- Record measurement conditions: viewport in CSS pixels, device scale when relevant, browser,
  scroll position, color scheme, and application state. Do not present screenshot pixels as
  CSS dimensions without accounting for scale.
- Do not invent asset URLs, source files, font weights, animation timings, breakpoints, API
  behavior, or hidden application states. Ask for missing sources or state the limitation.
- Recreate layout and interaction behavior, not protected branding or proprietary copy. Use
  original names, copy, logos, and imagery unless the user supplied them or has permission.
- Build the prompt from the project’s actual stack and requirements. Do not impose a single
  HTML file or framework if the repository already has an application structure.

## Decode once, then write the implementation prompt

1. **Scope the target.** Record the product, allowed routes, user role, question to answer,
   and any restrictions. List what is outside scope.
2. **Map the interface.** Inventory pages, navigation, overlays, and primary journeys. For
   each route, capture the initial view, scroll sections, interactive states, and responsive
   variants that can be reached safely.
3. **Capture evidence.** Save named screenshots or short recordings at agreed widths and
   states. Keep private captures in the project’s ignored evidence cache; cite their paths
   in the analysis rather than committing user data.
4. **Measure structure.** Record viewport, content bounds, grid/columns, spacing, type scale,
   colors, borders, radii, shadows, icon sizes, sticky/fixed elements, and image aspect ratios.
   Use ranges where screenshots do not support an exact value.
5. **Trace behavior.** Test tabs, filters, menus, forms, sorting, pagination, variants,
   cart actions, keyboard behavior, focus, and back/forward navigation with safe data. Record
   trigger, visible result, duration if measured, and state changes.
6. **Inventory assets.** For each supplied or reachable asset, record source URL/path,
   dimensions, format, transparency, crop bounds, license/permission, and intended use.
   Do not guess an inaccessible source URL or extract hidden assets without authorization.
7. **Write the prompt.** Order it so an implementation agent can act: objective and stack;
   assets and fonts; tokens; desktop layout; interactions; responsive behavior; accessibility;
   failure/empty states; and acceptance checks.
8. **Audit the prompt.** Every exact value must have evidence or be labeled as an assumption.
   Every interaction needs a check. Every unknown that could change the build is called out.

## Dashboard prompt frame

Copy this frame for a SaaS dashboard or admin product. Replace bracketed fields only with
observed or user-provided facts.

```text
# [Product] — [dashboard/screen] recreation prompt

Recreate the [named screen or flow] for [user role and task]. Use the existing project stack:
[detected framework, language, package manager]. Implement only these routes and states:
[routes/states]. Keep branding, copy, and data original unless supplied assets are approved.

## Reference and evidence
- Reference: [URL or user-provided capture]
- Evidence: [screenshot/recording paths, route, viewport, state, capture date]
- Observed facts: [layout, labels, visible behavior, measurements with evidence pointers]
- Inferences: [reasoned details and why]
- Unknowns to preserve as assumptions or ask about: [list]

## User and information hierarchy
- Primary role: [role]
- Main job on this screen: [task]
- Primary decision/action: [action]
- Secondary tasks: [tasks]
- Navigation and selected location: [observed structure]
- Do not add KPI cards or panels unless they support a stated user decision.

## Layout and visual system
- Viewport(s): [measured widths and heights]
- App shell: [sidebar/header dimensions, fixed/sticky behavior, collapse behavior]
- Main content: [max width, columns, gutters, spacing, alignment]
- Typography: [font source/permission, family, weights, sizes, line heights]
- Tokens: [background/surface/text/border/status colors, radii, shadows]
- Data density: [table row height, column widths, visible rows, truncation rules]
- Asset inventory: [file/source, dimensions, crop, permission]

## Screen content and behavior
- Header title, description, breadcrumbs, actions: [observed content]
- Filters/search/date range: [controls, defaults, URL/state behavior]
- Metrics/table/charts: [fields, order, sort, filter, pagination, row actions]
- Detail panel/modal: [trigger, size/position, close and keyboard behavior]
- Data states: loading, populated, empty, error, stale, permission denied
- For each action, specify the trigger, visible result, and resulting data/state.
- Use synthetic fixture data. Never include real customer or account data.

## Responsive and accessibility requirements
- At [breakpoints evidenced or project convention], specify what reflows, hides, scrolls,
  or becomes a drawer. Mark unobserved breakpoint behavior as an implementation assumption.
- All actions work by keyboard; focus is visible; dialogs manage focus and Escape correctly.
- Tables have accessible headers; charts have a text summary; status is not conveyed by
  color alone; respect reduced motion and the project color-scheme behavior.

## Acceptance checks
- [At each evidence viewport, compare route and layout to the cited capture.]
- [Filters/sort/pagination/action checks using fixtures.]
- [Loading/empty/error/permission-state checks.]
- [Keyboard, focus, reduced-motion, and responsive checks.]
- Run the repository's existing checks and report command, exit code, and result.
```

## Customer-facing app prompt frame

Use for account portals, booking tools, onboarding, trackers, and other user-facing
interfaces where the journey matters more than a single screen.

```text
# [Product] — [journey] recreation prompt

Build the user-facing [journey] for [audience]. Use the existing project stack and preserve
the observed order and feedback of the journey. Use original branding/copy and synthetic
data unless the user supplies approved assets or text.

## Reference and journey evidence
- Reference routes/captures: [URL and evidence paths]
- User role and starting state: [role, signed-in/out, existing data]
- Journey steps observed: [step 1 → step 2 → ...]
- Evidence viewport/device and capture conditions: [details]
- Observed / inferred / unknown details: [cite each observation]

## Screens and components
- Global shell/navigation: [header, tabs, back link, account menu]
- Step/screen 1: [purpose, fields/content, primary action]
- Step/screen 2: [purpose, fields/content, primary action]
- Confirmation/result: [receipt, status, next action]
- Reusable components and visual tokens: [evidence-backed list]

## Interaction contract
- Inputs and defaults: [labels, types, placeholder, required/optional]
- Validation: [when it runs, exact visible error, focus destination]
- Progress and back navigation: [observed behavior]
- Save/resume behavior: [observed; otherwise explicitly assumed]
- Success, loading, empty, offline, and server-error states: [behavior]
- Keyboard, touch, focus, and screen-reader feedback: [requirements]
- External effects: use local fixtures/mocks. Do not send real messages or submit production
  data. Stop any purchase, booking, or irreversible action before its final confirmation.

## Responsive and acceptance checks
- Capture widths/states: [provided widths]
- At each width, record field order, control sizing, wrapping, sticky elements, and navigation.
- Complete the journey with valid and invalid synthetic inputs.
- Verify back, refresh, duplicate submit, loading, and error recovery behavior.
- Report any behavior that could not be observed; do not invent a hidden backend contract.
```

## E-commerce prompt frame

Use for a storefront, catalog, product detail, cart, or checkout. This frame covers both the
shopper experience and the boundary around payment/commerce side effects.

```text
# [Store] — [storefront/product/cart journey] recreation prompt

Recreate the public shopping experience for [product category/audience] in the existing
project stack. Use original store identity and approved product assets. Use fixtures or a
payment sandbox; never place a real order or charge a real payment method.

## Reference evidence and route map
- Public routes/captures: [URLs and screenshot paths]
- Viewports, browser, color scheme, and scroll positions: [conditions]
- Routes: [home/category/search/product/cart/checkout as actually observed]
- Observed / inferred / unknown: [cite evidence]

## Merchandising and layout
- Header: [logo treatment, utility links, search, cart count, sticky behavior]
- Catalog: [grid columns, card ratio, image crop, title/price/badge placement]
- Product detail: [gallery, title, price, options, stock/shipping copy, actions]
- Cart: [line item layout, quantity, remove, subtotal, delivery/tax disclosure]
- Typography, colors, spacing, surfaces, icons, and approved assets: [evidence]

## Shopping behavior
- Search/filter/sort: [controls, query behavior, empty results]
- Product options: [variant selection, availability, price/image changes]
- Add/remove/update cart: [feedback, persistence, count, totals]
- Checkout steps: [fields, validation, review, sandbox payment, confirmation]
- Error, out-of-stock, loading, empty-cart, and unavailable-payment states: [behavior]
- Pricing/shipping/tax rules must come from supplied requirements or visible evidence; do
  not invent a commercial policy.

## Responsive, accessibility, and safety
- Desktop/tablet/mobile layout changes: [measured or clearly labeled assumptions]
- Keyboard/focus, labels, validation announcements, contrast, touch targets, reduced motion.
- Use synthetic fixtures and test payment credentials only. Do not submit the final order.

## Acceptance checks
- [Catalog, product options, cart updates, totals, empty/error states]
- [Each route at each supplied viewport, with screenshot evidence]
- [Keyboard and accessibility checks]
- [Sandbox checkout stops before any real charge/order]
- Run existing project checks and report exact results; list untested states.
```

## Prompt quality checklist

- The prompt names the exact route, user, task, and state being recreated.
- Every reference image and asset is identified by source and conditions.
- Measured geometry is separated from visual inference.
- Interactions describe trigger → response → state change.
- Empty, loading, error, permission, and success states are scoped.
- Responsive behavior is evidence-based or labeled as an assumption.
- Sensitive, irreversible, or paid actions are represented with safe fixtures/sandboxes.
- Acceptance checks can be repeated and do not rely on "looks right" alone.
- Unknowns and unobserved areas remain visible in the handoff.
