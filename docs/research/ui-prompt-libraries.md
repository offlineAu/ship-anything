# UI and website prompt libraries: source and reuse review

Checked **2026-12-27** to identify useful discovery sources for frontend design guidance.
This is a source map, not a prompt dataset. No prompt text, screenshots, code, or media from
these sites is included in SHIP ANYTHING.

## Findings

| Source | What it offers (source-described) | Reuse decision | Evidence |
|---|---|---|---|
| [MotionSites.ai](https://motionsites.ai/) | Website, app, animation and section prompts | Do not scrape or mirror. Terms prohibit scraping, bulk access, and republishing prompt-library content. The stated license allows using prompt text in projects, but forbids redistributing the prompt text itself. | [Terms of Use](https://motionsites.ai/terms), checked 2026-12-27 |
| [MotionSites Web Builder skill](https://github.com/Motionsites-AI/claude-skill) | Open-source workflow plus example designs/prompts | The skill instructions/code are MIT; the repository's license says examples and media remain MotionSites-owned and may be used to build sites, not redistributed as a collection. Reuse the workflow concept only; do not import examples into this repo. | [Repository license](https://github.com/Motionsites-AI/claude-skill/blob/main/LICENSE), checked 2026-12-27 |
| [Art Direction Daily Prompt Lab](https://www.artdirectiondaily.com/prompts.html) | Visual website prompts paired with outcomes | Candidate for human-led inspiration. License and automated-access permission not verified; do not scrape, copy, or add prompt text. | [Prompt Lab](https://www.artdirectiondaily.com/prompts.html), checked 2026-12-27 |
| [WebPrompts.dev](https://webprompts.dev/) | Animated website examples paired with prompts | Candidate for human-led inspiration. License and automated-access permission not verified; do not scrape, copy, or add prompt text. | [WebPrompts.dev](https://webprompts.dev/), checked 2026-12-27 |
| [Motiononsites](https://motiononsites.com/) | Website build prompts with live previews | Candidate for human-led inspiration. It is a separate domain from MotionSites.ai; terms and license not verified. Do not scrape, copy, or imply affiliation. | [Motiononsites](https://motiononsites.com/), checked 2026-12-27 |
| [UI Challenges library](https://www.uichallenges.design/challenges/library) | UI design briefs and challenges | Useful as a possible source of task categories. License and automated-access permission not verified; do not collect prompt text. | [Challenge library](https://www.uichallenges.design/challenges/library), checked 2026-12-27 |
| [SitePromptLab](https://sitepromptlab.com/) | Website prompts grouped by business type | Candidate for human-led inspiration. Commercial-use guidance exists on the site, but repository redistribution and automated-access permission were not verified. Do not scrape or copy prompts. | [SitePromptLab](https://sitepromptlab.com/), checked 2026-12-27 |
| [SitePrompts.dev](https://siteprompts.dev/) | Website prompts grouped by interface category | Candidate for human-led inspiration. Some content is gated; terms and license for repository reuse were not verified. Do not bypass access controls or copy prompts. | [SitePrompts.dev](https://siteprompts.dev/), checked 2026-12-27 |

Search results also surfaced several user-generated prompt collections. They are not treated as
licensed sources without a primary license and an authorized way to access their content.

## What SHIP ANYTHING should keep

The reusable improvement is a better method for writing project-specific design direction:
state the user job, content hierarchy, composition, design tokens, interaction states, motion
and accessibility constraints, and measurable review criteria. This original framework is in
[`frontend-design-direction`](../../skills/frontend-design-direction/SKILL.md) and its
[prompt library sourcing reference](../../skills/frontend-design-direction/references/prompt-library-sourcing.md).

## Collection policy

Do not build a corpus from these services. For future reference work, re-check each source's
current terms and robots policy, classify the source under
[`reference-intelligence/sources/source-policies.md`](../../reference-intelligence/sources/source-policies.md),
and keep only metadata and paraphrased observations permitted by that policy. A new clear
redistribution license would need to be reviewed before any prompt text is added.
