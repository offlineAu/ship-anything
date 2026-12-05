# Reference Intelligence benchmark: 2026-12-05

Three materially different products were built by an agent following SHIP ANYTHING's installed instructions with the
Reference Intelligence Engine (single-session mode, `init --profile web|creative` from this checkout). Each builder ran
`refs brief`, live discovery, inspected 3–7 real references, wrote analyses and a reference-selection report, designed,
built and self-verified. A **separate** agent then reviewed each product from a fresh clone and tried to prove the
"all gates pass" claim wrong, and also checked whether the claimed reference influence is actually in the product.

| | A. Tallyroom (SaaS dashboard) | B. Tableside (restaurant POS) | C. Orrery (motion-rich marketing site) |
|---|---|---|---|
| Stack (builder's choice) | React 19 + Vite, Hono, `node:sqlite` | React 19 + Vite, Hono, `node:sqlite` | no framework: HTML/ESM/CSS, `node:http`, `node:sqlite` |
| Builder tests | 16 API + 16 e2e | 17 API + 9 e2e | 11 API + 26 e2e |
| Builder gates | G1–G10 PASS, `SELF_VERIFIED` | G1–G10 PASS, `SELF_VERIFIED` | G1–G10 PASS, `SELF_VERIFIED` |
| References inspected | Plausible demo, Carbon, GitLab Pajamas, Polaris, Stripe docs (+1 not selected) | Square (marketing mockups), Square modifier help, OpenEats, Odoo POS docs, satisfecho, Lightspeed (rejected) | Apple AirPods Pro, Cuberto, makemepulse, Locomotive, Gantri, Aesop |
| Opened in a browser | inspector run on all 5, but only Plausible's demo and GitLab's table page gave usable visual evidence; Carbon, Polaris and Stripe findings came from docs text | 2 pages (Square, Lightspeed); the rest docs/README | all 6, scroll-sampled |
| **Independent verdict** | **Not approvable**: 3 major (stale rows after a fast filter change, one 80-char merchant breaks the table, focus lost to `<body>`), 5 medium | **"Mostly agree", gates overstated**: 1 high security (manager-PIN lock resets on re-login; 4-digit PIN found in ~5 min), 3 medium bugs | **"Mostly agree", not entirely**: axe fails on the live (animated) story, duplicate signups distinguishable, focus lost, no-JS form leaks email into the URL; no blockers |
| Design-critique score | 30/40 | mean 3.1/4 across 8 criteria | 3.8/5 |
| Final status | `SELF_VERIFIED` (not `DELIVERED`) | `SELF_VERIFIED` (not `DELIVERED`) | `SELF_VERIFIED` (not `DELIVERED`) |
| Builder tokens (host-reported) | ≈ 239 k | ≈ 269 k | ≈ 286 k |

No independent review has been recorded in these projects' `acceptance.yaml`, so none of them is `DELIVERED` under the
rules SHIP ANYTHING itself enforces. They are good prototypes with documented findings.

## Did the references influence the products? (traceability, checked by the reviewers)

Each reviewer took every "reference → decision" claim from the builder's selection report and looked for it in the
running product.

| Project | Claims checked | Confirmed | Partly | Not present |
|---|---|---|---|---|
| A. Tallyroom | 19 | 16 | 2 | 1 (a required "expense detail with decision history" page was never built) |
| B. Tableside | 15 | 10 | 3 | 2 (check sub-tabs; "needs bill" state, claimed in the analysis but absent) |
| C. Orrery | 6 | 4 | 2 | 0 |
| **Total** | **40** | **30 (75%)** | **7 (17.5%)** | **3 (7.5%)** |

Concrete examples that held up under inspection:
- **A:** the manager overview opens with "N waiting for a decision" (Stripe docs); a hairline KPI strip with computed
  captions (Plausible); cards on phones with merchant and amount leading (Polaris); a reserved chart height after
  Plausible's measured CLS 0.752 became an anti-lesson (the product measures CLS 0); indigo/blue accents rejected.
- **B:** persistent check column beside the item grid, table tiles with minutes open, required modifiers blocking *Add*
  with the missing group named, split as independent part-payments (Odoo), quick-cash with change (OpenEats), big-card
  kitchen board with one next-state button (satisfecho), voided lines retained and audited.
- **C:** Lenis rejected after seeing it on 3 of 4 motion sites, because it hijacks native scroll and would break exact
  reverse-scrolling; a single expo-out easing token adapted (not copied) from Cuberto; "a colour wash is the scene
  change" (makemepulse); Locomotive's measured CLS used as a gate (the product's CLS is 0); the waitlist is a page, not
  Gantri's blocking modal.

## Is the output less generic? (the one controlled comparison)

For the SaaS brief a control existed: the earlier Tallyroom build, made on the same system but **without** the reference
engine. A reviewer who did not know how either was made scored unlabeled screenshots of both (4 screens × 3 widths).

| Dimension (0–4) | Control (no references) | Reference-engine build |
|---|---|---|
| Category fit | 2 | 3 |
| Distinctiveness | 1 | 3 |
| Information hierarchy | 3 | 3 |
| Density / workflow fit | 2 | 3 |
| Typography and colour | 2 | 3 |
| Responsive adaptation | 2 | 3 |
| Polish / consistency | 2 | 3 |
| **Total / 28** | **14** | **21** |

The reviewer preferred the reference build (medium-high confidence). Its reasons were specific: per-row Review actions,
a dedicated "waiting for a decision" banner, an audit-trail line on each submission, OR-numbers in a mono face, and a
ledger-like identity; the control "reads as any dashboard". The reviewer also said the reference build "looks designed
with knowledge of how real finance tools look".

**Caveats, stated plainly:** one run per arm; AI judge on screenshots only; the control also contained a test-data
artifact in a merchant name (run noise); and **the reference build was not functionally better**. Under independent
functional review both builds scored 30/40 on the critique rubric, and the reference build had *more* open major
defects. There was no control for the POS or the motion site; those reviewers judged domain fit against real products
they inspected themselves (POS: "looks and behaves like a purpose-built restaurant POS, not an ecommerce cart"; motion
site: original and not generic SaaS, but "not cinematic in the Active Theory sense").

## What the independent reviews found that the builders and their gates missed

| Class | Where | Note |
|---|---|---|
| Real security defect | B | approval lockout per session, not per target. The builder's own security review said "approvals have their own lock" |
| Races and stale UI | A | slow refetch left stale rows under a new filter; the acceptance record claimed "slow refetch verified" |
| Layout under extreme but valid data | A | one 80-character merchant name collapsed the table at every width |
| Focus lost to `<body>` after actions | A, B, C | on the checklist since the previous benchmark; every builder still missed it |
| Accessibility checked only in the easy mode | C | axe ran only under reduced motion; the animated story fails contrast while text is mid-reveal |
| Enumeration and PII leaks | C | 201 vs 200 for new vs duplicate signup; the no-JS form puts the email in a GET URL |
| Business-logic boundaries | B | a 100% discount makes a check unpayable; refunds still counted in report totals and the payment-method split |
| Reference-process honesty | A, B | an "Observed" claim not supported by the saved evidence; a behaviour credited to Plausible that was the builder's own choice; "inspected: yes" used for docs-only sources; a required page in the brief never built |

All of these were turned into system changes (see `reports/reference-engine-validation.md`).

## What the references did *not* do

- **They did not prevent implementation defects.** Every product had real findings. The references informed information
  architecture, conventions and rejected anti-patterns; they told the builders little about hard behaviour (races,
  focus, security, money edge cases).
- **They gave little visual evidence for application interiors.** Real POS and approval-product screens are behind
  logins or marketing mockups. B's reviewer: "the reference phase gave direction on information architecture at
  modest confidence and little else"; the visual identity was the builder's own. Most of B's structure is well-known POS
  convention that the references mainly confirmed.
- **For motion (C), measured data became mostly constraints and rejections** (no Lenis, CLS gate, one easing, short
  caption beats) rather than visible craft; the reviewer scored it clean and calm but modestly cinematic, and one
  reference lesson (a typographic intro) did not make it into the shipped intro.

## Cost

Builders estimated the reference phase at 25–40% of their effort (self-reported, not measured; the inspector script
takes about 40 s per site, and writing analyses and the brief was the heavy part). Host-reported builder tokens
(239–286 k) were in the same range as the earlier control builder (306 k), but these are single runs with large
variance, so **no efficiency claim is made**.

## Verdict on the question "does it work?"

Mostly yes, with an honest ceiling. The engine reliably makes agents look at real products, record what they actually
saw, and carry specific lessons (and rejections) into the design; a blind reviewer found the result more category-specific
and less generic. It does not replace testing or independent review, it is weakest exactly where the best references
are hidden (application interiors), and its value depends on the evidence rules being enforced in code, which the
benchmark showed they must be (three loopholes were found and closed).

## Method and limits

One run per product. Reviewers are AI agents with browser tooling, not people; Lighthouse, real devices, Safari/Firefox
and screen readers were not used. The blind comparison used screenshots only. Reviewer and builder reports, screenshots
and caches live in the benchmark projects under `/Users/au/Projects/ship-anything-benchmarks/{ref-saas,ref-pos,ref-motion}`
and the reviewers' scratch folders; none of it is committed (third-party captures stay in gitignored caches).
