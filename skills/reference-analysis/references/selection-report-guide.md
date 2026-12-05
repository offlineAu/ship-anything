# Selection report guide

`reports/reference-selection.md` is created by `ship-anything refs brief` and finished by hand. `ship-anything refs lint-brief` checks that all
13 sections exist, that no `TO FILL` marker remains, that every `- Selected:` entry states `inspected: browser` (opened live), `inspected: docs` (official docs, README or walkthrough only) or `inspected: no`, and that at least 3 DISTINCT references (counted by name) have browser or docs evidence with an analysis path, at least 1 of them in a browser. With fewer than 2 browser-inspected, an `Evidence limits:` line is required. Passing lint is necessary, not sufficient; this guide says what good looks like.

The brief also holds a discovery log, a scoring table and per-need candidate lists; keep them.

## The 13 sections

| Section | Good looks like | Weak looks like |
|---|---|---|
| Project category | One sentence: what the product is, who uses it, router type(s). | "A modern app." |
| Required pages | Every page and state the product needs, from the requirements, not from the references. | Pages copied from a reference's navigation. |
| Important user journeys | 3-5 journeys that decide success (e.g. take an order, close the day), each with the reference need it maps to. | Generic "sign up, browse". |
| Visual direction | The direction the evidence supports in a few lines; flags that design-director owns the final system. | Adjective lists; naming a brand to imitate. |
| Relevant reference websites | Marketing and public-site references chosen per need; type, why it fits, `Selected:` line. | Award winners with no link to a need. |
| Relevant application references | Production-app and workflow references for the real screens and flows; surfaces observed and not reachable. | Marketing pages standing in for apps. |
| Relevant component references | Design-system and component sources for tables, forms, empty states; licence noted. | Whole products when one component was needed. |
| Relevant motion references | Motion and technical references with observed behaviour; inferred libraries flagged. If none needed, say why. | "Add some animation". |
| Relevant mobile references | Tablet, handheld and phone patterns, or an explicit gap and the lower confidence it implies. | Desktop pages squeezed. |
| Patterns selected | Pattern, source reference, why it fits this product. | Patterns without a source. |
| Patterns rejected | Pattern, reference, reason (wrong density, wrong audience, too close to copying, inaccessible). | Empty section. |
| Implementation implications | Observed, Lesson, Do/Don't lines for layout, workflow, components and motion (see the pattern guide). | Restating the patterns. |
| Originality requirements | What is ours, what must not be copied (names, brand, layout wholesale, assets, copy, code), how that is checked. | Boilerplate legalese. |

## Selected lines

Format, one per need:

```
- Selected: <Name> (<id>), inspected: browser, analyses/<id>.md; teaches <one thing>
- Selected: <Name> (<id>), inspected: docs, analyses/<id>.md; teaches <one thing> (docs-only evidence)
- Selected: <Name> (<id>), inspected: no, <reason, e.g. human-only source; user to browse>
```

- 3 to 7 distinct references with evidence across the whole report. A reference selected for several needs counts once. Where only docs or READMEs exist (no public demo), mark them `inspected: docs`, keep at least one browser-inspected reference, and add an `Evidence limits:` line naming what could not be observed.
  do not repeat a reference's line just to reach 3.
- `inspected: no` is allowed with a reason. It lowers confidence and must not carry a pattern the design depends on.
- The path must exist: `ship-anything refs show <id>` reports a missing analysis file.

## Scoring table

Fill one row per inspected reference with 0-4 per column (relevance, visual quality, functional similarity, evidence, technical relevance, accessibility,
responsive, recency, source reliability) and a verdict (select, reserve, reject, plus a few words). Scores are judged after inspection, not copied from `refs search`.

## Discovery log

Keep every attempt, including blocked and human-only hosts, so the next reader knows what was and was not checked.

## Order of work

Fill discovery log and scoring first, then patterns selected and rejected, then implications, then originality, then the earlier descriptive sections if
they changed. Run `ship-anything refs lint-brief` after each pass.

## Hand-off check

design-director can write DESIGN.md from the report without reopening the references. If they must, the report is too thin.
