# check-models.mjs: live verification record

Runs of `scripts/check-models.mjs` against live public endpoints on **2026-12-04** (08:10 UTC), Node v24.21.0,
macOS. No API key was used; one run sent a dummy Bearer value to test key handling. Output is copied verbatim
(excerpts trimmed only where marked `…`). Catalogs change: these IDs and counts are a snapshot, not a list to
copy.

After these runs one label was renamed (`authenticated` → `Bearer key sent` in the table, `keySent` in
JSON) and re-checked; the excerpts below use the new label.

## Summary

| # | Case | Result |
|---|---|---|
| 1 | OpenRouter, one listed ID + one invented ID | exit 1; names `acme/hyperllama-9000-instruct` as MISSING |
| 2 | OpenRouter, ID from a docs example (`meta-llama/llama-3.2-3b-instruct:free`) | exit 1; MISSING, suggests the listed paid variant |
| 3 | OpenRouter, `--require tools` on a model without `tools` | exit 1; `mistralai/pixtral-large-2502` NO-CAPABILITY |
| 4 | OpenRouter, `:free` model lacking `response_format`; router priced `-1` | exit 1; price shown as `variable` |
| 5 | NVIDIA public `/v1/models`, listed + documented-but-unlisted IDs | exit 1; both documented IDs MISSING; `tools` not checkable (OK*) |
| 6 | NVIDIA with `--strict-capabilities` | exit 1; UNCHECKED |
| 7 | NVIDIA with `--json` | exit 1; machine-readable result |
| 8 | DNS failure | exit 3; clear network error |
| 9 | Wrong path (HTTP 404) | exit 3; status and body excerpt |
| 10 | Missing `--base-url` | exit 2; usage |
| 11 | Dummy key via `--key-env` | exit 0; key not present in output; NVIDIA `/models` returned 200 despite an invalid key |

## 1. Invented ID (OpenRouter)

```
$ node check-models.mjs --base-url https://openrouter.ai/api/v1 --models z-ai/glm-5.4,acme/hyperllama-9000-instruct
Models endpoint: https://openrouter.ai/api/v1/models  (468 listed, no auth, 2026-12-04T08:10:29.086Z)

STATUS   MODEL ID                       CONTEXT  $/1M IN  $/1M OUT  DETAIL
-------  -----------------------------  -------  -------  --------  ----------------
OK       z-ai/glm-5.4                   1048576  $1.40    $4.40
MISSING  acme/hyperllama-9000-instruct  -        -        -         not in live list

FAIL: acme/hyperllama-9000-instruct
exit=1
```

## 2. ID copied from a docs example (OpenRouter)

```
$ node check-models.mjs --base-url https://openrouter.ai/api/v1 --models meta-llama/llama-3.2-3b-instruct:free
STATUS   MODEL ID                               …  DETAIL
MISSING  meta-llama/llama-3.2-3b-instruct:free  …  not in live list; similar listed IDs: meta-llama/llama-3.2-3b-instruct, meta-llama/llama-3.1-70b-instruct, meta-llama/llama-3.1-8b-instruct

FAIL: meta-llama/llama-3.2-3b-instruct:free
exit=1
```

## 3. Missing capability (OpenRouter `supported_parameters`)

```
$ node check-models.mjs --base-url https://openrouter.ai/api/v1 --models z-ai/glm-5.4,mistralai/pixtral-large-2502 --require tools
Models endpoint: https://openrouter.ai/api/v1/models  (468 listed, no auth, 2026-12-04T08:10:29.646Z)
Required capabilities: tools

STATUS         MODEL ID                      CONTEXT  $/1M IN  $/1M OUT  DETAIL
-------------  ----------------------------  -------  -------  --------  --------------
OK             z-ai/glm-5.4                  1048576  $1.40    $4.40
NO-CAPABILITY  mistralai/pixtral-large-2502  128000   $2.00    $6.00     missing: tools

FAIL: mistralai/pixtral-large-2502
exit=1
```

## 4. Free model without `response_format`; variable-priced router

```
$ node check-models.mjs --base-url https://openrouter.ai/api/v1 --models nvidia/nemotron-3.5-lightning:free,openrouter/auto --require tools,response_format
STATUS         MODEL ID                            CONTEXT  $/1M IN   $/1M OUT  DETAIL
-------------  ----------------------------------  -------  --------  --------  ------------------------
NO-CAPABILITY  nvidia/nemotron-3.5-lightning:free  1000000  $0        $0        missing: response_format
OK             openrouter/auto                     2000000  variable  variable

FAIL: nvidia/nemotron-3.5-lightning:free
exit=1
```

## 5. NVIDIA public list

```
$ node check-models.mjs --base-url https://integrate.api.nvidia.com/v1 --models moonshotai/kimi-k3.1-pro,google/gemma-3-12b-it,meta/llama-3.3-70b-instruct,nvidia/llama-3.1-70b-instruct --require tools
Models endpoint: https://integrate.api.nvidia.com/v1/models  (31 listed, no auth, 2026-12-04T08:10:30.121Z)
Required capabilities: tools

STATUS   MODEL ID                       CONTEXT  $/1M IN  $/1M OUT  DETAIL
-------  -----------------------------  -------  -------  --------  --------------------
OK*      moonshotai/kimi-k3.1-pro       1048576  -        -         not checkable: tools
OK*      google/gemma-3-12b-it          -        -        -         not checkable: tools
MISSING  meta/llama-3.3-70b-instruct    -        -        -         not in live list
MISSING  nvidia/llama-3.1-70b-instruct  -        -        -         not in live list; similar listed IDs: nvidia/llama-3.1-nemoguard-8b-topic-control, …

warning: this provider's list has no supported_parameters for some models; required capabilities were not checked for them (marked OK*/UNCHECKED). Check the provider's per-model docs.
FAIL: meta/llama-3.3-70b-instruct, nvidia/llama-3.1-70b-instruct
exit=1
```

Both MISSING IDs appear in NVIDIA's own docs (API reference and llms.txt example) but not in the public list,
which matches the research note that the list is incomplete. Whether an authenticated list includes them is
unverified.

## 6. Strict capabilities (NVIDIA)

```
$ node check-models.mjs --base-url https://integrate.api.nvidia.com/v1 --models google/gemma-3-12b-it --require tools --strict-capabilities
STATUS     MODEL ID               …  DETAIL
UNCHECKED  google/gemma-3-12b-it  …  not checkable: tools
…
FAIL: google/gemma-3-12b-it
exit=1
```

## 7. JSON output

```
$ node check-models.mjs --base-url https://integrate.api.nvidia.com/v1 --models google/gemma-3-12b-it,acme/not-a-model --json
{
  "ok": false,
  "url": "https://integrate.api.nvidia.com/v1/models",
  "checkedAt": "2026-12-04T08:10:30.826Z",
  "keySent": false,
  "listedCount": 31,
  …
  "results": [
    { "id": "google/gemma-3-12b-it", "found": true, …, "status": "OK" },
    { "id": "acme/not-a-model", "found": false, "missing": [], "unknown": [], "suggestions": [], "status": "MISSING" }
  ],
  "warnings": []
}
exit=1
```

## 8–10. Errors and usage

```
$ node check-models.mjs --base-url https://nonexistent.invalid/v1 --models x
check-models: network error fetching https://nonexistent.invalid/v1/models: fetch failed (ENOTFOUND)
The check did not run. Treat this as a failure, not as "models OK".
exit=3

$ node check-models.mjs --base-url https://openrouter.ai/api/v2 --models x
check-models: HTTP 404 from https://openrouter.ai/api/v2/models: {"error":{"message":"Not Found","code":404}}
The check did not run. Treat this as a failure, not as "models OK".
exit=3

$ node check-models.mjs --models x
check-models: --base-url is required

Usage: node check-models.mjs --base-url <url> --models id1,id2 [options]
…
exit=2
```

## 11. Key handling

```
$ FAKE_KEY=<dummy value> node check-models.mjs --base-url https://integrate.api.nvidia.com/v1 --models google/gemma-3-12b-it --key-env FAKE_KEY
Models endpoint: https://integrate.api.nvidia.com/v1/models  (31 listed, Bearer key sent, 2026-12-04T08:10:31.557Z)

STATUS  MODEL ID               CONTEXT  $/1M IN  $/1M OUT  DETAIL
------  ---------------------  -------  -------  --------  ------
OK      google/gemma-3-12b-it  -        -        -

PASS: 1 model ID(s) verified.
exit=0
```

`grep` for the dummy value in the script's output found no occurrence. "Bearer key sent" only means a header was
sent: NVIDIA's public `/models` returned 200 with a fake key, so a passing check does not prove a key
is valid. Use a gated smoke call for that.

## Re-run

```sh
node skills/llm-integration/scripts/check-models.mjs --base-url https://openrouter.ai/api/v1 --models <listed-id>,acme/hyperllama-9000-instruct
node skills/llm-integration/scripts/check-models.mjs --base-url https://integrate.api.nvidia.com/v1 --models <listed-id> --require tools
```
