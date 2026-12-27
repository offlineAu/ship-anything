# UI and website prompt libraries: source and reuse review

Checked **2026-12-27** to identify useful discovery sources for frontend design guidance.
Most sources below are documented as discovery candidates only. SHIP ANYTHING includes actual
prompts from multiple reviewed sources, with source revisions, per-record licenses, and attribution
preserved alongside the files.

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
| [fillprompt Website & UI collection](https://fillprompt.com/website-ui) | Prompts that generate visual screen mockups and prompts for designing/building websites, apps, interfaces, and UX | The collection page describes 52 screen/mockup prompts and 234 site/app design prompts. The open-source aggregator lists per-collection licenses and original repositories. A snapshot from `haritel97/fillprompt` revision `601884e943839b7d5bfd6b7aa379ceb6e77630f2` was filtered to 56 distinct screen/mockup prompts and 320 non-agent site/UI text prompts; each record preserves attribution and its own license. | [Collection](https://fillprompt.com/website-ui), [license and credit catalog](https://fillprompt.com/credits), [source repository](https://github.com/haritel97/fillprompt), checked 2026-12-27 |
| [VibeFather website prompts](https://github.com/liyupi/awesome-vibe-coding-websites) | 829 complete website build prompts with matching design specifications in the upstream library | Prompt text is explicitly licensed CC BY-NC 4.0. 829 `prompt.md` files were included verbatim at revision `9cfc61c6c412262df6ae54dfe2ef57ac4faa3a80`, with attribution and the upstream license preserved. The prompts may be shared/adapted for noncommercial use; commercial and client use requires separate permission. | [Repository license](https://github.com/liyupi/awesome-vibe-coding-websites/blob/9cfc61c6c412262df6ae54dfe2ef57ac4faa3a80/LICENSE), checked 2026-12-27 |
| [Content Design Prompt Library](https://github.com/adedayoagarau/content-design-prompt-library) | UX writing and interface content prompts | MIT license verified at revision `df57901b8266676b61cd31c7544dea641f3574f7`. Five original prompt files for empty, error, loading, button, and form content are included with the complete license and attribution. | [Repository](https://github.com/adedayoagarau/content-design-prompt-library), checked 2026-12-27 |

Other GitHub candidates were not copied: `xmsumi/xmsumi-vibeui-prompts` claims MIT in its README, but the checked revision had no `LICENSE` file; `Seokwoooo/lucian-uxui-prompt` provides MIT UI component/code examples, but not a separate corpus of standalone prompt text; and `frostmute/msites-prompt-collection` has unclear provenance despite its MIT claim, so it was not used.

Search results also surfaced several user-generated prompt collections. They are not treated as
licensed sources without a primary license and an authorized way to access their content.

## What SHIP ANYTHING should keep

The reusable improvement is a better method for writing project-specific design direction:
state the user job, content hierarchy, composition, design tokens, interaction states, motion
and accessibility constraints, and measurable review criteria. This original framework is in
[`frontend-design-direction`](../../skills/frontend-design-direction/SKILL.md) and its
[prompt library sourcing reference](../../skills/frontend-design-direction/references/prompt-library-sourcing.md).

## Collection policy

Do not bulk-build a corpus from sources that lack redistribution permission. For future
reference work, re-check each source's current terms and robots policy, classify the source under
[`reference-intelligence/sources/source-policies.md`](../../reference-intelligence/sources/source-policies.md),
and keep only metadata and paraphrased observations unless a clear redistribution license is
verified. Preserve the full license and source revision for any licensed prompt text added.

The imported library now contains 1,205 unique prompt texts: 376 distinct prompts from 24 sources with
per-record licenses, plus 829 website build prompts licensed CC BY-NC 4.0 by VibeFather. The
VibeFather pack is separately licensed and cannot be used for commercial or client work without
separate permission. The checked fillprompt Website & UI page lists 286 items; its source snapshot
yielded 378 records under broader screen, app, interface, and UX filters. General image,
marketing, coding, and agent prompts were excluded from the website/UI count.
