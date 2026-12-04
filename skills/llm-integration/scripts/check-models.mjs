#!/usr/bin/env node
// check-models.mjs: verify configured model IDs (and, where the provider lists them, required
// capabilities) against an OpenAI-compatible provider's live `GET {baseURL}/models` endpoint.
// Dependency-free, Node >= 20. Part of the SHIP ANYTHING `llm-integration` skill (MIT).
//
// Usage:
//   node check-models.mjs --base-url <url> --models id1,id2 [--require tools,response_format]
//                         [--key-env NAME] [--strict-capabilities] [--timeout-ms 20000] [--json]
//
// Exit codes: 0 all IDs listed and all checkable capabilities present
//             1 a model ID is missing, or a required capability is missing
//               (or unknown, with --strict-capabilities)
//             2 usage error
//             3 network, HTTP or response-shape error (the check could not be performed)

const USAGE = `Usage: node check-models.mjs --base-url <url> --models id1,id2 [options]

Options:
  --base-url <url>         OpenAI-compatible base URL, e.g. https://openrouter.ai/api/v1
  --models <ids>           Comma-separated model IDs to verify (e.g. from your env/config)
  --require <params>       Comma-separated capabilities each model must list in
                           supported_parameters (e.g. tools,response_format). Checked only
                           where the provider returns supported_parameters (OpenRouter).
  --key-env <NAME>         Env var holding the API key; sent as a Bearer header if set.
                           The key is never printed.
  --strict-capabilities    Fail when a required capability cannot be checked (no
                           supported_parameters in the list) instead of warning.
  --timeout-ms <n>         Request timeout in milliseconds (default 20000).
  --json                   Print machine-readable JSON instead of a table.
  -h, --help               Show this help.

Exit codes: 0 ok, 1 missing ID or capability, 2 usage error, 3 network/HTTP error.`;

function parseArgs(argv) {
  const opts = { require: [], models: [], json: false, strict: false, timeoutMs: 20000 };
  const valueFlags = new Set(['--base-url', '--models', '--require', '--key-env', '--timeout-ms']);
  for (let i = 0; i < argv.length; i++) {
    let arg = argv[i];
    let value;
    if (arg.startsWith('--') && arg.includes('=')) {
      [arg, value] = [arg.slice(0, arg.indexOf('=')), arg.slice(arg.indexOf('=') + 1)];
    }
    if (valueFlags.has(arg) && value === undefined) {
      value = argv[++i];
      if (value === undefined || value.startsWith('--')) throw new UsageError(`${arg} needs a value`);
    }
    const list = (v) => v.split(',').map((s) => s.trim()).filter(Boolean);
    switch (arg) {
      case '--base-url': opts.baseUrl = value; break;
      case '--models': opts.models = list(value); break;
      case '--require': opts.require = list(value); break;
      case '--key-env': opts.keyEnv = value; break;
      case '--timeout-ms': opts.timeoutMs = Number(value); break;
      case '--json': opts.json = true; break;
      case '--strict-capabilities': opts.strict = true; break;
      case '-h': case '--help': opts.help = true; break;
      default: throw new UsageError(`unknown argument: ${arg}`);
    }
  }
  if (opts.help) return opts;
  if (!opts.baseUrl) throw new UsageError('--base-url is required');
  if (!/^https?:\/\//i.test(opts.baseUrl)) throw new UsageError('--base-url must start with http:// or https://');
  if (opts.models.length === 0) throw new UsageError('--models needs at least one ID');
  if (!Number.isFinite(opts.timeoutMs) || opts.timeoutMs <= 0) throw new UsageError('--timeout-ms must be a positive number');
  opts.baseUrl = opts.baseUrl.replace(/\/+$/, '');
  return opts;
}

class UsageError extends Error {}
class CheckError extends Error {}

function redact(text, secret) {
  if (!secret || typeof text !== 'string') return text;
  return text.split(secret).join('[REDACTED]');
}

async function fetchModels(url, key, timeoutMs) {
  const headers = { Accept: 'application/json' };
  if (key) headers.Authorization = `Bearer ${key}`;
  let res;
  try {
    res = await fetch(url, { headers, signal: AbortSignal.timeout(timeoutMs) });
  } catch (err) {
    const cause = err?.cause?.code || err?.cause?.message || err?.name || 'error';
    const reason = err?.name === 'TimeoutError' ? `timed out after ${timeoutMs} ms` : `${err.message} (${cause})`;
    throw new CheckError(`network error fetching ${url}: ${redact(reason, key)}`);
  }
  const body = await res.text();
  if (!res.ok) {
    const excerpt = redact(body.slice(0, 300).replace(/\s+/g, ' '), key);
    throw new CheckError(`HTTP ${res.status} from ${url}${excerpt ? `: ${excerpt}` : ''}`);
  }
  let json;
  try {
    json = JSON.parse(body);
  } catch {
    throw new CheckError(`response from ${url} is not JSON (first bytes: ${redact(body.slice(0, 80), key)})`);
  }
  // OpenAI shape is { object: "list", data: [...] }; accept a bare array too.
  const data = Array.isArray(json) ? json : json?.data;
  if (!Array.isArray(data)) throw new CheckError(`response from ${url} has no "data" array`);
  // A 200 body can still carry an error object.
  if (data.length === 0 && json?.error) throw new CheckError(`provider error: ${redact(JSON.stringify(json.error), key)}`);
  return data;
}

function perMillion(price) {
  if (price === undefined || price === null || price === '') return null;
  const n = Number(price);
  if (!Number.isFinite(n)) return null;
  if (n < 0) return 'variable'; // OpenRouter router pseudo-models use "-1"
  if (n === 0) return '$0';
  return `$${(n * 1e6).toFixed(n * 1e6 < 1 ? 3 : 2)}`;
}

function suggestions(id, ids) {
  const slug = id.split('/').pop().replace(/:.*$/, '').toLowerCase();
  const author = id.includes('/') ? id.split('/')[0].toLowerCase() + '/' : null;
  const stem = slug.split(/[-_.]/)[0];
  const scored = ids
    .map((cand) => {
      const c = cand.toLowerCase();
      let score = 0;
      if (slug && c.includes(slug)) score += 3;
      if (author && c.startsWith(author)) score += 2;
      if (stem.length >= 3 && c.includes(stem)) score += 1;
      return { cand, score };
    })
    .filter((s) => s.score >= 2)
    .sort((a, b) => b.score - a.score || a.cand.localeCompare(b.cand));
  return scored.slice(0, 3).map((s) => s.cand);
}

function evaluate(opts, data) {
  const byId = new Map(data.filter((m) => m && typeof m.id === 'string').map((m) => [m.id, m]));
  const allIds = [...byId.keys()];
  return opts.models.map((id) => {
    const m = byId.get(id);
    if (!m) return { id, found: false, missing: [], unknown: [], suggestions: suggestions(id, allIds) };
    const params = Array.isArray(m.supported_parameters) ? m.supported_parameters : null;
    const missing = params ? opts.require.filter((p) => !params.includes(p)) : [];
    const unknown = params ? [] : [...opts.require];
    return {
      id,
      found: true,
      missing,
      unknown,
      contextLength: m.context_length ?? m.context_window ?? m.top_provider?.context_length ?? null,
      pricePromptPerM: perMillion(m.pricing?.prompt),
      priceCompletionPerM: perMillion(m.pricing?.completion),
      supportedParameters: params,
    };
  });
}

function status(r, strict) {
  if (!r.found) return 'MISSING';
  if (r.missing.length) return 'NO-CAPABILITY';
  if (r.unknown.length) return strict ? 'UNCHECKED' : 'OK*';
  return 'OK';
}

function printTable(rows) {
  const widths = rows[0].map((_, c) => Math.max(...rows.map((r) => String(r[c]).length)));
  const line = (r) => r.map((cell, c) => String(cell).padEnd(widths[c])).join('  ').trimEnd();
  console.log(line(rows[0]));
  console.log(widths.map((w) => '-'.repeat(w)).join('  '));
  for (const r of rows.slice(1)) console.log(line(r));
}

async function main() {
  let opts;
  try {
    opts = parseArgs(process.argv.slice(2));
  } catch (err) {
    if (!(err instanceof UsageError)) throw err;
    console.error(`check-models: ${err.message}\n\n${USAGE}`);
    return 2;
  }
  if (opts.help) { console.log(USAGE); return 0; }

  let key;
  const warnings = [];
  if (opts.keyEnv) {
    key = process.env[opts.keyEnv] || undefined;
    if (!key) warnings.push(`env var ${opts.keyEnv} is not set; calling the models endpoint without auth`);
  }
  const url = `${opts.baseUrl}/models`;
  const checkedAt = new Date().toISOString();

  let data;
  try {
    data = await fetchModels(url, key, opts.timeoutMs);
  } catch (err) {
    if (!(err instanceof CheckError)) throw err;
    if (opts.json) {
      console.log(JSON.stringify({ ok: false, url, checkedAt, keySent: Boolean(key), error: err.message, warnings }, null, 2));
    } else {
      for (const w of warnings) console.error(`warning: ${w}`);
      console.error(`check-models: ${err.message}`);
      console.error('The check did not run. Treat this as a failure, not as "models OK".');
    }
    return 3;
  }

  const results = evaluate(opts, data);
  const anyUnknown = results.some((r) => r.found && r.unknown.length);
  if (anyUnknown && opts.require.length) {
    warnings.push('this provider\'s list has no supported_parameters for some models; required capabilities were not checked for them (marked OK*/UNCHECKED). Check the provider\'s per-model docs.');
  }
  const failed = results.filter((r) => !r.found || r.missing.length || (opts.strict && r.unknown.length));
  const ok = failed.length === 0;

  if (opts.json) {
    console.log(JSON.stringify({
      ok, url, checkedAt, keySent: Boolean(key), listedCount: data.length,
      required: opts.require, strictCapabilities: opts.strict,
      results: results.map((r) => ({ ...r, status: status(r, opts.strict) })), warnings,
    }, null, 2));
  } else {
    console.log(`Models endpoint: ${url}  (${data.length} listed, ${key ? 'Bearer key sent' : 'no auth'}, ${checkedAt})`);
    if (opts.require.length) console.log(`Required capabilities: ${opts.require.join(', ')}`);
    console.log('');
    const rows = [['STATUS', 'MODEL ID', 'CONTEXT', '$/1M IN', '$/1M OUT', 'DETAIL']];
    for (const r of results) {
      let detail = '';
      if (!r.found) detail = 'not in live list' + (r.suggestions.length ? `; similar listed IDs: ${r.suggestions.join(', ')}` : '');
      else if (r.missing.length) detail = `missing: ${r.missing.join(', ')}`;
      else if (r.unknown.length) detail = `not checkable: ${r.unknown.join(', ')}`;
      rows.push([status(r, opts.strict), r.id, r.contextLength ?? '-', r.pricePromptPerM ?? '-', r.priceCompletionPerM ?? '-', detail]);
    }
    printTable(rows);
    console.log('');
    for (const w of warnings) console.log(`warning: ${w}`);
    if (ok) console.log(`PASS: ${results.length} model ID(s) verified.`);
    else console.log(`FAIL: ${failed.map((r) => r.id).join(', ')}`);
  }
  return ok ? 0 : 1;
}

main().then((code) => { process.exitCode = code; }, (err) => {
  console.error(`check-models: unexpected error: ${err?.message ?? err}`);
  process.exitCode = 3;
});
