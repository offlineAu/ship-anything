# Reference Intelligence Engine: source research

Date: 2026-12-05. Scope: Nutlope/inspo, the 12 named reference sources, additional sources, browser-inspection tooling.
Machine-readable companions: `reference-intelligence/sources/curated-sources.md`, `reference-intelligence/sources/source-policies.md`.
Registry entries (all `enabled: false`, `needs-review`): `inspo-mcp`, `screenrove-mcp`, `refero-mcp`, `mobbin-mcp`, `playwright-mcp` in `.ship-anything/registry.yaml` (`chrome-devtools-mcp` already existed).

## Summary and recommendations

1. **The engine should read real product interfaces through official MCPs and documentation, and treat most inspiration galleries as human-browse-only.**
   Of the 12 named sources, only two give a legitimate agent route to production-application screens: Screenrove (free MCP) and, for paying users, Refero and Mobbin (paid MCPs).
   Of the rest, SaaSUI and TeaserTrack tolerate polite fetching, Awwwards and One Page Love allow single-page lookups, and five (Lapa Ninja, Behance, Dribbble, Godly, Land-book) should not be fetched.
2. **Inspo is worth offering as an optional MCP, not vendoring.** It is MIT code over a catalogue of marketing sites; it has no app interiors, no data licence, and no documented rate limit.
3. **The best sources for business-application needs are not galleries.** Design-system docs (Carbon, Primer, Polaris), public demos (Grafana Play, Saleor) and open-source app code (Twenty, Odoo, ERPNext) show real dashboards, tables, checkout and CRM structure and are legitimately inspectable.
4. **Evidence beats memory.** Every reference claim in a design brief must trace to a dated catalog entry, with page-read facts kept apart from inferences.
5. **Encode the ToS rules as hard rules** (section "Risks"). Four sources' terms (Mobbin, Refero, Dribbble, Behance/Adobe) explicitly forbid scraping, and three forbid AI training or benchmarking with their content.

## Inspo (Nutlope/inspo)

Inspected through `gh api`, the npm registry (`npm view`, read-only) and two fetches of inspomcp.dev. Nothing was cloned, installed or run.

**What it is.** "Real websites for your coding agent to learn design from, searchable over MCP." Repo created 2026-04-29, last push 2026-10-28, 1,132 stars, 3 open issues (all small MCP fixes), not archived. Published to npm as `inspo-mcp` 0.2.0 (maintainers hassanelmghari, luffixos). Listed for the MCP registry as `io.github.nutlope/inspo`.

**Coverage (self-reported in README and on the site, not independently counted).**
2,320 captured pages across 832 real sites; desktop and mobile screenshots; traced palettes, real fonts, detected tech; a "fold-by-fold autopsy" per page; 68 canonical reference components with JSX; a DESIGN.md per site extracted from the DOM. The README notes sites that need accounts or paywalls are skipped on purpose, so this is public marketing pages, not application interiors.

**Tools (15, from `apps/mcp/README.md`).**

| Tool | Parameters |
|---|---|
| `search_screens` | query, style?, industry?, macrostructure?, mode?, vibe?, color?, pageType?, paperBand?, displayClass?, accentHue?, device?, limit? |
| `recommend` | brief, macrostructure?, pageType?, mode?, vibe?, color?, device? |
| `get_design_system` | slug, live? (live fetch of the source page supplements thin rows; default on) |
| `compare` | slugs[] (2 to 4) |
| `find_by_color` | hex, tolerance?, limit? |
| `find_similar` | slug, limit?, sameSite? |
| `find_examples_for_macrostructure` | name, limit? |
| `find_components` / `find_reference_components` / `get_reference_jsx` | type, ...; type?, macro?; type, id |
| `get_filters`, `get_site_pages`, `get_screen`, `list_collections`, `get_collection` | zero-arg listings and single-record fetches |

`recommend` also returns "heroGuidance" (fit the hero to the first viewport) and "spacingGuidance" (80 to 160 px section spacing); the README says the spacing numbers were measured from the archive.

**Install.** Hosted (recommended): `claude mcp add --transport http inspo https://inspomcp.dev/api/mcp`, free, no auth. Local stdio: `npx -y inspo-mcp` (fetches the catalogue, about 14 MB, from the CDN and caches it in `~/.cache/inspo-mcp`). `npx -y inspo-mcp install` auto-detects seven clients and rewrites their MCP config (backups saved as `.inspo-backup`): do not use it in SHIP ANYTHING.

**Architecture.** TypeScript MCP server (`@modelcontextprotocol/sdk`) with stdio and Streamable HTTP transports; the HTTP one is a Next.js route on the site's Vercel deployment. No database at query time: the catalogue is a static seed (`static-screens.json`) plus embedding sidecars. Postgres with pgvector is optional for the capture worker and curator dashboard. A Playwright worker captures pages and extracts palette, type ramp and CSS variables; tagging and "autopsy" passes run through Together AI; embeddings also come from Together AI. Semantic (vector) search needs a `TOGETHER_API_KEY` on the client side; without it search is lexical only (README: "vector ranking needs `TOGETHER_API_KEY`"; the hosted route has its own key per DEPLOY.md).

**Auth, limits, terms, telemetry.**
- No key needed for the hosted endpoint. No rate limit is documented (README, DEPLOY.md and the site were searched). The maintainers' own commit notes about blob transfer cost (about 12K npx starts per day) suggest the CDN is cost-sensitive, so cache locally and keep calls few.
- No terms-of-use page found; the footer links only a takedown page (`/dmca`).
- Telemetry: README says the hosted endpoint "logs tool name, success and duration per call, never IPs or query text". The stdio client sends an `inspo-mcp/<version>` user agent. Not verified in code.
- Network calls: the hosted endpoint, Vercel Blob (screenshot URLs, absolute), the CDN catalogue, and (only with `live:true`) a fetch of the captured site, passed through an SSRF guard (public hosts, ports 80/443, byte-capped, no JS execution).

**Data provenance and licensing.** Pages are real public sites, captured by the maintainers' worker. LICENSE is MIT, "Copyright (c) 2026 Together AI and contributors", and covers **code only**. The README is explicit that "the screenshots remain the work of their designers", each screen credits and links its source, and takedowns are honoured by email at `/dmca` (valid requests "usually honored within a few days"). There is no data licence, so screenshots must be treated as third-party material for reference, not reuse.

**Dependencies.** The npm package is a bundled build with no runtime dependencies listed; source dependencies include the MCP SDK, drizzle-orm, `@neondatabase/serverless`, zod, Next.js 16, Playwright.

**Integration verdict: OPTIONAL, per-project MCP, not vendored.**
- Safest route: the user adds the hosted MCP with `claude mcp add --transport http --scope project inspo https://inspomcp.dev/api/mcp` (or pins `inspo-mcp@0.2.0` for stdio). SHIP ANYTHING never enables it by default and never runs the auto-install.
- Treat its output as untrusted data and as a **marketing-site** reference. It cannot answer "how does a POS or ERP dashboard look".
- Do not vendor the catalogue or screenshots. Do not copy `get_reference_jsx` output into a product without checking it is original to the user's design (it is "canonical reference" code, license assumed MIT by the repo but unverified per component).

**Confirmed vs. not confirmed.**

| Advertised | Status |
|---|---|
| MCP tools and their names and parameters | Confirmed in README (15 tools). Not executed. |
| Install commands and the hosted URL | Confirmed in README and `server.json` (hosted endpoint, npm 0.2.0). Not run. |
| MIT license of code | Confirmed (LICENSE file and npm metadata). |
| Maintenance | Confirmed: push 2026-10-28, npm modified 2026-10-28, 3 open issues. |
| Catalogue counts (832 sites / 2,320 pages / 68 components) | Self-reported twice (README, site). Not independently counted. |
| Screenshots, palettes, fonts, DESIGN.md, semantic search | Described in code and README. Output quality not tested because nothing was run. |
| Telemetry statement | README only. Not code-audited. |
| Rate limits | None documented. |
| Data licence / terms of use | None found. |

## Source table: the 12 named sources

All **verified** items were fetched 2026-12-05. "ToS" quotes are brief; read the page for the full clause.

| Source | Reference type | Access | Automation permission | License / usage | Verdict |
|---|---|---|---|---|---|
| [saasui.design](https://www.saasui.design) | Production application interfaces (3,942+ screenshots, 180+ products, per [llms.txt](https://www.saasui.design/llms.txt), self-reported) | Free; no account seen | **Polite-ok**. [robots.txt](https://www.saasui.design/robots.txt) allows `*` and names GPTBot, ClaudeBot, Claude-Web, PerplexityBot; disallows `/api/` and `/studio/`. Sitemap exists. | No terms page found (`/terms` returned 404): **unverified**. Treat image reuse as not granted. | ADOPT (discovery only, with caveat) |
| [screenrove.com](https://screenrove.com) | Production application interfaces, onboarding and checkout flows, motion entries; measured design guides (8,404 screens / 223 products, self-reported in [llms.txt](https://screenrove.com/llms.txt)) | Free, no key | **MCP only**. [robots.txt](https://screenrove.com/robots.txt) bars AI-training crawlers (GPTBot, ClaudeBot, CCBot...) from everything except `/llms.txt`, `/agents`, `/blog`, and says "the MCP endpoint is the supported way in". Limits: 60 req/min per session, 429 with Retry-After. | [Terms](https://screenrove.com/terms): "Do not use automation to bulk-download the capture archive"; "Do not redistribute captured images as your own product library"; MCP use is expressly allowed. | ADOPT (as `screenrove-mcp`, optional enable) |
| [teasertrack.cc/websites](https://teasertrack.cc/websites) | Marketing websites with motion/3D tags: 24 Awwwards Site-of-the-Day entries listed, each with tags (GSAP, Three.js, WebGL), a description and a link | Free; no login seen | **Polite-ok**. [robots.txt](https://teasertrack.cc/robots.txt) allows `*`, disallows `/api/`, `/auth/`, etc. RSS at `/rss.xml`, sitemap. | [Terms](https://teasertrack.cc/terms): scraping banned only if it "degrades the service for others"; no AI clause. Listings credit third parties' sites. | OPTIONAL |
| [awwwards.com](https://www.awwwards.com) | Marketing websites and motion (award winners with tags, libraries) | Free to browse; some features need an account | **Limited**. [robots.txt](https://www.awwwards.com/robots.txt) disallows `/gallery/`, `/websites/?`, `/tag/`, search, `/feed`. Terms do not mention automation. | [Terms](https://www.awwwards.com/terms/) s1: "All rights are reserved and any unauthorized use or reproduction is strictly prohibited"; "may not be used for commercial purposes unless expressly authorized"; featured sites "remain the intellectual property of their creators". | REFERENCE (fetch only a named individual page) |
| [lapa.ninja](https://www.lapa.ninja) | Marketing websites / landing pages (not verified) | Unknown | **Human-only**. A Cloudflare "Attention Required" 403 answered `robots.txt` and `/terms/`. Not worked around. | Terms **unverified**. | HUMAN-ONLY |
| [behance.net](https://www.behance.net) | Visual inspiration (portfolios, case studies) | Free; sign-in for some features | **Human-only**. [robots.txt](https://www.behance.net/robots.txt) disallows ClaudeBot, anthropic-ai, GPTBot and about 17 other AI bots; `/` returned 403 to curl. | Behance terms redirect to [Adobe terms](https://www.adobe.com/legal/terms.html): s6.18 bars "data scraping for machine learning or other purposes"; s17(C) bars using output to "train, test, or otherwise improve any machine learning algorithms". Works belong to their creators. | HUMAN-ONLY |
| [dribbble.com](https://dribbble.com) | Visual inspiration (shots) | Free; account for more | **Human-only**. robots.txt allows many paths but the [terms](https://dribbble.com/terms) forbid it: s7.1 "scraping" "by any automated or non-automated 'scraping'"; s7.2 bars "robots", "spiders", "offline readers" (search-engine spiders excepted). | s11: "you agree not to sell, license, rent... copy, reproduce" Dribbble Content, which includes other users' shots. No AI clause. | HUMAN-ONLY |
| [mobbin.com](https://mobbin.com) | Production application interfaces (real app screens, flows, website sections) | Website: partial free, paid plans for the library; MCP needs Pro/Team/Enterprise | **MCP only (paid, user's own account)**. [robots.txt](https://mobbin.com/robots.txt) names Claude-Code, Codex, Cursor, Devin and others as allowed on listed public paths (including `/mcp`) and disallows AI-training bots. | [Terms](https://mobbin.com/terms) s3: no use of "any scraper, robot, bot, spider, crawler"; crawlers "must follow robots.txt" and "use a descriptive user agent"; no automated tools "to train, test, index, benchmark, or improve any generative AI"; no "standalone content repository" from API/MCP content; s10.3 images may be published "only to a limited extent and only if crediting the IP holders". [MCP page](https://mobbin.com/mcp): OAuth, 60 req/60 s, "Don't copy protected designs, branding, text, or assets verbatim". | OPTIONAL (as `mobbin-mcp`); website HUMAN-ONLY |
| [godly.website](https://godly.website) | Visual inspiration / marketing websites (motion-heavy) | Free (not confirmed) | **Human-only**. The domain answers `301` to `http://recent.design/?ref=godly` (cross-host; recent.design does not mention Godly). [robots.txt](https://godly.website/robots.txt) carries `Content-Signal: search=yes, ai-train=no, use=reference` and disallows ClaudeBot, GPTBot and others. | No terms page found: **unverified**. The redirect target is a different property. | REFERENCE (human-browse; re-verify) |
| [land-book.com](https://land-book.com) | Marketing websites / landing pages | Free; Pro tier exists (`/become-pro/` in robots) | **Human-only**. [robots.txt](https://land-book.com/robots.txt) welcomes AI agents (GPTBot, ClaudeBot, Claude-User, ...) and disallows filters/search; but `/` and `/terms` returned **403** to automated requests, so the edge blocks us. Not worked around. | Terms **unverified**. | HUMAN-ONLY |
| [onepagelove.com](https://onepagelove.com) | Marketing websites (one-page, landing pages; 9,000+ entries per [llms.txt](https://onepagelove.com/llms.txt), humans-curated) | Free to browse | **Limited**. [robots.txt](https://onepagelove.com/robots.txt) allows normal agents and asks them to use the API instead of scraping. The [API page](https://onepagelove.com/api) is a waitlist ("in active development", "20,000+ curated sites"), contradicting robots.txt's "free key in seconds". [Privacy page](https://onepagelove.com/privacy) mentions API/MCP keys with request logging. | [Legal notice](https://onepagelove.com/legal): screenshots "remain the property of their respective owners", shown for review and reference. No scraping or AI clause (`/terms` is 404). | REFERENCE (named pages only; use the API if the user holds a key) |
| [refero.design](https://refero.design) | Production application interfaces (web and iOS screens, flows) and curated styles; 125,000+ screens / 8,000+ flows reported by search snippets, not verified | Public site partial; MCP needs paid Pro/Team/Lifetime | **MCP only (paid)**. [robots.txt](https://refero.design/robots.txt) disallows only GPTBot. [llms.txt](https://refero.design/llms.txt): "connect Refero MCP first". 8,000 calls per month ([setup](https://doc.refero.design/mcp/getting-started)). | [Terms of Use](https://doc.refero.design/legal/terms-of-use) s10/s14: no "scraping, crawling, automation, or systematic extraction to copy Refero Content"; s10: no use "to train, fine-tune, evaluate, or improve machine learning models"; s13 excludes "model training, fine-tuning, benchmarking, dataset creation" from MCP/API use but allows using outputs to build your own products; downloads "do not grant permission to reuse third-party materials". | OPTIONAL (as `refero-mcp`, paid); website HUMAN-ONLY |

Reference types by the need they answer: production-application interfaces come from Screenrove, SaaSUI, Mobbin, Refero. Marketing sites: Awwwards, TeaserTrack, Lapa Ninja, Land-book, One Page Love (and Inspo). Visual inspiration only: Behance, Dribbble, Godly. User-flow references: Screenrove (`list_flows`), Mobbin, Refero. Motion: Screenrove (`search_motion`), TeaserTrack and Awwwards tags.

Not verified for any source: update frequency, whether entries link to the live site beyond what was seen on the pages above, and the real quality of entries (we read landing pages, not entries).

## Additional sources

Same fields; all verified 2026-12-05 unless "unverified". Rows are in `curated-sources.md`.

| Source | Reference type | Access / automation | License / usage | Verdict |
|---|---|---|---|---|
| [IBM Carbon](https://www.carbondesignsystem.com) | Components: data tables, empty states, dashboards | Docs, public. robots: `Content-Signal ai-train=no, ai-input=yes, search=yes`; polite-ok | Apache-2.0 code (GitHub API). Docs text license unverified. | ADOPT |
| [GitHub Primer](https://primer.style) | Components and patterns (data tables, empty states, forms, nav) | Docs, public. robots `Allow: /`; polite-ok | MIT code (primer/react). Docs text license unverified. | ADOPT |
| [Shopify Polaris](https://shopify.dev/docs/api/polaris) | Admin/commerce patterns (orders, products, inventory) | Docs. polaris.shopify.com 301s to shopify.dev; polite-ok | GitHub `Shopify/polaris` is archived (since 2026-09), license field NOASSERTION: unverified | REFERENCE |
| [Material Design 3](https://m3.material.io) | Components, mobile and adaptive layouts | Docs. robots permits except `/archive`, search; polite-ok | Text license unverified | REFERENCE |
| [Apple HIG](https://developer.apple.com/design/human-interface-guidelines) | Platform and mobile conventions | Docs. robots disallows `/search/`, `/reference/`; limited | Terms not read: paraphrase only | REFERENCE |
| [Grafana Play](https://play.grafana.org) | Public demo of a production dashboard app (analytics) | Public, anonymous. robots `Allow: /`, sitemap.txt; polite-ok | Grafana is AGPL-3.0: inspect, do not copy | OPTIONAL |
| [Twenty CRM](https://github.com/twentyhq/twenty) | Open-source CRM; readable production UI code | GitHub public (61.9k stars, push 2026-12-04). `demo.twenty.com` returned 200 but demo behaviour unverified | AGPL-3.0 plus commercial `/* @license Enterprise */` files | OPTIONAL |
| [Saleor demo](https://demo.saleor.io) | Live ecommerce storefront (catalog, cart, checkout) | Public demo. robots allows, disallows filter/cursor URLs; polite-ok | Storefront repo is Functional Source License 1.1 (not MIT): do not copy code | OPTIONAL |
| [Odoo demo](https://demo.odoo.com) and [odoo/odoo](https://github.com/odoo/odoo) | ERP/POS/inventory/CRM application | Demo redirects to master.odoo.com whose robots is `Disallow: /`: human-only. Code readable on GitHub | LGPL-3.0 (Community) | REFERENCE (human demo, code OK) |
| [ERPNext](https://github.com/frappe/erpnext) | ERP/inventory/accounting open source | Code public. `demo.erpnext.com` returned 502 today: unverified | GPL-3.0 | REFERENCE |
| [Cal.com](https://github.com/calcom/cal.com) | Booking and scheduling app (flows, settings) | Code public (50.6k stars) | GitHub reports MIT; `/ee` terms unverified | REFERENCE |
| [UI-Patterns](https://ui-patterns.com), [Empty States](https://emptystat.es) | Pattern descriptions; empty-state gallery | Public; polite-ok (ui-patterns disallows search and json exports) | Terms unverified; do not copy artwork | OPTIONAL |
| [GSAP](https://gsap.com), [three.js examples](https://threejs.org/examples) | Motion and 3D techniques | Docs/examples, public; polite-ok (three.js robots was a redirect page) | three.js MIT (mrdoob/three.js); GSAP license not read here | OPTIONAL |
| [Page Flows](https://pageflows.com), [UX Archive](https://uxarchive.com), [Baymard](https://baymard.com) | User-flow recordings and checkout research | Paywalled or blocked (UX Archive returned 403) | Terms unverified | HUMAN-ONLY |

No source offered an official sitemap of user-flow video recordings that an agent can pull legitimately; flow references via Screenrove, Mobbin or Refero MCPs are the closest.

## Which source for which need

Legend: ● strong fit, ○ partial, – no fit. "(MCP)" requires the user's opt-in; "(paid)" requires the user's own plan.

| Need | Best legitimate sources |
|---|---|
| Dashboards | Grafana Play ●, Carbon ●, Primer ●, Screenrove (MCP) ●, SaaSUI ●, Refero (paid) ●, Mobbin (paid) ● |
| POS | Odoo POS (human-browse) ○, Polaris ○ (Shopify POS UI patterns), no dedicated public POS demo found: say so, do not invent one |
| Ecommerce | Saleor demo ●, Polaris ● (admin side), Baymard (human) ○, Screenrove checkout flows ● |
| CRM | Twenty (code) ●, Odoo (human) ○, Screenrove ○, Refero/Mobbin (paid) ○ |
| Marketing sites | Inspo (MCP) ●, Awwwards ○, TeaserTrack ●, One Page Love ○, Land-book (human) ○, Lapa Ninja (human) ○ |
| Motion | GSAP ●, Screenrove `search_motion` ●, TeaserTrack tags ○, Awwwards ○ |
| 3D | three.js examples ●, TeaserTrack and Awwwards 3D tags ○ |
| Mobile | Material 3 ●, Apple HIG ●, Mobbin (paid) ●, Refero (paid, iOS) ●, Inspo mobile captures ○ |
| Data tables / empty states / onboarding | Carbon ●, Primer ●, Emptystat.es ●, UI-Patterns ○, Screenrove flows ● |
| Admin / inventory / ERP | Odoo (human) ○, ERPNext (code) ○, Polaris ● |

## Browser-inspection tooling

- **Playwright** is already used in this repo (`playwright-cli`, `webapp-testing`, and `playwright-mcp` now registered as OPTIONAL). It drives a real Chromium/Firefox/WebKit, runs the page's JS, and exposes `page.evaluate`, screenshots, accessibility snapshots, network logs.
  Playwright MCP's `--allowed-origins/--blocked-origins` are documented as not a security boundary; `--isolated` keeps the profile in memory; `--extension` reuses the user's real browser profile and should stay off.
- **Chrome DevTools MCP** (`ChromeDevTools/chrome-devtools-mcp`, Apache-2.0, release 1.15.0 on 2026-12-03, already in the registry). Adds performance traces, network and console access, emulation, Lighthouse-style audits. Usage statistics are on by default (`--no-usage-statistics`) and performance tools may query the Google CrUX API (`--no-performance-crux`).
- Others not tested: `web-check` (MIT, hosted-style site scanner), Lighthouse, the user's own DevTools. No new local installs were made for this report.

**Verifiable from a loaded page** (read directly): computed styles (`getComputedStyle`), the fonts actually used (`document.fonts`, `@font-face` rules, network font requests), CSS custom properties on `:root`, stylesheets and scripts loaded (network log, `document.scripts`), globals such as `window.gsap`, `window.THREE`, `__NEXT_DATA__`, `<meta name="generator">`, framework DOM markers (`data-reactroot`, `__NEXT_DATA__`, `ng-version`, `data-astro-*`), layout boxes, viewport behaviour at several widths, and rendered colours.

**Only inferable**: which library produces an animation when it is bundled and minified, design intent, rendering performance without a trace, A/B variants, server stack, conversion impact, anything behind login, and what a hidden state looks like without interacting. Mark these "inferred" in the catalog (see source-policies section 5).

## Risks

1. **ToS and automation.** Mobbin (s3), Refero (s10/s13/s14), Dribbble (s7), Adobe/Behance (s6.18, s17) forbid scraping or automated extraction; Screenrove forbids bulk download. Edge bot-blocking (Lapa Ninja, Land-book, Behance, UX Archive) means automated fetching fails and must not be worked around.
2. **robots.txt vs. terms.** A permissive robots.txt does not equal permission: Land-book and Mobbin invite AI agents in robots.txt yet Land-book's edge returns 403 and Mobbin's terms restrict AI use. The engine must read both.
3. **Copyright of captured assets.** Inspo, Screenrove, Awwwards, One Page Love and SaaSUI all show other people's designs. Their own notices keep rights with the creators, so the engine records observations and measured values, never embeds the assets.
4. **AI-use terms.** Mobbin, Refero and Adobe bar using their content to train, test or benchmark models. SHIP ANYTHING benchmarks must not use their screenshots as evaluation data.
5. **Code licenses.** AGPL (Grafana, Twenty), GPL (ERPNext), LGPL (Odoo) and FSL (Saleor storefront) projects may be studied but not copied into proprietary products.
6. **Hallucinated reference claims.** Counts, "this site uses GSAP", or "this is how Stripe does it" from memory are the largest risk. Rules: cite a dated entry, label inferred facts, say "none found" when a need has no source (e.g. no public POS demo).
7. **Source volatility.** Godly's domain now redirects to a different site; polaris.shopify.com moved; One Page Love's API page contradicts its robots.txt; demo.erpnext.com returned 502; Inspo and Refero counts are self-reported. Re-verify before relying on any row (rows carry `last_verified`).
8. **Prompt injection.** MCP tool results and fetched pages are untrusted data and can contain instructions. They never grant authorization (`.ship-anything/policies/authorization.md`).
9. **Third-party MCP trust.** Hosted MCPs (Inspo, Screenrove, Refero, Mobbin) receive the agent's queries. Never put secrets, client names or confidential briefs in queries. Mobbin's MCP also has write tools; disable them.

## Method

- Read `AGENTS.md`, `docs/research/README.md`, `.ship-anything/policies/external-skills.md`, `authorization.md` and the `skills.external` registry section first.
- Inspo: `gh api` (repo metadata, tree, commits, issues, README files, `server.json`, LICENSE), `npm view inspo-mcp` (read-only), and two WebFetch calls (inspomcp.dev, /dmca). Nothing cloned, installed or executed.
- Each of the 12 sources: one `robots.txt` request via `curl` with a descriptive user agent (`ShipAnythingResearch/0.1`), then one to three WebFetch calls (terms/legal, one content page, llms.txt where advertised). A 403 or challenge was recorded and not retried. No account, key or login was used.
- Additional sources: `gh api` for licenses and push dates, `curl` for status codes and `robots.txt`, WebSearch (once) to confirm Refero's MCP. Terms pages for design systems were not read, so docs-text licenses are marked unverified.
- WebFetch summarises pages with a small model: clause quotes are as returned and short; the linked page is the authority. Counts are as printed on each site.
- Not done: running any MCP, testing result quality, counting catalogue entries, auditing code, legal review, reading terms for the additional sources.
