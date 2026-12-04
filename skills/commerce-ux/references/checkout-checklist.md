# Checkout checklist

Read when: building or reviewing a cart, checkout, payment step or order confirmation.
Skip when: the product sells nothing. Produces: a pass/fail/not-applicable list with
evidence (screenshot, test name or API response) per item.

Grounded in WCAG 2.2 (W3C Recommendation, 12 December 2024) and web.dev Core Web Vitals.
Wording is our own.

## Cart

- [ ] Cart persisted by the backend or commerce platform; survives reload and sign-in.
- [ ] Line items show image, name, variant, unit price, quantity, line total.
- [ ] Quantity controls ≥ 24×24 CSS px or adequately spaced (WCAG 2.5.8) and keyboard operable.
- [ ] Remove offers undo; the live region announces the change.
- [ ] Subtotal from the API; shipping and tax shown or explicitly "calculated at checkout".
- [ ] Empty cart state links back to shopping; error state offers retry.
- [ ] Out-of-stock or price change since adding is flagged before checkout.

## Entry and identity

- [ ] Guest checkout available (unless a documented business rule requires an account).
- [ ] Sign-in optional and does not lose the cart.
- [ ] Authentication does not rely on a cognitive function test alone (WCAG 3.3.8): paste
      allowed in all fields, password managers work (`autocomplete="current-password"`,
      `username`), passkeys or email links offered where the identity provider supports them.
- [ ] No CAPTCHA as the only path; if bot protection is needed, prefer invisible or
      alternative-method challenges.
- [ ] Real identity provider; no hardcoded or client-only "logged in" flags.

## Contact and address

- [ ] Every field has a visible `<label>`; placeholders are not labels.
- [ ] `autocomplete` tokens: `email`, `tel`, `given-name`, `family-name`, `organization`,
      `street-address` or `address-line1`/`address-line2`, `address-level2` (city),
      `address-level1` (region), `postal-code`, `country-name` or `country`; prefixed with
      `shipping` / `billing` sections when both exist.
- [ ] Correct `type` / `inputmode` (`email`, `tel`, `numeric` for postal codes where numeric).
- [ ] Country selected first (or inferred) so the address format adapts; no US-only fields
      forced on other countries.
- [ ] Address lookup has a manual-entry fallback.
- [ ] "Billing address same as shipping" checked by default; data already entered is never
      requested again in the same process (WCAG 3.3.7 Redundant Entry).
- [ ] Inline validation on blur, not on every keystroke; errors in text tied with
      `aria-describedby`, not colour alone; error summary on submit moves focus to it.
- [ ] Input preserved after any validation or network error.

## Delivery

- [ ] Shipping methods, prices and estimates from the API for the entered address.
- [ ] Cheapest/default method not silently upgraded.
- [ ] Pickup or digital delivery handled if offered.

## Payment

- [ ] Payment provider's hosted page or official embedded fields; raw card data never in
      your DOM inputs or server logs.
- [ ] Mode is explicit: live, or test with a visible "Test mode" banner.
- [ ] Wallets (Apple Pay, Google Pay, PayPal and so on) shown only when configured and
      actually working in this environment.
- [ ] Strong customer authentication (3-D Secure) challenge flow handled and returns to checkout.
- [ ] Decline, insufficient funds, network error and timeout each show a clear message,
      keep the order details and allow retry with another method.
- [ ] Submit is idempotent: button disabled while pending, idempotency key or server-side
      dedupe, double-click safe.
- [ ] Order is marked paid only from provider confirmation (webhook or server-side status
      check), never from the client redirect alone.

## Review and submit

- [ ] Persistent order summary: items, quantities, discounts, shipping, tax, fees, total.
- [ ] Total including every mandatory fee visible before the final action.
- [ ] Final button names the commitment ("Pay €54.20" or "Place order").
- [ ] Terms, returns and privacy links real and reachable; consent boxes unchecked by default.
- [ ] No pre-ticked add-ons, donations, insurance or marketing opt-ins.

## Confirmation

- [ ] Order number, items, totals, address, delivery estimate from the backend.
- [ ] Reloading does not resubmit; the URL refers to the order, protected by session or token.
- [ ] Confirmation email sent by the backend (verified in test inbox or provider logs).
- [ ] Next steps: track order, contact support, returns.
- [ ] Account creation offered here for guests, pre-filled with the email already given (3.3.7).

## Trust and ethics

- [ ] Reviews and ratings come from a real source and show their count; no invented quotes.
- [ ] Urgency or scarcity text only from real stock levels or real sale end dates.
- [ ] Security badges only for the provider actually used; no decorative "100% secure" seals.
- [ ] No confirmshaming ("No thanks, I don't like saving money").
- [ ] Subscription terms (price, renewal period, cancellation) stated before payment;
      cancellation path as easy as sign-up.

## Performance and mobile

- [ ] Product hero image: responsive `srcset`/`sizes`, AVIF/WebP, `fetchpriority="high"`,
      not lazy-loaded, explicit dimensions or `aspect-ratio`.
- [ ] Other images lazy-loaded; third-party scripts (chat, analytics, reviews widgets)
      deferred and not blocking checkout.
- [ ] LCP ≤ 2.5 s, INP ≤ 200 ms, CLS ≤ 0.1 measured (state lab or field, device, network).
- [ ] Primary action reachable in the thumb zone on 375 px; sticky bars do not obscure
      focused fields (WCAG 2.4.11).
- [ ] One-column forms on mobile; no horizontal scroll at 320 px (WCAG 1.4.10).

## States per step

- [ ] Loading, empty, error (with retry), success, disabled (with reason) and
      permission-denied (e.g. country not served, account blocked) for each step.

## Evidence

- [ ] Playwright (or existing tool) test: successful test-mode purchase.
- [ ] Test: declined payment recovers.
- [ ] Test: price or stock change between cart and payment is surfaced.
- [ ] Test: confirmation reload does not create a second order.
- [ ] axe-core output for cart, each checkout step and confirmation.
- [ ] Screenshots at 375, 768, 1280 and 1440+.
