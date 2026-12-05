# Reference Intelligence Engine: validation report

Date: 2026-12-05. Status: **implemented and benchmarked on three products; working, with documented limits.** Details of
the benchmark: `reports/reference-selection-benchmark.md`. Source research: `reports/reference-intelligence-research.md`.

## What was implemented

| Piece | Where | Notes |
|---|---|---|
| Reference library | `reference-intelligence/` | taxonomy (77 categories in 5 groups), entry schema, per-project-type and per-feature "needs" maps, 110 seed entries across 11 catalog files, source list (31 rows) and source policies |
| CLI | `ship-anything refs search \| show \| list \| add \| update \| validate \| verify \| brief \| lint-brief \| inspect` | metadata-first search, project brief generation, enforcement of the evidence rules, a polite live inspector wrapper |
| Live inspector | `skills/reference-inspection/scripts/inspect-site.mjs` | Playwright; robots.txt enforced; one navigation per viewport; never logs in, clicks or submits; detects (never evades) bot challenges; records computed styles, palette, type, structure, motion by scroll sampling, responsive changes, verified-only technology evidence |
| Agents | `reference-researcher`, `reference-inspector` | researcher also covers the analyst role; the librarian role is the `refs` CLI (deterministic metadata, dedup, verification) |
| Skills | `reference-discovery`, `reference-analysis`, `reference-inspection` | discovery rules and source policy; scoring, comparison, synthesis and the selection report; inspection procedure and per-product screen checklists |
| Process integration | orchestrator, project instructions, design-director / ux / motion / three.js / QA contracts, website, web-app, 3d-product, fullstack workflows | live discovery and inspection come before design; the brief is an input to `DESIGN.md` |
| Gate | G10 "Reference-driven design" (7 checks) | brief passes `lint-brief`; live discovery logged; inspected in a browser; design cites references; built-vs-intended comparison; required pages covered; originality |
| Router | `pos-app` project type; `refs brief` also takes needs from router features (scroll storytelling, 3D, motion, forms, data-viz) | |

Tests: 66 CLI tests pass (20 of them cover the engine, including attempts to cheat it).

## Resources adopted, optional, referenced or rejected

Full table with licences and terms: `reports/reference-intelligence-research.md`.

| Verdict | Resources |
|---|---|
| ADOPTED (built in) | Playwright as the inspection engine; design-system and docs sources (Carbon, Primer, Polaris, GOV.UK…) and public demos (Plausible, Grafana Play, Saleor, Actual Budget…) as library entries; the evidence-labelling discipline |
| OPTIONAL, per project, user-enabled, registered but disabled | Inspo MCP (MIT code; marketing sites only; self-reported 832 sites / 2,320 pages; screenshots belong to their designers), Screenrove MCP (free, 60 req/min, no bulk download), Refero MCP and Mobbin MCP (paid, own account only, write tools disabled), Playwright MCP, Chrome DevTools MCP |
| REFERENCE (read by a person or one polite page lookup) | Awwwards, One Page Love, TeaserTrack |
| HUMAN-BROWSE-ONLY (never fetched by an agent) | Lapa Ninja, Behance, Dribbble, Land-book (terms or edge blocks); Godly pending re-verification; Mobbin and Refero *websites* |
| NOT adopted | vendoring any gallery's screenshots or catalogue; `inspo-mcp install` (rewrites the global config of seven MCP clients); any scraper or bypass tooling |

## What needs installing

- **Required for live inspection:** Playwright and a Chromium build (`npm i -D playwright && npx playwright install chromium`
  in a scratch location, or `PLAYWRIGHT_MODULE_PATH` pointing at an existing install). Without it `refs inspect` exits 3
  with the fix. Everything else (search, brief, lint, add, update, verify) needs only Node ≥ 20.
- **Optional:** any of the MCPs above, added **per project** by the user after review (never globally).

## What works (verified)

- **Search and brief:** metadata-first search by problem fit (category, tags, reference type, evidence, recency, source
  reliability, viewport coverage, accessibility evidence); popularity and awards are not inputs and a test proves it.
  `refs brief` produced sensible per-need candidates for all three benchmark projects; candidates are spread across needs.
- **Inspector, on real sites:** example.com; linear.app (Inter Variable, 64 px h1, Next/React/Cloudflare verified,
  scroll-linked change detected, responsive h1 64 → 56 → 38); apple.com/airpods-pro (10 videos, scroll-linked cards,
  no verified framework because no hard signal exists); shopify.com (geo redirect handled, only Cloudflare verified,
  Tailwind-style classes flagged *inferred*); in the benchmarks also Cuberto (Lenis, Astro, Vercel verified), makemepulse
  (Lenis, Nuxt), Locomotive (Lenis), Gantri (Next.js), Plausible's public demo and design-system pages. A Google search URL
  was refused (robots), a bad host failed cleanly, and a local Cloudflare-style fixture was detected as blocked. Details:
  `skills/reference-inspection/references/inspector-verification.md`.
- **Evidence rules enforced in code:** visual tags need an inspected entry; technologies need evidence; every "Observed" line
  in an analysis needs an `[evidence: …]` pointer; a brief needs 13 sections, no placeholders, ≥ 3 distinct references
  with browser or docs evidence and an analysis file that itself passes the rule, ≥ 1 opened in a browser, and an
  "Evidence limits" line when fewer than 2 were; `inspected: yes` is rejected as ambiguous.
- **Safety:** inspector output is confined to the gitignored cache and never overwrites an earlier capture; third-party
  screenshots, copy and code were not committed in any of the three benchmark repos (checked by the reviewers).
- **Effect on output:** 30 of 40 claimed "reference → decision" links were confirmed in the running products by independent
  reviewers, and a blind reviewer preferred the reference-built dashboard 21/28 to 14/28 (one run per arm; see the benchmark).

## Problems the benchmarks exposed, and what changed

| Problem found | Change |
|---|---|
| `needs.yaml` comma in unquoted YAML truncated need headings | values quoted; validator checks needs structure; test |
| One library entry suggested for 5 of 6 needs | candidates spread across needs |
| Motion-led request got no motion needs | brief merges needs from router features; creative profile preloads motion skills |
| `lint-brief` counted lines, not references; docs-only evidence passed as browser inspection (`yes` alias) | distinct counting, `browser \| docs \| no` evidence levels, alias removed, `Evidence limits` rule |
| Analyses' "Observed" claims unsupported or misattributed | `[evidence: …]` pointer rule, checked by `refs validate` and by `lint-brief` for every analysis a brief names |
| Third-party screenshots could be written to a non-ignored path; re-inspection overwrote captures | `--out` confined to `.ship-anything/cache/`, automatic `-2`, `-3` suffixes |
| No way to mark an existing seed entry inspected | `refs update <id> --file` overlay, validated after merge |
| Inspector cannot reach a demo behind a button | it records CTA link targets so the demo URL can be inspected directly (it still never clicks) |
| Brief header failed its own lint | reworded; test |
| Taxonomy gaps (keypads, status boards) | two categories added |
| A required page in the brief never built | G10 check `required-pages-covered` |
| Implementation defects the references could not prevent (stale refetch, long input, focus, enumeration, per-session lockout, no-JS GET, animated-mode axe, money edge cases) | adversarial e2e kit and checklist items; security-audit failures; scroll QA additions |

## Limitations (honest)

1. **Application interiors are mostly out of reach.** Real POS, CRM and approval-product screens are login-walled. The engine
   gets marketing mockups, docs, READMEs, open-source UIs and the few public demos; for POS no public demo was found.
   The honest evidence levels (`browser`, `docs`) exist because of this, and the brief must say what could not be observed.
2. **The references informed structure and rejection more than visual craft** (POS and motion reviews). They did not prevent
   implementation defects; independent review is still what catches those.
3. **The seed catalog is metadata only.** 110 entries, none inspected; tags and categories for studio sites come from the
   curator's knowledge. Six entries are bot-blocked (Toast, Aesop, Warby Parker, Revolut, TouchBistro, Bagisto demo) and
   carry `confidence: low`. The library is a starting point; live discovery at build time is mandatory.
4. **The inspector is a lab tool:** scroll sampling covers only the first viewport; it cannot reveal JS easing between
   samples, cursor behaviour, reduced-motion handling or mobile motion; one unthrottled run (CLS values are noisy);
   no verified technology without a hard signal; cookie banners and geo redirects change what is seen; `<main>`-less
   SPAs read as no landmarks; blocked-path detection was tested against a local fixture only. During validation the
   inspector helper loaded three real sites three times each (one run loads three viewports), above the "two loads"
   target; the default pacing was raised to 2.5 s afterwards and each run still loads each viewport once.
5. **Terms can change.** Source classes are dated 2026-12-05 and must be re-verified; `robots.txt` is enforced, site terms
   are not (they are a rule for the agent, not code).
6. **Token cost is not measured.** Builders estimated the reference phase at 25–40% of their effort; host-reported builder
   totals were similar to a build without references, from single runs.
7. **One run per product, AI reviewers, no real devices.** The blind comparison is a signal, not proof.

## How future projects use it

```bash
npx ship-anything init --profile web            # installs the library under .ship-anything/reference-intelligence/
npx ship-anything refs brief --describe "restaurant POS with kitchen display"   # skeleton + metadata candidates
#   live discovery (web search, official docs, demos; Inspo MCP if you enabled it), then:
npx ship-anything refs inspect https://…        # 3 viewports, scroll sampling, verified-only tech evidence
#   write analyses (template), fill reports/reference-selection.md, then:
npx ship-anything refs lint-brief               # must pass before design starts
```

The orchestrator does this automatically for any UI: reference-researcher (and reference-inspector for deep inspection)
→ design-director (`DESIGN.md` citing the selected references) → ux-agent → build → frontend-qa-reviewer compares the
result with the intended patterns → gate G10 → independent review. Additions go to the project's `local/` library
(`refs add`, `refs update`) and are never overwritten by `ship-anything update`.
