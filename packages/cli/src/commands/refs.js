import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import YAML from 'yaml';
import { findContentRoot } from '../lib/content.js';
import { route } from '../lib/router.js';
import {
  refsPaths, loadSchemas, loadCatalog, validateCatalog, validateEntry, searchCatalog, buildBrief, lintBrief, lintAnalysis, analysisPaths, normUrl,
} from '../lib/refs.js';
import { ui } from '../lib/ui.js';

const today = () => process.env.SHIP_ANYTHING_TODAY ?? new Date().toISOString().slice(0, 10);
const UA = 'ship-anything-reference-verifier (+https://github.com/offlineAu/ship-anything)';

export async function run(args, opts) {
  const [sub, ...rest] = args;
  const cwd = path.resolve(opts.cwd ?? process.cwd());
  const contentRoot = findContentRoot();
  const paths = refsPaths(cwd, contentRoot);
  switch (sub) {
    case 'search': return search(rest.join(' ') || opts.describe || '', paths, opts);
    case 'show': return show(rest[0], paths, opts);
    case 'list': case 'ls': return list(paths, opts);
    case 'add': return add(opts.file ?? rest[0], paths, opts);
    case 'update': return update(rest[0], opts.file, paths);
    case 'validate': return validate(paths, opts);
    case 'verify': return verify(paths, opts);
    case 'brief': return brief(cwd, contentRoot, paths, opts);
    case 'lint-brief': return lint(cwd, rest[0] ?? opts.file, paths);
    case 'inspect': return inspect(cwd, contentRoot, rest, opts);
    default: console.log(help); return sub ? 1 : 0;
  }
}

function loadAll(paths) {
  const sch = loadSchemas(paths);
  const { entries, problems } = loadCatalog(paths);
  const vf = path.join(paths.localDir, 'verification.yaml');
  const overlay = fs.existsSync(vf) ? YAML.parse(fs.readFileSync(vf, 'utf8')) ?? {} : {};
  for (const e of entries) {
    const v = overlay[e.id];
    if (!v) continue;
    if (v.ok && (!e.date_last_verified || v.date > e.date_last_verified)) e.date_last_verified = v.date;
    if (!v.ok) e._unreachable = v;
  }
  return { sch, entries, problems };
}

function search(query, paths, opts) {
  if (!query.trim()) { ui.error('Give a query, e.g. ship-anything refs search "restaurant POS order entry"'); return 1; }
  const { sch, entries } = loadAll(paths);
  const limit = Number(opts.limit ?? 7);
  const { intent, results } = searchCatalog(entries, sch.taxonomy, query, { limit, type: opts.type, category: opts.category });
  if (opts.json) { console.log(JSON.stringify({ query, intent, results: results.map((r) => ({ id: r.entry.id, name: r.entry.name, url: r.entry.url, category: r.entry.category, reference_type: r.entry.reference_type, access: r.entry.access, inspection_status: r.entry.inspection_status, unreachable: !!r.entry._unreachable, score: r.total, parts: r.parts })) }, null, 2)); return 0; }
  ui.heading(`refs search: ${query}`);
  ui.info(`order balances diversity (a second pick of the same category and type is down-weighted); score is the metadata score`);
  ui.info(`interpreted as: ${intent.categories.length ? intent.categories.map((c) => c.slug).join(', ') : 'no taxonomy category matched'}${intent.types.length ? ` · wants: ${intent.types.join(', ')}` : ''}`);
  if (!results.length) { ui.line('  No catalog matches. Run live discovery (web search, Inspo MCP if installed, galleries) and add finds with `refs add`.'); return 0; }
  for (const r of results) {
    const e = r.entry;
    ui.line(`  ${String(r.total).padEnd(5)} ${e.name} (${e.id}) · ${e.reference_type} · ${e.access} · ${e.inspection_status}${e._unreachable ? ' · UNREACHABLE' : ''}`);
    ui.line(`        ${e.url}`);
    if (opts.verbose) ui.line(`        ${Object.entries(r.parts).map(([k, v]) => `${k} ${v}`).join(' · ')}`);
  }
  const uninspected = results.filter((r) => r.entry.inspection_status !== 'inspected').length;
  ui.line('');
  ui.info(`${uninspected}/${results.length} are not inspected yet: open the best 3–7 live (\`refs inspect <url>\`) before they influence a design. Visual quality and technical relevance aren't in the score; judge them when inspecting.`);
  return 0;
}

function show(id, paths) {
  if (!id) { ui.error('ship-anything refs show <id>'); return 1; }
  const { entries } = loadAll(paths);
  const e = entries.find((x) => x.id === id);
  if (!e) { ui.error(`No reference with id "${id}"`); return 1; }
  const { _origin, _file, ...clean } = e;
  console.log(YAML.stringify(clean).trimEnd());
  if (e.analysis_location) {
    const f = path.join(paths.base, e.analysis_location);
    ui.info(fs.existsSync(f) ? `analysis: ${f}` : `analysis file missing: ${f}`);
  } else ui.info('No analysis yet: inspect it and write one (reference-intelligence/analyses/_template.md).');
  return 0;
}

function list(paths, opts) {
  const { sch, entries } = loadAll(paths);
  const sel = opts.category ? entries.filter((e) => e.category === opts.category) : entries;
  if (opts.json) { console.log(JSON.stringify(sel.map(({ _origin, _file, ...e }) => e), null, 2)); return 0; }
  ui.heading(`reference library (${paths.mode}): ${sel.length} entries, ${sel.filter((e) => e.inspection_status === 'inspected').length} inspected`);
  const by = {};
  for (const e of sel) (by[e.category] ??= []).push(e);
  for (const [c, list2] of Object.entries(by).sort((a, b) => b[1].length - a[1].length)) {
    ui.line(`  ${c.padEnd(24)} ${String(list2.length).padStart(3)}  ${sch.taxonomy.categories[c]?.title ?? ''}`);
    if (opts.category) for (const e of list2) ui.line(`      ${e.id.padEnd(30)} ${e.reference_type.padEnd(20)} ${e.inspection_status}`);
  }
  return 0;
}

function update(id, file, paths) {
  if (!id || !file || !fs.existsSync(file)) { ui.error('ship-anything refs update <id> --file <patch.yaml>  (fields to set, e.g. inspection_status, analysis_location, technologies)'); return 1; }
  const sch = loadSchemas(paths);
  const { entries } = loadCatalog(paths);
  const cur = entries.find((e) => e.id === id);
  if (!cur) { ui.error(`No reference with id "${id}"`); return 1; }
  const patch = YAML.parse(fs.readFileSync(file, 'utf8')) ?? {};
  if (patch.id && patch.id !== id) { ui.error('A patch cannot change the id'); return 1; }
  const merged = { ...cur, ...patch };
  const errs = validateEntry(merged, sch, paths);
  if (errs.length) { for (const e of errs) ui.error(`${id}: ${e}`); return 1; }
  const target = path.join(paths.localDir, 'updates.yaml');
  fs.mkdirSync(paths.localDir, { recursive: true });
  const all = fs.existsSync(target) ? YAML.parse(fs.readFileSync(target, 'utf8')) ?? {} : {};
  all[id] = { ...(all[id] ?? {}), ...patch };
  fs.writeFileSync(target, YAML.stringify(all));
  ui.ok(`Updated ${id} (overlay in ${path.relative(process.cwd(), target) || target}; shared catalog files are not modified)`);
  return 0;
}

function validate(paths, opts) {
  const r = validateCatalog(paths);
  if (opts.json) { console.log(JSON.stringify(r.errors.length ? r : { ok: true, stats: r.stats })); return r.errors.length ? 1 : 0; }
  for (const e of r.errors) ui.error(`${e.where}: ${e.msg}`);
  if (r.errors.length) { ui.error(`${r.errors.length} problem(s) in ${r.stats.entries} entries`); return 1; }
  ui.ok(`reference library valid: ${r.stats.entries} entries, ${r.stats.inspected} inspected (${paths.mode})`);
  return 0;
}

function add(file, paths, opts) {
  if (!file || !fs.existsSync(file)) { ui.error('ship-anything refs add --file <entry.yaml>  (a YAML entry or list of entries)'); return 1; }
  const sch = loadSchemas(paths);
  const doc = YAML.parse(fs.readFileSync(file, 'utf8'));
  const incoming = (Array.isArray(doc) ? doc : doc?.entries ?? [doc]).filter(Boolean);
  const { entries: existing } = loadCatalog(paths);
  const ids = new Set(existing.map((e) => e.id)); const urls = new Set(existing.map((e) => `${normUrl(e.url)}|${e.category}`));
  const accepted = []; let bad = 0;
  for (const raw of incoming) {
    const e = { source: 'agent-discovered', date_added: today(), inspection_status: 'uninspected', confidence: 'low', ...raw };
    const errs = validateEntry(e, sch, paths);
    if (ids.has(e.id)) errs.push(`id "${e.id}" already exists`);
    if (urls.has(`${normUrl(e.url)}|${e.category}`)) errs.push('same url and category already in the library');
    if (errs.length) { bad++; ui.error(`${e.id ?? e.name ?? '(entry)'}: ${errs.join('; ')}`); continue; }
    accepted.push(e); ids.add(e.id); urls.add(`${normUrl(e.url)}|${e.category}`);
  }
  if (!accepted.length) return 1;
  const target = path.join(paths.localDir, 'added.yaml');
  fs.mkdirSync(paths.localDir, { recursive: true });
  const cur = fs.existsSync(target) ? (YAML.parse(fs.readFileSync(target, 'utf8')) ?? []) : [];
  fs.writeFileSync(target, YAML.stringify([...(Array.isArray(cur) ? cur : cur.entries ?? []), ...accepted]));
  ui.ok(`Added ${accepted.length} reference(s) to ${path.relative(process.cwd(), target) || target}${bad ? `; ${bad} rejected` : ''}`);
  return bad ? 2 : 0;
}

async function verify(paths, opts) {
  const { entries } = loadAll(paths);
  const want = opts.ids ? new Set(String(opts.ids).split(',')) : null;
  const sel = entries.filter((e) => !want || want.has(e.id));
  if (!sel.length) { ui.error('No matching entries'); return 1; }
  ui.heading(`refs verify: ${sel.length} URL(s), one request each, 1 s apart`);
  const vf = path.join(paths.localDir, 'verification.yaml');
  const overlay = fs.existsSync(vf) ? YAML.parse(fs.readFileSync(vf, 'utf8')) ?? {} : {};
  let failed = 0;
  for (const e of sel) {
    let rec;
    try {
      const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 15000);
      const res = await fetch(e.url, { redirect: 'follow', signal: ctl.signal, headers: { 'user-agent': UA, accept: 'text/html,*/*' } });
      clearTimeout(t); try { await res.body?.cancel(); } catch { /* ignore */ }
      rec = { date: today(), ok: res.status < 400 || res.status === 403 || res.status === 429, status: res.status, final_url: res.url };
      if (res.status === 403 || res.status === 429) rec.note = 'blocked or rate-limited for automated requests; verify by hand';
    } catch (err) { rec = { date: today(), ok: false, status: 0, error: String(err.cause?.code ?? err.name ?? err.message) }; }
    overlay[e.id] = rec;
    if (!rec.ok) failed++;
    ui[rec.ok ? 'ok' : 'error'](`${e.id}: ${rec.status || rec.error}${rec.final_url && normUrl(rec.final_url) !== normUrl(e.url) ? ` → ${rec.final_url}` : ''}${rec.note ? ` (${rec.note})` : ''}`);
    await new Promise((r) => setTimeout(r, 1000));
  }
  fs.mkdirSync(paths.localDir, { recursive: true });
  fs.writeFileSync(vf, YAML.stringify(overlay));
  ui.info(`Results saved to ${vf} (an overlay: catalog files are not modified).`);
  return failed ? 2 : 0;
}

function brief(cwd, contentRoot, paths, opts) {
  const describe = opts.describe ?? '';
  const { sch, entries } = loadAll(paths);
  let types; let features = [];
  try {
    const routed = route({ contentRoot, projectRoot: cwd, describe, type: opts.type });
    types = routed.types.map((t) => t.id); features = routed.features.map((f) => f.id);
  } catch { types = opts.type ? String(opts.type).split(',').map((s) => s.trim()).filter(Boolean) : []; }
  if (!types.length) { ui.error('Could not infer a project type. Pass --type (e.g. saas-dashboard, pos-app, ecommerce, marketing-site, creative-site, 3d-product, web-app, redesign, ai-app) or a clearer --describe.'); return 1; }
  const usable = entries.filter((e) => !e._unreachable);
  const { markdown, perNeed } = buildBrief({ describe, types, features, entries: usable, sch, date: today() });
  const out = path.resolve(cwd, opts.out ?? 'reports/reference-selection.md');
  if (fs.existsSync(out) && !opts.force) { ui.error(`${path.relative(cwd, out)} exists. Pass --force to overwrite, or --out <path>.`); return 1; }
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, markdown);
  ui.ok(`Wrote ${path.relative(cwd, out)}: ${perNeed.length} needs, ${new Set(perNeed.flatMap((n) => n.candidates.map((c) => c.entry.id))).size} metadata candidates (none inspected).`);
  ui.info('Next: live discovery, inspect the best 3–7 candidates, fill every "TO FILL", then `ship-anything refs lint-brief`.');
  return 0;
}

function lint(cwd, file, paths) {
  const f = path.resolve(cwd, file ?? 'reports/reference-selection.md');
  if (!fs.existsSync(f)) { ui.error(`${path.relative(cwd, f)} not found. Create it with: ship-anything refs brief --describe "<request>"`); return 1; }
  const text = fs.readFileSync(f, 'utf8');
  const problems = lintBrief(text);
  // the analyses named on Selected lines must exist and pass the evidence rule (Observed claims need [evidence: ...])
  for (const rel of analysisPaths(text)) {
    const hit = [path.join(paths.base, rel), path.join(cwd, rel), path.join(cwd, '.ship-anything/reference-intelligence', rel)].find((x) => fs.existsSync(x));
    if (!hit) { problems.push(`${rel}: analysis file not found`); continue; }
    for (const m of lintAnalysis(fs.readFileSync(hit, 'utf8'), path.basename(rel, '.md'))) problems.push(`${rel}: ${m}`);
  }
  if (problems.length) { for (const p of problems) ui.error(p); ui.error(`${path.relative(cwd, f)}: not ready (${problems.length} problem(s))`); return 1; }
  ui.ok(`${path.relative(cwd, f)}: complete (sections present, no placeholders, inspected references recorded)`);
  return 0;
}

function inspect(cwd, contentRoot, rest, opts) {
  const url = rest[0];
  if (!url) { ui.error('ship-anything refs inspect <url> [--out <dir>] [--id <ref-id>]'); return 1; }
  const script = path.join(contentRoot, 'skills/reference-inspection/scripts/inspect-site.mjs');
  if (!fs.existsSync(script)) { ui.error('inspect-site.mjs not found in the installed content. Update ship-anything.'); return 1; }
  // Captures of third-party pages must stay in the gitignored cache and never overwrite an earlier capture.
  const cache = path.join(cwd, '.ship-anything', 'cache');
  let out;
  if (opts.out) {
    out = path.resolve(cwd, opts.out);
    if (out !== cache && !out.startsWith(cache + path.sep)) { ui.error(`--out must be inside .ship-anything/cache/ (third-party screenshots must never be committed); got ${path.relative(cwd, out)}`); return 1; }
  } else {
    let host = 'site'; try { host = new URL(url).hostname.replace(/^www\./, '').replace(/[^a-z0-9]+/gi, '-').toLowerCase(); } catch { /* script reports bad URLs */ }
    const base = path.join(cache, 'references', host, today());
    out = base; for (let i = 2; fs.existsSync(out); i++) out = `${base}-${i}`;
  }
  const a = [script, '--url', url, '--out', out];
  if (opts.id ?? opts.ids) a.push('--id', String(opts.id ?? opts.ids));
  if (opts.json) a.push('--json'); else a.push('--summary');
  const r = spawnSync(process.execPath, a, { cwd, stdio: 'inherit' });
  return r.status ?? 1;
}

export const help = `ship-anything refs <command>

Reference Intelligence: find, inspect and learn from REAL products before designing.
  search "<query>" [--limit 7] [--type <reference_type>] [--category <slug>] [--json] [--verbose]
                    metadata-first search of the library (no popularity input; judged qualities are left to you)
  show <id>         one entry and its analysis
  list [--category <slug>]   library overview
  add --file <entry.yaml>    validate and add discovered references to the project's local library
  update <id> --file <patch.yaml>   set fields on an existing entry (e.g. after inspecting it) via a local overlay
  validate          check the library against the schema and taxonomy
  verify [--ids a,b] re-check that entry URLs still respond (one polite request each); saved as an overlay
  brief --describe "<request>" [--type t1,t2] [--out reports/reference-selection.md] [--force]
                    create the project's reference-selection report skeleton from per-need searches
  lint-brief [file] fail unless the brief is complete (no placeholders, 3-7 inspected references, all sections)
  inspect <url> [--out <dir>] [--id <ref-id>]
                    open a public page in a real browser and record what can be verified (robots.txt respected).
                    Output always goes under .ship-anything/cache/ (gitignored) and never overwrites an earlier capture.`;
