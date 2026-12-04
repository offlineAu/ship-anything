# OpenRouter: integration facts

Source: `docs/research/llm-providers-and-hallucination.md` in the SHIP ANYTHING source. All items were
checked on **2026-12-04**. **verified** = read in OpenRouter's docs or observed on a live public endpoint that
day; **unverified** = not confirmed from a primary source. Catalog counts and limits change weekly; re-verify
before relying on them.

## Facts

| Topic | Fact | Status, source |
|---|---|---|
| Base URL | `https://openrouter.ai/api/v1` (OpenAI-compatible). Anthropic Messages clients use `https://openrouter.ai/api` (no `/v1`). Regional bases `https://eu.openrouter.ai`, `https://us.openrouter.ai` exist | verified: https://openrouter.ai/docs/api_reference/overview.md, https://openrouter.ai/docs/api_reference/models.md |
| Endpoints | `POST /chat/completions`, `/responses`, `/completions`, `/messages`; `GET /models`, `/models/{author}/{slug}/endpoints`, `/models/count`, `/key` | verified: API reference pages |
| Auth | `Authorization: Bearer <key>`; keys start `sk-or-v1-`. A non-OpenRouter `sk-` key is rejected ("this is not an OpenRouter API key"), which typically means the SDK picked up `OPENAI_API_KEY` | verified: https://openrouter.ai/docs/api_reference/authentication.md |
| Optional attribution headers | `HTTP-Referer`, `X-OpenRouter-Title` (`X-Title` also accepted) | verified: overview page |
| Model list | `GET /api/v1/models` needs no auth. Per model: `id`, `context_length`, `pricing` (USD **per token**, as strings), `top_provider`, `supported_parameters`, `knowledge_cutoff`, `expiration_date`, and more. 468 models on 2026-12-04 | verified live |
| Count vs list | `/models/count` said 466 while the list had 468. Validate against the list | verified live |
| Server-side filter | `?supported_parameters=response_format,tools` returns only models listing both (354 on 2026-12-04) | verified live + models API page |
| Router pseudo-models | `openrouter/auto`, `openrouter/free` and similar have `pricing.prompt = "-1"` (variable). Never treat `-1` as a price | verified live |
| Capability is a union | A model's `supported_parameters` is the union over its providers. `GET /models/{id}/endpoints` shows per-provider support: for `meta-llama/llama-3.3-70b-instruct`, 3 of 7 endpoints lacked `tools` | verified live |
| `require_parameters` | `provider.require_parameters: true` routes only to providers that support every parameter in the request (default `false`). Other `provider` fields: `order`, `allow_fallbacks`, `data_collection`, `zdr`, `only`, `ignore`, `sort`, `max_price`, … | verified: https://openrouter.ai/docs/guides/routing/provider-selection.md |
| Model fallbacks | `models: [...]` array (OpenAI SDK: via `extra_body`); triggers on downtime, rate limits, moderation refusals. On `/messages`, the field is `fallbacks` | verified: https://openrouter.ai/docs/guides/routing/model-fallbacks.md |
| Structured outputs | `response_format: {type: "json_schema", json_schema: {name, strict: true, schema}}`. Docs say enforcement varies by provider and exact compliance is not guaranteed: validate locally | verified: https://openrouter.ai/docs/guides/features/structured-outputs.md |
| Tool calling | OpenAI `tools` / `tool_choice`; include `tools` on every request of a tool loop | verified: https://openrouter.ai/docs/guides/features/tool-calling.md |
| Streaming | SSE `data:` lines ending with `[DONE]`; comment lines such as `: OPENROUTER PROCESSING` must be skipped; cancel by aborting the reader | verified: https://openrouter.ai/docs/api_reference/streaming.md |
| Errors | Body `{error: {code, message, metadata?}}`. 400, 401, 402 (insufficient credits, can carry `Retry-After`), 403 (guardrail/moderation), 408, 429, 502 (model down / bad response), 503 (no provider meets routing requirements). Errors after generation starts come in a **200** body or as an SSE event with `finish_reason: "error"` | verified: https://openrouter.ai/docs/api_reference/errors-and-debugging.md |
| Empty output | A 200 with empty content can occur (cold start, or reasoning used all of `max_tokens` → `finish_reason: "length"`) | verified: errors page |
| Rate-limit headers | None on success; `X-RateLimit-*` only on OpenRouter-originated 429s; `Retry-After` when a provider gave a hint | verified: https://openrouter.ai/docs/api_reference/limits.md |
| Usage and cost | `usage` is always returned (tokens, `cost`, `cost_details`); when streaming, once in the final chunk. `usage: {include: true}` and `stream_options.include_usage` are deprecated no-ops | verified: https://openrouter.ai/docs/cookbook/administration/usage-accounting.md |
| Free variants | `:free` suffix; a separate catalog entry. 12 `:free` models on 2026-12-04, 4 without `response_format` | verified: https://openrouter.ai/docs/guides/routing/model-variants/free.md + live list |
| Free limits | 20 requests/min; 50 requests/day with < 10 credits ever bought, 1000/day with ≥ 10. Daily counter in `GET /api/v1/key` (`free_model_daily_requests`). Extra keys or accounts do not raise limits | verified: limits page |
| Free → paid fallback | A paid model after a `:free` model in `models` **is billed**. `openrouter/free` falls back only to free models | verified: free variant page, https://openrouter.ai/docs/guides/routing/routers/free-router.md |
| Data retention | OpenRouter does not store prompts/responses unless you opt in; it stores request metadata. Upstream policies vary: enforce with `provider.data_collection: "deny"` or `provider.zdr: true` | verified: https://openrouter.ai/docs/guides/privacy/data-collection.md |
| Data policy of individual free endpoints | Not exposed in the public endpoints JSON | **unverified** |
| Doc examples vs catalog | The `:free` docs page uses `meta-llama/llama-3.2-3b-instruct:free`, which is not in the live list (only the paid variant is) | verified live |

## Re-verify with (no key needed)

```sh
curl -s https://openrouter.ai/api/v1/models | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>console.log(JSON.parse(s).data.length))'
curl -s 'https://openrouter.ai/api/v1/models?supported_parameters=tools,response_format' | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>console.log(JSON.parse(s).data.map(m=>m.id).join("\n")))'
curl -s https://openrouter.ai/api/v1/models/meta-llama/llama-3.3-70b-instruct/endpoints
curl -s https://openrouter.ai/docs/llms.txt
node scripts/check-models.mjs --base-url https://openrouter.ai/api/v1 --models <id> --require tools,response_format
```

With a key (counts free-tier usage): `curl -s -H "Authorization: Bearer $OPENROUTER_API_KEY" https://openrouter.ai/api/v1/key`.
