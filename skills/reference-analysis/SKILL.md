---
name: reference-analysis
description: >-
  Turns inspected references into original implementation guidance: per-reference analysis,
  judged 0-4 scoring, comparison and Observed, Lesson, Do/Don't pattern extraction,
  combination rules, and the completed reference-selection report that `ship-anything refs
  lint-brief` accepts. Use after references have been inspected and before DESIGN.md, UX
  flows or motion work start. Not for finding references or for opening pages.
license: MIT
metadata:
  category: design
  version: "0.1.0"
  agents: [reference-researcher, design-director, ux-agent]
---

# Reference Analysis

## Purpose

Convert evidence into decisions. Inspected references teach patterns; this skill records which patterns
fit this product, why, and what must not be copied, so design-director, ux-agent and the motion and 3D
agents start from specific, original guidance instead of a remembered category look.

## When to use

- Two or more references have been inspected (see `reference-inspection`) and a selection must be made.
- `reports/reference-selection.md` needs finishing, or `refs lint-brief` is failing.
- design-director, ux-agent or a motion agent needs the lessons before working.

Do not use when:

- References are not found or inspected yet: use `reference-discovery`, then `reference-inspection`.
- The job is reviewing the built UI: `design-critique` (it consumes this report as the intended patterns).
- The user wants a copy of an existing site. Decline the copying and offer pattern-level guidance.

## Inputs

- The brief from `ship-anything refs brief`, with discovery log and candidates.
- For each inspected reference: its inspection output and analysis file (`reference-intelligence/analyses/<id>.md`); `ship-anything refs show <id>`.
- The product requirements, brand and audience; the user's own references.

## Procedure

1. **Check evidence.** Each candidate you will judge has an inspection record. Missing evidence means `inspected: no` and no pattern may rest on it.
2. **Write or complete the per-reference analysis**, one file per reference, following the analysis template in the reference library
   (`reference-intelligence/analyses/_template.md` when present). Fields: id, name, URL, inspection date and tool; reference type; surfaces observed
   and surfaces not reachable; layout, typography, colour, spacing and density; components and states; workflow; motion; responsive behaviour;
   verified technologies with evidence versus inferred ones; accessibility evidence; strengths; weaknesses; what must not be copied; relevance here.
   Label every statement observed or inferred. Set `analysis_location` on the library entry.
3. **Score** each inspected reference 0-4 per dimension (rubric below), fill the brief's scoring table, and give a one-line verdict.
4. **Compare** references per need in a small table: what each does well, what each does badly, where they conflict. Keep it to the need.
5. **Extract patterns** as Observed, Lesson, Do/Don't lines ([pattern-extraction](references/pattern-extraction.md)). Aim for 8-15 strong lines, not 60 weak ones.
6. **Combine** under the combination rules into one proposed direction; mark patterns selected and rejected, each with reason.
7. **Complete the selection report** section by section ([selection-report-guide](references/selection-report-guide.md)). Each `- Selected:` line reads
   `inspected: browser, <analysis path>`, `inspected: docs, <analysis path>` (docs/README/walkthrough only) or `inspected: no, <why>`; with fewer than 2 browser-inspected references add an `Evidence limits:` line.
8. **Lint.** `ship-anything refs lint-brief [file]` until it passes (13 sections, no `TO FILL`, 3-7 inspected references).
9. **Hand off** to the downstream agents (below) and write the originality statement last, once the patterns are final.

## Decision rules

**Scoring.** Judged 0-4 by you after inspection: relevance, visual quality, functional similarity, quality of evidence, technical relevance,
accessibility evidence, responsiveness, recency, source reliability.

| Score | Meaning |
|---|---|
| 0 | none, or contradicts the need |
| 1 | weak or doubtful |
| 2 | partial |
| 3 | good |
| 4 | strong and well evidenced |

This is distinct from the automatic metadata score in `refs search`, which cannot see the page. Popularity, stars and awards are never inputs.
A site can score 4 for visual quality and 1 for functional similarity; that is a visual-inspiration reference, not a workflow reference.
Classify each as production-application, marketing, visual-inspiration, workflow or technical, and only use it for what its type supports.

**Combination rules.**
- Build one original design from several references' lessons; never copy one site.
- Say why each reference was chosen and which single thing it teaches (per need).
- Do not blindly mix incompatible design systems (a dense data-table language with an airy editorial scale). Choose what transfers (structure,
  hierarchy, behaviour) and let design-director re-express it in one identity.
- design-director synthesises the identity; analysis supplies lessons, not final tokens.
- When references conflict, the product requirement and the user's audience decide.
- The reference engine informs implementation and never overrides requirements.

**Originality.** State in the report what must not be copied: product and brand names, logos, layout reproduced wholesale, illustrations, photography,
copy, and code (AGPL, GPL and FSL code is study-only). Say what is original: the structure for this domain, the identity, the copy, the assets. Measured
values (a computed font size) are facts; a distinctive composition is not ours to reproduce.

**Evidence labels.** Observed (date, surface, tool) versus inferred. Never claim a technology without page evidence. Say "none found" when a need has no source.

## Tools

- `ship-anything refs show <id>`, `refs search`, `refs lint-brief`, `refs validate`.
- Inspection outputs and screenshots (look at them again if a score is in doubt; do not commit MCP-retrieved screenshots).
- `design-critique` and `frontend-design-direction` for downstream use; `scroll-storytelling` for motion references.

## Quality standards

- 3-7 inspected, complementary references; each score has a reason in the analysis.
- Every adopted pattern names its source reference and why it fits this product.
- Observed, Lesson, Do/Don't lines are specific and testable (see the pattern guide).
- Rejected patterns are listed, including ones rejected as too close to copying.
- The originality section is concrete, not boilerplate.
- Source rules from `reference-discovery` are still respected in all notes (paraphrase; short quotes only as evidence).

## Common failures

- Scoring from the gallery listing or memory instead of the inspection.
- Ranking by fame or awards; picking five references that all teach the same thing.
- "Make it like X": one reference becomes the template.
- Mixing patterns without checking they share density, scale and interaction logic.
- Lessons that are taste statements ("clean, modern") with no observation.
- Claiming technologies, accessibility or performance that were not measured.
- Passing lint with `inspected: browser|docs` lines that point to no analysis file, or calling docs-only evidence "inspected live".
- Letting the report override stated requirements.

## Outputs

- `reference-intelligence/analyses/<id>.md` per inspected reference.
- Completed `reports/reference-selection.md` (13 sections) passing `ship-anything refs lint-brief`.
- A hand-off note per downstream agent (below).

### Downstream use

- **design-director**: reads the report before DESIGN.md, resolves conflicts, writes one identity, cites selected references in DESIGN.md.
- **ux-agent**: takes observed workflows, states and navigation patterns for flows and the state matrix.
- **motion-agent and threejs-agent**: take the motion and technical references (observed timings, easing and scroll behaviour, with the inferred ones flagged).
- **frontend-qa-reviewer**: compares the built product against the intended patterns and the originality section.

### Worked example (hypothetical, illustrative)

A restaurant management platform: back-office web app plus a public site. The names below are invented for illustration and are not
real observations or real products.

| Need | Reference (hypothetical) | Type | Lesson taken |
|---|---|---|---|
| Data-table clarity | "Ledgerline" back office | production-app | Observed: row height steady across states, sticky header, filters as removable chips. Lesson: scanning speed comes from stable geometry. Do: fixed row rhythm, saved views. Don't: zebra stripes plus borders. |
| Navigation restraint | "Quietdesk" admin | production-app | Observed: one-level sidebar, settings behind a single entry. Lesson: fewer top-level items keep staff oriented. Do: group by task. Don't: copy its icon set or labels. |
| POS operational workflow | "Tillwise" help-centre walkthrough and public demo | workflow-reference | Observed: modifiers open in-place, totals always visible. Lesson: order entry must never hide the total. Do: persistent cart. Don't: modal chains. |
| Public-site motion | "Foldlight" studio site | motion-reference | Observed: pinned section with scroll-linked reveal, reduced-motion fallback seen. Lesson: one pinned story beat is enough. Do: one choreographed section. Don't: animate every block. |

Combination: design-director takes Ledgerline's table structure and Quietdesk's navigation logic into one dense, calm application language; the
POS flow informs ux-agent's order journey; the motion lesson applies only to the public site and uses the app's tokens. Not copied: all four
products' names, brand, layouts, assets and copy. Selected lines: `inspected: browser, analyses/ledgerline.md` and so on. Tillwise's marketing page
is rejected as a POS reference because it shows no workflow.

## Done when

- `ship-anything refs lint-brief` passes and the report names 3-7 inspected references with analysis paths.
- Scores, patterns selected and rejected, implications and originality are filled and traceable.
- design-director has the report before DESIGN.md; ux-agent has the observed workflows; motion and 3D agents have their motion references.
- Library entries for inspected references are updated and `ship-anything refs validate` passes.
