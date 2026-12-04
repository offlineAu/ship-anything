---
name: llm-integration
description: >-
  Integrates OpenAI-compatible LLM providers (OpenRouter, NVIDIA's hosted API, self-hosted
  routers) without inventing model IDs or parameters: one adapter with base URL, key and model
  IDs from config, live verification against GET /models with a CI/startup check script,
  capability checks, timeouts, retries, streaming edge cases, usage and cost accounting,
  free-tier and terms limits, and contract tests on recorded responses. Use when adding,
  changing or debugging any code that calls a chat or embedding model API.
license: MIT
metadata:
  category: software-engineering
  version: "0.1.0"
  agents: [ai-engineer, backend-agent, integration-agent]
---

# LLM integration

## Purpose

Every model call goes to a model that exists, with parameters it supports, and fails loudly
otherwise. Agents type model IDs from memory and even provider docs show IDs missing from live
catalogs, so IDs live in config and a live check runs in CI and at startup.

## When to use

- Adding an LLM or embedding call, a new provider, or a new model to an app.
- Changing model IDs, SDK versions, streaming, tool calling or structured-output requests.
- Debugging 404 "model not found", 400 on a parameter, empty answers, truncated streams or
  surprise bills.

Do not use when:
- The work is prompts, RAG, citations, output validation or injection defences: `llm-grounding`.
- Measuring quality (golden sets, metrics, thresholds): `llm-evals`.
- The provider is not an LLM API (payments, email, webhooks). Use `integration-engineering`.
- You only need current SDK docs. Use `library-docs-lookup`, then come back here.

## Inputs

- Task contract: features that call a model, allowed providers, data the model may see, budget.
- Env var **names** for keys and base URLs (`.ship-anything/policies/secrets.md`); never values.
- The project's language, runtime and lockfile (SDK version actually installed).
- Provider facts: `references/openrouter.md`, `references/nvidia.md`, `references/freellmapi.md`
  (verified 2026-12-04; re-verify before relying on a number).

## Procedure

1. **Check terms first.** Confirm the provider may be used for this purpose and data
   (`references/*.md`). NVIDIA's hosted API is trial-only; FreeLLMAPI is a local dev tool.
   If the brief needs production use of either, escalate before writing code.
2. **List live models.** `curl -s {BASE_URL}/models` (public on OpenRouter and NVIDIA). On
   OpenRouter, filter server-side: `?supported_parameters=tools,response_format`. Pick models
   whose *listed* capabilities match the feature. Never copy an ID from docs examples or memory.
3. **Record the choice** in `docs/ai/models.md` (or `decisions.md`): ID, capabilities used,
   context length, price (as listed, with unit), date checked, source URL, fallback order.
4. **Build one adapter module.** Base URL, key and model IDs come from env/config
   (`LLM_BASE_URL`, `OPENROUTER_API_KEY`, `LLM_MODEL_CHAT`, …); no ID literals elsewhere. Add the
   names to `.env.example` with empty values. All calls go through this module, server-side.
5. **Install the model check.** Copy `scripts/check-models.mjs` into the project
   (e.g. `scripts/check-models.mjs`) and wire it into CI and app startup:
   `node scripts/check-models.mjs --base-url "$LLM_BASE_URL" --models "$LLM_MODEL_CHAT,$LLM_MODEL_FAST" --require tools,response_format --key-env OPENROUTER_API_KEY`.
   Exit 1 = unknown ID or missing capability; exit 3 = check could not run (also a failure).
   NVIDIA's public list is incomplete and has no `supported_parameters`; see `references/nvidia.md`.
6. **Gate capabilities.** On OpenRouter, a model's `supported_parameters` is the union over its
   providers: also check `GET /models/{id}/endpoints` and send `provider.require_parameters: true`
   whenever the request uses `tools` or `response_format`. On NVIDIA, send only parameters in the
   model's OpenAPI `*-infer` page.
7. **Make calls robust** (`references/adapter-checklist.md`): explicit timeout; bounded retries
   with backoff and jitter on network errors, 408, 429 and 5xx, honouring `Retry-After`; no blind
   retry of 400/401/402/403. Check 200 bodies for an `error` object, empty content and
   `finish_reason: "length"`.
8. **Stream safely.** Skip SSE comment lines (start with `:`, e.g. OpenRouter keep-alives) before
   `JSON.parse`; stop at `[DONE]`; treat a mid-stream error event or `finish_reason: "error"` as
   a failure; pass an `AbortSignal` and abort the upstream call when the client disconnects.
9. **Account for usage.** Store per request: requested model, answering model/provider, tokens,
   cost, latency, feature, user. OpenRouter returns `usage` (in the final chunk when streaming);
   a listed price of `"-1"` means variable, not negative. Enforce per-user and per-feature budgets.
10. **Supply chain.** Confirm a package exists and is official before installing
    (`npm view <pkg> name version repository`); pin exact versions; commit the lockfile.
11. **Contract tests.** Record one real response per path (chat, stream, tool call, structured
    output, 429/402) with a key; scrub keys and personal data; test the adapter offline against
    the fixtures. Add a live smoke test that runs only when the key env var is set.

## Decision rules

| Situation | Do |
|---|---|
| Model ID not in the live list | Fail the check; choose a listed ID and record it. Never "fix" by guessing a similar name |
| Capability needed but not listed for the model | Pick another model; don't send the parameter and hope |
| OpenRouter request uses `tools` / `response_format` | `provider.require_parameters: true` |
| `models` fallback array includes a `:free` model | Put only free models after it, or accept that paid fallbacks are billed |
| Free tier would be a hard dependency | Don't; free lists and limits change weekly. Configure a paid fallback with user approval |
| NVIDIA hosted for production or personal data | Not allowed by the trial terms. Use OpenRouter/paid provider or a licensed self-hosted NIM |
| FreeLLMAPI or another pooling proxy | Local dev only, one pinned model per test, never with real user data, never exposed or shipped |
| Public `/models` list looks incomplete (NVIDIA) | Run the check authenticated; if IDs are still absent, use a gated one-token smoke call per model |
| No key in the session | Use fixtures; status cannot exceed TESTED; list the keys the user must provide |

## Tools

- `scripts/check-models.mjs`: dependency-free Node ≥ 20 live model and capability check (`--json` for
  CI); live test record in `references/check-models-verification.md`.
- `curl` against `{BASE_URL}/models`; OpenRouter `/models/{id}/endpoints`; provider `llms.txt` docs
  (https://openrouter.ai/docs/llms.txt, https://build.nvidia.com/llms.txt).
- An OpenAI-compatible client with a custom base URL (e.g. `openai` npm, pinned), or `fetch` if
  you own SSE parsing, retries and abort. Check options in the installed SDK's types.
- Related skills: `llm-grounding` (output validation), `llm-evals`, `library-docs-lookup`,
  `integration-engineering`, `security-audit`.
- Attribution: facts from `docs/research/llm-providers-and-hallucination.md` (OpenRouter docs,
  NVIDIA API docs and API Trial Terms of Service, the FreeLLMAPI README, the `openai-node` README,
  and arXiv 2406.10279 on package hallucination), all read 2026-12-04. Written in our own words.

## Quality standards

- Every configured model ID passes `check-models` in CI; startup fails on an unknown ID.
- No model ID, price, limit or context length as a literal outside config or a dated record.
- Every call has a timeout, bounded retries and an abort path; 200-with-error and empty output
  are handled as failures.
- Keys live only in server-side env vars; none in client bundles, logs, fixtures or reports.
- Usage and cost are logged per request with the model that actually answered.

## Common failures

- Model IDs copied from docs examples or memory (several official examples are not in the live
  catalogs), then shipped as a 404.
- Trusting the model-level `supported_parameters` on OpenRouter when some endpoints lack the feature.
- `if (res.ok)` treated as success while the body carries an error or empty content.
- `JSON.parse` on SSE keep-alive comments; a mid-stream error rendered as a short answer.
- SDK default timeout left in place (10 minutes for `openai-node`), so a hung call holds a request.
- A `:free` model with a paid fallback (billed); shipping on NVIDIA trial access or a proxy.
- Installing an invented package name or an unofficial look-alike SDK.

## Outputs

- Adapter module, `.env.example` names, `scripts/check-models.mjs` wired into CI and startup.
- `docs/ai/models.md`: ID, capabilities, context, price, date, source URL, fallback order.
- Contract tests with scrubbed fixtures; a gated live smoke test.
- Agent report listing each call as mocked, fixture-tested or live-verified, with evidence.

## Done when

- `check-models` passes for every configured ID and required capability, and its output is
  attached to the report.
- Adapter tests cover timeout, `Retry-After` retry, 200-with-error, empty content, `length`,
  SSE comments, mid-stream error and abort.
- Usage/cost logging is in place; secrets appear nowhere outside env vars.
- Provider terms are recorded as compatible with the intended use and data.
