// Reference Intelligence: catalog loading, validation, search/scoring and brief generation.
// The catalog holds METADATA about real products and sites (never copied assets). Search is
// metadata-first so agents load a handful of candidates instead of the library; candidates must
// still be inspected live before they influence a design (see skills/reference-inspection).
import fs from 'node:fs';
import path from 'node:path';
import YAML from 'yaml';

const RI = 'reference-intelligence';
export const TECH_NOTE = 'technologies lists only VERIFIED technologies, each with evidence';

/** Where the library lives: an initialised project, the source repo, or the bundled content. */
export function refsPaths(cwd, contentRoot) {
  const project = path.join(cwd, '.ship-anything', RI);
  const source = path.join(cwd, RI);
  const bundled = path.join(contentRoot, RI);
  const base = fs.existsSync(path.join(project, 'schemas')) ? project
    : fs.existsSync(path.join(source, 'schemas')) ? source
      : bundled;
  const localBase = base === bundled ? project : base;
  return {
    mode: base === project ? 'project' : base === source ? 'source' : 'bundled',
    base,
    catalogDir: path.join(base, 'catalog'),
    analysesDir: path.join(base, 'analyses'),
    schemasDir: fs.existsSync(path.join(base, 'schemas')) ? path.join(base, 'schemas') : path.join(bundled, 'schemas'),
    localDir: path.join(localBase, 'local'),
  };
}

const readYaml = (file) => YAML.parse(fs.readFileSync(file, 'utf8'));
const yamlFiles = (dir) => (fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => /\.ya?ml$/.test(f) && !f.startsWith('_')).sort().map((f) => path.join(dir, f)) : []);

export function loadSchemas(paths) {
  return {
    taxonomy: readYaml(path.join(paths.schemasDir, 'taxonomy.yaml')),
    needs: readYaml(path.join(paths.schemasDir, 'needs.yaml')),
    schema: JSON.parse(fs.readFileSync(path.join(paths.schemasDir, 'reference.schema.json'), 'utf8')),
  };
}

export function loadCatalog(paths) {
  const entries = []; const problems = [];
  for (const [dir, origin] of [[paths.catalogDir, 'shared'], [paths.localDir, 'local']]) {
    for (const file of yamlFiles(dir)) {
      let doc;
      try { doc = readYaml(file); } catch (e) { problems.push(`${path.relative(paths.base, file)}: does not parse (${e.message})`); continue; }
      const list = Array.isArray(doc) ? doc : doc?.entries ?? [];
      for (const e of list) if (e && typeof e === 'object') entries.push({ ...e, _origin: origin, _file: path.relative(paths.base, file) });
    }
  }
  const uf = path.join(paths.localDir, 'updates.yaml');
  if (fs.existsSync(uf)) {
    try {
      const upd = readYaml(uf) ?? {};
      for (const e of entries) if (upd[e.id]) Object.assign(e, upd[e.id], { id: e.id });
    } catch (e) { problems.push(`local/updates.yaml: does not parse (${e.message})`); }
  }
  return { entries, problems };
}

const isDate = (s) => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s));
const isHttp = (u) => { try { return ['http:', 'https:'].includes(new URL(u).protocol); } catch { return false; } };

/** Validate one entry against the schema's rules + taxonomy. Returns error strings. */
export function validateEntry(e, { schema, taxonomy }, paths) {
  const errs = []; const props = schema.properties;
  for (const k of schema.required) if (e[k] === undefined || e[k] === null || e[k] === '') errs.push(`missing "${k}"`);
  if (e.id && !new RegExp(props.id.pattern).test(e.id)) errs.push(`id "${e.id}" must be kebab-case`);
  if (e.url && !isHttp(e.url)) errs.push(`url "${e.url}" must be an http(s) URL`);
  if (e.category && !taxonomy.categories[e.category]) errs.push(`category "${e.category}" is not in the taxonomy`);
  for (const k of ['source', 'reference_type', 'access', 'inspection_status', 'confidence', 'accessibility_evidence']) {
    if (e[k] !== undefined && !props[k].enum.includes(e[k])) errs.push(`${k} "${e[k]}" must be one of: ${props[k].enum.join(', ')}`);
  }
  if (e.date_added && !isDate(e.date_added)) errs.push('date_added must be YYYY-MM-DD');
  if (e.date_last_verified && !isDate(e.date_last_verified)) errs.push('date_last_verified must be YYYY-MM-DD');
  for (const k of ['visual_tags', 'interaction_tags', 'workflow_tags', 'relevance_tags']) {
    if (e[k] !== undefined && (!Array.isArray(e[k]) || e[k].some((t) => typeof t !== 'string'))) errs.push(`${k} must be a list of strings`);
  }
  if (e.viewport !== undefined && (!Array.isArray(e.viewport) || e.viewport.some((v) => !props.viewport.items.enum.includes(v)))) errs.push('viewport must be a list of desktop|tablet|mobile');
  if (e.technologies !== undefined) {
    if (!Array.isArray(e.technologies)) errs.push('technologies must be a list');
    else for (const t of e.technologies) if (!t || typeof t !== 'object' || !t.name || !t.evidence || String(t.evidence).length < 3) errs.push(`technology ${JSON.stringify(t?.name ?? t)} needs name and evidence (only verified technologies are recorded)`);
  }
  if (e.inspection_status === 'inspected') {
    if (!e.analysis_location) errs.push('inspected entries need analysis_location');
    if (!e.date_last_verified) errs.push('inspected entries need date_last_verified');
    if (e.analysis_location && paths && !fs.existsSync(path.join(paths.base, e.analysis_location))) errs.push(`analysis_location "${e.analysis_location}" not found`);
  }
  if (e.visual_tags?.length && ['uninspected', 'metadata-only'].includes(e.inspection_status)) errs.push('visual_tags require an inspected entry (visual claims must be observed)');
  return errs;
}

export function validateCatalog(paths) {
  const sch = loadSchemas(paths);
  const { entries, problems } = loadCatalog(paths);
  const errors = problems.map((p) => ({ where: 'catalog', msg: p }));
  const seenId = new Map(); const seenUrl = new Map();
  for (const e of entries) {
    const where = `${e._file}:${e.id ?? '(no id)'}`;
    for (const m of validateEntry(e, sch, paths)) errors.push({ where, msg: m });
    if (e.id) { if (seenId.has(e.id)) errors.push({ where, msg: `duplicate id (also in ${seenId.get(e.id)})` }); else seenId.set(e.id, e._file); }
    if (e.url && isHttp(e.url)) { const k = normUrl(e.url) + `|${e.category}`; if (seenUrl.has(k)) errors.push({ where, msg: `duplicate url+category (also ${seenUrl.get(k)})` }); else seenUrl.set(k, e.id); }
  }
  // analyses: each file's Observed claims must point at evidence
  if (fs.existsSync(paths.analysesDir)) {
    for (const f of fs.readdirSync(paths.analysesDir).filter((x) => x.endsWith('.md') && !x.startsWith('_'))) {
      const id = f.replace(/\.md$/, '');
      for (const m of lintAnalysis(fs.readFileSync(path.join(paths.analysesDir, f), 'utf8'), id)) errors.push({ where: `analyses/${f}`, msg: m });
    }
  }
  return { errors, entries, stats: { entries: entries.length, inspected: entries.filter((e) => e.inspection_status === 'inspected').length } };
}

/**
 * Lint one analysis file. Every line that makes an "Observed" claim must carry an evidence pointer:
 * `[evidence: inspection.json palette.text]`, `[evidence: desktop-fold.png]`, `[evidence: docs https://...]`
 * (docs-derived claims are `docs (paraphrased)`, not browser observations). Claims without a pointer are
 * inferences and must be labelled "Inferred". This stops "Observed" from meaning "I believe".
 */
export function lintAnalysis(text, id) {
  const problems = [];
  const fm = /^---\n([\s\S]*?)\n---/.exec(text);
  const body = fm ? text.slice(fm[0].length) : text;
  if (fm && id && !new RegExp(`^id:\\s*${id}\\s*$`, 'm').test(fm[1])) problems.push(`front matter id must be "${id}"`);
  body.split('\n').forEach((line, i) => {
    const m = /^\s*(?:[-*]\s+)?(?:\*\*)?observed\b/i.exec(line);
    if (m && !/\[evidence:[^\]]{3,}\]/i.test(line)) problems.push(`line ${i + 1}: "Observed" claim without an [evidence: ...] pointer (use "Inferred" if it isn't backed by saved evidence)`);
  });
  return problems;
}

export function normUrl(u) {
  try { const x = new URL(u); return `${x.hostname.replace(/^www\./, '')}${x.pathname.replace(/\/$/, '')}`.toLowerCase(); } catch { return String(u).toLowerCase(); }
}

// ---------- search and scoring ----------
const STOP = new Set(['a', 'an', 'the', 'and', 'or', 'for', 'of', 'to', 'in', 'on', 'with', 'best', 'top', 'good', 'great', 'modern', 'premium', 'high', 'quality', 'excellent', 'real', 'example', 'examples', 'design', 'interface', 'interfaces', 'ui', 'ux', 'website', 'websites', 'app', 'apps', 'application', 'build', 'make', 'me', 'my']);
const stem = (w) => w.replace(/(ies)$/, 'y').replace(/(es|s)$/, (m, _x, i, s) => (s.length > 4 ? '' : m));
export const tokens = (s) => String(s ?? '').toLowerCase().replace(/[^a-z0-9+#. -]+/g, ' ').split(/\s+/).map((t) => t.replace(/^[.-]+|[.-]+$/g, '')).filter((t) => t && !STOP.has(t)).map(stem);

const SOURCE_WEIGHT = { 'official-site': 1, 'official-docs': 1, github: 0.9, curated: 0.8, 'user-provided': 0.8, inspo: 0.7, 'design-gallery': 0.6, 'agent-discovered': 0.5, 'web-search': 0.5 };
const TYPE_HINTS = [
  [/(workflow|pos|terminal|dashboard|admin|crm|erp|inventory|back office|order management|app interface|internal tool)/, ['production-app', 'workflow-reference']],
  [/(landing|homepage|marketing|portfolio|agency|editorial|luxury|brand|storefront|pricing page)/, ['marketing-site', 'visual-inspiration']],
  [/(scroll|motion|animation|animated|parallax|3d|webgl|three|gsap|storytelling|cinematic|transition|cursor)/, ['motion-reference', 'marketing-site', 'technical-reference']],
  [/(component|table|checkout|cart|form|sidebar|modal|filter|command palette|empty state|onboarding|wizard|kanban|calendar|settings)/, ['component-reference', 'production-app']],
  [/(implementation|technical|code|library|three\.js|react three fiber)/, ['technical-reference']],
];

export function inferIntent(query, taxonomy) {
  const q = ` ${String(query).toLowerCase()} `; const qt = new Set(tokens(query));
  const cats = [];
  for (const [slug, c] of Object.entries(taxonomy.categories)) {
    let score = 0;
    for (const kw of [...c.keywords, c.title]) {
      const k = String(kw).toLowerCase();
      if (q.includes(` ${k} `) || q.includes(` ${k}s `)) score += 2 + k.split(' ').length; // phrase match beats loose tokens
      else { const kt = tokens(k); if (kt.length && kt.every((t) => qt.has(t))) score += kt.length; }
    }
    if (score) cats.push({ slug, group: c.group, score });
  }
  cats.sort((a, b) => b.score - a.score);
  const types = new Set();
  for (const [re, ts] of TYPE_HINTS) if (re.test(q)) ts.forEach((t) => types.add(t));
  return { categories: cats.slice(0, 4), types: [...types] };
}

function ageDays(e, now) {
  const d = e.date_last_verified ?? e.date_added; if (!d) return Infinity;
  return Math.max(0, (now - Date.parse(d)) / 86400000);
}

export function scoreEntry(e, intent, queryTokens, { now = Date.now(), wantTypes } = {}) {
  const topCats = intent.categories.map((c) => c.slug); const topGroups = new Set(intent.categories.map((c) => c.group));
  const tagText = tokens([e.name, e.subcategory, e.category, ...(e.visual_tags ?? []), ...(e.interaction_tags ?? []), ...(e.workflow_tags ?? []), ...(e.relevance_tags ?? [])].join(' '));
  const tagSet = new Set(tagText);
  const overlap = queryTokens.length ? queryTokens.filter((t) => tagSet.has(t)).length / queryTokens.length : 0;
  const catScore = topCats[0] === e.category ? 1 : topCats.includes(e.category) ? 0.8 : topGroups.has(intent.categories.find((c) => c.slug === e.category)?.group) ? 0.4 : 0;
  const relevance = Math.min(1, 0.65 * catScore + 0.55 * overlap);
  const wanted = wantTypes?.length ? wantTypes : intent.types;
  const functional = !wanted.length ? 0.6 : wanted[0] === e.reference_type ? 1 : wanted.includes(e.reference_type) ? 0.75 : 0.15;
  const statusScore = { inspected: 1, stale: 0.5, 'metadata-only': 0.35, uninspected: 0.2 }[e.inspection_status] ?? 0.2;
  const confScore = { high: 1, medium: 0.6, low: 0.3 }[e.confidence] ?? 0.3;
  const evidence = 0.6 * statusScore + 0.4 * confScore + (e.analysis_location ? 0.1 : 0);
  const age = ageDays(e, now);
  const recency = age <= 90 ? 1 : age <= 180 ? 0.7 : age <= 365 ? 0.4 : age === Infinity ? 0.1 : 0.2;
  const reliability = SOURCE_WEIGHT[e.source] ?? 0.5;
  const responsiveness = Math.min(1, (e.viewport?.length ?? 0) / 3);
  const accessibility = { tested: 1, noted: 0.5 }[e.accessibility_evidence] ?? 0;
  const parts = { relevance, functional, evidence: Math.min(1, evidence), recency, reliability, responsiveness, accessibility };
  const W = { relevance: 0.35, functional: 0.2, evidence: 0.15, recency: 0.08, reliability: 0.08, responsiveness: 0.07, accessibility: 0.07 };
  const total = Object.entries(W).reduce((n, [k, w]) => n + w * parts[k], 0);
  return { total: +total.toFixed(3), parts: Object.fromEntries(Object.entries(parts).map(([k, v]) => [k, +v.toFixed(2)])) };
}

/**
 * Metadata-first search. Popularity and award status are deliberately NOT inputs. Visual quality and
 * technical relevance can't be known from metadata, so they're left to the inspecting agent's judgement.
 */
export function searchCatalog(entries, taxonomy, query, { limit = 7, type, category, now = Date.now(), balanced = true } = {}) {
  const intent = inferIntent(query, taxonomy);
  const qt = tokens(query);
  let pool = entries.filter((e) => (!category || e.category === category) && (!type || e.reference_type === type));
  const wantTypes = type ? [type] : undefined;
  let scored = pool.map((e) => ({ entry: e, ...scoreEntry(e, intent, qt, { now, wantTypes }) }))
    .filter((r) => r.parts.relevance > 0.05 || category)
    .sort((a, b) => b.total - a.total);
  if (!balanced) return { intent, results: scored.slice(0, limit) };
  // complementary selection: penalise a second pick with the same category + reference_type
  const picked = [];
  while (picked.length < limit && scored.length) {
    scored.forEach((r) => { r.adj = r.total * (picked.some((p) => p.entry.category === r.entry.category && p.entry.reference_type === r.entry.reference_type) ? 0.7 : 1); });
    scored.sort((a, b) => b.adj - a.adj);
    picked.push(scored.shift());
  }
  return { intent, results: picked };
}

// ---------- briefs ----------
export const BRIEF_SECTIONS = [
  'Project category', 'Required pages', 'Important user journeys', 'Visual direction', 'Relevant reference websites',
  'Relevant application references', 'Relevant component references', 'Relevant motion references',
  'Relevant mobile references', 'Patterns selected', 'Patterns rejected', 'Implementation implications', 'Originality requirements',
];
export const FILL = 'TO FILL';

export function buildBrief({ describe, types, features = [], entries, sch, date, limit = 3, now }) {
  const lines = []; const push = (...l) => lines.push(...l);
  const primary = types[0] ?? 'web-app';
  const needs = [
    ...types.flatMap((t) => (sch.needs.needs[t] ?? []).map((n) => ({ ...n, projectType: t }))),
    ...features.flatMap((f) => (sch.needs.features?.[f] ?? []).map((n) => ({ ...n, projectType: `feature:${f}` }))),
  ];
  const seen = new Set();
  const used = new Set(); // spread: an entry is a candidate for one need only, so the library isn't one source repeated
  const perNeed = needs.map((n) => {
    const { results } = searchCatalog(entries, sch.taxonomy, n.query, { limit: limit * 4, now });
    const typed = results.filter((r) => n.types.includes(r.entry.reference_type));
    const ranked = typed.length ? typed : results;
    const fresh = ranked.filter((r) => !used.has(r.entry.id)).slice(0, limit);
    fresh.forEach((r) => used.add(r.entry.id));
    return { ...n, candidates: fresh };
  });
  push(`# Reference selection: <product>`, '',
    `> Generated by \`ship-anything refs brief\` on ${date}. Candidates below come from catalog METADATA ONLY and are **not inspected**.`,
    `> The reference-researcher must run live discovery, the reference-inspector must open the best candidates, and every placeholder line below must be replaced before design starts (\`ship-anything refs lint-brief\` enforces this).`,
    `> Request: ${describe || '(none given)'}`, '');
  push('## Live discovery log', '',
    '| Date | Query or source | Tool | Result / limitation |', '|---|---|---|---|',
    `| ${date} | catalog search per need (below) | \`ship-anything refs search\` | metadata candidates only |`,
    `| | ${FILL}: live web search, Inspo MCP if installed, design galleries (human-browse-only sources noted) | | |`, '');
  push('## Project category', '', `- Router project type(s): ${types.length ? types.join(', ') : '(none matched)'}${features.length ? `; features: ${features.join(', ')}` : ''}.`, `- ${FILL}: one sentence on what the product is and who uses it.`, '');
  push('## Required pages', '', `- ${FILL}: list every page/screen the product needs.`, '');
  push('## Important user journeys', '', `- ${FILL}: the 3–5 journeys that decide whether the product is good.`, '');
  push('## Visual direction', '', `- ${FILL}: the direction the references support (hand to design-director; DESIGN.md owns the final system).`, '');
  const bucket = { app: [], site: [], comp: [], motion: [], mobile: [] };
  for (const n of perNeed) {
    const g = n.candidates[0]?.entry && sch.taxonomy.categories[n.candidates[0].entry.category]?.group;
    const k = /mobile|handheld|tablet/i.test(n.need) ? 'mobile' : g === 'motion' || n.types[0] === 'motion-reference' ? 'motion' : g === 'component' || n.types[0] === 'component-reference' ? 'comp' : n.types.includes('marketing-site') && !n.types.includes('production-app') ? 'site' : 'app';
    bucket[k].push(n);
  }
  const fmt = (list, title) => {
    push(`## ${title}`, '');
    if (!list.length) { push(`- ${FILL}: none needed for this project type, or say why none were found.`, ''); return; }
    for (const n of list) {
      push(`### Need: ${n.need}`, '');
      if (!n.candidates.length) push(`- No catalog candidates. ${FILL}: live discovery.`);
      for (const r of n.candidates) {
        const e = r.entry; const first = !seen.has(e.id); seen.add(e.id);
        push(`- **${e.name}** (${e.id}) · ${e.reference_type} · access: ${e.access} · ${e.inspection_status} · score ${r.total}${first ? '' : ' (also listed above)'}`, `  - ${e.url}`);
      }
      push(`- Selected: ${FILL} (name each chosen reference, then \`inspected: browser\` | \`inspected: docs\` | \`inspected: no\`, the analysis path, and the one thing it teaches)`, '');
    }
  };
  fmt(bucket.site, 'Relevant reference websites');
  fmt(bucket.app, 'Relevant application references');
  fmt(bucket.comp, 'Relevant component references');
  fmt(bucket.motion, 'Relevant motion references');
  fmt(bucket.mobile, 'Relevant mobile references');
  push('## Scoring of inspected candidates', '',
    'Score 0–4. Don\'t rank by popularity or awards: an award-winning site is not automatically a good dashboard reference.', '',
    '| Reference | Type | Relevance | Visual quality | Functional similarity | Evidence | Technical relevance | Accessibility | Responsive | Recency | Source reliability | Verdict |',
    '|---|---|---|---|---|---|---|---|---|---|---|---|',
    `| ${FILL} | | | | | | | | | | | |`, '');
  push('## Patterns selected', '', `- ${FILL}: pattern → source reference → why it fits this product.`, '');
  push('## Patterns rejected', '', `- ${FILL}: pattern → reference → why it doesn't fit (or is too close to copying).`, '');
  push('## Implementation implications', '', `- ${FILL}: Observed → Lesson → Do / Don't, for the layout, workflow, components and motion.`, '');
  push('## Originality requirements', '', `- ${FILL}: what makes this product's identity its own; which things must not be copied (names, brand, layout wholesale, assets, copy).`, '');
  return { markdown: lines.join('\n') + '\n', perNeed };
}

/**
 * Lint a filled-in brief: sections present, no placeholders, and an honest evidence record.
 * Counts DISTINCT selected references (the same reference chosen for several needs is one).
 * Evidence levels: `inspected: browser` (opened live), `inspected: docs` (official docs/README/walkthrough
 * only), `inspected: no`. The old `yes` is rejected as ambiguous. At least 3 distinct references need
 * browser or docs evidence with an analysis path; at least 1 must be browser-inspected; fewer than 2
 * browser-inspected needs an `Evidence limits:` line saying what could not be observed.
 */
/** Paths like analyses/<id>.md named on Selected lines (to cross-check the files themselves). */
export function analysisPaths(text) {
  const out = new Set();
  for (const m of text.matchAll(/^- Selected: (.+)$/gm)) for (const p of m[1].matchAll(/analyses\/[A-Za-z0-9._-]+\.md/g)) out.add(p[0]);
  return [...out];
}

export function lintBrief(text) {
  const problems = [];
  const heads = [...text.matchAll(/^## (.+)$/gm)].map((m) => m[1].trim());
  for (const s of BRIEF_SECTIONS) if (!heads.includes(s)) problems.push(`missing section "## ${s}"`);
  const fills = text.split('\n').map((l, i) => [l, i + 1]).filter(([l]) => l.includes(FILL));
  for (const [, n] of fills.slice(0, 8)) problems.push(`line ${n}: unresolved "${FILL}" placeholder`);
  if (fills.length > 8) problems.push(`...and ${fills.length - 8} more placeholders`);
  const lines = [...text.matchAll(/^- Selected: (.+)$/gm)].map((m) => m[1]);
  const refs = new Map();
  for (const l of lines) {
    for (const part of l.split(/;\s*(?=[^;]*inspected:)/)) {
      const name = part.split(/,?\s*inspected:/i)[0].replace(/\*\*/g, '').trim().toLowerCase();
      const lvl = /inspected:\s*(browser|yes|docs|no)\b/i.exec(part)?.[1]?.toLowerCase();
      if (!name) continue;
      if (!lvl) { problems.push(`"${name}": a Selected entry must state inspected: browser | docs | no`); continue; }
      if (lvl === 'yes') { problems.push(`"${name}": "inspected: yes" is ambiguous. Say "inspected: browser" (opened live) or "inspected: docs" (documentation or README only)`); continue; }
      const evidence = /analyses\/|\.md|inspection\.json|https?:\/\//i.test(part);
      const cur = refs.get(name) ?? { level: 'no', evidence: false };
      const rank = { no: 0, docs: 1, browser: 2 };
      if (rank[lvl] > rank[cur.level]) refs.set(name, { level: lvl, evidence });
      else refs.set(name, cur);
    }
  }
  const all = [...refs.entries()];
  const backed = all.filter(([, r]) => r.level !== 'no' && r.evidence);
  const browser = backed.filter(([, r]) => r.level === 'browser');
  for (const [n, r] of all) if (r.level !== 'no' && !r.evidence) problems.push(`"${n}": inspected: ${r.level} needs an analysis path or evidence reference`);
  if (backed.length < 3) problems.push(`${backed.length} distinct reference(s) with browser or docs evidence (need at least 3 distinct references; counted by name, so one reference chosen for several needs counts once)`);
  if (backed.length > 7) problems.push(`${backed.length} distinct references selected; prefer 3-7 strong, complementary ones`);
  if (backed.length >= 3 && browser.length < 1) problems.push('no selected reference was opened in a browser (inspected: browser); docs-only evidence is not enough for a visual direction');
  if (backed.length >= 3 && browser.length < 2 && !/^\s*-?\s*Evidence limits:/im.test(text)) problems.push('fewer than 2 browser-inspected references: add an "Evidence limits:" line saying what could not be observed and which decisions are lower-confidence');
  return problems;
}
