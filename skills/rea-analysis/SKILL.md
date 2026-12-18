---
name: rea-analysis
description: >-
  Uses the optional REA CLI or MCP server to inspect software and artifacts the user is
  authorised to analyse, then maps its evidence records into SHIP ANYTHING's findings
  ledger. Use when a reverse-engineering task benefits from REA's supported readers or
  retained evidence; never install or register it silently.
license: MIT
metadata:
  category: product-intelligence
  version: "0.1.0"
  agents: [research-agent, security-agent]
---

# REA analysis

## Purpose

Use REA as an optional analysis engine inside `reverse-engineering`. It contributes target
readers and structured evidence; SHIP ANYTHING owns the authorization, scope, interpretation,
and final report.

## When to use

- The target is authorized and REA supports its file, application, or runtime.
- A focused CLI inspection is useful, or multiple related calls need paged, retained MCP
  evidence.

Do not use when:
- Source and project docs answer the question — use `codebase-intelligence`.
- REA is unavailable and installing it was not approved — use the internal workflow's
  static-analysis fallback.
- The requested activity would bypass access controls or collect data outside the user's
  authorization.

## Inputs

- The authorization line and target scope from RE-00 in `.ship-anything/state/decisions.md`.
- A copy of the target, its hash, the question to answer, and any environment limits.
- REA readiness output or confirmation that its CLI/MCP is already available.

## Procedure

1. **Check scope first.** Confirm the RE-00 record covers this target and these methods.
   Never infer authorization from local possession alone.
2. **Choose the lightest interface.** For one focused analysis, prefer the CLI's JSON
   result. Use MCP when the task needs several connected calls, live sessions, or paged
   Evidence records.
3. **Check availability.** If `rea` is already installed, inspect `rea --help` and use
   `rea doctor` for the selected task/provider. For the pinned package, inspect its CLI
   help with `npx -y rea-agents@7.0.0 --help`. Package download is an install action:
   get the user's approval before running it if not already present.
4. **Connect only with a reviewed scope.** Prefer a per-project MCP entry using the host's
   documented schema and the exact package pin `rea-agents@7.0.0`. Show the proposed file
   diff before adding it. Do not run `rea-agents setup` from this workflow: it can change
   persistent agent configuration and may offer optional engine installation. Never add a
   global registration for convenience.
5. **Select a task command.** Read the pinned CLI's help and choose its documented reader
   for this target. Preserve JSON output and use bounded/pageable evidence rather than
   dumping whole binaries or captures into context. Do not guess command names or flags.
6. **Capture provenance.** Record the REA version, command/tool name, target hash, relevant
   evidence IDs, and any missing engines or partial results in the target report.
7. **Verify findings independently.** Treat REA's confidence as a lead, not our verdict.
   Sample key claims against the artifact, a reproducible command, or a second observation;
   mark each claim observed, inferred, or unknown with limitations.
8. **Close the connection.** If a per-project registration was added for this task, remove
   only that exact entry after the task, with the user's approval, and record the cleanup.

## Decision rules

| Situation | Action |
|---|---|
| REA CLI is present and one inspection is enough | Use the pinned CLI directly; no MCP setup |
| Several related calls need retained evidence | Propose a scoped project MCP entry; user reviews and approves it |
| REA is unavailable and install is not approved | Continue with `reverse-engineering`'s manual tools |
| Native reader requires a third-party engine | Report the missing prerequisite; install only after approval |
| REA result conflicts with a direct observation | Preserve both results and resolve with a reproducible check |
| Scope expands to another target or environment | Pause and record a new authorization line |

## Tools

- REA CLI/MCP at the pinned release `rea-agents@7.0.0` (release tag `v7.0.0`, commit
  `fc6867c`); registry entry `rea` in `.ship-anything/registry.yaml`.
- The internal `reverse-engineering` procedure and its evidence ledger format.
- Upstream install and command details: [REA installation guide](https://github.com/morluto/rea/blob/v7.0.0/docs/getting-started/installation.md).

## Quality standards

- No setup, package download, engine installation, or MCP config edit without approval.
- Every retained claim has target provenance and a reproducible evidence pointer.
- Raw evidence is not copied wholesale into the report; redact credentials and personal data.
- REA's analysis is supplementary; the agent records what was independently verified.

## Common failures

- Using `@latest` in a persistent MCP configuration.
- Running global `setup` and changing unrelated agent configuration.
- Treating successful `doctor` checks as proof the target reader is available in the live session.
- Treating a tool's confidence field as verified evidence without inspecting its source record.

## Outputs

- REA version and selected commands/tools in `docs/research/re-<target>.md`.
- Sanitized evidence IDs, claims, confidence, limitations, and independent verification.
- A reviewed project MCP diff and cleanup record when MCP was needed.

## Done when

- The authorized questions are answered or listed as unknown; evidence is traceable and
  independently checked; any scoped MCP registration is removed or its continued presence
  is explicitly recorded.
