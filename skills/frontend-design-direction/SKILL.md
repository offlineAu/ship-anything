---
name: frontend-design-direction
description: >-
  Turns a product brief into an approved DESIGN.md: audience, the one feeling, references
  and anti-references, tokens as the single source of truth (DTCG-compatible names when the
  project keeps JSON tokens), a written generic-output check, recorded contrast results,
  responsive intent per breakpoint, motion personality and a dated approval. Use before
  any new user-facing UI or redesign is implemented, when DESIGN.md is missing, stale or
  unapproved, or when output looks templated.
license: MIT
metadata:
  category: design
  version: "0.1.0"
  agents: [design-director, ux-agent]
---

# Frontend Design Direction

## Purpose

Produce the one artifact every frontend agent builds against: a DESIGN.md specific enough
that two implementers would ship visibly the same interface, grounded in who the product is
for, and approved before code is written. This skill owns the artifact and its approval;
`ui-ux-design` owns the underlying craft (type pairing, state matrices, mobile usability).

## When to use

- A new product, site or major surface is about to be built and no approved DESIGN.md exists.
- A redesign is requested, or the current UI reads as a template.
- DESIGN.md exists but is missing tokens, contrast results, breakpoints or approval.
- A token format change (CSS variables to JSON tokens, or the reverse) affects the direction.

Do not use when:

- An approved DESIGN.md already covers the change: build against it (`frontend-development`).
- The work is screen-level flows, IA or state matrices: `ui-ux-design` / ux-agent.
- The work is token plumbing, theming code or component APIs: `design-system-engineering`.
- A rendered UI needs to be reviewed or scored: `design-critique`.

## Inputs

- `docs/product-brief.md` or the request; the task contract; the routed project type
  (`ship-anything route`).
- Brand assets (logo, colors, fonts, voice) and any existing design system or token files.
- The running product, when one exists: screenshots at 390 px and 1440 px before proposing change.
- Template: `.ship-anything/templates/DESIGN.md`. Worked example: `.ship-anything/templates/DESIGN.example.md`.

## Procedure

1. **Read before deciding.** Brief, brand, existing tokens, current UI. In a redesign, list
   what already works and must survive.
2. **Ground it in the subject.** Write who uses the product, where, on which device and in
   what state of mind, plus the main job of the interface. Take visual vocabulary from the
   product's own world (paper ledgers, studio tools, transit maps), not from other SaaS sites.
3. **Name the one feeling** in two or three words ("calm control", "quiet precision"), then a
   three-word personality that supports it.
4. **Pick references and anti-references.** 2–4 references, each with the exact thing to
   borrow ("Stripe Dashboard's right-aligned tabular amounts"). 2+ anti-references with why.
   When prompt libraries are useful for discovery, use `references/prompt-library-sourcing.md`:
   check each source's terms before access, keep source links and factual metadata, and turn
   observed ideas into original, brief-specific direction. Never mirror prompt text or galleries.
5. **Define tokens first.** Color (light and dark), type families and scale, spacing, radii,
   elevation, breakpoints, motion durations and easings. Specs and components cite token
   names only. If the project keeps JSON tokens, use DTCG-style typed groups and
   `{group.token}` aliases so the files can be exported and linted; otherwise CSS custom
   properties are the source and DESIGN.md mirrors them.
6. **Check contrast for every text/background pair in every theme.** Record the pair, the
   ratio to two decimals, the threshold and the tool (a named checker, or a script using the
   WCAG relative-luminance formula; give its path). Recompute after any color change.
7. **Run the generic-output check** in `references/generic-output-check.md`. Answer each
   question in DESIGN.md with "not used" or a reason tied to this brief.
8. **State responsive intent per breakpoint.** For each width, what changes and why
   (navigation collapses, a table becomes a list, a side panel becomes a sheet). "Stacks on
   mobile" is not intent.
9. **Set the motion personality.** What motion is for here (feedback, orientation, one
   orchestrated moment), duration and easing tokens, what never animates, and the
   reduced-motion alternative.
10. **Write Do's and Don'ts as named rules** (e.g. "Rule: amounts align right") so reviews can
    cite them by name.
11. **Self-check** against `references/design-quality-checklist.md`. Fix gaps before asking
    for approval.
12. **Approve.** Set the status line to `APPROVED (date)`, record open risks, add an entry to
    `.ship-anything/state/decisions.md`, and hand DESIGN.md to ux-agent and implementers.
    Later edits bump `REVISED vN (date, reason)`.

## Decision rules

| Situation | Decision |
|---|---|
| Existing brand or design system | Extend it; change only with a stated reason or user request |
| No brand assets | Write a clearly labelled provisional direction that is easy to swap |
| Brand color fails contrast | Keep the hue, adjust lightness for text use, record the deviation |
| Project already has JSON tokens | They are the source; DESIGN.md names files and token paths |
| Common AI-template look fits the brief | Allowed, with the reason written in the generic-output check |
| Paid font or asset would help | Escalate through the orchestrator; default to OFL or system fonts |
| References conflict | Follow the most recent user instruction; record the conflict |
| Direction would suit any other product equally well | Not approvable; return to steps 2–4 |

## Tools

- Contrast: any WCAG 2.x ratio calculator, or a small script implementing relative luminance.
- Browser or screenshot tool to capture the current UI in a redesign.
- Optional upstream (see `.ship-anything/registry.yaml`): `design-md-spec` for the section
  order and its lint CLI (user decision, not enabled by default); `dtcg-format` for token
  types and aliases; `anthropic-frontend-design` as lead aesthetic skill under the design
  stack rule in `ui-ux-design`.
- Attribution: concepts adapted, in our own words, from anthropics/skills
  `skills/frontend-design/SKILL.md` @ 41bbe19 (Apache-2.0: subject grounding, calibration
  against over-produced looks); pbakaus/impeccable `.claude/skills/impeccable/reference/document.md`
  @ c3f11b6 (Apache-2.0: named rules inside the design doc); google-labs-code/design.md
  `docs/spec.md` @ db977b3 (Apache-2.0: normative tokens, fixed section order, Do's and
  Don'ts); W3C DTCG Design Tokens Format 2025.10, design-tokens/community-group (W3C
  Software and Document License: typed groups, `{group.token}` aliases).

## Quality standards

- Every value an implementer needs is a token; no "something friendly" instructions.
- Every text/background pair has a recorded ratio and tool, in light and dark.
- The generic-output check is answered in full, with reasons rather than bans.
- Each breakpoint row says what changes and why.
- Fonts list source and license; nothing assumes a paid license.
- The direction would read wrong if pasted onto a different product.

## Common failures

- Adjectives instead of decisions ("modern, clean, bold").
- Contrast "checked" with no tool, no numbers, or only in the light theme.
- Raw hex in component specs that drift from tokens.
- References named without the specific thing to borrow.
- Treating the generic-output check as a ban list and producing a different cliché.
- Approving before the brand-color contrast fix is applied.

## Outputs

- `DESIGN.md` (project root or contract path) from `.ship-anything/templates/DESIGN.md`, status APPROVED.
- Token files in the project's format (CSS variables, Tailwind theme or `*.tokens.json`).
- Approval entry in `.ship-anything/state/decisions.md`.
- Agent report per `.ship-anything/templates/agent-report.md`.

## Done when

- Every section of the template is filled or explicitly marked not applicable with a reason.
- `references/design-quality-checklist.md` passes with no open item.
- Contrast results, the generic-output check, breakpoint intent and motion personality are written down.
- DESIGN.md shows `APPROVED (date)` and the decision is logged.
- Status follows `.ship-anything/policies/status-model.md`.
