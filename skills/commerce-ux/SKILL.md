---
name: commerce-ux
description: >-
  Designs and builds shopping experiences: catalog, search and filters, product detail pages
  (media, variants, stock, price clarity), cart, checkout with guest checkout, accessible
  authentication and address/payment forms, payment-provider boundaries, order confirmation
  and honest trust signals, with fast product imagery, mobile thumb zones and no dark
  patterns. Use when a product sells things: product pages, cart, checkout, pricing pages,
  subscriptions or order history.
license: MIT
metadata:
  category: design
  version: "0.1.0"
  agents: [frontend-agent, ux-agent, design-director]
---

# Commerce UX

## Purpose

Help people find a product, know exactly what they will pay and receive, and buy it with
as little friction as honesty allows. Prices, stock, reviews and order states come from
the real backend or payment provider; nothing on the path to payment is simulated.

## When to use

- Storefronts, listing and search, product detail pages (PDPs), cart, checkout, order
  confirmation and history, pricing and subscription sign-up, wired to a commerce platform
  and a payment provider (Stripe, Adyen, PayPal and similar).
- Reviewing a store for conversion friction, accessibility or misleading patterns.

Do not use when:
- Visual direction is undecided. Get `DESIGN.md` from the design director first.
- The work is an admin/back-office for the store (orders table, inventory). Use `dashboard-ui`.
- The task is the payment backend, webhooks or tax engine itself. Use
  `integration-engineering` / `fullstack-development`; this skill covers the customer-facing side.
- The task is a 3D product configurator's rendering. Use `threejs-production`; keep variant
  and price logic here.

## Inputs

- Task contract and `owns:` globs; `DESIGN.md`.
- Commerce API: products, variants, inventory, prices (currency, tax-inclusive or not),
  shipping methods and rates, discounts, cart and order endpoints.
- Payment provider and mode (live or test), its hosted or embedded components, and the
  webhook that confirms payment.
- Markets, currencies and legal requirements from the product owner; never invent legal text.
- Real review/rating source if one exists.

## Procedure

1. **Map the journey**: landing → listing/search → PDP → cart → checkout (contact,
   shipping, delivery, payment, review) → confirmation → order status. Note each API call
   and each failure path (out of stock, price change, payment declined, session expiry).
2. **Catalog and search.** Server-driven filters and sort in the URL; result count; facet
   counts from the API; no-results state that keeps the query and suggests removing filters.
   Product cards show image, name, price (with any sale shown honestly) and stock signal
   when the API provides one.
3. **Product detail page.** Media gallery with keyboard and swipe, zoom, alt text per image;
   variant pickers as labelled radio groups that show unavailable combinations and update
   price, image, stock and URL (`?variant=`); a single unambiguous price with currency,
   tax note and delivery estimate from the API; one primary Add to cart action.
4. **Cart.** Line items with variant, quantity stepper (≥ 24×24 CSS px, WCAG 2.5.8),
   remove with undo, real subtotal, shipping and tax or a clear "calculated at checkout",
   persisted server-side or in the platform's cart, recovered after reload.
5. **Checkout.** Guest checkout by default with optional account creation after purchase.
   Follow `references/checkout-checklist.md`: autocomplete tokens, address lookup with
   manual fallback, "billing same as shipping" default (WCAG 3.3.7 Redundant Entry), no
   cognitive-test-only login (3.3.8; allow paste and password managers, offer passkeys or
   email links where supported), inline validation, persistent order summary.
6. **Payment boundary.** Use the provider's hosted page or official embedded components;
   card data never touches your servers. Show success only when the provider confirms
   (redirect result plus server-side webhook or API check). In test mode, show a visible
   "Test mode" banner. Never render a fake "Payment successful" screen.
7. **Confirmation.** Order number from the backend, items, totals, delivery address and
   estimate, payment method summary, next steps, and email confirmation sent by the
   backend. The page is safe to reload and does not resubmit.
8. **Trust signals.** Real return policy, real contact details, real reviews from the real
   source with counts, secure-payment badges only for the provider actually used. No
   fabricated reviews, ratings, scarcity, countdowns or "N people viewing".
9. **Performance.** Treat the main product image as the likely LCP element: correct
   `sizes`/`srcset`, modern formats, `fetchpriority="high"` on that one image, no lazy
   loading above the fold, reserved aspect ratio to prevent CLS. Lazy-load the rest.
   Measure LCP, INP and CLS (good: ≤ 2.5 s, ≤ 200 ms, ≤ 0.1 at p75) and report lab vs field.
10. **Mobile first.** Primary actions in the thumb zone (sticky Add to cart / Continue bar
    unless DESIGN.md rules out sticky elements; the project's DESIGN.md wins over skill defaults;
    on small screens that does not cover focused fields), numeric keyboards for numeric
    fields (`inputmode`), one column forms.
11. **Verify end to end** in a browser against the real backend with the provider in test
    mode (or, for offline settlement, the awaiting-payment order flow): complete a purchase, a declined card, an out-of-stock change, and a reload on
    confirmation. Capture screenshots at 1440, 1024, 768 and 390 px (plus 320 for dense layouts).

## Decision rules

| Situation | Decision |
|---|---|
| Account required before purchase? | No, unless the business requires it (e.g. regulated goods); offer account creation after the order |
| Card form | Provider-hosted fields or redirect; never collect raw card data in your own inputs |
| Payment not yet integrated | The checkout is not done; do not stub a success page in production paths |
| Offline settlement by design (pay on pickup, bank transfer, invoice) | A valid checkout: the order is real and stock is reserved, the page says plainly that no payment was taken and how to pay, and order status starts as awaiting payment. Verify that instead of a card flow |
| Price or stock changed between cart and payment | Block submission, show what changed, ask the user to confirm |
| Variant unavailable | Show it as unavailable (not hidden) with a reason; offer back-in-stock only if the backend supports it |
| Discount code field | Collapsed behind a link so it does not send shoppers hunting for codes |
| Urgency or scarcity messaging | Only with real data (actual stock count, actual sale end date) |
| Pre-checked add-ons, insurance, newsletter | Not allowed; opt-in only |
| Cancel subscription | As easy as sign-up, in the same channel |

## Tools

- Commerce SDK/API client; payment provider's official SDK or hosted checkout in test mode,
  with its CLI for local webhook forwarding where offered (e.g. `stripe listen`).
- Lighthouse and `web-vitals`; Playwright purchase tests with test cards; axe-core.
- Related skills: `interaction-design`, `accessibility-engineering`,
  `performance-optimization`, `responsive-design`, `frontend-development` (its production
  checklist), `react-patterns` when React is detected.
- Attribution: concepts in our own words from W3C WCAG 2.2 (Recommendation, 12 December
  2024; SC 3.3.7 Redundant Entry, 3.3.8 Accessible Authentication (Minimum), 2.5.8 Target
  Size (Minimum)); web.dev Core Web Vitals thresholds (p75); addyosmani/web-quality-skills
  (MIT, `skills/core-web-vitals/SKILL.md` and `skills/web-quality-audit/SKILL.md` @ afa8da9:
  measure first, measured findings vs hypotheses); gabros20/frontend-skill (MIT, forms and
  destructive-action/undo reference files of its `skills/frontend` skill @ 8aa25ea). No
  upstream text is copied.

## Quality standards

- Prices, stock, shipping, tax, discounts and orders come from the real API; no hardcoded
  product arrays; mocks only in isolated dev, test or preview code.
- No simulated payment or order success; success only after provider confirmation.
  Test mode is visibly labelled.
- No fake auth: sign-in uses the real identity provider; guest checkout is real guest checkout.
- Every view handles loading, empty, error, success, disabled and permission-denied
  (e.g. region not served, account locked).
- WCAG 2.2 AA including 3.3.7, 3.3.8 and 2.5.8; full keyboard checkout.
- No dark patterns: no fake urgency, hidden costs, sneaking items into the cart,
  confirmshaming or forced continuity.
- Total price including mandatory fees is visible before the final submit.

## Common failures

- A `setTimeout` then "Order placed!" left in production; hardcoded star ratings.
- Lazy-loaded or unsized hero product image (LCP and CLS).
- Variant change updates the image but not the price or the URL.
- Shipping cost revealed only on the last step; login wall or CAPTCHA-only checks.
- Address forms without `autocomplete`, blocking paste, or re-asking billing data.
- Confirmation page that re-posts the order on reload.

## Outputs

- Journey map with API calls and failure paths.
- Implemented catalog, PDP, cart, checkout and confirmation within `owns:` globs, with
  end-to-end tests using the provider's test mode.
- Completed `references/checkout-checklist.md` with evidence per item.
- Screenshots per width and per state; CWV measurements with conditions.
- Agent report per `.ship-anything/templates/agent-report.md`.

## Done when

- A real purchase path completes end to end in provider test mode, including a decline and
  an out-of-stock or price-change case.
- The checkout checklist is complete, with any not-applicable items explained.
- No fabricated reviews, urgency, prices or payment states exist in production code.
- Typecheck, lint, tests and build pass; browser checks at four widths have no console errors.
- Status no higher than TESTED (`.ship-anything/policies/status-model.md`).
