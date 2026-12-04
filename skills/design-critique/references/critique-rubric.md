# Critique rubric (Track A, judged)

Score each dimension 0–4 against the project's DESIGN.md, not against personal taste. Any score
below 3 must be explained by at least one finding. A 4 needs a sentence saying what is
notably right. Keep the same rubric across runs so scores can be compared.

| Score | Meaning |
|---|---|
| 4 | Matches DESIGN.md and is better than required in a way worth keeping |
| 3 | Matches DESIGN.md; only nits |
| 2 | Recognisably follows the direction, with minor findings that add up |
| 1 | Drifts from the direction; at least one major finding |
| 0 | Contradicts the direction or is broken; blocker present |

## Dimensions

1. **Hierarchy.** On each page, is the most important thing (per DESIGN.md Overview and the
   page's job) the first thing seen? Are secondary actions visually secondary?
2. **Typography.** Families, scale steps, line height, measure and number rules as specified.
   No ad-hoc sizes. Headings wrap well; long words and numbers do not break layout.
3. **Color.** Only tokens in use; accent reserved for what DESIGN.md says it marks; status
   colors paired with text or icon; dark theme looks designed, not inverted.
4. **Spacing and layout.** Spacing snaps to the scale; related items closer than unrelated
   ones; shared alignment edges; grid and container widths as specified.
5. **Component fidelity.** Buttons, inputs, tables, dialogs, navigation match their specs and
   all required states (hover, focus-visible, active, disabled, loading, error).
6. **States.** Loading, empty, error, partial and success states exist, follow the copy rules
   and offer a next action.
7. **Responsive intent.** At each width, what changed is what the breakpoint table says should
   change, not just a shrunk desktop.
8. **Motion.** Motion matches the stated personality and purpose; nothing animates that DESIGN.md
   says never does; reduced-motion behaviour is correct.
9. **Distinctiveness.** The result would read wrong for a different product. Every common
   AI-template look present has a reason in DESIGN.md's generic-output check; an unexplained
   one is a major finding.
10. **Consistency across pages.** The same component looks and behaves the same on every page;
    no page brings its own palette, spacing or pattern.

## Summary block

```
Design critique: <product>, <date>, build <sha>
Reviewed: <pages> at 1440/1024/768/390 (+320), light/dark, reduced motion: yes/no
Track B: <n> checks run, <n> failed (see table)
Scores: Hierarchy 3 · Typography 3 · Color 4 · Spacing 2 · Components 3 · States 2 ·
        Responsive 2 · Motion 3 · Distinctiveness 3 · Consistency 2   (total 27/40)
Findings: 0 blocker · 3 major · 6 minor · 4 nit
Since last run (<date>): improved 4 · regressed 1 · still open 2
Verdict: APPROVABLE | NOT APPROVABLE (any blocker or major open)
```

## Verdict rule

Approvable only when no blocker or major finding is open, every Track B check passed or has an
accepted, recorded exception, and no dimension scores below 2. The total is for trend
tracking between runs; it never overrides the verdict rule.

## Calibrating the judgment

- Name the DESIGN.md section or named rule behind each judgment.
- Compare against the references DESIGN.md names, not against products you happen to like.
- When unsure whether something is a defect or a direction choice, write it as a question to
  design-director at minor severity.
- Do not reward effort or volume: a page with fewer, correctly specified elements scores
  higher than a busy page with more decoration.
