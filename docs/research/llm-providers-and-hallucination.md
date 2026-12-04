# LLM providers and hallucination control

Evidence for building apps that call **OpenRouter**, **NVIDIA's hosted API** (build.nvidia.com /
`integrate.api.nvidia.com`) and the service the maintainer called **"freellamaapi"**, and for keeping both the
coding agent and the shipped product from inventing things.

All checks ran on **2026-12-04** from official docs and live, unauthenticated endpoints. No API key was used or
requested and nothing was installed. **verified** means read in a primary source (or observed from a live public
endpoint) on 2026-12-04, with the URL given. **unverified** means a secondary source, a forum post, or something
that needs a key to confirm. Model lists and limits change weekly: re-run the checks in [Method](#method) before
relying on any number here.

## 1. Summary and recommendations

1. **"freellamaapi" is almost certainly FreeLLMAPI** (`tashfeenahmed/freellmapi`, MIT): a *self-hosted* router
   that pools *your own* free-tier keys for many providers behind one OpenAI-compatible endpoint on
   `http://localhost:3001/v1`. It is not a provider, not a reseller, and not a key-sharing service. Its own README
   says "personal experimentation and learning, not production". **Do not ship a product on it.** It is fine as a
   local dev/prototyping tool if you accept each upstream provider's terms. Identification confidence: medium-high
   (no exact-spelling "freellamaapi" project or domain exists; see [section 4](#4-freellamaapi-assessment)).
2. **NVIDIA's hosted API is a trial, not a production backend.** The NVIDIA API Trial Terms of Service restrict it
   to "limited trial purposes only and without use of the API Service or Generated Content in production" (§1.2),
   let NVIDIA use prompts and outputs "to improve NVIDIA products and services, including AI models" (§3.3(iv)),
   and forbid personal data unless an API expressly allows it (§2.6, §4.3). Use it for evaluation. For production,
   self-host a NIM with an NVIDIA AI Enterprise entitlement, or call the same open models through OpenRouter or a
   paid provider.
3. **OpenRouter is the sensible production default of the three**, with two required guards: (a) always send
   `provider.require_parameters: true` when you use `tools` or `response_format`, because a model's
   `supported_parameters` is the *union* over its providers; (b) do not put a paid model after a `:free` model in a
   `models` fallback array unless you accept the bill.
4. **The agent must never type a model ID from memory.** Even the providers' own docs show IDs that are not in
   their live catalogs today (examples in [section 7](#7-risks)). Model IDs live in config, and a startup/CI check
   against the live `/models` endpoint fails fast when one is missing.
5. **The product must validate every model output it acts on**: JSON Schema validation even when `strict: true`
   was sent (OpenRouter says enforcement varies by provider), groundedness checks with citations and an explicit
   "not found" path, and evals in CI with a golden set.

## 2. Per-provider fact tables

### 2.1 OpenRouter

| Fact | Value | Status / source |
|---|---|---|
| Base URL | `https://openrouter.ai/api/v1` (OpenAI-compatible). Anthropic Messages at base `https://openrouter.ai/api` (no `/v1`). Regional bases `https://eu.openrouter.ai`, `https://us.openrouter.ai` | verified: https://openrouter.ai/docs/api_reference/overview.md, https://openrouter.ai/docs/guides/routing/model-fallbacks.md, https://openrouter.ai/docs/api_reference/models.md |
| Endpoints | `POST /chat/completions`, `POST /responses`, `POST /completions`, `POST /messages`, `GET /models`, `GET /models/{author}/{slug}/endpoints`, `GET /models/count`, `GET /key` | verified: api_reference pages above; `endpoints` field of the live model list |
| Auth | `Authorization: Bearer <key>`; key format `sk-or-v1-` + 64 lowercase hex (73 chars). `x-api-key` also accepted for Anthropic-SDK clients. A non-OpenRouter `sk-` key is rejected with "this is not an OpenRouter API key" (common when an SDK falls back to `OPENAI_API_KEY`) | verified: https://openrouter.ai/docs/api_reference/authentication.md |
| Attribution headers (optional) | `HTTP-Referer` (site URL) and `X-OpenRouter-Title` (`X-Title` also accepted) | verified: https://openrouter.ai/docs/api_reference/overview.md |
| Models list | `GET /api/v1/models` is **public, no auth**. Live: **HTTP 200, 468 models**. Fields: `id`, `canonical_slug`, `hugging_face_id`, `is_open_weight`, `name`, `created`, `description`, `context_length`, `architecture`, `pricing` (strings, USD per token; `prompt`, `completion`, optional `input_cache_read`…), `top_provider` (`context_length`, `max_completion_tokens`, `is_moderated`), `per_request_limits`, `supported_parameters`, `default_parameters`, `knowledge_cutoff`, `expiration_date`, `links`, `endpoints`, `reasoning` | verified live: `curl https://openrouter.ai/api/v1/models` |
| Count endpoint disagrees | `GET /api/v1/models/count` returned `466` at the same time the list returned 468 | verified live |
| Server-side filtering | `GET /api/v1/models?supported_parameters=response_format,tools` → 354 models (live). Docs also list `endpoints`, `zdr`, `region` query params; `zdr`/`region` filter the catalog only, not routing | verified live + https://openrouter.ai/docs/api_reference/models.md |
| Capability counts (live list) | `response_format` 418, `structured_outputs` 405, `tools` 410 of 468 | verified live |
| Router pseudo-models | `openrouter/auto`, `openrouter/auto-code`, `openrouter/fusion`, `openrouter/pareto-code`, `openrouter/free`, … have `pricing.prompt = "-1"` (variable). Cost code must not treat `-1` as a price | verified live |
| Per-provider capability | `GET /api/v1/models/{id}/endpoints` (public). For `meta-llama/llama-3.3-70b-instruct` the model lists `tools`, but **3 of 7 endpoints do not support `tools`** (Parasail, Cloudflare, Amazon Bedrock) and Bedrock lacks `response_format` | verified live: `curl https://openrouter.ai/api/v1/models/meta-llama/llama-3.3-70b-instruct/endpoints` |
| Free variants | `:free` suffix on models that list one; free entry is its own catalog entry. Live: **12 `:free` models** (+ `openrouter/free` router and 2 zero-priced Lyria previews). Of the 12, 4 do not list `response_format` (e.g. `nvidia/nemotron-3.5-lightning:free` lists `tools` but not `response_format`) | verified: https://openrouter.ai/docs/guides/routing/model-variants/free.md + live list |
| Free limits | 20 requests/min; 50 requests/day if < 10 credits ever purchased, 1000/day if ≥ 10. Daily counter in `GET /api/v1/key` → `free_model_daily_requests`. Making more keys/accounts does not raise limits | verified: https://openrouter.ai/docs/api_reference/limits.md |
| Free → paid fallback | A paid model after a `:free` one in `models` **is billed**. `openrouter/free` falls back only to free models | verified: free variant page + https://openrouter.ai/docs/guides/routing/routers/free-router.md |
| Provider routing (`provider` object) | `order`, `allow_fallbacks` (default true), `require_parameters` (default false), `data_collection` (`allow`/`deny`), `zdr`, `enforce_distillable_text`, `only`, `ignore`, `quantizations`, `sort`, `preferred_min_throughput`, `preferred_max_latency`, `max_price` | verified: https://openrouter.ai/docs/guides/routing/provider-selection.md |
| Model fallbacks | `models: [...]` array (with the OpenAI SDK, via `extra_body`); triggers on downtime, rate limits, moderation refusals. On `/messages`, `fallbacks` instead (both → 400) | verified: https://openrouter.ai/docs/guides/routing/model-fallbacks.md |
| Structured outputs | Chat: `response_format: {type:"json_schema", json_schema:{name, strict:true, schema}}`. Responses: `text.format`. "Enforcement varies by provider … exact compliance is not guaranteed on every endpoint." Recommended: check `supported_parameters` + `require_parameters: true` | verified: https://openrouter.ai/docs/guides/features/structured-outputs.md |
| Tools | OpenAI `tools`/`tool_choice`; `tools` must be included on every request of the loop | verified: https://openrouter.ai/docs/guides/features/tool-calling.md |
| Streaming | SSE `data:` lines, `[DONE]` sentinel; keep-alive comments `: OPENROUTER PROCESSING` must be skipped before `JSON.parse`; cancel by aborting the reader | verified: https://openrouter.ai/docs/api_reference/streaming.md |
| Errors | Body `{error:{code,message,metadata?}}`. 400 bad request, 401 bad credentials, 402 insufficient credits (incl. in-flight budget, `Retry-After`), 403 guardrail/moderation/budget, 408 timeout, 429 rate limit, 502 model down/invalid response, 503 no provider meets routing requirements. **Errors after generation starts arrive in a 200 body or as an SSE event with `finish_reason:"error"`** | verified: https://openrouter.ai/docs/api_reference/errors-and-debugging.md, limits page |
| Empty output | 200 with empty content can happen (cold start, or reasoning used the whole `max_tokens` → `finish_reason:"length"`) | verified: errors page |
| Rate-limit headers | Not on successful responses; `X-RateLimit-*` only on OpenRouter-originated 429s; `Retry-After` when providers gave a hint | verified: limits page |
| Usage / cost | `usage` always returned (tokens, `cost` in credits, `cost_details`); in streams, once in the final chunk. `usage:{include:true}` and `stream_options.include_usage` are deprecated no-ops | verified: https://openrouter.ai/docs/cookbook/administration/usage-accounting.md |
| Data retention | OpenRouter does not store prompts/responses unless you opt in (or CSAM screening flags them); stores request metadata. Upstream provider policies vary; enforce with `provider.data_collection:"deny"` or `provider.zdr:true` | verified: https://openrouter.ai/docs/guides/privacy/data-collection.md, provider-selection page |
| Data policy of specific free endpoints | Not exposed in the public endpoints JSON I fetched | unverified |

### 2.2 NVIDIA hosted API (build.nvidia.com)

| Fact | Value | Status / source |
|---|---|---|
| Base URL | `https://integrate.api.nvidia.com/v1` for chat and embeddings. **Reranking is on a different host**: `https://ai.api.nvidia.com/v1/retrieval/nvidia/<model>/reranking` | verified: https://build.nvidia.com/llms.txt, https://docs.api.nvidia.com/nim/reference/nvidia-llama-3_2-nv-rerankqa-1b-v2-infer.md |
| OpenAI compatibility | "All NIM model endpoints at `integrate.api.nvidia.com/v1` implement the OpenAI Chat Completions API" | verified: https://build.nvidia.com/llms.txt |
| Auth | `Authorization: Bearer $NVIDIA_API_KEY`; key from https://build.nvidia.com/settings. Key prefix `nvapi-` | header verified (llms.txt, OpenAPI `securitySchemes: bearer`); `nvapi-` prefix **unverified** (not stated in the pages fetched) |
| Models endpoint | `GET /v1/models` is **public, no auth**. Live: HTTP 200, **31 models**, OpenAI list shape (`id`, `object`, `created`, `owned_by`); one entry (`moonshotai/kimi-k3.1-pro`) also had `context_window`, `supports_tools`, `supports_structured_output`, `supports_thinking`. All `created` = 735790403 (a placeholder) | verified live: `curl https://integrate.api.nvidia.com/v1/models` |
| **Models list ≠ docs catalog** | Documented IDs such as `meta/llama-3.3-70b-instruct` (API reference) and `nvidia/llama-3.1-70b-instruct` (the example in build.nvidia.com/llms.txt) are **not** in the unauthenticated list. Whether an authenticated call returns more is unverified | verified absence; cause unverified |
| Unauthenticated behaviour | `POST /v1/chat/completions` with `{}` → 400 `model field is required` (validation before auth); with a model → 401 `Unauthorized access`. `HEAD /v1/models` → 405 | verified live |
| Async responses | OpenAPI documents `202` "Result is pending" with `NVCF-REQID` header for polling, which OpenAI clients don't handle | verified: https://docs.api.nvidia.com/nim/reference/meta-llama-3_3-70b-instruct-infer.md |
| Per-model request schema | Parameters differ per model. `meta/llama-3.3-70b-instruct`: `model, messages, temperature, top_p, tools, frequency_penalty, presence_penalty, max_tokens, stream, stop` (no `tool_choice`, `response_format`, `seed`; yet its own example sends `seed`). `moonshotai/kimi-k3.1-pro`: adds `seed, stream_options, reasoning_effort` | verified: the two `*-infer.md` OpenAPI pages |
| Structured output (hosted) | Not in the llama-3.3-70b hosted schema; the live list flags `supports_structured_output` for one model only. Check per model before use | verified for those two models; general hosted support **unverified** |
| Structured output (self-hosted NIM) | NIM LLM 1.x: `nvext.guided_json` etc. NIM LLM 2.x: "the `nvext` extension object … is removed"; the vLLM/SGLang engine decides features | verified: https://docs.nvidia.com/nim/large-language-models/2.1.7/reference/1.x-migration-guide.md; 1.x per search results of https://docs.nvidia.com/nim/large-language-models/latest/structured-generation.html (not opened) |
| Tool calling (self-hosted NIM 2.x) | OpenAI-compatible; must start the server with `--enable-auto-tool-choice --tool-call-parser <parser>` (vLLM) or `--tool-call-parser` (SGLang) | verified: https://docs.nvidia.com/nim/large-language-models/2.1.7/advanced-use-cases/tool-calling-and-mcp.md |
| Embeddings | `POST /v1/embeddings`; retrieval models (e.g. `nvidia/llama-3.2-nv-embedqa-1b-v2`) **require `input_type: "passage"|"query"`** (non-OpenAI param) — wrong value causes "large drops in retrieval accuracy"; also `truncate: NONE|START|END`; input max 512 tokens | verified: https://docs.api.nvidia.com/nim/reference/nvidia-llama-3_2-nv-embedqa-1b-v2-infer.md |
| Rerank | `POST .../reranking` with `model`, `query`, `passages`, `truncate` (not an OpenAI API) | verified: rerank infer page above |
| Free access | "All models offer a free trial tier with no credit card required" | verified: https://build.nvidia.com/llms.txt |
| Rate limits | 40 RPM widely reported; credits system reportedly replaced by rate limits; limits per model, not published | **unverified** (user forum posts, e.g. https://forums.developer.nvidia.com/t/is-nim-free/369368; FreeLLMAPI's ToS table) |
| Terms | Trial only, no production use of the service or Generated Content (§1.2, §1.4); NVIDIA may use User/Generated Content to improve products incl. models (§3.3(iv)); usage logged and shared with third parties for abuse monitoring (§3.3); no confidential/personal data unless permitted (§2.6, §4.3); Generated Content may not be distributed except as §1.2 allows (§4.2). PDF created 2025-10-08 | verified: https://assets.ngc.nvidia.com/products/api-catalog/legal/NVIDIA%20API%20Trial%20Terms%20of%20Service.pdf |
| Self-hosted NIM API | `/v1/chat/completions`, `/v1/completions`, `/v1/responses`, `/v1/messages`, `/v1/models` (models *loaded* in the container), `/v1/health/ready`, `/v1/health/live`, `/v1/metadata`; downloadable NIMs need an NVIDIA AI Enterprise entitlement | verified: https://docs.nvidia.com/nim/large-language-models/2.1.7/reference/api-reference.md, https://docs.api.nvidia.com/nim/reference/llm-apis |

### 2.3 FreeLLMAPI (the likely "freellamaapi")

| Fact | Value | Status / source |
|---|---|---|
| What | Self-hosted Express router + dashboard; pools your own provider keys; failover on 429/5xx | verified: https://github.com/tashfeenahmed/freellmapi (README, `docs/en/architecture/00-high-level-index.md`) |
| Repo | `tashfeenahmed/freellmapi`, MIT, created 2026-04-21, last push 2026-12-03, ~62k stars (GitHub API; stars are not a quality signal) | verified: https://api.github.com/repos/tashfeenahmed/freellmapi |
| Base URL | `http://localhost:3001/v1`; unified bearer token `freellmapi-…` | verified: README |
| Surfaces | `/v1/chat/completions`, `/v1/responses`, `/v1/completions`, `/v1/embeddings`, `/v1/models`, images/video/audio, Anthropic `/v1/messages`, Gemini `/v1beta`, MCP `/mcp` | verified: README |
| Model substitution | "Claude model names are labels here: a free model from your pool writes the answer"; `auto:<profile>` chains; failover to another model on 429 | verified: README |
| Tool-call "rescue" | Plain-text tool calls from weak models are rewritten into `tool_calls` | verified: architecture doc |
| Catalog feed | Pulls a signed catalog from freellmapi.co twice a day (Ed25519); free installs get a 30-day-delayed snapshot; paid "Premium" $19/yr or $49 lifetime for the live feed. States the catalog server never sees prompts or keys | verified: README (claim about prompts not independently verified) |
| Intended use | "personal experimentation and learning, not production … swap in a paid API before you ship"; upstream ToS still apply | verified: README Disclaimer |
| Rate limits / retention | Those of each upstream provider; FreeLLMAPI stores keys AES-256-GCM in local SQLite; logs locally | verified (README); upstream terms per provider |
| `freellama` (PyPI) | Different project: Python client for "free Llama-3.3-70B access via public proxies", no key, "communicating directly with public LLM web interfaces" | verified: https://pypi.org/pypi/freellama/json (v1.0.1, MIT, github.com/IMApurbo/freellama) |
| `freellamaapi.{com,org,net,xyz}` | No HTTPS response / no DNS answer | verified live (curl, dig) |

## 3. Provider comparison

| | OpenRouter | NVIDIA hosted (trial) | FreeLLMAPI (self-hosted) |
|---|---|---|---|
| Role | Aggregator/router with its own billing and ToS | First-party model catalog, trial terms | Your own local proxy over your free-tier keys |
| Base URL | `https://openrouter.ai/api/v1` | `https://integrate.api.nvidia.com/v1` (+ `ai.api.nvidia.com` for rerank) | `http://localhost:3001/v1` |
| `/models` public | Yes, rich metadata (pricing, context, `supported_parameters`, per-endpoint detail) | Yes, minimal (id/owned_by); incomplete vs docs | Yes (local); reflects your pool |
| Capability discovery | `supported_parameters` (model union) + `/endpoints` (per provider) | Per-model OpenAPI page; rare flags in list | Router-side; tool requests routed only to tool-capable models |
| Structured output | `response_format` json_schema where supported; strictness varies | Per model; not on llama-3.3-70b hosted schema | Passed through per provider |
| Production use | Allowed (paid); free variants rate-limited | **Not allowed** under trial ToS | **Not intended** (README) |
| Prompt data | Not stored unless opted in; upstream varies, enforce `data_collection`/`zdr` | May be used to improve NVIDIA models | Goes to whichever upstream served it |
| Determinism of "which model answered" | `model`/`provider` in response; fallbacks can change it | Fixed per call | Can silently differ from the name requested |

## 4. freellamaapi assessment

**Identification.** No project, package or domain spelled exactly "freellamaapi" was found (web searches for
"freellamaapi", "free llama api", "FreeLLamaAPI", "free-llm-api"; the four obvious domains do not resolve).
Search engines map the query to **FreeLLMAPI** (`tashfeenahmed/freellmapi`). A second candidate is the
**`freellama`** PyPI package, which scrapes public web chat interfaces. Both are described above. If the
maintainer meant a hosted website with that name, it could not be found and must be treated as unknown.

**Classification.**
- FreeLLMAPI: **self-hosted proxy/router** over keys you obtain yourself. Not an official provider, not a
  reseller, not a key-sharing service.
- `freellama`: **unofficial proxy of third-party web UIs** with no key — effectively using someone else's
  service without an agreement.

**Risks.**
- *ToS*: FreeLLMAPI's own review (May 2026, third-party opinion, unverified) flags Cohere as forbidden for personal
  use, Google Gemini and Z.ai as caution, and NVIDIA as evaluation-only. NVIDIA's trial ToS confirms the last point
  (verified). Free tiers forbid resale; exposing the proxy to other users of your app is a likely violation.
- *Correctness*: silent model substitution and failover mean the model named in your request may not be the model
  that answered; tool-call "rescue" rewrites model output. This defeats evals and capability checks unless you
  pin a single provider/model and log the actual responder.
- *Data*: prompts go to whichever free upstream is available, including ones whose free tier trains on inputs
  (NVIDIA trial §3.3 verified; others unverified).
- *Supply chain*: `curl | bash` installer, auto-updating catalog feed, unsigned Windows binaries outside the Store
  (all stated in the README). Fast-growing star count; maintainership not audited.
- *`freellama`*: unknown upstreams that can log everything; no contract; breaks without notice. **Reject.**

**Recommendation.** Do **not** use either in the product. FreeLLMAPI is acceptable only as an opt-in local dev
tool, with one model pinned per test, never with real user data, and never exposed beyond localhost. For the
product, call OpenRouter directly (paid, with `data_collection: "deny"` or `zdr: true` if user data is involved)
and keep NVIDIA to evaluation unless an NVIDIA AI Enterprise subscription or a self-hosted NIM is in place.

## 5. Techniques

### 5.1 Provider-agnostic integration practice

- **One adapter, OpenAI SDK with a custom `baseURL`** (`openai` npm, Apache-2.0, 7.69.0 on 2026-12-04). It already
  retries connection errors, 408, 409, 429 and ≥500 twice by default and times out after **10 minutes** by
  default — set `timeout` explicitly (e.g. 30–60 s non-streaming) and decide `maxRetries` yourself
  (verified: https://github.com/openai/openai-node README). Plain `fetch` is fine for a few calls, but then you
  own SSE parsing (skip `:` comment lines), retries and abort.
- **Vercel AI SDK**: `@ai-sdk/openai-compatible` (`createOpenAICompatible({ baseURL, name, apiKey })`, Apache-2.0,
  3.0.99) with `ai` 7.1.0; OpenRouter also publishes `@openrouter/ai-sdk-provider` (3.1.0) and `@openrouter/sdk`
  (1.5.175). Versions verified on registry.npmjs.org 2026-12-04; pin exact versions.
- **Retries**: exponential backoff with jitter on 429/5xx/408, honour `Retry-After`; never retry 400/401/402/403
  blindly (402 in-flight-budget on OpenRouter is the exception, with `Retry-After`). Cap total attempts and
  wall-clock time.
- **Streaming**: pass an `AbortSignal`, abort on client disconnect, and handle mid-stream errors
  (`finish_reason:"error"` on OpenRouter) as failures, not truncated successes.
- **Accounting**: read `usage` from every response (final chunk when streaming); store `model`, `provider`,
  tokens and `cost` per request; budget per user/feature; treat price `"-1"` as unknown.
- **Check the 200 body for errors** (`response.error ?? choices[0].error` on OpenRouter) and for empty content /
  `finish_reason:"length"`.

### 5.2 Level (a): stop the coding agent hallucinating integrations

1. **Live catalog check.** Model IDs come from config/env, never inline literals. A `check:models` script (CI and
   app startup) fetches `GET {baseURL}/models` and fails if a configured ID is missing. Both OpenRouter and NVIDIA
   expose this endpoint without auth (verified); for NVIDIA, the public list is incomplete, so with a key run the
   check authenticated, or fall back to a one-token smoke call per model in a gated job.
2. **Capability check before use.** For OpenRouter, require the needed entries in `supported_parameters` *and* in
   the chosen endpoints (`/models/{id}/endpoints`), then send `provider.require_parameters: true`. For NVIDIA, read
   the model's OpenAPI `*-infer.md` page and only send listed parameters.
3. **Read the source of truth, then cite it.** Agents fetch the provider's `llms.txt`/`.md` docs pages
   (https://openrouter.ai/docs/llms.txt, https://build.nvidia.com/llms.txt) and the installed SDK's type
   definitions (`node_modules/openai/resources/...d.ts`) before writing a call, and record the URL in the PR.
   Doc examples are illustrations, not IDs to copy (two official examples reference models not in the live
   catalogs).
4. **Pin SDK versions** and lockfiles; upgrade deliberately. Verify any new package exists on the registry before
   installing — LLMs invent package names ("package hallucination": *We Have a Package for You!*, arXiv
   https://arxiv.org/abs/2406.10279, verified title).
5. **Contract tests against recorded real responses.** Record one real response per endpoint/feature (chat,
   stream, tool call, structured output, error 429/402) with a key in a gated job, scrub secrets, commit the
   fixtures, and run parser/adapter tests against them offline. Re-record on SDK or model change.
6. **Typed boundaries.** Validate request and response shapes with a schema library at the adapter (e.g. Zod,
   Ajv), so an invented field fails a test instead of silently returning `undefined`.
7. **No unverifiable claims in code or docs**: no hard-coded limits, prices or context lengths — read them from
   `/models` at runtime or mark them as config with a source comment and date.

### 5.3 Level (b): grounded, validated, tested AI features

- **Grounding / RAG with citations and abstention.** Answer only from retrieved passages; require a citation
  (passage ID or quote) per claim; give the model an explicit "not found in the sources" path and prefer
  abstaining to guessing. Anthropic's guidance: allow "I don't know", extract direct quotes first, verify each
  claim against a quote and retract unsupported ones, restrict to provided documents (verified:
  https://platform.claude.com/docs/en/test-and-evaluate/strengthen-guardrails/reduce-hallucinations). Check
  citations programmatically: the cited ID must exist and the quote must appear in the passage.
- **Structured outputs + validation + repair.** Use `response_format` json_schema where the endpoint supports it
  (https://developers.openai.com/api/docs/guides/structured-outputs, OpenRouter page above), but **always**
  validate locally; on failure, one repair retry with the validator error, then fail closed.
- **Constrain with tools and the database.** Facts the app owns (prices, stock, account data) come from tool calls
  or DB lookups, never from model text; the model selects and phrases, code computes. Use low temperature for
  extraction/classification; it reduces variance, not falsehoods.
- **Verification pass.** For high-stakes outputs, a second pass (code first, model second) checks claims against
  sources; disagreements go to abstention or human review.
- **UI disclosure.** Label AI-generated content, show sources, show uncertainty/abstention states, give users a
  way to report wrong answers (feeds the golden set).
- **Prompt-injection defences** (OWASP GenAI *Top 10 for LLM Applications 2026*, listed on
  https://genai.owasp.org/top-10-for-llm-applications-2026/ — verified item names: LLM01 Prompt Injection, LLM02
  Sensitive Information Disclosure, LLM03 Excessive Agency, LLM04 Supply Chain, LLM05 Data and Model Poisoning,
  LLM06 Unbounded Consumption, LLM07 Misinformation, LLM08 Hidden Context Exposure, LLM09 Vector and Embedding
  Weaknesses, LLM10 Improper Output Handling; release date not shown on the page — secondary sources say
  2026-08-04, unverified; the 2025 list is still published at https://genai.owasp.org/llm-top-10/). Treat
  retrieved and user content as data, never instructions; delimit it; least-privilege tools with allow-lists and
  human approval for side effects; never pass model output to `eval`, SQL, shell or HTML without escaping
  (LLM10); keep secrets out of prompts (LLM08); budget tokens and rate-limit per user (LLM06).
- **Evals.** A versioned golden set (real, anonymised questions with expected answers or required facts and
  sources), including "should abstain" cases and adversarial/injection cases. Deterministic checks first (schema
  valid, citation exists, required facts present, forbidden content absent), then model-graded groundedness /
  faithfulness. **LLM-as-judge caveats**: position, verbosity and self-enhancement biases (*Judging LLM-as-a-Judge
  with MT-Bench and Chatbot Arena*, https://arxiv.org/abs/2306.05685, verified title); calibrate the judge
  against human labels, use a different model family than the one judged, randomise order, and pin the judge
  model. Run the suite in CI on prompt, model or retrieval changes with thresholds and a regression diff against
  the last baseline; record the exact model ID that answered.

## 6. Eval tool table

All verified on 2026-12-04 from GitHub API, npm/PyPI and the project READMEs/docs. "Runs without paid service"
means the evaluation itself runs locally; model-graded metrics still call an LLM you configure.

| Tool | License | Latest | Runs without a paid service | Notes | Recommendation |
|---|---|---|---|---|---|
| promptfoo (`promptfoo/promptfoo`) | MIT | npm 0.127.0 | Yes ("LLM evals run 100% locally") | "Promptfoo is now part of OpenAI … remains open source and MIT licensed". Telemetry on by default; `PROMPTFOO_DISABLE_TELEMETRY=1`. YAML test suites, assertions, red-teaming, CI | **OPTIONAL** (registry entry added) — best fit for a Node/TS repo |
| DeepEval (`confident-ai/deepeval`) | Apache-2.0 | PyPI 4.3.7 | Yes; Confident AI cloud is optional (`deepeval login`) | Pytest-style; faithfulness, hallucination, answer relevancy, G-Eval. PostHog telemetry by default; `DEEPEVAL_TELEMETRY_OPT_OUT` | **OPTIONAL** (registry entry added) |
| Ragas (`vibrantlabsai/ragas`, moved from `explodinggradients/ragas`) | Apache-2.0 | PyPI 0.4.4 | Yes | RAG metrics (faithfulness, context precision/recall). Usage analytics on by default; `RAGAS_DO_NOT_TRACK=true` | **OPTIONAL** (registry entry added) — RAG-heavy features only |
| OpenAI Evals (`openai/evals`) | MIT (code; bundled datasets carry their own licenses) | no PyPI release under `openai-evals` | Needs an OpenAI API key per README; last push 2026-04-14; README points to the hosted Evals dashboard | **REFERENCE** only, no entry |
| Inspect (`UKGovernmentBEIS/inspect_ai`) | MIT | PyPI 0.3.294 | Yes | Mentioned for completeness; not evaluated in depth | not added |

## 7. Risks

- **Docs examples cite models not in live catalogs.** OpenRouter's `:free` page uses
  `meta-llama/llama-3.2-3b-instruct:free` (not in the live list; only the paid variant exists). NVIDIA's
  build.nvidia.com/llms.txt example uses `nvidia/llama-3.1-70b-instruct` and its API reference documents
  `meta/llama-3.3-70b-instruct`; neither is in the public `/v1/models` response. An agent copying examples will
  ship a 404.
- **Model-level capability ≠ endpoint capability** (OpenRouter union; 3/7 llama-3.3-70b endpoints lack tools).
- **Strict structured output is not universally enforced** (OpenRouter docs). Validate locally.
- **Errors inside 200 responses** (OpenRouter mid-stream, empty content). Naive `res.ok` checks pass bad data.
- **Silent billing on fallback** from `:free` to paid models.
- **NVIDIA trial terms**: production use prohibited, inputs may train models, no personal data.
- **NVIDIA parameter drift**: per-model schemas differ; NIM 2.x removed `nvext`; `input_type` is mandatory for
  retrieval embeddings; `202` async responses.
- **Proxies that change the model** (FreeLLMAPI failover/labels, `openrouter/auto` and friends): evals become
  meaningless unless the answering model is pinned and logged.
- **Free-tier availability** changes weekly (12 `:free` models today on OpenRouter); never make a free model a
  hard dependency.
- **Count endpoints and lists disagree** (OpenRouter 466 vs 468). Trust the list you validate against.
- **Eval tool telemetry** is on by default for promptfoo, DeepEval and Ragas; turn it off in CI for private data.

## 8. Method

- Live, unauthenticated requests (2026-12-04, from macOS with `curl`):
  `GET https://openrouter.ai/api/v1/models` (200, 468 models, 919 KB),
  `GET https://openrouter.ai/api/v1/models?supported_parameters=response_format,tools` (354),
  `GET https://openrouter.ai/api/v1/models/count` (466),
  `GET https://openrouter.ai/api/v1/models/{id}/endpoints` for `meta-llama/llama-3.3-70b-instruct` and
  `nvidia/nemotron-3.5-lightning:free`,
  `POST https://openrouter.ai/api/v1/chat/completions` without auth (401 "No cookie auth credentials found"),
  `GET https://integrate.api.nvidia.com/v1/models` (200, 31 models), `POST` chat/embeddings/rerank without auth
  (400/401 as listed).
- Selecting a model programmatically (OpenRouter):
  ```js
  const { data } = await (await fetch('https://openrouter.ai/api/v1/models?supported_parameters=response_format,tools')).json();
  const ok = data.filter(m => ['response_format','tools'].every(p => m.supported_parameters?.includes(p)));
  // then, for the chosen id, confirm per-provider support and send provider.require_parameters: true
  const ep = (await (await fetch(`https://openrouter.ai/api/v1/models/${id}/endpoints`)).json()).data.endpoints
    .filter(e => ['response_format','tools'].every(p => e.supported_parameters.includes(p)));
  ```
- Docs read as Markdown via `llms.txt` indexes: https://openrouter.ai/docs/llms.txt,
  https://build.nvidia.com/llms.txt, https://docs.nvidia.com/nim/large-language-models/latest/llms.txt, and the
  per-model `*-infer.md` OpenAPI pages on docs.api.nvidia.com.
- NVIDIA API Trial ToS PDF downloaded and read with `pdftotext`.
- FreeLLMAPI README and architecture doc fetched raw from GitHub; repo metadata from the GitHub API; `freellama`
  from the PyPI JSON API; domain probes with `curl`/`dig`.
- Package versions/licenses from registry.npmjs.org and pypi.org JSON APIs; repo licenses from the GitHub API.
- OWASP lists from genai.owasp.org (WebFetch). arXiv titles from arxiv.org abstract pages.
- Not done: any authenticated call, any install, any benchmark. Forum posts were used only for items marked
  unverified.
