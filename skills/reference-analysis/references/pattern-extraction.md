# Pattern extraction

A pattern line turns one observation into one decision. Format:

```
Observed: <what was seen, where, when, how verified>
Lesson:   <why it works, in terms of the user's task>
Do:       <what we build, specific and testable>
Don't:    <what we avoid, including what would be copying>
```

## Rules

- Observed is a fact with a surface and date: "Orders table at 1440 px, inspected 2026-12-05: row height stays 44 px in default, hover and selected states."
  If not read from the page, write "inferred".
- Lesson explains the mechanism, tied to the task, not to taste.
- Do names measurable behaviour or structure for this product. Don't says what would cross into copying or what the reference gets wrong.
- One pattern per line. Cite the reference id.
- No copied text, no logos, no pixel recipes. Numbers are fine when measured.

## Good

```
Observed (ref: <id>, orders table, 1440 px): header sticks, row height constant, filters show as removable chips above the table.
Lesson: constant geometry lets staff scan for status without re-reading layout; chips show the active filter state.
Do: sticky header, one row height across states, filters as chips with a clear-all.
Don't: reproduce its column set or colours; add zebra striping on top of borders.
```

```
Observed (ref: <id>, checkout flow, 390 px, inferred from three screens): totals stay visible while modifiers open.
Lesson: users decide faster when price effects are visible while choosing.
Do: persistent order summary in the modifier view.
Don't: use modal chains that hide the total.
```

## Bad, and why

| Line | Problem |
|---|---|
| "Observed: clean modern look. Lesson: looks professional. Do: make it clean." | Taste, no observation, nothing testable. |
| "Do: copy Linear's sidebar." | Names a product as the template; copying. |
| "Observed: uses GSAP." (no evidence) | Technology claim without proof; write "appears to use (inferred)" with the basis. |
| "Observed: every top dashboard has dark mode." | Generalisation from memory; no reference, no date. |
| "Lesson: it won an award." | Awards are never evidence of fit. |

## Comparison before extraction

For each need, list the references side by side with one row per behaviour (navigation depth, density, empty state, error recovery, motion). Extract
lines only where there is a difference or a strong agreement worth acting on. Where references conflict, write the conflict and the decision plus reason.

## Checks before accepting a line

- Could another agent verify the Observed by reopening the page?
- Could QA test the Do on the built product?
- Is the Don't something that would otherwise happen by accident?
