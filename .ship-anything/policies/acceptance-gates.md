# Acceptance gates policy

**Standard: not a mockup, not a clickable demo, not a set of placeholder screens. A complete, functional,
tested, deployable product.** A product is only *delivered* when the seven gates below pass with evidence.
The record lives in `.ship-anything/state/acceptance.yaml` (template: `templates/acceptance.yaml`), and
`ship-anything gates` checks it.

## When it applies

Every L3/L4 request, and any L2 request that ends with a release. The orchestrator creates the record at
planning time (`ship-anything gates init`, or copy the template) and fills it as work completes. It's not
something written at the end.

## The gates

| Gate | Passes when |
|---|---|
| G1 Requirements | Every requested feature is listed in the feature matrix with acceptance criteria and dependencies; nothing was dropped without the user seeing it (DESCOPED tasks carry a reason in `plan.yaml` and `decisions.md`) |
| G2 Implementation | Real frontend, backend, database and business logic exist where the brief needs them; integrations are real or explicitly BLOCKED; no demo-only code path is reachable in production builds |
| G3 Functionality | Critical journeys, forms, persistence, authentication, authorization, CRUD, error handling and external integrations are exercised against the running system; business rules are checked against every supported configuration (e.g. "managers can't approve their own expenses" in a team with one manager) |
| G4 Quality | Unit, integration and end-to-end tests pass; the production build succeeds; the built artifact runs; no open critical defect |
| G5 Security | AuthN/AuthZ, secrets, dependencies, input validation and sensitive operations reviewed (security-agent) |
| G6 Deployment readiness | Production config, documented env vars, verified migrations, validated deploy config, health checks, rollback plan |
| G7 Delivery | Source complete; docs accurate; feature matrix and test report complete; limitations disclosed; deployment status verified (or "not deployed" stated); **a fresh clone can be installed, configured, seeded, run, tested and built from the docs alone** |

## Evidence rules (enforced by the CLI)

- A check marked PASS needs at least one evidence item:
  - a **command** with `exit_code: 0`, a short excerpt of the **real** output and a `run_at` date; or
  - an **artifact** path inside the project that exists and isn't empty (report, screenshot, trace, log).
- A note alone never passes a check. Without valid evidence the CLI treats PASS as FAIL.
- `BLOCKED` is only for **external** blockers (credentials the user must supply, client decisions, paid
  accounts, third-party outages) and needs a `reason`. Unfinished work is not a blocker.
- `NOT_APPLICABLE` needs a `reason` that points at the requirements (e.g. "no payments in scope: brief §2").
- Mark commands that are safe to repeat with `rerun: true`. `ship-anything gates --rerun` executes them
  again and fails any check whose result no longer reproduces.
- Evidence is gathered by an agent other than the implementer wherever the host supports subagents
  (`qa-agent` for G3/G4, `security-agent` for G5, `release-agent` for G6/G7, `frontend-qa-reviewer` for G8).
- **Single-session mode** (one agent plays every role): verification must come from a clean state (fresh clone,
  fresh database, new browser profile), every evidence item says `single-session` in its `result`, and the
  handoff recommends an independent review, because an agent can't reliably catch its own blind spots.

## Verdicts

| `ship-anything gates` | Meaning | Exit |
|---|---|---|
| DELIVERED | Every gate PASS (N/A allowed with reasons) **and** an independent review is recorded with verdict APPROVED or APPROVED_WITH_FINDINGS | 0 |
| SELF_VERIFIED | Every gate has evidence, but only the implementing agent checked it | 4 |
| BLOCKED | No failures or pending checks; only external blockers remain, each named | 3 |
| NOT DELIVERED | Anything failing or pending | 1 |

## Rules for the orchestrator

1. Don't stop when the interface looks finished, when the code compiles, or when agents report success.
   Continue until the verdict is DELIVERED or BLOCKED by external blockers only.
2. Build vertical slices: each feature goes UI → API → database → tests before the next starts. Isolated
   screens or disconnected code don't count toward G2/G3.
3. Seeded demo data is allowed for demonstrations, but demo-only shortcuts (fake auth, hard-coded data,
   mock integrations) must not be reachable in production paths. Mocks behind tests are fine.
4. Report the verdict and the output of `ship-anything gates` verbatim in the handoff. Never describe a
   NOT DELIVERED product as complete, production-ready or shipped.
5. Deploying still needs user authorization (`authorization.md`). G7 can pass with "not deployed" stated
   honestly; it can't pass with a claimed deployment that wasn't verified.
