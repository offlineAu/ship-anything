---
name: design-critique
description: >-
  Structured, repeatable review of a rendered UI against the project's DESIGN.md, in two
  tracks: a judged design review scored with a rubric, and deterministic browser checks
  with evidence (overflow, contrast, focus visibility, touch targets, layout shift, console
  errors). Reports findings by severity with file:line or page+width locations, judges
  visual diffs intended-change-first, and checks consistency across pages. Use when a
  rendered UI must be reviewed before approval, a release or demo, in a redesign, or when
  output looks generic. Never critiques from source code alone.
license: MIT
metadata:
  category: quality
  version: "0.1.0"
  agents: [frontend-qa-reviewer, design-director]
---

# Design Critique

## Purpose

Give a rendered interface a verdict that two reviewers would broadly agree on: what matches
DESIGN.md, what drifts, what is broken, how bad each problem is and where exactly it lives,
with evidence anyone can re-open. It scores and locates; it does not fix (`frontend-polish`
and implementers fix) and it does not diff pixels (`visual-regression` does).

## When to use

- A built UI needs design-director approval, or gate G8 needs "design direction applied" evidence.
- A redesign, release or demo is near and primary screens need a scored review.
- Visual diffs from a PR need a verdict: intended, regression or flaky.
- Someone says the UI "looks generic", "feels off" or "is inconsistent between pages".

Do not use when:

- Nothing renders yet: review the direction with `frontend-design-direction` instead.
- No approved DESIGN.md exists: critique needs a reference; create one first.
- The job is a WCAG conformance audit: `accessibility-engineering` (this skill only runs the
  overlapping deterministic checks).
- The job is fixing what was found: `frontend-polish` or the owning implementer.
- Only source code is available. Report "not reviewed in a browser" and stop.

## Inputs

- Running app URL and start commands; synthetic test accounts.
- Approved `DESIGN.md` and token files; ux-agent's state matrix if present.
- Pages and journeys in scope (from the contract); for diffs, the PR title, description and changed files.
- The previous critique (`reports/frontend-qa/<date>/critique.md`), if one exists.

## Procedure

1. **Start and confirm rendering.** Run the app, open each page in scope. If it does not
   start, that is a blocker finding and the review ends.
2. **For diffs, infer the intended change first.** From the PR title, description and changed
   files, write one paragraph on what should look different. Only then open the visual diff
   and label each changed region intended, regression or flaky (re-run to confirm flaky).
3. **Capture evidence.** Per page: screenshots at 1440, 1024, 768 and 390 px (320 for dense
   layouts), light and dark if both exist, and reduced motion when motion is in scope. Save to
   `reports/frontend-qa/<date>/screens/<page>-<width>-<theme>.png`.
4. **Track B, deterministic checks**, run per page and width with
   `references/visual-qa-checklist.md`: horizontal overflow, computed contrast of rendered
   text, focus visibility on tab, touch-target size, cumulative layout shift, console errors
   and failed requests. Record the tool, the command or script and the raw result.
5. **Track A, judged review** against DESIGN.md: hierarchy, typography, color use, spacing
   rhythm, component fidelity, states, responsive intent, motion personality and the
   generic-output check. Cite DESIGN.md rules by name where they exist.
6. **Consistency across pages.** Put the same component (button, table, header, empty state)
   from different pages side by side; flag any page that invents its own spacing, palette or
   pattern.
7. **Score** each dimension with `references/critique-rubric.md`. Every score below 3 needs at
   least one finding that explains it.
8. **Write findings** in the output format below, most severe first. Deduplicate: one finding
   per root cause, listing all locations.
9. **Compare with the last run** if one exists: improved, regressed, still open.
10. **Hand off.** Findings to the orchestrator for fix contracts; screenshots and scores to
    design-director for approval; evidence paths into G8 of `.ship-anything/state/acceptance.yaml`.

### Finding format

```
[MAJOR] Invoice table overflows horizontally
  where:    /invoices @ 390px, light  |  src/components/InvoiceTable.tsx:42
  evidence: screens/invoices-390-light.png; scrollWidth 512 > clientWidth 390
  expected: DESIGN.md Layout @390 "table becomes a stacked list"
  actual:   desktop table kept, page scrolls sideways
  rule:     "Rule: no horizontal page scroll"
```

Use `file:line` when the cause is located in source after seeing the defect rendered;
otherwise page + width + theme is the location.

## Decision rules

| Situation | Decision |
|---|---|
| Deterministic check fails | Finding at the severity the checklist gives; judgment cannot downgrade it |
| Judged and deterministic tracks disagree | Report both; the measured result wins on facts |
| Diff region matches the stated intent | Intended; no finding unless it breaks a DESIGN.md rule |
| Diff region has no stated intent | Regression until someone explains it |
| Flake suspected | Re-run up to 3 times; report the flake rate |
| DESIGN.md is silent on an issue | Minor at most, phrased as a question to design-director |
| Generic look present without the reason DESIGN.md requires | Major |
| No browser tool available | Status "not reviewed in a browser"; no scores; G8 stays PENDING |

Severity: **blocker** (journey cannot be completed, content unreadable, data or secret
exposed); **major** (breaks a DESIGN.md rule, a WCAG AA check or a primary-journey layout);
**minor** (visible drift or inconsistency with a workaround); **nit** (taste-level polish).

## Tools

- Playwright (CLI or test runner) or the host browser tool for screenshots and page scripts.
- `@axe-core/playwright` for automated contrast and focus checks (registry `axe-core-playwright`).
- DevTools Performance or a `PerformanceObserver` for layout shift; the console and network panels.
- Optional upstream: `impeccable` (critique vocabulary; hooks off), `argos-pr-review` (when
  the project uses Argos), `vercel-agent-skills` web-design-guidelines; see `.ship-anything/registry.yaml`.
- Attribution: concepts adapted, in our own words, from pbakaus/impeccable
  `.claude/skills/impeccable/reference/critique.md` @ c3f11b6 (Apache-2.0: two-track review,
  comparison with the previous run); anthropics/skills `skills/frontend-design/SKILL.md`
  @ 41bbe19 (Apache-2.0: calibration against over-produced looks); vercel-labs/agent-skills
  `skills/web-design-guidelines`, file `command.md` in its references folder, @ 5a37a63 (MIT per README and
  frontmatter, no LICENSE file: terse `file:line` output); argos-ci/argos
  `.agents/skills/argos-pr-review/SKILL.md` @ 6160577 (MIT: intended change first, visual
  build as one input, not the sole verdict).

## Quality standards

- Every finding has a location, evidence file or measurement, expected (with DESIGN.md
  reference) and actual.
- Every evidence path cited exists on disk.
- Each deterministic check names its tool and threshold.
- Scores are explained by findings; no unexplained low or perfect scores.
- Screenshots use synthetic data; tokens and personal data are redacted.

## Common failures

- Reviewing the implementer's summary or the source instead of the rendered page.
- Only checking 1440 px in light theme.
- Opinions with no DESIGN.md reference ("feels heavy").
- Calling an unexplained diff "probably intended".
- Twenty findings for one root cause, or one vague finding for twenty causes.
- Letting a good overall impression hide a failed contrast or overflow measurement.

## Outputs

- `reports/frontend-qa/<date>/critique.md`: scores, findings, comparison with the last run.
- `reports/frontend-qa/<date>/screens/` and raw check outputs (JSON or logs).
- G8 evidence entries; agent report per `.ship-anything/templates/agent-report.md`.

## Done when

- Every page in scope has screenshots at every required width and theme, cited in the report.
- All Track B checks ran with tool and result recorded for every page and width.
- Every rubric dimension is scored and explained; consistency across pages is covered.
- Findings use the format above; diffs are labelled intended, regression or flaky.
- Status follows `.ship-anything/policies/status-model.md`.
