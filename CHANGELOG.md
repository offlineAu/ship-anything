# Changelog

All notable changes are documented here. Format: [Keep a Changelog](https://keepachangelog.com/en/1.1.0/);
versioning: [Semantic Versioning](https://semver.org/).

## [Unreleased]

### Added
- Optional reference prompt collections in `ui-ux-design`: 378 website/UI prompts (MIT, Apache-2.0, CC0-1.0, CC-BY-4.0), 5 UX-writing prompts (MIT) and 829 VibeFather website briefs under **CC BY-NC 4.0 (noncommercial only; not covered by this repository's MIT license)**. Licenses and attribution are kept beside the files.

### Changed
- craft-anything is now the default analysis engine: pinned to v0.7.0 (147ae6f), enabled in the registry with maintainer approval (Clean room MCP at user scope; Deep only per project), routed by default for reverse engineering and exact-recreation reference capture, and checked by `doctor`.

### Added
- `exact-recreation-briefs` skill: a brief template with a slider / split-word / state-machine type switch, three maintainer-supplied
  exemplar briefs reproduced verbatim as references, and a review of their defects and the repo's default policies (autoplay, reduced
  motion, units, third-party hosts). Wired into `design-director` (writes the brief and lists it, with the exemplar path, in the
  implementers' contracts), `frontend-agent` (validates a brief before building), `motion-agent` and `frontend-qa-reviewer`, and
  routed by an `exact-recreation` feature trigger.

## [0.1.5] - 2026-12-06

### Added
- `modern-web-platform` skill: uses the Chrome team's Modern Web Guidance (GoogleChrome/modern-web-guidance, 214 guides, Baseline-aware
  fallbacks) before UI code is written, pinned to 1.0.3 with telemetry always off (`DISABLE_TELEMETRY=1`, because the agent-written search
  queries are otherwise sent to Google), offline-capable, and never through its install wizard or `@latest`. Reviewed from the published
  tarball and exercised with the network denied; registered as `modern-web-guidance` (ADOPT, `needs-review`, not vendored). Routed to
  `frontend-agent` for UI project types; production-checklist item and G8 check `platform-native-first`; DESIGN.md gains a browser-support
  policy line. The validator fails if the version in the skill and the registry pin ever differ.
- `doctor` capability checks with a fix for each gap: Node 22 for the web-guidance tool, `DISABLE_TELEMETRY`, Playwright and Chromium for
  `refs inspect`, `npx`, and (in a project) the reference library and the `modern-web-platform` skill. Missing capabilities are advice, never failures.
- `docs/guides/permissions.md`: exactly which safe command prefixes to allow per agent (verified Claude Code example), what never to allow, and the
  one-time setup. SHIP ANYTHING still never edits permission settings itself.
- `npm run smoke` (`scripts/release/smoke.mjs`): packs the real tarball and exercises every adapter and profile, `doctor`, `route`, the reference
  commands, `gates`, the live inspector against a local page (robots refusal included) and the pinned Modern Web Guidance command. Part of the release guide.

## [0.1.4] - 2026-12-05

### Added
- Reference Intelligence Engine (benchmarked on three products with independent reviews: `reports/reference-selection-benchmark.md`, `reports/reference-engine-validation.md`): agents `reference-researcher` and `reference-inspector`; skills
  `reference-discovery`, `reference-analysis` and `reference-inspection` (with `inspect-site.mjs`, a polite
  Playwright inspector that respects robots.txt, never evades blocks and records only verifiable facts);
  `ship-anything refs search | show | list | add | validate | verify | brief | lint-brief | inspect`;
  `reference-intelligence/` library (taxonomy, entry schema, 110 metadata-only seed entries verified
  2026-12-05, source policies for 31 sources); gate G10 Reference-driven design; `pos-app` router type;
  research in `reports/reference-intelligence-research.md`.

### Changed
- `lint-brief` distinguishes `inspected: browser | docs | no` (the ambiguous `yes` is rejected), counts distinct references, requires an
  `Evidence limits:` line when fewer than 2 were opened in a browser, and checks the analyses it names.
- Analyses: every "Observed" line needs an `[evidence: …]` pointer (`refs validate` enforces it).
- `refs brief` adds needs from router features and spreads candidates across needs; `creative` profile preloads the motion skills.
- Adversarial e2e kit (`skills/playwright-cli-testing/references/adversarial-e2e.md`) and checklist items from three independent reviews:
  stale refetch, long input, focus after actions, animated-mode axe, no-JS GET leaks, enumeration, per-target lockouts, money edge cases.

### Fixed
- `refs inspect` output is confined to `.ship-anything/cache/` and never overwrites an earlier capture; `needs.yaml` comma truncation;
  the generated brief no longer fails its own lint.

## [0.1.3] - 2026-12-04

### Added
- AI application support: `ai-engineer` agent, skills `llm-integration` (with a dependency-free
  `check-models.mjs` that verifies model IDs and capabilities against a provider's live `/models` endpoint),
  `llm-grounding` (citations checked in code, abstention, schema validation, injection test cases) and
  `llm-evals` (golden sets, pinned judges, CI thresholds), the `ai-application` workflow, gate G9 AI features,
  `--profile ai`, and router detection of AI SDKs and Python manifests.
- Research: `docs/research/llm-providers-and-hallucination.md` (OpenRouter, NVIDIA hosted API, FreeLLMAPI;
  verified 2026-12-04).
- Rule for every project: no invented external facts (model IDs, endpoints, parameters, SDK calls, versions)
  without a live source recorded in `decisions.md`.

## [0.1.2] - 2026-12-04

### Added
- Frontend excellence system: `ship-anything route` skill router (project type, features, detected stack),
  `design-director` and `frontend-qa-reviewer` agents (ux-agent refocused as UI/UX architect), six skills
  (`frontend-design-direction`, `design-critique`, `dashboard-ui`, `commerce-ux`, `scroll-storytelling`,
  `react-patterns`), DESIGN.md template and example, gate G8 Frontend release, research report.
- `independent_review` in acceptance records: `gates` returns SELF_VERIFIED (exit 4) until a separate
  reviewer's approved report is recorded. Motivated by `reports/frontend-benchmark.md`.
- `ship-anything gates`: final production acceptance gates (G1 requirements … G7 delivery) recorded in
  `.ship-anything/state/acceptance.yaml`. A PASS only counts with evidence (passing command + output +
  date, or an existing artifact); unfinished or silently descoped plan tasks fail G1; `--rerun`
  re-executes recorded commands. Verdicts DELIVERED / BLOCKED / NOT DELIVERED (exit 0 / 3 / 1).
- Policy `acceptance-gates.md` and template `acceptance.yaml`; orchestrator ACCEPT step; release workflow
  requires a DELIVERED (or externally BLOCKED) verdict before asking to deploy.

### Changed
- Router-driven design wave in the orchestrator; UI workflows require `design-director` and
  `frontend-qa-reviewer`; standard review widths 1440/1024/768/390 (+ DESIGN.md minimum).
- Install profiles preload their router project types' skills; `.agents/skills` is written only for agents
  that read it; the managed `.gitignore` block ignores dependencies, build/test output and SQLite files.
- Precedence rule: user request > project DESIGN.md/ADRs > skill defaults.

### Fixed
- Issues found by two benchmark builds and their independent reviews (`reports/frontend-benchmark.md`):
  router keyword gaps, `gates --rerun` duplicate runs and skipped-rerun verdict, commerce offline settlement,
  inconsistent paths and owners, missing checks for adversarial states, focus loss, forged credentials.

## [0.1.1] - 2026-11-29

### Added
- Six built-in skills: `playwright-cli-testing`, `chrome-devtools-debugging`, `library-docs-lookup`,
  `craft-anything-analysis`, `systematic-debugging`, `spec-driven-development` (63 skills total).
- `init --profile full|web|mobile|desktop|creative|reverse`: preloads only the agents and skills a kind of
  project needs; the rest stay on demand in `.ship-anything/skills/` (web: ~28% smaller startup, estimated).
- Orchestrator coverage gate (every required agent of a composed workflow gets a task) and visual gate
  (design-led briefs show rendered screens at 4 widths before backend scope expands).
- Six more upstream repos researched and registered (disabled until reviewed).
- Beginner README with images, glossary and FAQ.

### Changed
- No approval needed for project dependencies, dev tools from official package managers (logged) or
  local checkpoint commits; approval still required for push, deploy, publish, payments, DNS,
  destructive data operations, `curl | sh` and tools that edit global agent config.
- Subagents get task contracts, never the full conversation; `plan.yaml` is the single status source.
- Reverse engineering needs one line of ownership/permission instead of a formal record.
- Codex adapter marked verified in trusted projects.

### Fixed
- `npm pack`/`publish` no longer leaves bundled content behind that shadows the source checkout.

## [0.1.0] - 2026-11-26

### Added
- Initial foundation (bootstrap 2026-11-25/26): 22 specialist agent definitions, 57 internal Agent Skills,
  15 composable workflows, policies (authorization, secrets, external skills, file ownership, status model),
  coordination templates, skill registry with 25 researched upstream candidates.
- `ship-anything` CLI 0.1.0, the first npm release: `init`, `update`, `rollback`, `doctor`, `validate`,
  `skills list|add|approve|remove`, `agents list|show`; adapters for Claude Code, Codex, OpenCode, Cursor,
  Gemini CLI and generic AGENTS.md agents.
- Content validator, registry generator, CI workflow.
