---
name: ai-application
description: >-
  Builds a product or feature around LLM or embedding calls: provider terms and live model
  verification first, one adapter, schemas and tools, permission-aware retrieval, an eval set
  written before prompt tuning, grounded features with citations and abstention, injection
  tests, an independent adversarial review and gate G9 filled with evidence. Composes web-app
  for the surrounding product.
level: [L2, L3, L4]
required_agents: [ai-engineer, backend-agent, qa-agent, security-agent]
optional_agents: [design-director, ux-agent, frontend-agent, frontend-qa-reviewer, architecture-agent, database-agent]
required_skills: [llm-integration, llm-grounding, llm-evals]
composes: [web-app, security-remediation, production-release]
---

# AI application

## Purpose

Ship AI features that are measured, grounded and safe to fail: every model ID verified live, every
output the code uses validated, every claim about product data traced to a record, injection tested,
and gate G9 passed with evidence from the real configured models, not from mocks or memory.

## When to use

- Chat/assistant over the product's data, RAG search, summarisation, extraction, classification,
  agents with tools, or any feature where an LLM or embedding model call is on the request path.
- Adding such a feature to an existing app (compose with `improve-existing-project` instead of
  `web-app` for the surrounding work).

Do not use when: the AI is a coding aid only and nothing in the product calls a model; the request is
model training or GPU infrastructure (out of scope unless contracted); a single prompt tweak with an
existing eval suite (L1: ai-engineer runs `llm-evals` directly).

## Inputs

- Product brief with the AI features, who uses them, and acceptance thresholds (quality, latency, cost).
- Providers the user allows, any existing accounts, budget, and whether user data may leave the system.
- Data classification (PII, confidential) and the data the model may see.
- `docs/research/llm-providers-and-hallucination.md` in the SHIP ANYTHING source, or the providers'
  current official docs; model IDs are never taken from memory or doc examples.

## Agents

- `ai-engineer` (required): terms check, model verification, adapter, schemas, tools, retrieval, evals.
- `backend-agent` (required): endpoints, authz on tool execution, rate and cost limits, persistence.
- `qa-agent` (required): runs evals and journeys independently; owns G9 evidence collection.
- `security-agent` (required): injection, exfiltration, data exposure and output-handling review.
- Optional: `architecture-agent` (where model calls live, data flow, ADR), `database-agent` (vector
  storage, indexes, tenant isolation), `design-director` and `ux-agent` (AI states, disclosure,
  correction flows), `frontend-agent` (streaming and disclosure UI), `frontend-qa-reviewer` (G8 for
  the AI UI states).

## Skills and tools

`llm-integration` (providers, adapter, live model and capability checks), `llm-grounding` (owned facts,
RAG, citations, schemas, tools, injection, output handling, UI disclosure), `llm-evals` (golden set,
metrics, thresholds, CI). Optional: `security-audit`, `database-engineering`,
`authentication-and-authorization`, `library-docs-lookup`, `testing-and-qa`.
Tools: curl for live `/models`, the provider SDK or an OpenAI-compatible client pinned exactly, a
schema validator, an eval runner (minimal harness or registry tools promptfoo/DeepEval/Ragas with
telemetry off).

## Task graph

```
id     agent               objective                                       depends_on            wave  owns
AI-01  ai-engineer         provider terms check: production use allowed,   -                     1     docs/ai/providers.md
                           data retention/training, personal data; record
                           in decisions.md (e.g. NVIDIA hosted API trial
                           terms forbid production use)
AI-02  ai-engineer         live model verification: GET /models, capability AI-01               2     docs/ai/models.md, scripts/check-models.*
                           check per model/endpoint, price + date;
                           check:models script for startup and CI
AI-03  architecture-agent  AI data flow + ADR: server-side calls only, what  AI-01                 2     docs/architecture.md (AI section), docs/adr/**
                           data reaches which provider, storage (optional)
AI-04  design-director /   AI UI states: streaming, sources, not found, low  -                     1     DESIGN.md (AI states), docs/ux/ai-states.md
       ux-agent            confidence, error, report/correct (optional)
AI-05  ai-engineer         adapter: one client module, env config, timeouts, AI-02, AI-03          3     src/server/ai/client.*, .env.example (names only)
                           retries/backoff, fallback, usage + cost logging,
                           answering-model logging; fixture tests
AI-06  ai-engineer         output schemas + tool definitions with argument  AI-05                 4     src/server/ai/schemas/**, src/server/ai/tools/**
                           schemas, side-effect class, repair-once logic
AI-07  database-agent      retrieval store: chunks with IDs, embeddings,    AI-03                 3     db/**, src/server/ai/retrieval/**
                           permission-filtered search (optional; else
                           ai-engineer)
AI-08  ai-engineer         eval plan + golden set (typical, edge,           AI-02                 3     docs/ai/eval-plan.md, evals/**
                           unanswerable, adversarial, injection) BEFORE
                           any prompt tuning; baseline run
AI-09  backend-agent       endpoints, server-side authz for tool execution,  AI-05, AI-06          5     src/server/** except ai/
                           confirmation flow for side effects, per-user
                           rate limits and token/cost budgets
AI-10  ai-engineer         features: prompts, retrieval wiring, citation    AI-06, AI-07, AI-08   5     prompts/**, src/server/ai/features/**
                           verification, abstain path, output checks;
                           iterate against evals
AI-11  frontend-agent      AI UI: streaming, AI label, sources, abstain,    AI-04, AI-09          6     src/app/**, src/components/** (AI views)
                           errors, report-wrong-answer, editable drafts
                           (optional when UI exists)
AI-12  security-agent      injection + exfiltration tests (llm-grounding    AI-09, AI-10          6     docs/security/ai-review-<date>.md
                           cases), output handling, data exposure, keys
AI-13  qa-agent            live eval run on real configured models, cost    AI-10, AI-11          7     reports/evals/**, tests/**
                           + latency, regression diff; journeys incl.
                           quota exhausted and provider down
AI-14  owning agents       fix findings with regression tests and new eval  AI-12, AI-13          8     per finding
                           cases
AI-15  independent         separate session / human: fresh clone, real     AI-14                 9     reports/independent-review-<date>.md
       reviewer            models, adversarial prompts, tries to break it
AI-16  qa-agent            fill G9 in acceptance.yaml with command/artifact AI-15                 10    .ship-anything/state/acceptance.yaml (G9)
                           evidence; re-run gates
AI-17  (production-release) when deploy in scope                           AI-16                 11    see production-release
```

The surrounding product (auth, non-AI pages, data model) runs as the composed `web-app` graph; its
WA-01 contract freeze also freezes the AI endpoints' request/response shapes from AI-06.

## Parallel opportunities

- AI-01 ∥ AI-04 (both need only the brief).
- AI-03 ∥ AI-02 after AI-01; AI-07 ∥ AI-05 ∥ AI-08 once their inputs exist.
- AI-09 ∥ AI-10 (disjoint owned dirs: `src/server/ai/` belongs to ai-engineer).
- AI-12 ∥ AI-13 (read-only on app code, disjoint report dirs).
- Ownership globs are examples: map them to the repo's real layout in plan.yaml.

## Sequential requirements

- Terms check (AI-01) before any model is chosen; a provider whose terms forbid production use
  (NVIDIA hosted API trial, self-hosted free-tier pools such as FreeLLMAPI, unofficial web-UI proxies)
  never becomes the production backend.
- **No free, trial or proxy backend in production without the user's consent recorded in
  `.ship-anything/state/decisions.md`**, naming the backend, its terms and the accepted risks; even
  then, unofficial proxies of third-party web UIs are rejected.
- Live model verification (AI-02) before any code names a model ID.
- Golden set committed (AI-08) before prompt tuning in AI-10.
- Security (AI-12) and live evals (AI-13) before the independent review; independent review before G9
  is filled; deploy only via `production-release` with explicit authorization.

## Acceptance criteria

- Every configured model ID passes the live check in CI and at startup; unknown IDs fail fast.
- Owned facts in AI answers equal database values (tested); claims about product data cite sources that
  pass code checks; unanswerable cases abstain at or above the threshold.
- No unvalidated model output is stored or shown as fact; invalid output fails closed after one repair.
- Model-requested actions on another user's resources are denied server-side (tested).
- Eval thresholds met on the real configured models with the answering model logged; results committed.
- UI labels AI content, shows sources, handles not found / error / busy states, and lets users report
  or correct wrong output.

## Quality gates

- Composed `web-app` gates (install, typecheck, lint, unit, build, e2e) exit 0.
- `check:models` (or equivalent) exit 0 against the live endpoint.
- Live eval command exit 0 with `reports/evals/<date>-<feature>.json` committed; no blocking regression
  versus baseline; zero privileged-action or exfiltration failures.
- security-agent: 0 open high/critical findings on injection, data exposure and output handling.
- **G9 AI features** in `.ship-anything/state/acceptance.yaml`: all ten checks (`models-verified-live`,
  `capabilities-checked`, `keys-server-side`, `failure-handling`, `outputs-validated`, `grounding`,
  `injection-defence`, `evals-pass`, `cost-limits`, `ai-disclosure`) PASS with command or artifact
  evidence, or BLOCKED for an external reason (e.g. no production API key supplied).
- Independent review recorded with verdict APPROVED or APPROVED_WITH_FINDINGS.

## Deliverables

Adapter, schemas, tools, retrieval, prompts with version notes, `docs/ai/providers.md`,
`docs/ai/models.md`, `docs/ai/grounding.md`, `docs/ai/eval-plan.md`, `evals/**`, `reports/evals/**`,
`docs/security/ai-review-<date>.md`, `.env.example` with variable names only, independent review report,
G9 section of the acceptance record, plus the composed workflows' deliverables.

## Completion conditions

`ship-anything gates` reports DELIVERED (all gates including G9 PASS or justified N/A, independent
review recorded) or BLOCKED with only external blockers named (typically: production API key or paid
account not supplied, so live evals could not run). Fixture-only or free-backend-only eval runs never
complete the workflow; the handoff states which models were evaluated and which will serve production.

## Failure recovery

| Failure | Recovery |
|---|---|
| Configured model missing from live list | Fail startup/CI; ai-engineer picks a verified replacement, updates models.md, re-runs evals |
| Model/endpoint lacks a needed capability | Choose another verified model or redesign (prompted JSON + local validation); never assume support |
| Provider terms forbid the intended use | Stop; escalate to the user with compliant options (paid provider, self-hosted with entitlement) |
| Eval threshold not met | Iterate prompts/retrieval on the tuning slice; confirm on held-out; lowering a threshold needs a recorded user-visible decision |
| Answering model differs from configured | Pin provider/model, disable silent fallbacks for evals, re-run |
| Injection or exfiltration finding | Compose `security-remediation`; release blocked until fixed and the case is in the eval set |
| Quota/429 during eval runs | Back off, respect cost cap; mark run incomplete rather than reporting partial scores as a pass |
| No API key available | Build with recorded fixtures; mark live checks BLOCKED with reason; never mark G9 PASS |
