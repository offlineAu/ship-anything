# Frontend benchmark: 2026-12-04

Validation of the frontend excellence system (`docs/architecture/frontend-system.md`) on two materially
different products. Each was built by one agent following SHIP ANYTHING's installed instructions
(single-session mode, `init --agent claude --profile web` from this checkout), then reviewed from a fresh clone
by a **separate** agent acting as `frontend-qa-reviewer`, which was told to try to prove the delivery claim wrong.

| | Tallyroom (SaaS dashboard) | Kiln & Tide (storefront) |
|---|---|---|
| Brief | Expense submission and manager approval; KPIs and a chart from real data | Ceramics shop: story home with a scroll moment, catalog, product, cart, guest checkout, order lookup |
| Stack (chosen by builder) | React 19 + Vite, Hono, `node:sqlite`, Playwright + axe | SvelteKit (Svelte 5), `node:sqlite`, Vitest, Playwright + axe |
| Direction (DESIGN.md) | "Passbook": ledger green on cool paper, IBM Plex, hairline rules, stamp statuses | Cobalt on speckled stoneware, timber shelves, glaze test tiles, kiln-ledger mono numbers |
| Builder's tests | 13 unit + 23 API + 21 e2e (57) | 31 unit/service + 37 e2e (68) |
| Builder's `gates` | DELIVERED (also under `--rerun`) | DELIVERED (also under `--rerun`) |
| Fresh clone from README | Passed (builder and reviewer) | Passed (builder and reviewer) |
| **Independent review** | **Agrees: DELIVERED.** 0 blocker/major; 2 medium, 11 low. Rubric 30/40 | **Disagrees: NOT APPROVABLE.** 2 high, 2 major, several medium. Rubric 27/40 |
| Host-reported tokens | builder ≈ 306 k, reviewer ≈ 186 k | builder ≈ 381 k, reviewer ≈ 171 k |
| Builder working time | ≈ 70 min | ≈ 75 min |

Evidence lives in each project (`/Users/au/Projects/ship-anything-benchmarks/{saas-dashboard,storefront}`:
`.ship-anything/state/`, `DESIGN.md`, `reports/`) and in the reviewers' scratch folders (not committed).

## What worked

- **Distinct products.** The two outputs share no visual language. Each design came from its own DESIGN.md,
  and the generic-output check visibly changed decisions: the storefront rejected the "cream + serif + clay"
  look its brief invited. The reviewer scored Kiln & Tide 4/4 on distinctiveness.
- **Real functionality.** Both reviewers confirmed real persistence, server-computed prices and KPIs, no
  hardcoded data, no fake saves or payments, and authorization enforced by the API. Tallyroom's KPIs and the
  storefront's filter counts matched independent recomputation from SQLite; 12 concurrent checkouts for the
  last piece produced exactly one order.
- **Evidence-gated delivery.** `gates` drove fresh-clone runs that found real defects before handoff
  (committed `node_modules`, a dev-proxy login failure, stock races).
- **Stack detection.** React was detected for Tallyroom, Svelte for Kiln & Tide, and `react-patterns` was correctly
  withheld from the Svelte project.

## What failed (and why it matters)

**Single-session self-verification produced a false DELIVERED.** On Kiln & Tide, the independent reviewer
found:
- order PII readable by anyone with an order number, through an unsigned cookie holding the raw order number;
- keyboard focus dropping to `<body>` in the glaze picker (WCAG 2.4.3);
- horizontal overflow at DESIGN.md's own 320 px minimum;
- failed checkout submissions discarding the form behind a misleading 500 page.

Five acceptance checks marked PASS were false. On Tallyroom the claim held, but the reviewer still found missed
edge states and a performance PASS measured without throttling.

Common pattern: the builder verified what it built in the way it built it. It tested the cookie it issued, the
widths it designed for, validation errors rather than transport failures, and focus with axe rather than by
watching `document.activeElement`.

## Changes made to SHIP ANYTHING from this benchmark

| Finding | Change |
|---|---|
| Self-verification can pass a broken product | `gates` now returns **SELF_VERIFIED (exit 4)** unless `independent_review` (reviewer, date, report file, APPROVED verdict) is recorded. DELIVERED needs a second pair of eyes |
| Router missed the SaaS brief ("table", "queue", "approve") and assigned no backend skills | Plural-insensitive keywords, SaaS vocabulary, `web-app` type, auth/data features with backend owners, skill's primary agent as tie-break; regression test with the exact brief |
| Stack unknown on an empty repo | Instructions say to re-run `route` after scaffolding |
| Svelte got no guidance for breaking framework changes | Non-React stacks route to `library-docs-lookup` |
| Domain skills not preloaded by `--profile web` | Profiles preload their router project types' skills |
| `.gitignore` let `node_modules` and the DB into commits | Managed block ignores dependencies, build/test output and SQLite files |
| `.agents/skills` duplicated for Claude-only installs | Only skill dirs the installed agents read |
| `gates --rerun` re-ran one e2e suite ~5×; a skipped rerun still said DELIVERED | Dedupes commands; a requested but skipped rerun is NOT DELIVERED |
| commerce-ux assumed a card provider | Offline-settlement path; DESIGN.md overrides skill defaults (general precedence rule) |
| Missed adversarial states, unthrottled perf, focus loss, 320 px, forged credentials, failed submits | frontend-qa-reviewer, production checklist and security-audit updated; G8 performance check requires throttling |
| Inconsistent widths, paths, owners, optional labels, missing example file | Standardised on 1440/1024/768/390 (+ DESIGN.md minimum); `docs/ux/`; design-director owns direction; example installed as `templates/DESIGN.example.md` |

All changes are covered by the CLI test suite (44 tests) and the content validator.

## Not done

- The storefront defects were **not fixed**; the benchmark measured the system, and that product stays
  NOT APPROVABLE until a fix round and re-review.
- Neither benchmark has been re-run on the updated system yet. That re-run is the next validation step.
- No real screen-reader pass, no non-Chromium browsers, no deployment.
- Token figures are host-reported totals for each agent run. There is no baseline run without SHIP ANYTHING,
  so this is not a savings measurement.
