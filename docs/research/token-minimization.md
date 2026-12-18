# Token minimisation: research extension

Extends [token-optimization.md](token-optimization.md) (2026-11-25/26). Read-only research: nothing was installed or run,
no third-party code was executed. All sources accessed **2026-12-06**.

**Grades used below.** **V** = verified: the primary source was read and the figure is quoted or checked against it.
**C** = claimed by the author: the author's own number, not checked by us. **U** = unverified: seen only in a search
snippet, a truncated page, or not found at all.

## Corrections to our earlier notes and to the brief

- **Editing CLAUDE.md mid-session does not bust the prompt cache** (V, [Claude Code prompt caching](https://code.claude.com/docs/en/prompt-caching.md)).
  The catch is the other way round: the edit is not loaded until `/clear`, `/compact` or a restart. The rule is "edits take effect at the next `/clear` or restart", not "avoid editing CLAUDE.md to save cache".
- **MCP schemas are deferred by default in Claude Code** (V, [costs](https://code.claude.com/docs/en/costs.md) and [prompt caching](https://code.claude.com/docs/en/prompt-caching.md)). The statement in `docs/token-efficiency.md` that MCP servers "add tool schemas to every turn" holds for hosts without tool search, not for Claude Code by default.
- **Anthropic's MCP token figures do not agree with each other.** The tool-search post says "85% reduction" but its own numbers (about 77K to 8.7K) give about 89%, and several figures are labelled illustrative (V, [advanced tool use](https://www.anthropic.com/engineering/advanced-tool-use), 2025-11-24).
- **The "98.7%" code-execution figure is arithmetic on one illustrative workflow** (150,000 to 2,000 tokens). The post itself gives no method, and it calls the figure a "time and cost saving" while the arithmetic covers tokens only (V, [code execution with MCP](https://www.anthropic.com/engineering/code-execution-with-mcp), 2025-11-04).

## Findings table

| Technique / tool | What it does | Evidence | Licence | Class | Overlap with SHIP ANYTHING |
|---|---|---|---|---|---|
| Prompt cache structure and TTL | Caches prefix in order tools, system, messages; cache hits 0.1x base input (Sonnet 5.5: 0.05x) | V pricing and mechanism | Anthropic terms | ADOPT as rules | none; new rule set |
| Cache-busting habits (model, effort, MCP, fast mode) | Each switch recomputes the full prefix | V | n/a | ADOPT as rules | none |
| `promptCacheTtl: 1h` for API-key users | Keeps cache 1 hour instead of 5 min; write costs 2x instead of 1.25x | V setting name and prices | n/a | ADOPT as a note | none |
| `/clear` and `/compact` economics | `/clear` costs nothing; `/compact` is a large request, cold cache makes it expensive | V | n/a | ADOPT as rules | partial: continuation summaries |
| Tool search / deferred MCP | MCP tool definitions load on demand | V mechanism; numbers C or illustrative | n/a | REFERENCE; correct our docs | "CLI over MCP" |
| Subagent isolation and report size | Subagent does the verbose work; only a summary returns | V guidance; 4x/15x token multipliers C | n/a | ADOPT (report budget) | `agent-report.md` |
| Subagent model routing (`model: haiku`) | Cheaper model for read-only subtasks | V docs and prices; quality U | n/a | ADOPT after harness test | none |
| Context editing / tool-result clearing | Drops stale tool results near the limit | C (84% in Anthropic's own eval) | n/a | REFERENCE | `context-management` |
| Instruction-file budgets | Shorter CLAUDE.md/AGENTS.md; no repo overviews | V (ETH study, Claude docs, Codex cap) | n/a | ADOPT | `project-instructions` template |
| Lazy skill loading | Skill bodies enter context only when invoked | V | n/a | already in place | 3-skill cap, progressive disclosure |
| Repo maps: Aider | Ranked map of signatures, default 1k tokens | V config; no measured gain on page | Apache-2.0 | REFERENCE | `repository-mapping` |
| Repo maps: repomix `--compress` | Tree-sitter signatures, "~70%" | C (method not given) | MIT | ADOPT (already registered, opt-in) | `repomix` entry |
| Tree-sitter mapper `codex-ast-mapper` | AST map in a token budget | 0 stars, pushed 2026-07-14 | not checked | REJECT (immature) | n/a |
| Terse replies ("caveman" skill) | Shorter answers | C, n=10 | Apache-2.0 | ADOPT as our own rule, under test | output discipline |
| Caveman CLI (proxy) | Local proxy, auto routing | V telemetry on, Cloud routing | Apache-2.0 | REJECT the CLI | n/a |
| RTK | Shell hook rewrites commands and filters output | C (60-90%); V licence and telemetry | Apache-2.0 + BUSL-1.1 | OPTIONAL (already registered) | `terminal-output-optimization` |
| context-mode | Keeps raw output out of context | C (99.4% bytes, own bench); V ELv2 | Elastic-2.0 | REFERENCE (already registered) | output discipline |
| Headroom | Compression proxy and library | C (21-57% on four scenarios) | Apache-2.0 | OPTIONAL (already registered) | none |
| Hook-based output filter (Claude Code docs example) | PreToolUse hook trims test output to `tail -n 100` | V example | n/a | REFERENCE; conflicts with "never hide errors" as written | `terminal-output-optimization` |
| OpenCode `tool_output` caps | Limits lines and bytes retained from a tool result | V example values; defaults not stated | n/a | REFERENCE | none |
| Gemini CLI GEMINI.md hierarchy | Found files concatenated and sent every prompt | V | n/a | REFERENCE | instruction budgets |
| Routing research (2026 preprints) | Route SWE subtasks to cheaper models | V abstract for one paper; rest U | n/a | REFERENCE | item 4 below |
| LLMLingua | Prompt compression, "up to 20x" | C; no tool-output evidence | MIT | REFERENCE | none |
| ccusage | Read-only usage report from local agent logs | V licence, telemetry, sources | MIT | OPTIONAL (registered) | harness cross-check |

## Per-technique evidence

### 1. Prompt caching (native, Claude Code and API)

- Prefix order is tools, then system, then messages. Changing any tool definition invalidates everything (V, [API prompt caching](https://platform.claude.com/docs/en/build-with-claude/prompt-caching), accessed 2026-12-06).
- Model switch: each model has its own cache, so the next request reads the full history uncached (V, [Claude Code prompt caching](https://code.claude.com/docs/en/prompt-caching.md)). Effort change: same, except with an API key or subscription on Fable 5.1+, Opus 5.5, Sonnet 5.5 and Haiku 5.5 (V). Fast-mode toggles are also uncached (V).
- Connecting or removing an MCP server invalidates the cache only when tool search is off (V). Enabling or disabling a plugin's skills, commands, agents or hooks does not invalidate it (V).
- Prices, USD per million tokens (V, [pricing](https://platform.claude.com/docs/en/about-claude/pricing), accessed 2026-12-06):

  | Model | Base input | 5m write | 1h write | Cache hit | Output |
  |---|---|---|---|---|---|
  | Sonnet 5.5 | 2 | 2.50 | 4 | 0.10 | 10 |
  | Haiku 5.5 (prompt up to 100k) | 0.10 | 0.125 | 0.20 | 0.01 | 0.50 |
  | Haiku 5.5 (prompt over 100k) | 0.50 | 0.625 | 1 | 0.05 | 2.50 |
  | Opus 5.5 | 4 | 5 | 8 | 0.20 | 20 |

- Break-even: a 5-minute write pays off after one read, a 1-hour write after two reads (V, same page).
- Default TTL: 5 minutes. On a Claude subscription within plan usage, the main conversation gets 1 hour by default; on an API key or usage credits, 5 minutes (V, Claude Code prompt caching). Settable with `promptCacheTtl` or `CLAUDE_CODE_PROMPT_CACHE_TTL` (V).
- Minimum cacheable prompt: 512 tokens for Haiku 5.5, Sonnet 5.5 and Opus 5.5 (V). The installed instruction template (6,310 bytes, roughly 1,600 tokens at bytes/4) is above it.
- Cache scope is one machine and directory; parallel sessions in one directory share it (V).
- `/usage` shows a "Prompt cache (main)" line with hit share and misses, from Claude Code v2.1.251 (V).

### 2. Instruction-file budgets

- Claude Code: "Aim to keep CLAUDE.md under 200 lines by including only essentials" (V, [costs](https://code.claude.com/docs/en/costs.md)).
- Codex: `project_doc_max_bytes` defaults to 32 KiB. Files are concatenated from root to working directory (V, learn.chatgpt.com AGENTS.md guide, accessed 2026-12-06; the developers.openai.com URL redirects there).
- Gemini CLI: all found GEMINI.md files are concatenated and sent with every prompt. Subdirectory files load just in time (V, [geminicli.com](https://geminicli.com/docs/cli/gemini-md/)). That page also says Gemini CLI was replaced by Antigravity CLI on 18 June 2026. That is the page's own statement and we did not check it, but it bears on the `gemini` compatibility entries.
- **ETH Zurich study (arXiv 2602.11988, submitted 12 Feb 2026, v3 29 Sep 2026):** context files raise inference cost by more than 20% on average and do not generally improve task success, for both developer-written and LLM-generated files. Instructions in them are "well followed" by agents. Repository overviews, though recommended by providers, were not helpful (V, [abstract](https://arxiv.org/abs/2602.11988)). The sample sizes and per-file-type success numbers are not in the abstract (U). The earlier note that developer-written files give "a small gain" is C (secondary commentary), not verified.
- SHIP ANYTHING itself: repo `AGENTS.md` 2,107 bytes (30 lines); `CLAUDE.md` 353 bytes (imports AGENTS.md); installed instruction template `.ship-anything/templates/project-instructions.md` 6,310 bytes (local `wc -c`).

### 3. Subagents and multi-agent cost

- Anthropic, "How we built our multi-agent research system" (2025-06-13): agents use about 4x the tokens of chat; multi-agent systems about 15x (C, internal evaluation). Token use explains 80% of variance in BrowseComp performance (C). An Opus lead with Sonnet subagents beat single Opus by 90.2% on an internal eval (C) (V that the post states these, [post](https://www.anthropic.com/engineering/multi-agent-research-system)).
- Anthropic, "Effective context engineering" (2025-09-29): subagents may use "tens of thousands of tokens or more" but "often" return 1,000-2,000 tokens. Approximate observation, no method (V, [post](https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents)).
- Claude Code subagents: `model` field (`haiku`, `sonnet`, `opus`, `fable`, `inherit`); default is the parent model; `CLAUDE_CODE_SUBAGENT_MODEL` sets a global default; `tools` and `disallowedTools` restrict tools; description lists over 15,000 tokens trigger a startup warning (V, [sub-agents](https://code.claude.com/docs/en/sub-agents.md)).
- Agent teams: about 7x tokens in plan mode (V, [costs](https://code.claude.com/docs/en/costs.md)).

### 4. Smaller models for mechanical subtasks

- Price ratio: Haiku 5.5 is $0.10/$0.50 against Sonnet 5.5 at $2/$10, so 20x cheaper on input and output. Above a 100k-token prompt Haiku is $0.50/$2.50, still 4x cheaper than Sonnet (V, pricing page).
- Quality: we found no measured result for Haiku on search or triage tasks in our sources (U).
- **arXiv 2608.04804 (Scrouting), abstract read (V):** on SWE-bench Pro (266 tasks), SuperScout matches the best single model (159 vs 158 solved) at "about a fifth of the total cost per solve". A no-router ablation ties the routed system, and the authors conclude the handoff, not the routing decision, carries the result. They call the per-fixer effects "directional only" at N=99 (C). A search snippet had described this paper as showing that no learned router beats always using the strongest model. That is not what the abstract says, so do not cite the snippet.
- arXiv 2604.07494 (Triage) and others: search snippets only (U).
- LangChain's Open SWE reports a 64% median cost cut with routing (C, industry blog, not checked).

### 5. Context editing and clearing

- Anthropic, "Context management" (2025-09-29, [post](https://claude.com/blog/context-management)): context editing clears stale tool calls and results as the limit nears. In a 100-turn web search evaluation it "reduc[ed] token consumption by 84%"; memory tool plus editing gave +39% performance, editing alone +29%. The dataset is an "internal evaluation set for agentic search". No method or code is published (C).
- Claude Code treats clearing tool results as the safest, lightest compaction (V, same engineering post).

### 6. Tool-output reduction (RTK, context-mode, Headroom and others)

- **RTK** ([repo](https://github.com/rtk-ai/rtk), accessed 2026-12-06): repo description says "60-90%" (C). Demo `rtk gain` shows 93.3% over 2 commands, undated and without method (C). Every filter "has to cut at least 20% to ship" (C, their rule). Hooks cover 18 tools (V). Fails open to raw output (V, doc claim). Licence: Apache-2.0 for the CLI, BUSL-1.1 for `rtk-engine` and `rtk-proxy`, `rtk-oss` is Apache-only (V). Telemetry is off until opt-in (V).
- **context-mode** ([repo](https://github.com/mksglu/context-mode)): "99% fewer bytes in context" (C). Its own benchmark: 36 rows of 10 KB or more, median of 5 runs per row, 2.0.0-next.23, macOS arm64, 2026-11-01, reproduction `cd bench && node run.mjs`. Median 99.4%; search replies 77.2% (C, method stated, not reproduced). It measures bytes, not tokens. Licence Elastic-2.0 (V). Runs agent-written code on the host (V). Zero telemetry claimed, with four listed network calls (V).
- **Headroom** ([repo](https://github.com/headroomlabs-ai/headroom)): "20% fewer tokens for coding agents, 60-95% fewer tokens for JSON" (C). Its proof table gives 21%, 57%, 42% and 30% on four synthetic scenarios, seeded, provider tokenizer, no date (C). Accuracy suite at N=100: GSM8K 0.870 both sides; TruthfulQA +0.030, inside the confidence interval (C). Output-savings figure 31.7% is labelled "[estimated]" and needs a holdout to measure (C). Telemetry is on by default (V). Apache-2.0 (V).
- **Caveman** ([repo](https://github.com/JuliusBrussee/caveman)): CLI runs a local proxy, telemetry on by default, and an optional Auto mode that sends requests to Caveman Cloud (V). Figures, all self-reported: terse voice vs baseline, n=10, about 3% (`/caveman`) and 35% (`/ultracave`) fewer output tokens; a "read less" session-cost cut of 42.9% over 32 tasks with n=1 each (bootstrap CI 5.1-26.6%); `go test` output 10,561 to 397 with `tail` to 76 with a block (C). The page says the Read-less run is "not production billing" (V).
- **Claude Code hook example** (V, [costs](https://code.claude.com/docs/en/costs.md)): a PreToolUse hook keeps the last 100 lines of test output. Tail-only can drop the first failure, which breaks our rule, so if we mention it we must say so.
- **OpenCode**: `tool_output.max_lines` (example 2000) and `max_bytes` (example 51200) cap retained output. Defaults are not stated (V, [config](https://opencode.ai/docs/config/)).
- **repomix** (already registered): `--compress` "~70% token reduction" appears in its MCP tool description (C). The method is not given. Secretlint check on by default (V). MIT (V). We found no telemetry statement (U).
- **LLMLingua** ([repo](https://github.com/microsoft/LLMLingua), MIT): "up to 20x compression with minimal performance loss" (C). Its examples are RAG, meetings and chain-of-thought, with no tool-output evidence. Its structured example output is visibly garbled at high compression (V).

### 7. Output discipline

- Hakim, "Brevity Constraints Reverse Performance Hierarchies in Language Models" (arXiv 2604.00025, submitted 2026-03-11). Abstract (V): brevity constraints improve large-model accuracy by 26 percentage points on the 7.7% of problems where inverse scaling appears, across five datasets. Those datasets are mathematical reasoning and scientific knowledge benchmarks (V). It is a single-author preprint (U on peer review). **No coding tasks were tested**, so it does not transfer to coding without a test.
- Output tokens cost 5x input tokens on Sonnet 5.5 ($10 vs $2) (V). Output discipline is therefore worth more per token than input trimming.

### 8. Repository maps

- Aider: a map of classes and signatures, ranked over a file-dependency graph, default 1k tokens (`--map-tokens`), expanding when no files are added (V, [repomap](https://aider.chat/docs/repomap.html)). The page gives no measurement; the referenced 2023 blog is not read (V / U).
- We found no independently measured gain from repo maps in our sources (U).

### 9. Deferred tools and lazy loading

- Tool search: deferred definitions load on demand. Anthropic suggests it when tool definitions exceed about 10K tokens or with 10+ tools (V, [advanced tool use](https://www.anthropic.com/engineering/advanced-tool-use)). Its "134K tokens before optimization" figure is Anthropic-internal and unspecified (C).
- The Claude Code docs say tool search is on by default and give a 10% context threshold; the page was truncated before that section, so the threshold is U.
- Skills load only when invoked (V, [costs](https://code.claude.com/docs/en/costs.md)).

### 10. Measurement

- `ccusage` ([repo](https://github.com/ryoppippi/ccusage), MIT): reads local usage data from about 20 agent CLIs; official releases send at most one usage ping per UTC day; off in CI and with `--offline`; disable with `ccusage telemetry disable` or `DO_NOT_TRACK=1` (V). Cargo builds fetch LiteLLM pricing at build time (V). Where normal runs get pricing is U.
- `claude -p --output-format json` returns `usage` including cache read and write counts, and the split into `ephemeral_1h_input_tokens` and `ephemeral_5m_input_tokens` (V, prompt-caching page). `run.mjs` records the cache split and CLI errors for future runs. This first run predates that change, so its split is unavailable.

### Preliminary SHIP ANYTHING A/B run (2026-12-06)

The first run of `scripts/benchmark/ab-tokens/run.mjs` produced **24 successful, accepted calls out of 27 planned**: clamp and items completed at n=3 per arm; CSV completed at n=2. All 24 paid calls passed the fixture tests. The remaining three CSV calls returned Claude CLI account-limit errors before any tokens were used; they are missing observations, not task failures. Their error text and raw responses remain in the originating local scratch folder and are not committed.

| Task | Arm | Accepted / calls | Mean billed context | Mean output tokens | Mean reported cost |
|---|---|---:|---:|---:|---:|
| clamp | baseline | 3 / 3 | 148,788 | 924 | $0.122916 |
| clamp | ship | 3 / 3 | 163,864 | 942 | $0.143942 |
| clamp | ship-read | 3 / 3 | 164,035 | 968 | $0.144439 |
| items | baseline | 3 / 3 | 254,310 | 1,474 | $0.144643 |
| items | ship | 3 / 3 | 259,080 | 1,974 | $0.173075 |
| items | ship-read | 3 / 3 | 261,054 | 1,834 | $0.169658 |
| csv | baseline | 2 / 2 | 202,484 | 1,744 | $0.143070 |
| csv | ship | 2 / 2 | 223,238 | 1,781 | $0.164612 |
| csv | ship-read | 2 / 2 | 279,883 | 1,904 | $0.173752 |

These small samples do **not** establish token savings. Across the completed arms, reported cost and billed context were higher than baseline; on the L2 `items` task the `ship` arm used slightly more billed context (+1.9%) and cost (+19.6%), while `ship-read` used +2.6% context and +17.3% cost. The L1 `clamp` arms used about +10% context and +17% cost. The two completed L3 CSV samples varied substantially, especially `ship-read` (223,331 vs 336,434 billed context), and cannot support a stable comparison.

Interpretation is limited further because headless Claude did not automatically load the installed project instructions: `ship` measures an install that the agent may selectively inspect, while `ship-read` explicitly asks it to read `CLAUDE.md` and `AGENTS.md`. These are three different conditions, not a clean estimate of normal interactive use. The run also did not capture tool-result bytes or use a multi-turn/resume task. Re-run CSV n=3 after the account limit resets, then treat this as an initial pilot; implement the missing multi-turn and tool-output measurements before testing the cache and output-discipline hypotheses.

## Ranked: 8 changes to SHIP ANYTHING

Prerequisite **P0** (applies to 1, 5 and 7): extend `scripts/benchmark/ab-tokens/run.mjs` to record the 1h/5m cache-write split and the byte size of tool results from the transcript, and add a multi-turn variant (`claude -p --resume`). Without it, cache claims stay "not measured".

1. **Cache-stable session rules** (rule in `token-optimization`, plus the instruction block). Choose model and effort at task start. No `/model`, MCP or plugin changes mid-task. `/clear` between unrelated tasks; `/compact` at task boundaries with a focus. API-key users with long pauses set `promptCacheTtl: 1h`. *Expected:* avoids one uncached prefix rebuild per switch; on the Sonnet prefix that is $2 uncached vs $0.10 cached per MTok, about 20x on the affected prefix. Small on a normal task; large on long, switched sessions. *Test:* multi-turn fixture (3 turns with `--resume`), arms "switch model at turn 2" vs "stable". Compare cache creation tokens and cost, n=3.

2. **Instruction budget** (rule in `project-instructions` template and `token-optimization`). Cap the installed block at about 3 KB or 80 lines. Keep workflow detail in on-demand skills. No repo overviews in AGENTS.md. *Expected:* fewer input tokens on every uncached turn (about 800 fewer tokens at bytes/4); ETH shows a 20%+ cost rise from context files in general, so the size of the win on SHIP is unknown. *Test:* new arm `ship-lean` against `ship-read` (the arm that reads CLAUDE.md, since headless runs do not inject it). Same tasks, n=3, compare cost and acceptance.

3. **Subagent report budget** (`context-management` and `agent-report.md`). A report is at most about 2,000 tokens; long logs go to a file and are referenced by path; the orchestrator reads only the report. *Expected:* keeps the orchestrator's context from growing by each subagent's full output. Anthropic's 1,000-2,000 figure is an observation (V), not a measured saving. *Test:* an L2 fixture where a subagent must investigate and report; measure report bytes and orchestrator input tokens with and without the budget. Acceptance: the report must still cite the evidence.

4. **Haiku for read-only subagents** (propose `model: haiku` on explorer- and triage-type agents, via a maintainer change to `agents/`). *Expected:* 20x lower price per token on Sonnet-to-Haiku swaps (V); quality effect unknown. *Test:* a search fixture ("where is X configured across 40 files, report path and line"), arms Sonnet vs Haiku subagent, n=5. Accept only if the path is right in every run and cost falls. Scrouting's abstract suggests the handoff matters more than the routing choice (C).

5. **Clear-at-boundaries rule** in `context-management`. After each subtask, write the continuation summary, then `/clear` (free, V). Stale tool results are dropped first. *Expected:* keeps a long session from carrying old tool output. Anthropic's 84% figure is its own eval (C). *Test:* three independent bug fixes in one resumed session vs three separate sessions with a summary handoff. Measure billed context and acceptance.

6. **Failure-first test output** (tighten `terminal-output-optimization`). On failure, show the summary line, the first failing hunk and the last 40 lines, all from a full log on disk. Forbid tail-only with no grep. *Expected:* keeps passing runs cheap while not hiding the first error. The competitors' savings (RTK 60-90%, caveman 10,561 to 76) are C and on their own workloads. *Test:* fixture whose real error is at line 5 of a 2,000-line log. Arms: raw output vs the rule. Measure tool-result bytes and whether the first attempt fixes it. Failure of the rule to find the error is the result that matters.

7. **Terse-report rule** (`agent-report.md` and the final-reply guidance). Reports carry results and paths, not restated tasks or preambles. Code, security findings and warnings are never shortened. *Expected:* output tokens cost 5x input (V), so this is the cheapest per-token lever. The brevity evidence is for math and science, and the caveman figures are C, so the effect on coding is U. *Test:* arm `ship-terse` vs `ship-read`, count output tokens; a structural check that all required report fields and any warnings are present. n=3.

8. **Correct the MCP guidance** (`docs/token-efficiency.md`, the "CLI over MCP" rule). State that Claude Code defers MCP tool definitions by default; the schema cost applies to other hosts or to tool search being off. *Expected:* removes a wrong reason to avoid MCP in Claude Code; the real saving on a given setup is measured, not assumed. *Test:* a trivial prompt with `claude -p --output-format json`, with and without one MCP server configured; compare startup `input_tokens` and `cache_creation`.

## Registry

Added one entry under `skills.external`: **ccusage** (OPTIONAL, MIT, `enabled: false`, `pin: null`, `security.status: needs-review`). It is a read-only cross-check for the harness, pinned on install. We did not add entries for caveman (REJECT for the CLI; the terse idea is item 7), LLMLingua (REFERENCE only, no tool-output evidence), Aider's repo map (REFERENCE), or codex-ast-mapper (REJECT: 0 stars). The existing entries for rtk, context-mode, headroom and repomix stand as they are; the evidence above adds no change to their classes.

## What we could not verify

- Whether SHIP ANYTHING saves tokens or money in normal use. The pilot above is incomplete, small, headless, and shows higher mean cost for all completed SHIP arms; it is not a reliable estimate of interactive use.
- The ETH study's sample sizes and per-file-type success numbers (abstract only).
- Claude Code's tool-search threshold (page truncated) and the model-routing papers beyond their abstracts (2604.07494, 2605.18859, 2607.00053, 2611.33402, 2606.22902 are search snippets only).
- Quality of Haiku on search or triage subtasks: no measurement in our sources.
- Methods behind Anthropic's 84%, 85%, 98.7% and 90.2% figures.
- Whether RTK, context-mode, Headroom or caveman results reproduce. We did not run their benchmarks, as the brief asked.
- Repomix's "~70%" method, and whether repomix sends any telemetry.
- Gemini CLI's replacement by Antigravity CLI, which is the page's own statement.
- OpenCode defaults for `tool_output` caps.
- Cursor: **not researched** (no Cursor-specific sources were read).
- Retry and loop avoidance: only vendor guidance was found (Claude Code's "course-correct early" and "give verification targets"). No measured result was found, so this area is open.
- Tool-result byte counts and multi-turn/resume behavior remain unmeasured. Cache-write split is now recorded in future harness runs, but was not captured in this pilot.
