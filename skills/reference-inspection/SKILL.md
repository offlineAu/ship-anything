---
name: reference-inspection
description: >-
  Inspects real public websites and legitimately available product surfaces before design work,
  so UI is grounded in observed evidence instead of generic defaults. Runs a polite,
  robots-respecting Playwright inspector that records palette, type, container, structure,
  scroll-sampled motion, responsive changes and verified-versus-inferred technology, and guides
  manual inspection of applications (POS, SaaS dashboards, ecommerce) through public demos, docs
  and user-provided material. Use when a design or motion task needs concrete references, or a
  user names a site or product to study.
license: MIT
metadata:
  category: design
  version: "0.1.0"
  agents: [reference-inspector, design-director, motion-agent]
---

# Reference inspection

## Purpose

Replace "make it look like a modern SaaS site" with evidence: what a real, named product actually
does on screen, recorded with enough fidelity that a designer or implementer can reuse the
lesson without copying the asset. The skill produces observations labelled observed or
inferred, a concise original-words analysis, and implementation guidance.

## When to use

- A design, redesign or motion task starts and the brief names, or the catalog suggests, real references.
- A user says "like Stripe", "an Apple-style scroll page" or "a POS like Square" and the agent has not looked.
- A reference entry in `reference-intelligence/catalog` is `uninspected` or `stale` and the task depends on it.
- Motion claims ("it uses GSAP", "it is scroll-linked") need evidence before they enter a spec.

Do not use when:
- The page is not public, needs a login, or the site disallows the path in `robots.txt`: stop, see Decision rules.
- A user-provided screenshot or the project's own DESIGN.md already answers the question.
- The goal is competitive pricing or feature research without UI evidence: `competitive-product-analysis`.
- The goal is to review the project's own UI: `design-critique`. Own-site browser QA: `playwright-cli-testing`.
- The goal is to rebuild a site, scrape its content or harvest assets. Never.

## Inputs

- Target URL(s) and why they matter to the current task (category, what to learn).
- The catalog entry id and taxonomy category, if one exists (`reference-intelligence/schemas/taxonomy.yaml`).
- For applications: which legitimate surfaces exist (public demo, sandbox, docs, tour, local open-source build, user screenshots, user-supplied test credentials).
- Where Playwright lives (a project install or `PLAYWRIGHT_MODULE_PATH`).

## Procedure

1. **Check policy first.** Read `reference-intelligence/sources/source-policies.md` and the source's row in
   `curated-sources.md`. `human-only` or `mcp` sources are not fetched by this skill. Then read the
   site's `robots.txt` yourself. The script re-checks it and refuses disallowed paths; there is no override.
2. **Pick pages.** One or two public pages per site (home, plus one product or pricing page if needed).
   At most 1 request per 2 seconds per host and a handful of pages per task.
3. **Run the inspector for marketing and public pages.** From a scratch location with Playwright available:
   `node skills/reference-inspection/scripts/inspect-site.mjs --url <https://...> --id <ref-id> --summary`
   Use `--viewports desktop,mobile` to halve page loads. Output lands in
   `.ship-anything/cache/references/<host>/<date>/` (gitignored). Exit codes: 3 Playwright missing
   (follow the printed fix), 4 robots disallow, 5 blocked or unreachable. On 4 or 5, stop and switch to an
   alternative surface; never retry, rotate agents or evade.
4. **Look at the screenshots yourself.** Open the fold, full and frame images. Confirm they are not
   blank, cookie-walled or an error page. Re-run only for a real reason, not to refresh.
5. **For applications, inspect only legitimate surfaces.** Dashboards, POS, CRM and checkout flows are mostly
   behind login. Use public demos or sandboxes, official documentation walkthroughs, public product tours
   and videos, open-source UIs run locally, user-provided screenshots, or test credentials the user
   supplied. Never create accounts, guess credentials or fabricate a private screen. Follow
   `references/application-inspection-checklist.md` for the screens per product type. For every screen record
   **observed** (seen on a live public surface; name the surface) or **inferred** (deduced from docs,
   copy or a neighbouring screen; say from what). Unseen screens stay "not seen".
6. **Record motion by sampling, then verify by eye.** The script samples scroll positions and reports which
   tracked elements changed transform or opacity ("observed (sampled)"). Open the page in a normal
   browser at the interesting scroll ranges to confirm what the sampling suggests, note easing and
   duration by feel and from the computed transition values, and test reduced motion if the page supports it.
7. **Separate verified from inferred technology.** Copy only `verified` items into the analysis
   technology field and `technologies` in the catalog entry, each with its evidence string. Pattern-based
   items (utility-class "Tailwind") stay in prose as hypotheses.
8. **Convert observations into guidance.** For each notable pattern write Observed, Lesson, Do and Don't.
   Add "what can be learned" and "what must not be copied" (logos, illustrations, photography, copy,
   exact layout composition, proprietary typefaces, code).
9. **Save the analysis.** Copy `reference-intelligence/analyses/_template.md` to
   `reference-intelligence/analyses/<id>.md`, fill every field with concise original descriptions, set
   the catalog entry's `inspection_status`, `date_last_verified` and `analysis_location`.
   Do not commit screenshots or the cache.

## Decision rules

- **robots disallows, or any login, paywall, CAPTCHA, bot challenge, 403 or 429:** stop for that host this
  session. Report it as a finding. Offer public docs, a demo, an archive the user already has, or ask for screenshots.
- **Application with no legitimate surface:** mark `access: login-required`, set `inspection_status: metadata-only`,
  and say what is unknown. A thin honest analysis beats an invented one.
- **Inspector says `inferred`, or sees nothing:** report "not verified". Absence of a global proves nothing
  (bundled, minified or closed-scope libraries are invisible).
- **Scroll-linked versus scroll-triggered:** many value changes across steps suggest scrubbed motion; two
  values suggest a one-shot reveal. Both are hypotheses until seen live.
- **Performance numbers** come from one unthrottled lab run; use them only to compare orders of magnitude, never to rank sites.
- **Copyright and terms:** description in your own words only. If unsure whether a use is allowed, do not use it.

## Tools

- `scripts/inspect-site.mjs` (this skill): sequential, one page per run, honest user agent
  (`ship-anything-reference-inspector`), robots enforced, load/scroll/hover only (no clicks, no forms).
  It has no dependencies of its own and finds Playwright via `PLAYWRIGHT_MODULE_PATH`, then `playwright`,
  `@playwright/test`, `playwright-core`. Real runs and limits: `references/inspector-verification.md`.
- `references/application-inspection-checklist.md`: screens and questions per product type.
- `docs/guides/interface-reconstruction-prompts.md`: turn observed, authorized UI evidence
  into dashboard, user-facing-app, or ecommerce implementation prompts. For third-party
  products, extract transferable patterns and keep the resulting design original.
- `playwright-cli-testing` for manual, interactive browsing of a legitimate surface; `chrome-devtools-debugging`
  for deeper performance or layout inspection of a page you may inspect.
- `scroll-storytelling` and `motion-design` turn motion observations into specs; `frontend-design-direction`
  turns the analysis into a direction.
- Catalog and policy files under `reference-intelligence/` (taxonomy, schema, source policies).

## Quality standards

- Every claim carries its evidence class: observed, sampled, verified, inferred or not seen.
- Screenshots live only in the gitignored cache; analyses hold original, concise descriptions.
- At least one desktop and one mobile view are examined for public sites; the analysis says which were not.
- Colour, type and spacing values are quoted as measured computed values, never "looks like".
- Technology lists contain verified items only, each with evidence.
- Politeness held: sequential, rate-limited, no evasion, no clicks, no credentials.

## Common failures

- Reading a 12000 px full-page capture: it is downscaled until text is unreadable. Read the fold shots and the
  scroll frames (`--frames`), and use the full page only for overall rhythm.
- Landing on a docs index or a marketing page when the target is a demo or a component page: the inspector never
  clicks. Read the "CTA targets" in the summary (or the page's links), then inspect the demo or component URL itself.
- Fetching a whole documentation page into context to learn one fact: prefer the inspector summary for structure,
  and a targeted fetch (a specific section or table) for guidance. Whole docs pages cost a lot of context.
- Overwriting evidence: the CLI never reuses an output folder (`-2`, `-3` suffixes) and refuses any output outside
  `.ship-anything/cache/`; keep it that way when running the script directly.

- Treating a single sampled scroll pass as the animation spec. Verify manually and note easing.
- Reporting "built with Tailwind/GSAP/Three.js" from class names or looks.
- Inspecting a login-gated app by guessing or fabricating screens, or silently mixing inferred screens with observed ones.
- Copying copy, imagery or distinctive layout into the project rather than extracting the principle.
- Committing the cache, or pasting full text of a page into the analysis.
- Ignoring a blocked result and trying another way in. A challenge page is the answer.

## Outputs

- `.ship-anything/cache/references/<host>/<date>/inspection.json` plus screenshots (local, gitignored).
- `reference-intelligence/analyses/<id>.md` from the template, with Observed -> Lesson -> Do / Don't guidance.
- Updated catalog entry fields (`technologies` with evidence, `inspection_status`, `date_last_verified`, `confidence`).

## Done when

- Policy and robots were checked and the result is recorded.
- Each reference is inspected through the script (public pages) or a legitimate surface (applications), and
  every application screen is labelled observed or inferred.
- Screenshots were opened and confirmed meaningful.
- The analysis exists, uses the template, lists verified technology only and a "Not verified" section, and
  separates "what can be learned" from "what must not be copied".
- No credentials, private data, copied assets or screenshots entered the repository.
