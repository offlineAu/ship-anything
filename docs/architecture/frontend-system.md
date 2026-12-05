# Frontend excellence system

How SHIP ANYTHING designs, builds and verifies user interfaces. The goal is a better finished product,
not more frontend code: distinctive, usable, responsive, accessible, fast, fully integrated and tested in
a real browser. Research behind the choices: [frontend research report](../../reports/frontend-research-report.md).

## Who does what

| Agent | Decides / does | Owns | Hands to |
|---|---|---|---|
| `design-director` | What the product should feel like: brief, references, tokens, components, motion personality; approves direction and the rendered result | `DESIGN.md`, token files | ux-agent, implementers, frontend-qa-reviewer |
| `ux-agent` (UI/UX architect) | How people move through it: IA, journeys, navigation, forms, state matrix, keyboard behaviour | `docs/ux/**` | frontend-agent, frontend-qa-reviewer |
| `frontend-agent` | Makes it work in the project's real stack: components, routing, state, API integration, validation, errors, performance | app source it's contracted for | frontend-qa-reviewer |
| `motion-agent` | Purposeful motion, scroll storytelling, reduced-motion alternatives | motion modules | frontend-qa-reviewer |
| `threejs-agent` | 3D scenes when they add value, with budgets and fallbacks | 3D modules, assets | frontend-qa-reviewer |
| `frontend-qa-reviewer` | Independently verifies the running app: journeys, real API calls, every state, 4 widths, a11y, performance, design critique | `reports/frontend-qa/**`, G8 evidence | design-director (approval), orchestrator (fix contracts) |

These map onto the existing roster. The prompt's "Frontend Engineer", "Motion and Interaction Engineer"
and "3D Web Engineer" are the existing `frontend-agent`, `motion-agent` and `threejs-agent`; no
duplicate agents were created. `ux-agent` was refocused on UX architecture, and visual direction moved to
the new `design-director`. The general `qa-agent` keeps API, unit and e2e regression testing.

## Flow

```
request ─► orchestrator ─► ship-anything route ──► agents + skills for this project type and stack
                     │
   design wave ──────┼─► design-director: DESIGN.md (approved) ─► ux-agent: IA, journeys, states
                     │
   build waves ──────┼─► frontend-agent (+ motion-agent, threejs-agent when routed)
                     │      vertical slices: UI → API → DB → tests, real data only
                     │
   verify ───────────┼─► frontend-qa-reviewer: browser review, states, widths, a11y, perf, critique
                     │      findings → fix contracts → re-test
                     │
   accept ───────────┴─► design-director approves screenshots ─► ship-anything gates (G1–G8)
```

The visual gate (orchestrator) means backend and portal scope doesn't expand past its foundation until
the key screens have been rendered and reviewed. Backend contracts come from architecture-agent as usual.

## Reference intelligence

Before design, `reference-researcher` and `reference-inspector` study real products (`refs brief`, live discovery,
`refs inspect`) and write `reports/reference-selection.md`; `design-director` receives it before `DESIGN.md`, `ux-agent` uses the
observed workflows, and `frontend-qa-reviewer` compares the built product with the intended patterns. Gate G10 enforces it.
See [reference-intelligence/README.md](../../reference-intelligence/README.md).

## Skill router

`ship-anything route` (rules in `.ship-anything/routing.yaml`) picks the agents and skills a task needs:

1. **Project type** from `--type` or request keywords: saas-dashboard, ecommerce, marketing-site,
   creative-site, 3d-product, redesign.
2. **Features** from keywords: scroll storytelling, 3D, motion, forms, data visualisation.
3. **Stack** detected from `package.json` (root, `apps/*`, `packages/*`) and marker files. Stack skills
   such as `react-patterns` activate **only** when the stack is detected. React patterns are never forced
   onto a Vue, Svelte or Angular project.
4. **Assignment:** each active skill goes to an active agent that lists it, at most
   `max_skills_per_task` (3) per contract; the rest are deferred to later tasks.

Tested in `packages/cli/test/route.test.js`.

| Project type | Core skills (besides the shared design/QA set) |
|---|---|
| saas-dashboard | `dashboard-ui`, `design-system-engineering`, `accessibility-engineering` |
| ecommerce | `commerce-ux`, `responsive-design`, `performance-optimization` |
| marketing-site | `ui-ux-design`, `responsive-design`, `performance-optimization` |
| creative-site | `design-critique`, `motion-design` (+ `scroll-storytelling`, `threejs-production` when triggered) |
| 3d-product | `threejs-production`, `3d-product-production`, `motion-design` |
| redesign | `existing-project-audit`, `design-critique`, `design-system-engineering`, `visual-regression` |

## Skills added for frontend excellence

| Skill | Activates when |
|---|---|
| `frontend-design-direction` | Any new UI or redesign: before implementation (DESIGN.md, generic-output check) |
| `design-critique` | Reviewing rendered UI against DESIGN.md (QA reviewer, design director, redesigns) |
| `dashboard-ui` | Data-dense apps: admin, SaaS, analytics, tables, charts, filters |
| `commerce-ux` | Shopping, catalog, cart, checkout, product pages |
| `scroll-storytelling` | Scroll-driven narrative, pinned sections, GSAP/ScrollTrigger or Lenis detected |
| `react-patterns` | React, Next.js or Remix detected in the project |

Existing skills remain the base: `ui-ux-design`, `design-system-engineering`, `interaction-design`,
`responsive-design`, `accessibility-engineering`, `frontend-development`, `frontend-polish`,
`motion-design`, `threejs-production`, `performance-optimization`, `playwright-cli-testing`,
`chrome-devtools-debugging`, `browser-automation`, `visual-regression`.

## Checklists (loaded on demand, not at startup)

| Checklist | Where | Used by |
|---|---|---|
| Design quality and generic-output check | `skills/frontend-design-direction/references/` | design-director |
| Visual QA checklist and critique rubric | `skills/design-critique/references/` | frontend-qa-reviewer, design-director |
| Frontend production checklist | `skills/frontend-development/references/production-checklist.md` | frontend-agent |
| Example design specification | [.ship-anything/templates/DESIGN.example.md](../../.ship-anything/templates/DESIGN.example.md) | everyone |

## Release gate

Gate **G8 Frontend release** in `.ship-anything/templates/acceptance.yaml` holds the twelve checks:
- design direction approved;
- design system applied;
- pages and journeys;
- controls and forms;
- real API integration;
- layouts inspected;
- UI states;
- accessibility;
- performance;
- browser tests;
- visual defects retested;
- no placeholders or fake functionality.

`ship-anything gates` counts a check as passed only with evidence: a passing command with its output, or
an existing artifact such as screenshots, axe or Lighthouse reports. A frontend can't be marked complete
until every applicable check has evidence.

## Token efficiency

- New agents and skills only load when routed.
- Checklists live in `references/` and are opened when a step needs them.
- DESIGN.md is shared project context, so agents reference tokens instead of repeating design rules.
- Install profiles (`init --profile web|creative|…`) keep unrelated skills out of the startup list.
