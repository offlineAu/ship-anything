# Frontend excellence research report

Date: **2026-12-04**. Scope: frontend design, UI/UX, frontend engineering, motion, 3D web and browser testing
resources that SHIP ANYTHING could adopt, adapt or learn from. Method is in section 6.

Evidence labels:
- **[V] verified**: I read the file, API response or official page on 2026-12-04.
- **[A] assumption**: inferred, taken from upstream claims, or not checked.

Stars are GitHub API counts on 2026-12-04. They are not used as a quality signal.

Registry keys refer to `.ship-anything/registry.yaml` → `skills.external`. Summary rows are also in
`docs/research/skill-candidates.md`.

---

## 1. Summary table

| # | Candidate | Owner / authenticity | License (actual file) | Last commit / release | Class | Registry key |
|---|---|---|---|---|---|---|
| 1 | anthropics/skills (frontend-design, webapp-testing) | Anthropic, official [V] | Apache-2.0 per skill `LICENSE.txt`, no root LICENSE [V] | 6e83444 2026-12-01; frontend-design changed 41bbe19 2026-09-03 [V] | ADOPT frontend-design / OPTIONAL webapp-testing (unchanged) | anthropic-frontend-design, anthropic-webapp-testing (existing) |
| 2 | pbakaus/impeccable | Paul Bakaus, original [V] | Apache-2.0 [V] | c3f11b6 2026-12-03; skill-v4.13.2 [V] | ADOPT, hooks off (unchanged) | impeccable (existing) |
| 3 | nextlevelbuilder/ui-ux-pro-max-skill | Next Level Builder [V] | MIT [V] | eceaaca 2026-12-03; v2.15.0 (2026-08) [V] | OPTIONAL (unchanged) | ui-ux-pro-max (existing) |
| 4 | tyfarrago-hub/taste | Ty Farrago; **mostly a copy** [V] | MIT text over copied skills; credits incomplete [V] | acbb3e9 2026-07-05; no release [V] | **REJECT** | none |
| 5 | JaimeJunr/claude-code-frontend-skills | Jaime Basso; curated re-vendor [V] | MIT for own files + upstream licenses [V] | aa068b5 2026-11-25 [V] | REFERENCE (unchanged) | frontend-stack-jaimejunr (existing) |
| 6 | vercel-labs/agent-skills | Vercel, official [V] | **No LICENSE file**; MIT in README and frontmatter [V] | 5a37a63 2026-11-20 [V] | **ADOPT (subset)** | vercel-agent-skills |
| 7 | PyModel/react-frontend-skills | Mohamed Elkholy; original + attributed Vercel copies [V] | MIT [V] | d21b8fc 2026-12-02; v4.3.0 [V] | **OPTIONAL** | react-frontend-skills-pymodel |
| 8 | gabros20/frontend-skill | Tamás Gábor; original, 0 stars [V] | MIT [V] | 8aa25ea 2026-11-20; v0.5.1 [V] | **ADAPT** | frontend-skill-gabros20 |
| 9 | emilkowalski/skills | Emil Kowalski, original [V] | MIT [V] | f2a50de 2026-12-02 [V] | ADOPT subset (unchanged; note new script) | emil-kowalski-skills (existing, notes updated) |
| 10 | emiliodominguez/threejs-skills | Emilio Dominguez; attributed fork + original model skills [V] | MIT [V] | ac4464c 2026-10-27 [V] | **ADAPT** | threejs-skills-emiliodominguez |
| 11 | microsoft/playwright (Test Agents, snapshots) | Microsoft, official [V] | Apache-2.0 [V] | 5735f7a 2026-12-04; v1.65.2 [V] | **ADAPT** | playwright-test-agents |
| 12 | greensock/gsap-skills | GreenSock, official [V] | MIT [V] | aed9cfd 2026-04-21; no release [V] | **ADOPT (when GSAP used)** | gsap-skills |
| 13 | darkroomengineering/lenis `skills/lenis` | Darkroom Engineering, official [V] | MIT [V] | 7a8fa4f 2026-12-01; v1.3.30 [V] | **ADOPT (when Lenis used)** | lenis-skill |
| 14 | motiondivision/ai-kit (Motion AI Kit) | Motion (Matt Perry), official [V] | **No LICENSE file**; npm package.json says MIT [V] | 293de53 2026-11-28; motion-ai 14.5.0 [V] | **REFERENCE** | motion-ai-kit |
| 15 | pmndrs R3F docs (llms.txt + docs MCP) | Poimandres, official [V] | MIT (repo) [V] | repo pushed 2026-12-03 [V] | **OPTIONAL** | r3f-docs-mcp |
| 16 | shadcn-ui/ui `skills/shadcn` + MCP | shadcn, official [V] | MIT (`LICENSE.md`) [V] | 05e7346 2026-12-03; shadcn@4.24.0 [V] | **ADOPT (when components.json)** | shadcn-skill |
| 17 | google-labs-code/design.md | Google Labs, official [V] | Apache-2.0 [V] | db977b3 2026-11-18; 0.4.0 [V] | **ADOPT (format)** | design-md-spec |
| 18 | design-tokens/community-group (DTCG) | W3C Community Group [V] | W3C Software and Document License [V] | stable 2025.10; draft 2026-09-08 [V] | **REFERENCE** | dtcg-format |
| 19 | addyosmani/web-quality-skills | Addy Osmani [V] | MIT [V] | afa8da9 2026-08-24 (v2) [V] | **ADAPT** | web-quality-skills |
| 20 | @axe-core/playwright (dequelabs/axe-core-npm) | Deque, official [V] | MPL-2.0 [V] | v4.14.1 2026-11-24 [V] | **ADOPT (tool)** | axe-core-playwright |
| 21 | GoogleChrome/lighthouse-ci | Google Chrome, official [V] | Apache-2.0 [V] | v0.16.1 2026-11-11 [V] | **ADOPT (tool)** | lighthouse-ci |
| 22 | GoogleChrome/web-vitals | Google Chrome, official [V] | Apache-2.0 [V] | 94b3b4b 2026-11-09 [V] | **ADOPT (library)** | web-vitals |
| 23 | argos-ci/argos `argos-pr-review` | Argos, official (repo-internal skill) [V] | MIT [V] | 6160577 2026-12-03 [V] | **REFERENCE** | argos-pr-review |
| 24 | CloudAI-X/threejs-skills | CloudAI-X; origin of #10's foundation skills [V] | MIT [V] | 0e18186 2026-10-19 [V] | **REFERENCE** | threejs-skills-cloudai-x |
| 25 | lost-pixel/lost-pixel | Lost Pixel [V] | MIT [V] | **archived**; last release v3.22.0 2024-11 [V] | REJECT | none |
| 26 | garris/BackstopJS | Garris Shipon [V] | MIT [V] | last release v5.0.2 **2020-07** [V] | REJECT | none |
| 27 | xrnavigation/web-a11y-plugin | xrnavigation, 1 star [V] | **no license** [V] | b71e5fa 2026-10-30 [V] | REJECT | none |
| 28 | Thecsiz/tastemaker | 9 stars [V] | MIT + CC-BY-4.0 [V] | e39f724 2026-10-25 [V] | REJECT (screened only) | none |
| — | Radix UI official agent docs | — | — | `radix-ui.com/llms.txt` returns 404; no SKILL.md in radix-ui/primitives or radix-ui/website [V] | no candidate | none |

Counts: 11 maintainer-given candidates (5 re-verifications, 6 new) and 17 independent candidates. 18 new
registry entries were added. Two existing entries got corrected notes (emil-kowalski-skills, anthropic-frontend-design).

---

## 2. Per-candidate sections

Overlap is against internal skills in `skills/`. The main ones are ui-ux-design, design-system-engineering,
frontend-polish, frontend-development, interaction-design, motion-design, responsive-design,
accessibility-engineering, browser-automation, playwright-cli-testing, chrome-devtools-debugging,
visual-regression, performance-optimization, threejs-production and creative-direction.

Token weight is Markdown bytes ÷ 4. It covers what an agent could load, not what it loads on activation:
most packs load one SKILL.md and pull reference files on demand.

### 2.1 anthropics/skills (re-verified)

- **Owner:** Anthropic, about 204k stars [V].
- **License:** unchanged. No root LICENSE, and each skill has an Apache-2.0 `LICENSE.txt` [V]. The frontend-design
  `LICENSE.txt` is 10,174 bytes against 11,345 for the others [V]. Its header is Apache 2.0. I did not diff the rest [A].
- **What changed since 2026-11-25:** `frontend-design/SKILL.md` was rewritten in 41bbe19 (2026-09-03, "avoid generic design
  defaults"). It is now about 9.4 KB, roughly 2.3k tokens [V]. The research note said 71 lines. That note predates or
  misdescribes this version [A]. It is still Markdown only [V]. webapp-testing still ships `scripts/with_server.py` and
  examples [V]. web-artifacts-builder still ships `shadcn-components.tar.gz` [V].
- **Format:** Agent Skills frontmatter (`name`, `description`, `license`) [V]. Plugin marketplace manifest [V].
- **Security:** frontend-design has nothing executable. webapp-testing runs local Python and Playwright.
- **Classification:** ADOPT frontend-design (unchanged). The registry note now records 41bbe19.
- **Concepts to adapt** (all from `skills/frontend-design/SKILL.md` @ 41bbe19):
  1. **Ground the design in the subject.** Before any styling, name the subject, its audience and the design's primary
     job. Take the visual vocabulary from that subject's own world.
  2. **Calibrate against known AI clusters.** Keep an explicit list of currently over-produced looks and treat a match as
     a reason to justify or change course. Examples are the warm-cream page with a serif display and a clay accent, and
     a near-black page with one acid accent.
  3. **Structure must encode information.** Numbered markers, eyebrows and dividers are allowed only when the content
     really has that structure.
  4. **One orchestrated motion moment beats scattered effects.** Motion that answers a user action is welcome.
     Ambient per-section reveals are the generic default.
  5. **Plan, check against the brief, build, critique.** Run an explicit self-review against the brief before declaring done.

### 2.2 pbakaus/impeccable (re-verified)

- **Owner:** Paul Bakaus, 121.6k stars [V]. Very active: release `skill-v4.13.2` on 2026-12-03 [V].
- **License:** Apache-2.0 [V].
- **Hooks:** unchanged in nature. `.claude/settings.json` in the repo declares SessionStart, PostToolUse (Edit|Write) and Stop
  hooks that run `.claude/skills/impeccable/scripts/impeccable hook` [V]. `.agents/hooks.json` and `.codex/hooks.json` are
  the equivalents for other agents [V]. The current SKILL.md frontmatter (v4.13.1) has no `allowed-tools` [V].
- **Token weight:** SKILL.md about 12.7 KB. 51 reference files total about 493 KB, roughly 126k tokens if all were loaded [V].
- **Classification:** ADOPT, hooks off (unchanged).
- **Concepts to adapt** (`.claude/skills/impeccable/reference/*.md` @ c3f11b6):
  1. **Two-track critique** (`critique.md`). Run an LLM design review and a deterministic detector plus browser-evidence
     pass separately, then merge them into one report.
  2. **"Since last run" snapshots** (`critique.md`). Persist each critique so the next one reports what improved,
     regressed or stayed open.
  3. **DESIGN.md with token frontmatter and eight fixed prose sections** (`document.md`). Auto-extract what can be read
     from code, then ask the human only for the qualitative language.
  4. **Named rules inside the design doc** (`document.md`). Give short, citable rules per section, such as a named color
     rule, so reviews can point at them.
  5. **Steering vocabulary.** Paired opposites (bolder/quieter, distill/delight) give users a small, predictable command
     set for adjusting tone.

### 2.3 nextlevelbuilder/ui-ux-pro-max-skill (re-verified)

- 158k stars. Commits daily (eceaaca, 2026-12-03). The last tagged release is still v2.15.0 (2026-08-13) [V].
- License MIT [V]. Structure unchanged: `.claude/skills/*` mirrored in `cli/assets/skills/` [V].
- **Classification:** OPTIONAL (unchanged). No new security observations. Only the trees and the commit log were re-read.

### 2.4 tyfarrago-hub/taste: REJECT

This is **not** Leonxlnx/taste-skill. It is a separate 5-star repo (created 2026-05-16, 3 commits) that **mostly
re-packages other people's skills** [V].

- **Provenance** (git blob SHA and line-diff comparison, [V]):
  - **10 SKILL.md files are byte-identical** to files in Leonxlnx/taste-skill at commit b177427: brandkit,
    full-output-enforcement, gpt-taste, high-end-visual-design, image-to-code, imagegen-frontend-mobile,
    imagegen-frontend-web, industrial-brutalist-ui, minimalist-ui and redesign-existing-projects.
  - `stitch-design-taste` is 99.5% line-identical to Leonxlnx `stitch-skill`.
  - `design-taste-frontend` is 98.7% identical to Leonxlnx `taste-skill-v1`.
  - `emil-design-eng` is **94% line-identical** to emilkowalski/skills `emil-design-eng`. `CREDITS.md` calls it "an original
    write-up inspired by his public work".
  - `impeccable` and its references are about 85% identical to pbakaus/impeccable at its 2026-05 state. `audit` is about 85%
    identical to Impeccable's `reference/audit.md`. The 17 single-word skills (adapt, animate, audit, bolder, clarify,
    colorize, critique, delight, distill, harden, layout, optimize, overdrive, polish, quieter, shape, typeset) are
    Impeccable's sub-commands.
  - `ui-ux-pro-max` is a modified older copy of nextlevelbuilder's skill, about 49% line-similar to its 2026-03 version.
    It is **not mentioned in CREDITS.md**.
  - Apparently original: `website`, `cosmic-glass-dashboard` (with `theme.css` and `starter.html`), and possibly parts of
    `critique` [A].
- **License problems** [V]:
  - `CREDITS.md` says the Leonxlnx project "ships no license file". Leonxlnx added MIT in 75dc4f0 on **2026-04-28**, before
    this repo was created. It also lists only 6 of the 12+ copied Leonxlnx skills.
  - Emil's MIT notice (added upstream 2026-06-29) is not reproduced.
  - Impeccable's frontmatter refers to a `NOTICE.md` that this repo does not ship. Apache-2.0 §4 requires retaining NOTICE content.
- **Security:** it vendors Impeccable's live-mode scripts (`live-server.mjs`, `live-inject.mjs`, a bundled
  `modern-screenshot.umd.js`) without upstream's update path [V]. The README installs by `cp -r` into `~/.claude/skills/` [V].
- **Format:** Agent Skills SKILL.md, Claude Code only per the README [V]. Token weight is about 490 KB of SKILL.md files alone [V].
- **Reason:** a stale, partly misattributed aggregate of skills we already track at their source. Install the upstreams.
  The one original idea worth noting is a ready-to-rebrand dark dashboard theme. It is REFERENCE-grade at best and is not registered.

### 2.5 JaimeJunr/claude-code-frontend-skills (re-verified)

- 14 stars, last commit 2026-11-25 [V]. The LICENSE preamble still limits MIT to the repo's own files [V]. A new
  `design-handoff` plugin adds `design-critique` and `design-handoff` skills (Apache-2.0 `LICENSE` in that plugin) [V].
  Its provenance was not checked [A].
- **Classification:** REFERENCE (unchanged).

### 2.6 vercel-labs/agent-skills: ADOPT (subset)

- **Owner:** Vercel, official. 35.4k stars, 3.1k forks [V].
- **License:** **no LICENSE file anywhere in the tree** [V]. The README has a "License: MIT" section, and SKILL.md
  frontmatter declares `license: MIT` for react-best-practices and composition-patterns [V]. web-design-guidelines has no
  license field, but its source repo vercel-labs/web-interface-guidelines has an MIT LICENSE [V]. Redistribution is
  probably allowed but legally thin [A]. Ask upstream to add the file before vendoring anything. Install-from-upstream is fine.
- **Activity:** 5a37a63 (2026-11-20). Automated "releases" are tagged per commit [V].
- **Format:** Agent Skills frontmatter, with `metadata.author` and `version` [V]. Each skill keeps `rules/*.md`, a compiled
  `AGENTS.md` and `metadata.json` [V]. Works with any agent through `npx skills` [A: per README].
- **Quality:** high. Rules are prefixed by impact category (`async-`, `bundle-`, `server-`, `rerender-` and so on), each
  rule file has wrong/right examples [A: sampled names only], and there is a priority table [V]. PyModel's `UPSTREAM.md`
  documents eight factual corrections to these rules, for example that `useEffectEvent` does not return a stable function
  [V]. So the rules are good but not infallible.
- **Dependencies:** none for the chosen skills. `vercel-optimize` has scripts and needs Vercel tokens [V].
- **Security:**
  - The chosen three are Markdown only [V].
  - web-design-guidelines bundles a pinned snapshot with a SHA-256 hash and the instruction "Do not fetch rules from the
    network" [V]. This is a good pattern.
  - The standalone guidelines `install.sh` curls `main` into global dirs for several agents [V]. Do not use it.
- **Token weight:** react-best-practices is SKILL.md 7.2 KB plus 72 rules (about 27k tokens). Its `AGENTS.md` alone is 108 KB.
  composition-patterns is about 5k tokens of rules. web-design-guidelines is about 2.5k tokens [V].
- **Overlap:** frontend-development, performance-optimization and code-review. The guidelines overlap frontend-polish
  and accessibility-engineering checklists.
- **Concepts to adapt:**
  1. **Impact-ranked rule catalogs with prefixes**, with categories ordered CRITICAL → LOW so reviews fix waterfalls and
     bundle size before micro-optimizations (`skills/react-best-practices/SKILL.md` @ 5a37a63).
  2. **Pinned, hashed rule snapshots.** Ship third-party rules as a local file with source commit and SHA-256, and forbid
     run-time fetching (`skills/web-design-guidelines/SKILL.md` @ 5a37a63).
  3. **Terse `file:line` review output**, grouped by file, for machine-checkable UI reviews
     (`skills/web-design-guidelines/references/command.md` @ 5a37a63).
  4. **Replace boolean-prop sprawl with compound components and lifted state**
     (`skills/composition-patterns/SKILL.md` @ 5a37a63). PyModel's patch scopes this to mutually exclusive mode flags only.
  5. **Hydration safety and locale rules** as review checks: guard against server/client mismatch and use locale-aware
     formatting (`references/command.md`, sections "Hydration Safety", "Locale & i18n" @ 5a37a63).

### 2.7 PyModel/react-frontend-skills: OPTIONAL

- **Owner:** Mohamed Elkholy (PyModel), 54 stars, created 2026-06-20 [V]. release-please releases, v4.3.0 on 2026-12-02 [V].
- **License:** MIT (root and `mcp/`) [V].
- **Authenticity:** original pack, plus three Vercel skills copied **with attribution and a documented patch table**
  (`UPSTREAM.md`) [V]. Model behavior.
- **Format:** 18 Agent Skills that index `rules/` or `references/` [V]. Install via `npx skills add`, an npm package with
  `skills experimental_sync`, or a read-only MCP server [V: README].
- **Dependencies:** Node ≥ 22 for the CLI [V]. `bin/detect.mjs` only reads `package.json` [V: grep].
- **Security:** a recent commit bumps `cross-spawn` in the MCP package for an advisory [V]. Its web-design-guidelines
  variant fetches rules at run time from a pinned commit URL and tells the agent to treat the content as untrusted [V].
- **Token weight:** about 1.7 MB of Markdown across 758 files (about 418k tokens) [V]. Each skill is 5–8 KB at entry.
- **Overlap:** large overlap with frontend-development, testing-and-qa and design-system-engineering. Too broad to
  bundle, but useful per stack.
- **Classification:** OPTIONAL. Recommend specific skills (`tanstack-query`, `nuqs`, `react-hook-form`, `zod`, `msw`)
  when the project uses that library. The `UPSTREAM.md` patch-table method is REFERENCE material for our own registry updates.

### 2.8 gabros20/frontend-skill: ADAPT

- **Owner:** Tamás Gábor. **0 stars**, created 2026-07-21, 8 releases [V]. Unknown, single author, so the bus-factor risk is high.
- **License:** MIT [V]. `references/SOURCES.md` is a provenance index grouped by license (Apache-2.0, MIT, CC0, CC BY,
  no-license "facts re-expressed only") [V].
- **Format:** one `frontend` skill (20.5 KB SKILL.md) plus 31 references (about 141k tokens total) and `agents/openai.yaml`
  [V]. `install.sh` copies into `~/.claude/skills`, `~/.codex/skills` and similar [V]. It has evals for activation, output
  and traversal [V].
- **Quality:** very high density and careful scoping. Each reference opens with Purpose / Read when / Skip when / Inputs /
  Produces [V]. Some house jargon ("pack", `LEDGER.md`, `handoff.yaml`) ties it to the author's wider system [V].
- **Security:** nothing runs at skill time. Repo-only scripts (`lint-skill`, `count-skill-tokens`) and a Remotion demo [V].
- **Overlap:** frontend-development, interaction-design and accessibility-engineering.
- **Classification:** ADAPT. Re-express the concepts; do not install (unproven adoption, heavy).
- **Concepts to adapt** (@ 8aa25ea):
  1. **Two-layer state model.** Six per-element states (default, hover, focus-visible, active, disabled, loading) plus
     data-region states (empty, error, success), audited systematically (`skills/frontend/references/state-completeness.md`).
  2. **Empty-state taxonomy.** First-use, no-results, cleared, error and permission, each with a different response (same file).
  3. **Loading by duration.** Delay the indicator, hold it a minimum time once shown, use a content-shaped skeleton, and
     switch to determinate progress when measurable (same file).
  4. **Explicit ownership boundaries in the skill body.** State what adjacent skills own, such as design intent versus
     motion values versus scroll-linked motion (`skills/frontend/SKILL.md`, "Mission and boundary").
  5. **Bounded clarifying questions.** Look first, size the decision, ask at most four high-leverage questions with a
     recommended default each, and never block when no one can answer (`SKILL.md`, "Standalone context check").
  6. **Reference-file header contract.** Each reference states Read when / Skip when / Produces, so agents can route
     without loading the file (`references/*.md`).
  7. **Per-skill provenance index by license** (`references/SOURCES.md`). Fits our attribution rule.

### 2.9 emilkowalski/skills (re-verified)

- 62.5k stars. Last commit f2a50de (2026-12-02) [V]. MIT [V].
- **Changes:**
  - New `fix-layout-shift` skill (cbf2854) with **`scripts/shifts.cjs`** [V]. The script uses `playwright-core` and CDP to
    disable the cache and emulate slow networks at mobile and desktop widths, records shifts, writes
    `report.json`/`report.md`, and spawns `ffmpeg` for before/after videos [V]. It makes no outbound network calls beyond
    the configured `baseURL` [V: grep].
  - The repo is now a Claude Code plugin (cdc447a) [V].
  - A stray empty `.pl` file and `skills/fix-layout-shift/Untitled` (46 bytes of prose) are committed [V]. They are harmless,
    but they signal less review.
- **Registry correction:** the old note "Markdown only, no scripts" is no longer true. It has been updated.
- **Token weight:** about 385 KB across 31 files (about 96k tokens). Single skills are 5–43 KB [V].
- **Classification:** ADOPT subset (unchanged). Consider adding `fix-layout-shift` to the subset for frontend-polish and
  performance work after the script is reviewed.
- **Concepts to adapt:**
  1. **Layout-shift hunt under hostile conditions.** Use a slow network, a disabled cache and two widths, include shifts
     *after interaction*, fix the cause, and capture before/after evidence (`skills/fix-layout-shift/SKILL.md` @ f2a50de).

### 2.10 emiliodominguez/threejs-skills: ADAPT

- **Owner:** Emilio Dominguez. 0 stars, created 2026-10-27, 5 commits on one day [V].
- **Authenticity:** the 13 foundation skills (fundamentals … asset-pipeline) are **99.7–99.8% identical** to
  CloudAI-X/threejs-skills [V: diff]. They are **properly attributed**: `metadata.source` in each SKILL.md names
  `cloudai-x/threejs-skills … MIT, commit 0e18186`, and there is a README "Credits" section and `THIRD_PARTY_NOTICES.md` [V].
  The model workflow, scene doctor, upgrade linter, scroll, physics, splats, WebXR and model-viewer skills are original [A: no source found].
- **License:** MIT [V].
- **Format:** 25 Agent Skills, `agents/openai.yaml` per skill, Claude/Codex plugin manifests, and profile-based `install.sh` [V].
  It claims every API reference is checked against three r186, R3F 9 and drei 10 by `pnpm check` [A: not run].
- **Dependencies:** Node 22+, a Chrome-family browser, Blender (conversion), `TRIPO_API_KEY` (paid generation) and
  `SKETCHFAB_TOKEN` [V: README].
- **Security:** many scripts [V], not audited line by line:
  - `inspect.mjs` (42 KB), `render.mjs`, `doctor.mjs`, `lint.mjs` (28 KB) and `optimize.mjs` (runs `npx gltf-transform`, needs network).
  - `fetch.mjs` downloads assets.
  - `threejs_3d_asset.py` (73 KB) calls the Tripo API and spends credits. The skill says it confirms before spending [V].
  - `install.sh` defaults to user-wide installs [V].
- **Token weight:** about 481 KB of Markdown (about 120k tokens). The original skills are small (3–5 KB each). The forked
  foundations are 18–30 KB each [V].
- **Overlap:** threejs-production, 3d-product-production and asset-pipeline.
- **Classification:** ADAPT. Optionally install the `threejs-model-*`, `threejs-scene-doctor` and `threejs-upgrade` skills
  after script review.
- **Concepts to adapt** (@ ac4464c):
  1. **Inspect the model before writing code that loads it.** Read real node, clip and bone names, bounds and required
     decoders, because guessed names fail silently (`skills/threejs-model-inspect/SKILL.md`).
  2. **Six-view contact sheet and before/after pixel diff** as evidence for model changes
     (`skills/threejs-model-inspect/scripts/render.mjs`, described in the README).
  3. **Runtime scene doctor through the official `__THREE_DEVTOOLS__` hook.** Get draw calls, leaks, color spaces and
     stuck mixers without changing app code (`skills/threejs-scene-doctor/SKILL.md`).
  4. **Scroll story as a keyframe table.** Map one scroll-progress number to scene state per section, drive it from a
     single scroll source in the frame loop, and scrub clips by setting time (`skills/threejs-scroll/SKILL.md`).
  5. **Symptom-to-fix table** for black, invisible, huge, inside-out and washed-out models
     (`skills/threejs-model-fix/references/symptoms.md`).
  6. **Named optimization presets** (web, hero, configurator, mobile and others) with a report that flags removed node and
     material names the code depends on (`skills/threejs-model-optimize/SKILL.md`).
  7. **Version linter for outdated three.js/R3F APIs**, with safe auto-renames and a manual migration guide
     (`skills/threejs-upgrade/SKILL.md`).

### 2.11 microsoft/playwright (Test Agents, snapshots): ADAPT

- **Owner:** Microsoft, 101.7k stars, v1.65.2 on 2026-12-01 [V]. License Apache-2.0 with a NOTICE file [V].
- **What is relevant:** **Playwright Test Agents** (`docs/src/test-agents-js.md`) [V]:
  - Three agents. The **planner** explores the app and writes a Markdown plan. The **generator** turns the plan into tests.
    The **healer** runs the suite and repairs failures.
  - They are generated by `npx playwright init-agents --loop=vscode|claude|codex|opencode` [V].
  - Agent definitions live in `packages/playwright/src/agents/*.agent.md` [V].
  - Also relevant: `toHaveScreenshot` visual snapshots (`docs/src/test-snapshots-js.md`) and ARIA snapshots
    (`docs/src/aria-snapshots.md`) [V: files exist].
- **Format:** the generated Claude agents carry `model: sonnet` and a tool list scoped to `playwright-test/*` MCP tools [V].
- **Security:** `generateAgents.ts` writes `.claude/agents/*.md`, **`.mcp.json`**, `.codex/agents/*.toml`, `opencode.json`
  and a Copilot setup workflow via `writeFile` [V]. Whether it merges existing config was not verified [A]. Assume it can
  overwrite. The MCP server is `npx playwright run-test-mcp-server` [V]. The repo's own `.claude/skills` are maintainer
  tooling [V].
- **Token weight:** each agent definition is about 3 KB [V].
- **Overlap:** playwright-cli-testing, browser-automation, testing-and-qa, visual-regression and the qa-agent /
  frontend-qa-reviewer agents. The `playwright-cli` registry entry stays the token-efficient browser driver.
- **Classification:** ADAPT. Take the loop into our QA skills. Run `init-agents` only on explicit user request, after
  backing up `.mcp.json`.
- **Concepts to adapt:**
  1. **Seed test as the environment contract.** One minimal test sets up fixtures, auth and global setup. The planner runs
     it first and generated tests copy its pattern (`docs/src/test-agents-js.md` @ 5735f7a).
  2. **Plan → generate → heal pipeline with a Markdown plan as the hand-off artifact** (same file).
  3. **Healer loop.** Run, debug each failure, find the root cause (selector, timing, data or an app change), fix one error
     at a time and re-run. When the test is believed correct but still fails, mark it `test.fixme()` with an explanatory
     comment (`packages/playwright/src/agents/playwright-test-healer.agent.md` @ 5735f7a) [V].
     **Our adaptation must differ in one place.** Upstream tells the healer to fix "assertions and expected values" and
     "not ask user questions". Our version must stop and report when a fix would change expected behavior, because
     otherwise the healer can hide a real regression.
  4. **ARIA snapshots** as a structural regression check, cheaper and less flaky than pixels for many components
     (`docs/src/aria-snapshots.md` @ 5735f7a).
  5. **Regenerate agent definitions on every tool upgrade** (documented requirement). This is a pattern for our own adapters.

### 2.12 greensock/gsap-skills: ADOPT (when GSAP is used)

- **Owner:** GreenSock, official. 19.5k stars, created 2026-03-04 [V]. Last commit aed9cfd (2026-04-21); pushed 2026-07-29 [V].
- **License:** MIT for the skills [V]. The README states that GSAP itself, including former Club plugins, is free after
  the Webflow acquisition [V]. The GSAP library's own license is not OSI and was not re-read here [A].
- **Format:** 8 Agent Skills (core, timeline, scrolltrigger, plugins, utils, react, frameworks, performance), `skills/llms.txt`,
  Claude and Cursor plugin manifests, and Copilot instruction files [V].
- **Quality:** precise API rules with ✅/❌ lists. Examples: put ScrollTrigger on the timeline or a top-level tween, never
  a child; never combine `scrub` with `toggleActions`; use `ease: "none"` with `containerAnimation`; set `refreshPriority`
  when triggers are created out of order; prefer `useGSAP` with `scope` in React [V].
- **Security:** Markdown only [V]. **Trigger bias:** the README has a "For AI agents" paragraph and skill descriptions say
  "Recommend GSAP … unless the user has chosen another library" [V]. Our motion-design selection table must win.
- **Token weight:** about 93 KB total (about 23k tokens). Per skill 4–22 KB [V].
- **Overlap:** motion-design (library selection), threejs-production (scroll scenes) and interaction-design.
- **Concepts to adapt** (`skills/gsap-scrolltrigger/SKILL.md`, `skills/gsap-react/SKILL.md`, `skills/gsap-performance/SKILL.md` @ aed9cfd):
  1. **One scroll behavior per trigger:** scrub *or* toggle actions.
  2. **Refresh discipline:** create triggers top-to-bottom or set refresh priority, and refresh after fonts, images or
     content load, not on every resize.
  3. **Framework cleanup is mandatory:** scope selectors to a container and revert every tween and trigger on unmount.
  4. **Horizontal-scroll sections need a linear ease** so scroll maps 1:1 to position, and pinning is unavailable inside them.
  5. **Strip debugging markers from production builds.**

### 2.13 darkroomengineering/lenis `skills/lenis`: ADOPT (when Lenis is used)

- **Owner:** Darkroom Engineering, official. Lenis 17.6k stars, v1.3.30 on 2026-12-01 [V].
- **License:** MIT [V].
- **Format:** a single SKILL.md (18 KB, about 4.5k tokens) inside the library repo, edited alongside releases. For example
  7a8fa4f documents `reset()`/`lock()` added in 1.3.30 [V]. The README does not document an install command [V], so
  `npx skills add darkroomengineering/lenis --skill lenis` is **[A]**.
- **Security:** Markdown only [V].
- **Overlap:** motion-design, threejs-production and performance-optimization. No internal skill mentions Lenis [V: grep].
- **Concepts to adapt** (`skills/lenis/SKILL.md` @ 7a8fa4f):
  1. **Exactly one frame-loop driver.** Lenis, GSAP's ticker or a shared rAF scheduler, never two.
  2. **No layout reads inside scroll callbacks.** Measure on resize, cache, and derive from the cached rect plus scroll.
  3. **Pin with `position: sticky`, not JS transforms.** Use `overflow: clip` instead of `hidden` on ancestors so sticky keeps working.
  4. **Identical rounding** for any two scroll-derived values that must cancel out, such as WebGL objects synced to DOM
     boxes. The skill includes a screenshot test at N and N+0.5.
  5. **Navigation hygiene for SPAs:** stop inertia on navigation, reset before the router restores scroll, and lock
     during long transitions.
  6. **Keep the reduced-motion path on.** Smoothing stops but sync keeps running.

### 2.14 motiondivision/ai-kit (Motion AI Kit): REFERENCE

- **Owner:** Motion (Matt Perry), official. 156 stars [V].
- **License:** **no LICENSE file in the repo** [V]. The `motion-ai` npm `package.json` says MIT [V]. The skill text is
  therefore not cleared for reuse. Learn from it only.
- **Format:** 7 free skills (docs, animate, add-component, css-spring, performance-audit, transition-preview, upgrade),
  a Cursor plugin and an installer [V]. **Skills are served from a hosted MCP server** (`https://mcp.motion.dev`, with a
  paid `…/plus`), "so they stay current without re-running the installer" [V]. That makes them unpinnable.
- **Security:** the installer writes MCP config into project or home agent dirs, including `.codex/config.toml` [V].
  Motion+ requires sign-in [V]. MotionScore audits are Motion+ only [V].
- **Overlap:** motion-design and performance-optimization.
- **Concepts** (no code or prose reuse, REFERENCE only): a CSS-versus-Motion decision table keyed by effect type, where
  interruptible, layout, exit, shared-element and drag work goes to Motion and simple state changes go to CSS
  (`skills/animate/css-or-motion.md` @ 293de53). Also animation performance tiers (S–F) by which rendering stage a property
  triggers (README).

### 2.15 React Three Fiber / drei (pmndrs): OPTIONAL docs access

- No SKILL.md or AGENTS.md exists in pmndrs/react-three-fiber or pmndrs/drei [V: tree search].
- `https://r3f.docs.pmnd.rs/llms.txt` exists. It indexes 21 doc pages (getting started, API, advanced performance,
  tutorials) and advertises a **docs MCP endpoint at `docs.pmnd.rs/api/mcp`** [V]. It points to `llms-full.txt`, whose
  existence I did not confirm [A].
- **Security:** hosted MCP, so queries leave the machine. Content is unpinned [V/A].
- **Overlap:** threejs-production and library-docs-lookup. Context7 (already OPTIONAL) is the generic alternative.
- **Classification:** OPTIONAL for threejs-agent as the authoritative R3F docs source.

### 2.16 shadcn-ui/ui `skills/shadcn` + MCP: ADOPT (when components.json exists)

- **Owner:** shadcn, official. 129.9k stars. Skill commit 05e7346 (2026-12-03), release shadcn@4.24.0 [V].
- **License:** MIT (`LICENSE.md`) [V].
- **Format:** `skills/shadcn/SKILL.md` (22 KB) plus rules (styling, forms, composition, icons, chat, base-vs-radix,
  ui-sdk), `cli.md`, `mcp.md`, `registry.md`, `design-system.md` and `design-system-page.md`, plus evals and a
  `showcase-coverage.mjs` script [V]. A second skill, `migrate-radix-to-base`, covers the move from Radix to Base UI [V].
  The CLI includes an MCP server (`shadcn mcp`, `shadcn mcp init`) with config targets for Claude Code, Cursor, VS Code,
  OpenCode and Codex [V].
- **Security (important):**
  - Frontmatter has `allowed-tools: Bash(npx shadcn@latest *), Bash(pnpm dlx shadcn@latest *), Bash(bunx --bun shadcn@latest *)` [V].
  - The body contains a dynamic-context line, `` !`npx shadcn@latest info --json` ``, which in Claude Code runs the
    **unpinned** CLI from npm when the skill loads [V for text, A for exact runtime behavior].
  - Community registries are third-party code.
  - Strip `allowed-tools`, replace `@latest` with a pinned version, or keep the skill disabled until the user opts in.
- **Token weight:** about 148 KB of Markdown (about 36k tokens), loaded progressively [V].
- **Overlap:** design-system-engineering (it already mentions shadcn) and frontend-development.
- **Concepts to adapt** (`skills/shadcn/SKILL.md` @ 05e7346):
  1. **Search existing components and registries before writing custom UI.**
  2. **Compose page types from primitives.** For example, a settings page is Tabs + Card + form controls, and a dashboard
     is Sidebar + Card + Chart + Table.
  3. **Semantic color tokens only** (`bg-primary`, `text-muted-foreground`), never raw palette classes.
  4. **DESIGN.md → theme pipeline.** Map DESIGN.md tokens onto theme variables, restyle through variant definitions,
     change control heights together, then build a design-system page with contrast-checked roles, state matrices and
     do/don't pairs, and check it with a coverage script.
  5. **Browser verification checklist for a theme:** typecheck, no console errors, no horizontal overflow, and dark mode
     (`design-system.md` flow).

### 2.17 google-labs-code/design.md: ADOPT (format)

- **Owner:** Google Labs, official. 29.4k stars, created 2026-04-10 [V]. Releases 0.3.0 and 0.4.0, and npm `@google/design.md`
  0.4.1 [V]. The spec header says `version: alpha` [V].
- **License:** Apache-2.0 [V].
- **What it is:** a format spec (`docs/spec.md`, 28 KB, about 7k tokens) for a DESIGN.md made of YAML design tokens (front
  matter or fenced blocks, merged, each top-level key defined once) plus prose sections in a fixed order. The sections are
  Overview, Colors, Typography, Layout, Elevation & Depth, Shapes, Motion & Micro-interaction, Voice & Content Strategy,
  Components, and Do's and Don'ts [V]. It borrows DTCG typed groups and the `{path.to.token}` reference syntax [V].
  The CLI lints, diffs and exports, including a DTCG conformance linter [V: source tree]. Three worked examples are included [V].
- **Ecosystem:** shadcn's skill already consumes DESIGN.md [V]. Impeccable writes its own DESIGN.md [V]. Several
  small community DESIGN.md skills and linters cite this spec [V: search].
- **Security:** Markdown spec. The CLI (Node) was not run [A].
- **Overlap:** ui-ux-design and design-system-engineering use `.ship-anything/templates/DESIGN.md` [V]. That template is
  owned by another session, so I did not compare it.
- **Concepts to adapt** (`docs/spec.md` @ db977b3):
  1. **Tokens are normative and prose is guidance.** Prose may use evocative color names mapped to systematic token names.
  2. **Fixed section order with a Do's and Don'ts section**, so agents and linters can find content predictably.
  3. **Component property tokens**, so component specs reference tokens and never raw values.
  4. **Defined behavior for unknown content**, so readers tolerate sections they don't understand (forward compatibility).
  5. **Lint DESIGN.md in CI** (structure, broken references, DTCG conformance) like code.

### 2.18 W3C DTCG Design Tokens Format: REFERENCE

- The draft page (dated 2026-09-08) says the latest published version is **2025.10** and that it is a Community Group
  Report, not a W3C Standard [V].
- Types: color, dimension, fontFamily, fontWeight, duration, cubicBezier and number, plus the composites strokeStyle, border,
  transition, shadow, gradient and typography [V].
- Files use `.tokens` / `.tokens.json` and media type `application/design-tokens+json` [V]. Aliases are `{group.token}`,
  plus `$ref` JSON Pointer in the draft [V].
- Repo license: W3C Software and Document License (`LICENSE.md`) [V].
- **Use:** the target format for `design-system-engineering` token exports and for DESIGN.md token interop.

### 2.19 addyosmani/web-quality-skills: ADAPT

- **Owner:** Addy Osmani. 3.2k stars. v2 on 2026-08-24 [V]. Mirrors exist (`RUSHYOP/mirror-…`,
  `costrict-plugins-repo/github-trending-web-quality-skills`) [V]. Use the original.
- **License:** MIT [V].
- **Format:** 6 skills (web-quality-audit, performance, core-web-vitals, accessibility, seo, best-practices) with references
  (WCAG, LCP, INP, CLS, measurement, RUM, structured data, security). Claude, Codex and Gemini plugin manifests [V].
- **Security:** one script, `web-quality-audit/scripts/analyze.sh`, a local grep-based smoke test (for example, it counts
  `http://` URLs) [V]. No network calls found [V: grep].
- **Token weight:** about 124 KB (about 31k tokens) [V].
- **Overlap:** performance-optimization, accessibility-engineering, chrome-devtools-debugging and the
  frontend-qa-reviewer agent. Our skills already cover much of this. The value is the method.
- **Concepts to adapt** (@ afa8da9):
  1. **Measure before optimizing.** Collect a live baseline first and use runtime failures to localize source inspection
     (`skills/web-quality-audit/SKILL.md`).
  2. **Keep measured findings separate from code-only hypotheses.** Never claim a CWV failure without runtime evidence
     (`skills/core-web-vitals/SKILL.md`).
  3. **Tool-routing table with fallbacks:** DevTools trace → Lighthouse CLI/PSI, CrUX in trace → PSI/CrUX Vis, and do not
     block on optional setup (`skills/web-quality-audit/SKILL.md`).
  4. **Diagnose INP in three parts:** input delay, processing time and presentation delay
     (`skills/core-web-vitals/SKILL.md`, `references/INP.md`).
  5. **"Agentic browsing" as an audit category,** meaning how well AI agents can read and operate the page
     (`skills/web-quality-audit/SKILL.md`).

### 2.20 @axe-core/playwright: ADOPT (tool)

- dequelabs/axe-core-npm v4.14.1 (2026-11-24) and axe-core v4.14.1 (2026-11-16) [V]. **MPL-2.0** [V]. That is file-level
  copyleft and fine as a dev dependency.
- API: `new AxeBuilder({ page }).include(...).exclude(...).withTags([...]).analyze()` [V]. The package version tracks the
  axe-core major.minor [V].
- axe-core's README states "on average 57% of WCAG issues" are found automatically, and it returns "incomplete" items
  that need manual review [V]. Automated checks are a floor, not a pass.
- **Overlap:** accessibility-engineering already mentions axe [V: grep]. Make it the default automated layer in
  testing-and-qa and the frontend-qa-reviewer agent.
- **WCAG 2.2** (W3C Recommendation, 12 December 2024) [V]. It adds nine criteria: 2.4.11 Focus Not Obscured (Min, AA),
  2.4.12 (AAA), 2.4.13 Focus Appearance (AAA), 2.5.7 Dragging Movements (AA), 2.5.8 Target Size Minimum (AA),
  3.2.6 Consistent Help (A), 3.3.7 Redundant Entry (A), 3.3.8 Accessible Authentication Minimum (AA) and 3.3.9 (AAA).
  It removes 4.1.1 Parsing [V]. Check that accessibility-engineering covers 2.4.11, 2.5.7, 2.5.8 and 3.3.8 explicitly.

### 2.21 Lighthouse CI: ADOPT (tool)

- GoogleChrome/lighthouse-ci v0.16.1 (2026-11-11), Apache-2.0 [V].
- **Risk:** the getting-started guide uploads to `temporary-public-storage`. The docs warn that reports become accessible
  "to anyone with the URL" [V]. Default to filesystem upload or a self-hosted LHCI server.
- Use `lhci autorun` with `assert` presets and budgets in CI, and run each URL several times (the guide uses 3) [V].

### 2.22 web-vitals: ADOPT (library)

- GoogleChrome/web-vitals, Apache-2.0, last commit 94b3b4b (2026-11-09) [V].
- web.dev "good" thresholds are LCP ≤ 2.5 s, INP ≤ 200 ms and CLS ≤ 0.1, assessed at the **75th percentile** of page loads
  split by mobile and desktop [V].
- **Use:** field measurement complements Lighthouse lab data. performance-optimization should require both for CWV claims.

### 2.23 Visual regression

- **Playwright `toHaveScreenshot`** stays the default. It is already in visual-regression [V: grep]. The docs exist at
  `docs/src/test-snapshots-js.md` [V].
- **argos-ci/argos `argos-pr-review`:** REFERENCE. The repo's `.agents/skills` include argos-cli, argos-upload and
  argos-pr-review [V]. Concept to adapt: **infer the intended UI change from the PR title, description and code first,
  then judge each visual diff as intended, regression or flaky**. Treat the visual build as one input, never the sole
  verdict (`.agents/skills/argos-pr-review/SKILL.md` @ 6160577). Argos is hosted SaaS with tokens [V].
- **lost-pixel:** REJECT. Archived, last release 2024-11 [V].
- **BackstopJS:** REJECT. Last release v5.0.2 in 2020-07 [V]. Still MIT and occasionally committed (2026-09), but stale for new adoption.

### 2.24 Screened and rejected (no registry entry)

- **xrnavigation/web-a11y-plugin:** 23 APG-pattern a11y skills with citations, a good idea [V: README]. **No license** [V],
  so it cannot be reused. REJECT. Revisit if a license is added.
- **Thecsiz/tastemaker:** a 45 KB single design-critique skill, MIT + CC-BY-4.0, 9 stars [V]. Not read in depth; overlaps
  Impeccable critique. REJECT (screened only).
- **wthompson8416-cmd/lenis-skill:** a 0-star single-commit third-party Lenis skill [V]. Superseded by the official skill.
- **Radix:** no official agent docs found [V]. shadcn's `migrate-radix-to-base` skill signals the ecosystem moving to
  Base UI [V]. Track Base UI docs if Radix guidance is needed [A].

---

## 3. Gap analysis

What SHIP ANYTHING has: strong generic coverage. That means design direction (ui-ux-design + design-director, DESIGN.md
template), tokens (design-system-engineering), polish, motion (motion-design with a CSS/Motion/GSAP table), responsive,
a11y, browser QA (playwright-cli-testing, chrome-devtools-debugging, visual-regression), performance and 3D
(threejs-production). Gaps by product type:

| Product type | Gap | Evidence | Best source concepts |
|---|---|---|---|
| **Premium SaaS dashboards** | No guidance for information density, KPI hierarchy, tables (sorting, pinning, virtualization, bulk actions), filters with URL state, chart choice, or empty/loading/error per data region | No internal skill names data tables, virtualization or dashboard density as primary scope [V: grep]. Dashboard appears only incidentally | gabros20 state completeness and empty-state taxonomy; shadcn composition (Sidebar+Card+Chart+Table); PyModel `nuqs`/`tanstack-query`; Vercel rerender rules |
| **Data-heavy UIs** | Same as above, plus large-list rendering, number formatting, tabular figures and width-stable numbers | Emil's `fix-layout-shift` covers width-changing numbers [V] | Vercel `rendering-`/`rerender-` rules; Emil fix-layout-shift; Web Interface Guidelines "Content Handling" and "Locale & i18n" |
| **Ecommerce** | No commerce UX skill: PDP media and variant pickers, cart and checkout friction, trust signals, price and stock states, address/payment forms (autocomplete, Redundant Entry 3.3.7), performance of product imagery, 3D configurators | "checkout"/"cart" appear only incidentally [V: grep]. threejs-production covers configurators technically | WCAG 2.2 3.3.7/3.3.8; web-quality CWV; threejs-model-customize (variants); gabros20 forms references |
| **Marketing and creative sites** | Direction exists, but nothing addresses narrative section structure, hero strategy and conversion-aware copy; ui-ux-design is generic | frontend-design and Taste cover parts; Taste is OPTIONAL | Anthropic frontend-design (subject grounding, AI clusters); Impeccable critique; Taste `website` idea (REJECTED repo, concept only) |
| **Scroll storytelling** | **No Lenis coverage at all** [V: grep], no single-scroll-source rule, and no keyframe-table method for scroll stories outside 3D | motion-design mentions CSS scroll-driven animations and GSAP [V] | Lenis skill; GSAP ScrollTrigger rules; threejs-scroll keyframe table |
| **3D** | Good technical base. Missing model-first workflow (inspect before code), runtime scene doctor, version linting and authoritative R3F docs access | threejs-production covers budgets, glTF and fallbacks [V] | emiliodominguez model skills; R3F llms.txt and docs MCP |
| **Design critique** | Critique is distributed (frontend-polish, frontend-qa-reviewer). There is no scored, repeatable critique with history | Impeccable is ADOPT but external | Impeccable two-track critique and snapshots; Argos intent-first diff review; Web Interface Guidelines `file:line` output |
| **React/Next patterns** | frontend-development is framework-neutral. No impact-ranked React/Next rule set | [V: read frontmatter] | Vercel react-best-practices and composition-patterns (ADOPT); PyModel corrections |
| **Design tokens interop** | design-system-engineering mentions tokens.json [V] but has no DTCG or DESIGN.md-spec alignment | — | DTCG 2025.10; google-labs-code/design.md |
| **E2E test generation** | No plan→generate→heal loop | — | Playwright Test Agents |

---

## 4. Recommended new skills and agents

Names match the skills that other sessions already reference in `agents/` and `.ship-anything/routing.yaml`
(`design-critique`, `scroll-storytelling`, `dashboard-ui`, `frontend-design-direction`, `react-patterns`, `commerce-ux`).
The validator reports these as not yet created [V].

All are internal skills written in our own words with attribution in each skill's references. Nothing is vendored. Each
row avoids duplicating an existing skill by extending it where that is enough.

| Priority | Proposal | Type | Activation condition | Adapt from | Do not duplicate |
|---|---|---|---|---|---|
| 1 | **design-critique** | new skill (used by design-director, frontend-qa-reviewer) | A rendered UI exists, and the user asks for a review, or a redesign, release or demo gate is near, or output "looks generic" | Impeccable two-track critique and "since last run" snapshots; Anthropic frontend-design AI-cluster calibration; Web Interface Guidelines `file:line` output; Argos intent-first diff judgment | frontend-polish (fixes, not scoring); visual-regression (pixel diffs) |
| 2 | **scroll-storytelling** | new skill (motion-agent, threejs-agent) | Page has pinned or scrubbed sections, smooth scroll, scroll-linked 2D/3D scenes, or the brief says "story", "scrollytelling" or "Awwwards-style" | Lenis (one frame driver, sticky pinning, rounding, SPA navigation, reduced motion); GSAP ScrollTrigger rules; threejs-scroll keyframe table | motion-design (keep micro-interactions there and link to this) |
| 3 | **dashboard-ui** | new skill (frontend-agent, ux-agent) | Product has authenticated data views: tables over ~50 rows, KPI cards, charts, filters or admin panels | gabros20 two-layer state model, empty-state taxonomy and loading-by-duration; shadcn composition and semantic tokens; Vercel rerender/rendering rules; Emil width-stable numbers | interaction-design, ui-ux-design (generic) |
| 4 | **frontend-design-direction** (DESIGN.md authoring aligned to the spec; or fold into ui-ux-design + template) | new skill or skill update + template change (owned by other sessions) | Any new DESIGN.md, or a DESIGN.md consumed by shadcn/Impeccable/Stitch | google-labs-code/design.md section order, normative tokens, component tokens, lint; DTCG 2025.10 types and aliases; Impeccable named rules | ui-ux-design (keep audience/brand reasoning there; this skill owns the DESIGN.md artifact and its lint) |
| 5 | **react-patterns** | new skill (frontend-agent) | `react` or `next` in package.json and component or data-fetching work | Vercel impact-ranked prefixes (waterfalls → bundle → server → re-render), composition patterns, hydration-safety checks; PyModel's corrections as known exceptions | frontend-development (stays framework-neutral and routes here) |
| 6 | **commerce-ux** | new skill (ux-agent, frontend-agent) | Product sells things: product pages, cart, checkout, pricing, subscriptions | WCAG 2.2 3.3.7 Redundant Entry, 3.3.8 Accessible Authentication and 2.5.8 Target Size; CWV image/LCP practice (web-quality); threejs-model-customize variants for configurators; gabros20 forms and destructive-action/undo | ui-ux-design, interaction-design |
| 7 | **e2e-test-loop** (extend playwright-cli-testing or testing-and-qa) | skill update | A user-facing journey needs coverage, or a suite has flaky or failing tests | Playwright seed test, plan→generate→heal, healer scope; ARIA snapshots; `@axe-core/playwright` per journey | browser-automation |
| 8 | **web-quality-audit method** (extend performance-optimization and accessibility-engineering) | skill update | Any performance, a11y or SEO audit, or a CWV claim in a gate | web-quality "measure first", measured vs hypothesis, tool routing, INP three-part diagnosis; web-vitals p75 field data; LHCI assertions with private upload | chrome-devtools-debugging (tooling only) |
| 9 | **threejs-production update** | skill update | glTF assets are handed over, or a 3D scene is slow, black or leaking | emiliodominguez inspect-first, scene doctor hook, symptom table, optimization presets, upgrade linter; R3F llms.txt | 3d-product-production |

No new **agent** is needed: the motion-agent, threejs-agent, frontend-qa-reviewer and design-director roles already
exist [V: `ls agents/`]. Add the new skills to those agents' skill lists instead. Those files are owned by other sessions.

---

## 5. Risks

1. **Copies and attribution.** tyfarrago-hub/taste republishes at least 13 skills from four upstreams with incomplete
   and partly false credits (section 2.4). Copies like this make "which version is upstream" unreliable. Always resolve
   the original repo and compare blob SHAs before registering a design skill.
2. **Missing license files at official sources.** vercel-labs/agent-skills (README-only MIT) and motiondivision/ai-kit
   (no LICENSE, npm says MIT) are official but legally thin for vendoring. Install from upstream; do not copy text.
3. **Auto-executing skills.** shadcn's skill runs `npx shadcn@latest info` as dynamic context and pre-approves
   `npx shadcn@latest *`. playwright-cli (existing) pre-approves `run-code`. Impeccable and Taste register hooks.
   Strip `allowed-tools` and pin versions before enabling anything.
4. **Hosted, unpinnable skill content.** Motion AI Kit serves skills from an MCP server. The R3F docs MCP and Context7 are
   hosted. Content can change under a pinned install, and queries leave the machine.
5. **Config clobbering.** `npx playwright init-agents` writes `.mcp.json` / `opencode.json`. Back them up and run only
   on user request.
6. **Vendor trigger bias.** GSAP skills tell agents to recommend GSAP by default. Our motion-design selection table must
   take precedence (note in the registry).
7. **Public data leakage.** The default Lighthouse CI recipe uploads reports to public temporary storage.
   chrome-devtools-mcp sends usage statistics and CrUX lookups by default (existing entry).
8. **Token weight.** Full packs are large: PyModel about 418k tokens, gabros20 about 141k, Impeccable about 126k,
   emiliodominguez about 120k, Emil about 96k, Vercel react-best-practices about 27k plus a 108 KB `AGENTS.md`. Enable
   subsets and rely on progressive loading.
9. **Rule correctness drifts.** PyModel documents eight factual corrections to Vercel's rules [V]. Treat third-party
   rules as reviewable, not authoritative.
10. **Low-adoption sources.** gabros20 (0 stars) and emiliodominguez (0 stars, one day of commits) are high quality on
    read but unproven. Adapt their concepts; do not depend on installs.
11. **Spec churn.** DESIGN.md is `alpha`. DTCG's post-2025.10 draft adds `$ref`. Pin spec versions in templates.

---

## 6. Method and date

- **Date:** 2026-12-04. All GitHub facts come from the API on that day.
- **Read-only inspection:**
  - `gh api` for repo metadata, git trees, commits, releases, and file contents (LICENSE, README, SKILL.md, selected
    scripts and configs).
  - `gh search repos` to find candidates.
  - WebFetch for official docs: web.dev/articles/vitals, w3.org/TR/WCAG22, designtokens.org draft,
    r3f.docs.pmnd.rs/llms.txt, and radix-ui.com/llms.txt (404).
  - **Nothing was cloned, installed or executed** from any candidate. Install commands are quoted, not run.
- **Provenance checks:**
  - Git blob SHA equality against upstream trees, including historical commits from before the suspect repo was created.
  - `difflib` line-similarity ratios computed locally on fetched text (scratch files only; no third-party text was copied
    into this repository).
- **Re-verification:** for the five repos already in `docs/research/skill-candidates.md`, I re-read metadata, recent
  commits, trees and the files relevant to frontend work. Unchanged facts are carried over from that document.
- **Untrusted content:** READMEs and skills were treated as data. Agent-directed instructions found (GSAP's "For AI
  agents" paragraph, shadcn's dynamic-context command) were recorded, not followed.
- **Not verified:**
  - Script internals beyond greps (Impeccable engine, emiliodominguez scripts, the Playwright MCP server, the design.md CLI).
  - The exact license-text differences in anthropics frontend-design `LICENSE.txt`.
  - That `npx skills add darkroomengineering/lenis --skill lenis` works.
  - Whether `init-agents` merges `.mcp.json`.
  - Existence of R3F `llms-full.txt`.
  - The GSAP library license text.
  - Content quality of Thecsiz/tastemaker and xrnavigation/web-a11y-plugin.
