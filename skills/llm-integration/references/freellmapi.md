# FreeLLMAPI and other pooling proxies

Source: `docs/research/llm-providers-and-hallucination.md` in the SHIP ANYTHING source. Checked on
**2026-12-04**. **verified** = read in the project's README/docs or a primary registry that day; **unverified**
= secondary source or a claim not independently checked.

"freellamaapi" (as sometimes requested) most likely means **FreeLLMAPI**. No project, package or domain with
that exact spelling was found (identification confidence: medium-high).

## What it is

A **self-hosted** router: you run it, give it your own free-tier keys for many providers, and it exposes one
OpenAI-compatible endpoint. It is not a provider, not a reseller and not a key-sharing service.

| Topic | Fact | Status, source |
|---|---|---|
| Repo | `tashfeenahmed/freellmapi`, MIT; created 2026-04-21; last push 2026-12-03 | verified: https://api.github.com/repos/tashfeenahmed/freellmapi |
| Base URL | `http://localhost:3001/v1`; one bearer token `freellmapi-…` for the router | verified: https://github.com/tashfeenahmed/freellmapi (README) |
| Surfaces | `/v1/chat/completions`, `/v1/responses`, `/v1/completions`, `/v1/embeddings`, `/v1/models`, Anthropic `/v1/messages`, Gemini `/v1beta`, MCP `/mcp`, media endpoints | verified: README |
| Model substitution | Requested model names can be labels: a free model from your pool writes the answer; `auto:<profile>` chains; failover to another model on 429/5xx | verified: README, `docs/en/architecture/00-high-level-index.md` |
| Tool-call "rescue" | Plain-text tool calls from weak models are rewritten into `tool_calls` | verified: architecture doc |
| Catalog feed | Pulls a signed catalog from freellmapi.co twice a day; free installs get a 30-day-delayed snapshot; paid live feed | verified: README |
| "Catalog server never sees prompts or keys" | Stated by the project | **unverified** (not independently checked) |
| Intended use | README: personal experimentation and learning, not production; swap in a paid API before you ship. Upstream terms still apply | verified: README disclaimer |
| Data | Prompts go to whichever upstream answers; some free tiers may train on inputs (NVIDIA trial: verified, §3.3; others unverified) | mixed, as marked |
| Supply chain | `curl | bash` installer, auto-updating catalog, unsigned Windows binaries outside the Store (all per README) | verified: README |
| Third-party ToS review in the project (Cohere forbidden for personal use, Gemini/Z.ai caution) | Opinion, May 2026 | **unverified** |

`freellama` on PyPI is a different project: a Python client for free Llama access via public web-chat proxies,
no key. Using someone else's web UI without an agreement. **Reject.** (verified: https://pypi.org/pypi/freellama/json)

## Rules for agents

- **Never in production or with real user data.** Never expose the proxy beyond localhost; serving other users
  through pooled free-tier keys likely breaks the upstream terms.
- Acceptable only as an opt-in local dev/prototyping endpoint, configured through the same adapter env vars
  (`LLM_BASE_URL=http://localhost:3001/v1`).
- Because the answering model can differ from the requested one, **evals and capability checks are meaningless
  through it** unless one model is pinned per test and the actual responder (`model` in the response) is logged.
- The same applies to any similar proxy or router (including `openrouter/auto`-style routers): pin and log.

## Re-verify with (no key needed)

```sh
curl -s https://api.github.com/repos/tashfeenahmed/freellmapi | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>{const r=JSON.parse(s);console.log(r.license?.spdx_id,r.created_at,r.pushed_at)})'
curl -s https://raw.githubusercontent.com/tashfeenahmed/freellmapi/HEAD/README.md | grep -n -A2 '^## Disclaimer'
# with a local instance running:
node scripts/check-models.mjs --base-url http://localhost:3001/v1 --models <id> --key-env FREELLMAPI_TOKEN
```
