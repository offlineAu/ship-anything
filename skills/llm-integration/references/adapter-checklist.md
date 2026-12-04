# LLM adapter checklist

One module owns every model call. Tick each item, or record in the report why it does not apply. Provider
specifics: `openrouter.md`, `nvidia.md`, `freellmapi.md`. Facts dated 2026-12-04.

## Configuration

- [ ] Base URL, API key and every model ID come from env/config (e.g. `LLM_BASE_URL`, `OPENROUTER_API_KEY`,
      `LLM_MODEL_CHAT`, `LLM_MODEL_EMBED`). `grep` finds no model ID literals outside config, fixtures and docs.
- [ ] `.env.example` lists variable names with empty values; real values are only in the secret store.
- [ ] Keys are read server-side only. No key in client bundles, `NEXT_PUBLIC_*`/`VITE_*` vars, logs, error
      messages, fixtures or reports.
- [ ] The adapter refuses to start if the key is missing for a provider it is configured to use.
- [ ] On OpenRouter, the client uses the OpenRouter key, not a fallback to `OPENAI_API_KEY` (rejected key
      error otherwise).

## Live verification

- [ ] `scripts/check-models.mjs` is copied into the project, run in CI and at startup with `--require` set to
      the parameters the code actually sends. Exit 1 or 3 blocks deploy/start.
- [ ] `docs/ai/models.md` records each ID, capabilities used, context length, price (with unit), date and the
      URL it was read from, plus the fallback order.
- [ ] OpenRouter: per-endpoint support confirmed via `/models/{id}/endpoints`; requests with `tools` or
      `response_format` send `provider.require_parameters: true`.
- [ ] NVIDIA: parameters limited to the model's `*-infer.md` schema; incomplete public list handled (authenticated
      check or gated smoke call).

## Requests

- [ ] Explicit timeout on every call (do not keep an SDK default; `openai-node` defaults to 10 minutes and
      retries connection errors, 408, 409, 429 and ≥500 twice by default — set `timeout` and `maxRetries`
      deliberately).
- [ ] Retries: exponential backoff with jitter on network errors, 408, 429 and 5xx; honour `Retry-After`; cap
      attempts and total wall-clock time. No blind retries of 400/401/403; 402 only when `Retry-After` is given.
- [ ] Fallback order is explicit. On OpenRouter, no paid model after a `:free` one unless the bill is accepted.
- [ ] `max_tokens` set per feature; prompt size checked against the model's listed context length at runtime,
      not a hard-coded number.

## Responses

- [ ] A 200 body is checked for an error object (on OpenRouter `response.error ?? choices[0].error`).
- [ ] Empty content is an error, not an empty answer; `finish_reason: "length"` is handled (raise the limit,
      continue, or fail with a clear message).
- [ ] Structured output is always validated locally (see `llm-grounding`), even with `strict: true`.
- [ ] The model that actually answered (`model`, and provider if returned) is logged; it can differ from the
      request when routers or fallbacks are involved.

## Streaming

- [ ] SSE parser skips comment lines starting with `:` (keep-alives) and blank lines; stops at `[DONE]`.
- [ ] A mid-stream error event or `finish_reason: "error"` ends the response as a failure, visible to the UI.
- [ ] An `AbortSignal` is passed to the upstream call and aborted when the client disconnects or the user
      cancels; the server stops reading and releases the connection.
- [ ] Usage from the final chunk is captured.

## Accounting and limits

- [ ] Per request: feature, user/tenant, requested and answering model, input/output tokens, cost, latency,
      outcome. Price `"-1"` (OpenRouter routers) stored as unknown, not as a negative cost.
- [ ] Per-user and per-feature rate and spend limits; a clear "busy"/"limit reached" state.
- [ ] Free-tier use is never a hard dependency (OpenRouter free: 20 req/min and 50 or 1000 req/day, verified
      2026-12-04; NVIDIA trial limits unverified).

## Supply chain

- [ ] Every SDK exists on the registry under the official publisher before install
      (`npm view <pkg> name version repository license`, `pip index versions <pkg>` or the PyPI JSON API).
- [ ] Exact versions pinned; lockfile committed; upgrades are deliberate and re-run the contract tests.

## Tests

- [ ] Recorded real responses (chat, stream, tool call, structured output, 429/402 error) with keys,
      `Authorization` headers and personal data scrubbed; fixtures note the date and model ID.
- [ ] Offline adapter tests: timeout, retry with `Retry-After`, 200-with-error, empty content, `length`,
      SSE comment lines, mid-stream error, abort on disconnect, unknown model at startup.
- [ ] Live smoke test (one short call per configured model) that runs only when the key env var is set and
      reports "skipped" otherwise, never "passed".
- [ ] Report marks each call mocked, fixture-tested or live-verified, with evidence.

## Terms and data

- [ ] Provider terms recorded as compatible with the intended use (NVIDIA hosted trial: no production, no
      personal data, may train on inputs; FreeLLMAPI: local dev only).
- [ ] Personal data minimised; on OpenRouter with user data, `provider.data_collection: "deny"` or
      `provider.zdr: true` considered and recorded.
