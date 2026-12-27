---
name: reverse-engineer
description: >-
  Explains how an existing system works — undocumented codebase, API, protocol, file format
  or build — from material the user is authorized to analyse. Produces a system map,
  behavioural spec and characterization tests with every claim tagged observed or inferred.
  Never bypasses access controls.
level: [L2, L3]
required_agents: [research-agent, qa-agent]
optional_agents: [architecture-agent, security-agent, documentation-agent]
required_skills: [reverse-engineering, codebase-intelligence, repository-mapping, documentation]
optional_skills: [rea-analysis, craft-anything-analysis]
composes: []
---

# Reverse engineer

## Purpose

Turn an opaque system into documented, testable knowledge: what components exist, how data
flows, what each interface accepts and returns, and which behaviours must be preserved.
The output enables safe change (`improve-existing-project`, `legacy-modernization`) or
interoperability; it is never a means to defeat protections.

## When to use

- Inherited/undocumented codebases; "how does this work?" for a system the user owns.
- Undocumented internal APIs, protocols or file formats the user is authorized to use.
- Before modernising a legacy system with no tests or docs.

Do not use when: the user lacks authorization for the target; the goal is to copy a
competitor (→ `clone-existing-product`, public surface only); the code is well documented
(→ read docs, `improve-existing-project`).

## Inputs

- Target(s): repo paths, binaries/artifacts the user possesses, API base URLs of
  environments the user controls (test/staging preferred), sample files.
- One line from the user: "I own this" / "I'm allowed to analyse it" (or the request already says so).
  It is the user's legal call; record it verbatim.
- Questions to answer (scope); without them, default to: architecture, data flow, interfaces.

## Agents

- `research-agent` (required): analysis, system map, behavioural spec.
- `qa-agent` (required): characterization tests that pin observed behaviour.
- `architecture-agent` (optional): architecture recovery for large systems, ADR backfill.
- `security-agent` (optional): when analysis touches auth, crypto, secrets or security
  boundaries; also reviews that methods stayed within authorization.
- `documentation-agent` (optional): polish docs for a human audience.

## Skills and tools

`reverse-engineering`, `codebase-intelligence`, `repository-mapping`, `documentation`;
optional `architecture-planning`, `security-audit`, `api-testing`. When an upstream engine
is selected, load only its matching skill: `rea-analysis` or `craft-anything-analysis`.
Tools: `git log --stat`, `rg`, dependency graphs, language-appropriate static analysis,
debuggers/disassemblers on authorized artifacts, HTTP capture of the user's own traffic to
environments they control, schema inference from captured samples.

### Optional analysis engines

Select zero or one engine after RE-00. Manual tools are the default when they answer the
question. The upstream entries in `.ship-anything/registry.yaml` stay disabled; external
integration approval and authorization for the target are separate requirements.

| Need | Preferred path | Guardrails |
|---|---|---|
| One supported artifact/app inspection | REA pinned CLI, through `rea-analysis` | Prefer one-off CLI; exact release `rea-agents@7.0.0`; no `@latest` |
| Several related calls or paged evidence across supported binaries/packages | Craft Anything CLI/MCP, through `craft-anything-analysis` | Stable `v0.7.0`, the default engine; Clean room only within its documented outside-visible tools; Deep only in an isolated VM/container when internal analysis is authorized |
| Both appear useful | Start with the smallest method; switch only to resolve a documented gap | Do not run both concurrently by default; preserve source/version for each record |
| Tool unavailable, not approved, or unsuitable | Continue with the manual procedure | Optional tools never block completion |

Use an installed CLI directly where possible. For MCP, propose a project-scoped entry using
the host's documented schema and the exact version pin; show the diff and obtain approval
before writing it. Do not run upstream setup commands, alter global agent configuration,
install analysis engines, or enable a persistent server from this workflow. Never bypass DRM,
logins, licence checks, rate limits, or anti-cheat. Products the user does not own go through
`clone-existing-product` with original branding.

## Task graph

```
id     agent               objective                                   depends_on     wave  owns
RE-00  orchestrator        AUTHORIZATION LINE: date, target, user's   -              1     .ship-anything/state/decisions.md
                           words, methods, environment, boundaries
RE-01  research-agent      choose manual / REA / Craft Anything;       RE-00          2     docs/research/re-<target>.md (method)
                           record availability/version; propose a
                           project MCP diff only if needed and approved
RE-02  research-agent      repo map / artifact inventory; entry        RE-01          3     docs/research/system-map.md
                           points, build, dependencies, target hash
RE-03  research-agent      interface capture: APIs, CLI, file formats, RE-01          3     docs/research/interfaces/**
                           events (code, test traffic, selected engine)
RE-04  architecture-agent  component/data-flow recovery, backfilled    RE-02, RE-03   4     docs/architecture.md, docs/adr/**
                           ADRs for evident decisions (optional)
RE-05  research-agent      behavioural spec: rules, edge cases,        RE-02, RE-03   4     docs/research/behaviour.md
                           error handling, each tagged observed/inferred
RE-06  qa-agent            characterization tests pinning RE-05        RE-05          5     tests/characterization/**
                           behaviours against the running system
RE-07  security-agent      security-relevant findings, method audit    RE-03          5     docs/security/**
                           (optional)
RE-08  documentation-agent onboarding guide from RE-02..RE-05          RE-04, RE-05   6     docs/guides/**
                           (optional)
```

Allowed: static analysis of code/artifacts the user possesses; observing the user's own
accounts and environments; reading public docs. Forbidden even if asked: bypassing auth,
DRM, licence checks or rate limits; exploiting vulnerabilities on systems the user does not
own; extracting or using secrets/keys found; load against production without authorization.

## Parallel opportunities

- RE-02 ∥ RE-03 only after RE-01 selects the method; keep inventory and interface evidence
  in separate files.
- RE-04 ∥ RE-05; RE-06 ∥ RE-07 (architecture vs behaviour, and QA vs security review).
- Large repos: split RE-02 by top-level module into separate `system-map-<module>.md` files.

## Sequential requirements

- RE-00 before any analysis; targets or methods outside the recorded scope need a new
  authorization.
- RE-01 before connecting an upstream tool. Tool download, MCP registration, engine install,
  and global setup are separate user-approved actions. Fall back when unavailable or not
  approved.
- Behavioural spec before characterization tests; tests run against test/staging, never
  production unless the user authorizes read-only checks explicitly.
- Found secrets: stop, report to user per `policies/secrets.md`, never use them.

## Acceptance criteria

- Every claim in the spec carries a tag (observed / inferred) and evidence (file:line,
  capture id, or test name).
- Each user scope question is answered or listed as unknown with what would resolve it.
- Characterization tests pass against the current system and fail if the pinned behaviour changes.
- Interface docs include request/response shapes and error cases seen.

## Quality gates

- Characterization suite runs green twice in a row (stability check) — command recorded.
- Orchestrator samples ≥ 5 claims (or all, if fewer) and confirms their evidence resolves.
- Method audit: report lists every tool/action used; none in the forbidden list.
- Secret scan of produced docs/tests is clean (captured traffic redacted).

## Deliverables

System map, interface docs, behavioural spec, characterization tests, optional
architecture doc + ADRs, optional onboarding guide, open-questions list.

## Completion conditions

RE-02, RE-03, and RE-05 VERIFIED by the orchestrator via claim sampling; RE-06 VERIFIED by
a fresh characterization-test run (different agent than author, or single-session re-run).
RE-01 is VERIFIED when the selected method, version, and any unavailable optional tools are
recorded. DEPLOYED N/A. Follow-up change work is composed as a new plan
(improve/modernise), not implied.

## Failure recovery

| Failure | Recovery |
|---|---|
| No ownership/permission line for a target | Ask the user one short question; continue on targets that have one |
| System cannot run locally | Document from static analysis; tag claims inferred; mark RE-06 BLOCKED with environment needs |
| Obfuscated/encrypted component | Document its interface only; never defeat protections |
| Contradictory observations | Record both with conditions; add a test that discriminates them |
| Characterization tests flaky | Isolate nondeterminism (time, randomness, ordering); pin or document it |
| Scope explodes on huge repo | Answer the user's questions first; map remaining modules shallowly; record the rest |
