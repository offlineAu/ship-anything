---
name: craft-anything-analysis
description: >-
  Uses the craft-anything CLI or MCP analysis engine (the default engine for reverse
  engineering and for capturing authorized reference sites) on authorized artifacts,
  choosing Clean room or isolated Deep mode and mapping its evidence records into SHIP
  ANYTHING's findings ledger. Use for supported targets; never run its rebuild loop or
  global setup.
license: MIT
metadata:
  category: product-intelligence
  version: "0.1.0"
  agents: [research-agent, security-agent, qa-agent, reference-inspector, design-director]
---

# Craft Anything analysis

## Purpose

Use craft-anything inside `reverse-engineering` and the `reverse-engineer` workflow to
inspect an authorized target with its evidence-producing tools and map the records into our
ledger. Product implementation and recreation are separate workflow decisions; this skill
does not invoke the upstream rebuild loop.

## When to use

- The engine is installed or installation was approved, and the target fits its documented
  readers and tool capabilities.
- RE-01/RE-02 in `workflows/reverse-engineer.md` need coordinated inspection or paged
  evidence for supported binaries, packages, applications, or captures.
- An `exact-recreation-briefs` task needs measurements of a reference site the user owns or
  is authorized to reproduce: use Clean room capture tools for geometry, assets and motion
  evidence, then tag each value Observed with its evidence ID.

Do not use when:
- Source code and project docs answer the question — use `codebase-intelligence`.
- The user wants a product like one they do not own — use `clone-existing-product` with
  original branding, copy, and assets.
- The request involves DRM, login bypass, licence checks, or anti-cheat. Stop that part.
- A basic `file`, `strings`, or archive listing answers the question — use the simpler
  `reverse-engineering` procedure.

## Inputs

- The authorization statement and scope recorded at RE-00 in
  `.ship-anything/state/decisions.md`.
- A target copy, its hash, the questions to answer, and allowed methods.
- `craft-anything-cli doctor` and `craft-anything-cli commands` output, run by the user or
  with approval.

## Procedure

1. **Record authorization.** Append one line to `.ship-anything/state/decisions.md`:
   `<date> craft-anything: <target> — "<user's words>" — mode: clean-room|deep`.
   A new target or expanded method needs a new line.
2. **Copy and isolate.** Work on a copy. Deep inspection runs only in a VM/container without
   production credentials or uncontrolled network access.
3. **Check installation.** Use stable release `v0.7.0` (built from the tag with
   `cargo install --locked --path apps/craft-anything-cli`, or its signed release binary).
   On macOS, if linking fails with `tapi error: unknown architecture`, the SDK is newer than the
   linker: retry with `SDKROOT` set to an older SDK under `/Library/Developer/CommandLineTools/SDKs/`.
   If absent, show the install steps and ask before installing. Run
   `craft-anything-cli doctor` and inspect `craft-anything-cli commands`; a doctor pass does
   not prove a particular target reader is available.
4. **Connect.** The maintainer's default is a user-scoped Clean room server, registered once
   with `claude mcp add --scope user --transport stdio craft-anything -- craft-anything-cli mcp --clean-room`;
   use its tools when present. Deep mode is never user-scoped: add it per project with
   `craft-anything-cli mcp --deep`, showing the config diff first. Do not run global `craft-anything-cli setup`
   in this workflow; it edits global agent config and may pre-approve upstream tools. Do not
   auto-approve `rebuild_start`.
5. **Choose the mode.** Clean room is limited to documented outside-visible evidence and is
   not an OS sandbox. Use it only when its capability table confirms the requested tool is
   allowed. Deep can read target code/files and enable Ghidra, Frida, or packet capture; use
   it only when the authorization explicitly covers internal analysis and only in the
   isolated environment.
6. **Study.** Open and triage (`core_target_open`, `core_target_triage`,
   `core_overview_show`), then use only the toolsets needed. Page large results with
   `core_evidence_browse`; record open questions with `core_unknown_add`.
7. **Map evidence.** Export with `core_evidence_export`. Add each relevant claim to
   `docs/research/re-<target>.md` with evidence ID, confidence, limitations, and reproduction
   steps. Directly verified records may be *observed*; other claims remain *inferred* or
   *unknown* until checked.
8. **Verify.** Reproduce important claims against the artifact or an independent observation.
   Preserve evidence IDs and relevant excerpts, not entire dumps. `qa-agent` checks key
   characterization tests and claims with our own methods.
9. **Report.** Record version, mode, tool names, evidence IDs, findings, confidence,
   limitations, and verification steps in `docs/research/re-<target>.md`.

## Decision rules

| Situation | Action |
|---|---|
| User owns the target and explicitly authorizes internal analysis | Deep only in an isolated VM/container on a copy |
| Internals are not authorized or ownership is unclear | Clean room only when the capability table confirms outside-visible-only operation |
| Target is someone else's product and the user wants "theirs" | Use `clone-existing-product`; never use the upstream rebuild loop |
| DRM, login wall, licence check, or anti-cheat blocks access | Stop; document the boundary without bypassing it |
| Global `setup` is requested | Do not run it in this workflow; propose a reviewed project-scoped connection |
| Credentials or personal data appear in evidence | Do not use or copy them; redact and inform the user |
| Frida or packet capture is needed | Only the user's own process/traffic from the isolated environment |
| Required tool is absent or unavailable in selected mode | Report the gap and fall back to the internal analysis procedure |

## Tools

- `craft-anything-cli`: `doctor`, `commands`, and `mcp --clean-room|--deep`; stable pin
  `v0.7.0` (commit `147ae6f`); registry entry `craft-anything` in
  `.ship-anything/registry.yaml`.
- Upstream remains early alpha. Its separate rebuild flow can run a coding agent with broad
  command permissions; some adapters bypass permission prompts; builds may run dependency
  install scripts. This workflow never invokes `rebuild` or global `setup`.
- Fallback: `reverse-engineering` (`file`, `strings`, format-specific readers, Ghidra/JADX
  where already installed and authorized).
- Attribution: ideas and tool names from storytold/craft-anything (MIT OR Apache-2.0), read
  at commit `14c502c` (2026-11-28). Text here is original; ArtCraft names and logos are not
  used.

## Quality standards

- Authorization line, target copy, and mode are recorded before tool calls.
- Every finding traces to an evidence record or a reproducible command.
- Deep mode has no production credentials or uncontrolled network access.
- The upstream confidence or likeness score is not treated as SHIP ANYTHING verification.

## Common failures

- Treating Clean room as OS-level isolation.
- Starting Deep mode on the host with credentials or network access.
- Running global `setup` or enabling persistent tools for convenience.
- Treating a tool's confidence or coverage field as independently verified.
- Pasting large decompiled code or captured traffic into reports.

## Outputs

- Authorization and mode in `.ship-anything/state/decisions.md`.
- `docs/research/re-<target>.md`: version, mode, tools, evidence ledger, verification,
  unknowns, and limitations.
- Optional reviewed per-project MCP configuration diff and cleanup record.

## Done when

- Questions are answered with evidence or listed as unknown; methods and limitations are
  recorded; no hard boundary was crossed; relevant claims are independently checked.
