# NVIDIA hosted API (build.nvidia.com): integration facts

Source: `docs/research/llm-providers-and-hallucination.md` in the SHIP ANYTHING source. Checked on
**2026-12-04**. **verified** = read in NVIDIA's docs/terms or observed on a live public endpoint that day;
**unverified** = secondary source or needs a key to confirm.

## Terms first

The NVIDIA API Trial Terms of Service (PDF created 2025-10-08) — verified:
https://assets.ngc.nvidia.com/products/api-catalog/legal/NVIDIA%20API%20Trial%20Terms%20of%20Service.pdf

- Trial purposes only; **no production use** of the service or the generated content (§1.2, §1.4).
- NVIDIA may use your content and generated content to improve its products, **including AI models**
  (§3.3(iv)); usage is logged and may be shared with third parties for abuse monitoring (§3.3).
- **No confidential or personal data** unless the specific API allows it (§2.6, §4.3).
- Generated content may not be distributed except as §1.2 allows (§4.2).

So: use it to evaluate models. For production, self-host a NIM with an NVIDIA AI Enterprise entitlement, or
call the same open models through OpenRouter or another paid provider.

## Facts

| Topic | Fact | Status, source |
|---|---|---|
| Base URL | `https://integrate.api.nvidia.com/v1` for chat and embeddings. Reranking is on another host: `https://ai.api.nvidia.com/v1/retrieval/nvidia/<model>/reranking` | verified: https://build.nvidia.com/llms.txt, https://docs.api.nvidia.com/nim/reference/nvidia-llama-3_2-nv-rerankqa-1b-v2-infer.md |
| Compatibility | Model endpoints on `integrate.api.nvidia.com/v1` implement the OpenAI Chat Completions API | verified: llms.txt |
| Auth | `Authorization: Bearer $NVIDIA_API_KEY`, key from https://build.nvidia.com/settings | verified: llms.txt, OpenAPI `securitySchemes` |
| Key prefix `nvapi-` | Commonly cited | **unverified** |
| Model list | `GET /v1/models` needs no auth; OpenAI list shape (`id`, `object`, `created`, `owned_by`). 31 models on 2026-12-04. No `supported_parameters`. One entry (`moonshotai/kimi-k3.1-pro`) also carried `context_window`, `supports_tools`, `supports_structured_output`, `supports_thinking`. All `created` values identical (a placeholder) | verified live |
| **List is incomplete** | Documented IDs `meta/llama-3.3-70b-instruct` (API reference) and `nvidia/llama-3.1-70b-instruct` (llms.txt example) are absent from the public list. Whether an authenticated call lists more is **unverified** | absence verified live; cause unverified |
| `/models` ignores a bad key | A request with an invalid Bearer value still returned 200 and the same list, so this endpoint does not prove a key works | verified live 2026-12-04 (see `check-models-verification.md`) |
| Unauthenticated calls | `POST /v1/chat/completions` with `{}` → 400 `model field is required`; with a model → 401 `Unauthorized access`. `HEAD /v1/models` → 405 | verified live |
| Async 202 | OpenAPI documents `202` "Result is pending" with an `NVCF-REQID` header for polling; OpenAI clients don't handle it | verified: https://docs.api.nvidia.com/nim/reference/meta-llama-3_3-70b-instruct-infer.md |
| Per-model parameters | Differ by model. `meta/llama-3.3-70b-instruct` accepts `model, messages, temperature, top_p, tools, frequency_penalty, presence_penalty, max_tokens, stream, stop` (no `tool_choice`, `response_format`, `seed`). `moonshotai/kimi-k3.1-pro` adds `seed, stream_options, reasoning_effort` | verified: the two `*-infer.md` OpenAPI pages |
| Structured output (hosted) | Not in the llama-3.3-70b schema; only one list entry flags it. Check per model | verified for those models; general support **unverified** |
| Structured output (self-hosted NIM) | NIM LLM 1.x used `nvext.guided_json`; NIM 2.x removed `nvext` and the engine (vLLM/SGLang) decides | verified: https://docs.nvidia.com/nim/large-language-models/2.1.7/reference/1.x-migration-guide.md |
| Tool calling (self-hosted NIM 2.x) | Start the server with `--enable-auto-tool-choice --tool-call-parser <parser>` (vLLM) or `--tool-call-parser` (SGLang) | verified: https://docs.nvidia.com/nim/large-language-models/2.1.7/advanced-use-cases/tool-calling-and-mcp.md |
| Embeddings | `POST /v1/embeddings`; retrieval models (e.g. `nvidia/llama-3.2-nv-embedqa-1b-v2`) **require** `input_type: "passage" | "query"` (non-OpenAI); wrong value hurts retrieval accuracy badly. Also `truncate: NONE|START|END`; 512-token input max | verified: https://docs.api.nvidia.com/nim/reference/nvidia-llama-3_2-nv-embedqa-1b-v2-infer.md |
| Rerank | `POST .../reranking` with `model`, `query`, `passages`, `truncate`; not an OpenAI API | verified: rerank page above |
| Free access | "All models offer a free trial tier with no credit card required" | verified: llms.txt |
| Rate limits | ~40 requests/min widely reported; per-model, not published | **unverified** (forum posts, e.g. https://forums.developer.nvidia.com/t/is-nim-free/369368) |

## Checking model IDs on NVIDIA

`check-models.mjs` works against the public list, but (a) documented models may be missing and (b) there are no
`supported_parameters`, so `--require` reports `OK*` / not checkable (use `--strict-capabilities` to fail
instead). With a key, run the check authenticated; if an ID is still absent, verify it with a gated one-token
smoke call. Send only the parameters listed in that model's `*-infer.md` OpenAPI page.

## Re-verify with (no key needed)

```sh
curl -s https://integrate.api.nvidia.com/v1/models | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>console.log(JSON.parse(s).data.map(m=>m.id).join("\n")))'
curl -s https://build.nvidia.com/llms.txt
curl -s https://docs.api.nvidia.com/nim/reference/meta-llama-3_3-70b-instruct-infer.md
curl -s -o /dev/null -w '%{http_code}\n' -X POST https://integrate.api.nvidia.com/v1/chat/completions -H 'Content-Type: application/json' -d '{}'
node scripts/check-models.mjs --base-url https://integrate.api.nvidia.com/v1 --models <id>
```
