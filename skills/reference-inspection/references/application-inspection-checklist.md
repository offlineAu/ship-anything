# Application inspection checklist

Loaded on demand by `reference-inspection` (procedure step 5). Applications are mostly behind login, so
inspect only what is legitimately available, and label every screen **observed** or **inferred**.

## Legitimate surfaces (in order of preference)

1. Public demo or sandbox the vendor offers without an account (or with a free signup the user performs themselves).
2. Official documentation walkthroughs, help-centre screenshots, release notes and changelogs.
3. Public product tours, interactive demos, launch videos and conference talks by the vendor.
4. Open-source UIs run locally from a repository whose licence permits it (read the licence; describe, never copy code under AGPL, GPL or FSL).
5. Screenshots, recordings or test credentials supplied by the user for this task.

Never: create accounts for the user, guess or reuse credentials, bypass a login, or invent a screen
that was not seen. Record the surface and date next to each screen.

## Labels

- **observed**: seen on a live public surface (name it: demo URL, video timestamp, doc page).
- **inferred**: deduced from docs text, marketing copy or an adjacent screen. State the basis.
- **not seen**: no evidence. Leave it blank rather than guess.

## POS screens

login or staff selection, main sales screen, catalog, categories, item selection, modifiers, cart,
discounts, customer selection, checkout, payment methods, completion, receipts, order history,
refund or void, inventory, reports, staff permissions, settings.

Questions: speed to first item (taps), touch target size, how modifiers interrupt flow, how errors and
offline state show, receipt preview, manager override pattern, hardware assumptions (scanner, printer, drawer).

## SaaS dashboard screens

overview, navigation, data tables, analytics, filters, detail views, settings, onboarding, empty states,
user and permission management.

Questions: what the first screen answers, table density and column control, filter persistence and
URL state, bulk actions, chart types and how they handle empty or sparse data, loading and error states,
keyboard shortcuts, role-based visibility.

## Ecommerce screens

home, category, product detail, variants, cart, checkout, payment feedback, order confirmation, account,
mobile shopping.

Questions: filter and sort behaviour, variant selection feedback (stock, price, image change), cart
persistence and drawer versus page, guest checkout, address and payment validation messages, trust
signals, order status communication, thumb reach on mobile. Do not submit orders or payment forms on
real stores; stop at the last step visible without committing.

## Per screen record

screen name; surface and date; observed or inferred; layout pattern; density; key components; states seen
(empty, loading, error, success); what the user can do next; one lesson. Keep descriptions original and short.

## Motion on applications

Note transitions that carry meaning (panel open, row update, toast, optimistic update), their approximate
duration, and whether reduced motion is respected. Verify by watching the live surface, not by assumption.
