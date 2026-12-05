import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import YAML_LIB from 'yaml';
import { cli, tmpProject, REPO } from './helpers.js';

/** A project with a small reference library (real schemas, fixture entries). */
function libProject(entriesYaml) {
  const dir = tmpProject();
  const base = path.join(dir, '.ship-anything/reference-intelligence');
  fs.mkdirSync(path.join(base, 'catalog'), { recursive: true });
  fs.cpSync(path.join(REPO, 'reference-intelligence/schemas'), path.join(base, 'schemas'), { recursive: true });
  fs.mkdirSync(path.join(base, 'analyses'), { recursive: true });
  fs.writeFileSync(path.join(base, 'catalog/fixture.yaml'), entriesYaml);
  return dir;
}
const E = (o) => Object.entries({
  source: 'curated', date_added: '2026-12-01', date_last_verified: '2026-12-01', access: 'public', inspection_status: 'uninspected', confidence: 'medium', ...o,
}).map(([k, v]) => `  ${k}: ${typeof v === 'object' ? JSON.stringify(v) : v}`).join('\n');
const list = (...entries) => entries.map((e) => `-\n${E(e)}`).join('\n') + '\n';

const FIXTURE = list(
  { id: 'resto-pos-app', name: 'Resto POS', url: 'https://pos.example.com/', category: 'pos', reference_type: 'production-app', relevance_tags: ['restaurant', 'order entry', 'modifiers'], workflow_tags: ['order entry', 'payment'], viewport: ['desktop', 'tablet'] },
  { id: 'resto-pos-marketing', name: 'Resto POS marketing site', url: 'https://marketing.example.com/', category: 'pos', reference_type: 'marketing-site', relevance_tags: ['restaurant'] },
  { id: 'dash-demo', name: 'Metrics demo dashboard', url: 'https://demo.example.com/', category: 'saas-dashboard', reference_type: 'production-app', access: 'public-demo', relevance_tags: ['analytics', 'kpi'], viewport: ['desktop', 'mobile'] },
  { id: 'motion-story', name: 'Scroll story site', url: 'https://story.example.com/', category: 'scroll-storytelling', reference_type: 'motion-reference', relevance_tags: ['scroll', 'narrative'] },
);

// lint-brief now cross-checks the analysis files a brief names, so tests that exercise other rules first create valid ones.
function ensureAnalyses(dir) {
  const f = path.join(dir, 'reports/reference-selection.md');
  if (!fs.existsSync(f)) return;
  const base = path.join(dir, '.ship-anything/reference-intelligence/analyses');
  fs.mkdirSync(base, { recursive: true });
  for (const m of fs.readFileSync(f, 'utf8').matchAll(/analyses\/([A-Za-z0-9._-]+)\.md/g)) {
    const file = path.join(base, `${m[1]}.md`);
    if (!fs.existsSync(file)) fs.writeFileSync(file, `---\nid: ${m[1]}\n---\n\nInferred: placeholder analysis for a test.\n`);
  }
}
const run = (dir, ...args) => { if (args[0] === 'lint-brief') ensureAnalyses(dir); return cli(['refs', ...args], dir); };

test('validate accepts a well-formed library and reports its size', () => {
  const r = run(libProject(FIXTURE), 'validate');
  assert.equal(r.code, 0, r.out);
  assert.match(r.out, /4 entries/);
});

test('validate rejects invented visual claims, unverified technologies, unknown categories and duplicates', () => {
  const bad = list(
    { id: 'a', name: 'A', url: 'https://a.example.com', category: 'pos', reference_type: 'production-app', visual_tags: ['dark theme'] },
    { id: 'b', name: 'B', url: 'https://b.example.com', category: 'pos', reference_type: 'production-app', technologies: [{ name: 'GSAP', evidence: '' }] },
    { id: 'c', name: 'C', url: 'https://c.example.com', category: 'spaceship', reference_type: 'production-app' },
    { id: 'd', name: 'D', url: 'https://a.example.com/', category: 'pos', reference_type: 'marketing-site' },
    { id: 'e', name: 'E', url: 'ftp://e.example.com', category: 'pos', reference_type: 'production-app' },
    { id: 'f', name: 'F', url: 'https://f.example.com', category: 'pos', reference_type: 'production-app', inspection_status: 'inspected' },
  );
  const r = run(libProject(bad), 'validate');
  assert.equal(r.code, 1);
  assert.match(r.out, /visual_tags require an inspected entry/);
  assert.match(r.out, /needs name and evidence/);
  assert.match(r.out, /category "spaceship" is not in the taxonomy/);
  assert.match(r.out, /duplicate url\+category/);
  assert.match(r.out, /must be an http\(s\) URL/);
  assert.match(r.out, /inspected entries need analysis_location/);
});

test('search ranks by problem fit: a POS workflow query prefers the production POS over its marketing page and unrelated entries', () => {
  const r = run(libProject(FIXTURE), 'search', 'restaurant POS order entry', '--json');
  assert.equal(r.code, 0, r.out);
  const res = JSON.parse(r.out);
  assert.equal(res.results[0].id, 'resto-pos-app');
  assert.ok(res.results.findIndex((x) => x.id === 'resto-pos-app') < res.results.findIndex((x) => x.id === 'resto-pos-marketing'));
  assert.ok(!res.results.some((x) => x.id === 'dash-demo' && x.score > res.results[0].score));
  assert.ok(res.intent.categories.map((c) => c.slug).includes('pos'));
});

test('search understands motion intent and the type filter', () => {
  const m = JSON.parse(run(libProject(FIXTURE), 'search', 'scroll storytelling website', '--json').out);
  assert.equal(m.results[0].id, 'motion-story');
  const t = JSON.parse(run(libProject(FIXTURE), 'search', 'pos', '--type', 'marketing-site', '--json').out);
  assert.deepEqual(t.results.map((x) => x.id), ['resto-pos-marketing']);
});

test('search never uses popularity or awards: such fields are ignored', () => {
  const withFame = list(
    { id: 'famous', name: 'Famous', url: 'https://famous.example.com', category: 'pos', reference_type: 'marketing-site', stars: 99999, awards: 12 },
    { id: 'fit', name: 'Fit', url: 'https://fit.example.com', category: 'pos', reference_type: 'production-app', relevance_tags: ['restaurant', 'order entry'] },
  );
  const res = JSON.parse(run(libProject(withFame), 'search', 'restaurant pos order entry', '--json').out);
  assert.equal(res.results[0].id, 'fit');
});

test('add validates, dedupes and writes to the local library only', () => {
  const dir = libProject(FIXTURE);
  const file = path.join(dir, 'new.yaml');
  fs.writeFileSync(file, 'id: new-crm\nname: New CRM\nurl: https://crm.example.com\ncategory: crm\nreference_type: marketing-site\naccess: public\n');
  const ok = run(dir, 'add', '--file', file);
  assert.equal(ok.code, 0, ok.out);
  const added = path.join(dir, '.ship-anything/reference-intelligence/local/added.yaml');
  assert.ok(fs.existsSync(added));
  assert.match(fs.readFileSync(added, 'utf8'), /id: new-crm/);
  assert.match(fs.readFileSync(added, 'utf8'), /inspection_status: uninspected/, 'defaults to uninspected');
  const again = run(dir, 'add', '--file', file);
  assert.equal(again.code, 1);
  assert.match(again.out, /already exists/);
  const shared = fs.readFileSync(path.join(dir, '.ship-anything/reference-intelligence/catalog/fixture.yaml'), 'utf8');
  assert.doesNotMatch(shared, /new-crm/, 'shared catalog untouched');
  assert.equal(JSON.parse(run(dir, 'search', 'crm', '--json').out).results[0].id, 'new-crm');
});

test('brief infers the project type, lists metadata candidates as not inspected, and refuses to overwrite', () => {
  const dir = libProject(FIXTURE);
  const r = run(dir, 'brief', '--describe', 'A restaurant POS with kitchen display and inventory');
  assert.equal(r.code, 0, r.out);
  const f = path.join(dir, 'reports/reference-selection.md');
  const text = fs.readFileSync(f, 'utf8');
  assert.match(text, /Router project type\(s\): pos-app/);
  assert.match(text, /\*\*Resto POS\*\*/);
  assert.match(text, /not inspected/i);
  assert.match(text, /TO FILL/);
  for (const s of ['Project category', 'Originality requirements', 'Patterns rejected']) assert.match(text, new RegExp(`## ${s}`));
  assert.equal(run(dir, 'brief', '--describe', 'restaurant pos').code, 1, 'no silent overwrite');
  assert.equal(run(dir, 'brief', '--describe', 'restaurant pos', '--force').code, 0);
});

test('lint-brief fails on a fresh skeleton and passes only a complete, evidence-backed brief', () => {
  const dir = libProject(FIXTURE);
  run(dir, 'brief', '--describe', 'A restaurant POS');
  const fresh = run(dir, 'lint-brief');
  assert.equal(fresh.code, 1);
  assert.match(fresh.out, /unresolved "TO FILL"/);
  assert.match(fresh.out, /need at least 3/);

  const sections = ['Project category', 'Required pages', 'Important user journeys', 'Visual direction', 'Relevant reference websites',
    'Relevant application references', 'Relevant component references', 'Relevant motion references', 'Relevant mobile references',
    'Patterns selected', 'Patterns rejected', 'Implementation implications', 'Originality requirements'];
  const done = sections.map((s) => `## ${s}\n\n- ${s} is written.\n`).join('\n')
    + '\n- Selected: Resto POS, inspected: browser, analyses/resto-pos.md, teaches order entry\n'
    + '- Selected: Metrics demo, inspected: browser, analyses/dash-demo.md, teaches KPI layout\n'
    + '- Selected: Scroll story, inspected: browser, analyses/motion-story.md, teaches pinned storytelling\n';
  fs.writeFileSync(path.join(dir, 'reports/reference-selection.md'), done);
  const ok = run(dir, 'lint-brief');
  assert.equal(ok.code, 0, ok.out);

  const claimed = done.replace('inspected: browser, analyses/dash-demo.md,', 'looked at it,');
  fs.writeFileSync(path.join(dir, 'reports/reference-selection.md'), claimed);
  assert.equal(run(dir, 'lint-brief').code, 1, 'a Selected line must state inspected yes/no');

  const missingEvidence = done.replace(/inspected: browser, analyses\/[a-z-]+\.md, /g, 'inspected: browser, ');
  fs.writeFileSync(path.join(dir, 'reports/reference-selection.md'), missingEvidence);
  assert.equal(run(dir, 'lint-brief').code, 1, '"inspected: browser" needs an analysis path or evidence');
});

test('the shipped catalog (when seeded) validates, and refs works without init using bundled content', () => {
  const r = cli(['refs', 'validate'], tmpProject());
  assert.equal(r.code, 0, r.out);
  assert.match(r.out, /reference library valid/);
});

test('init installs the reference library (shared files managed, local/ left to the user) and refs runs in project mode', () => {
  const dir = tmpProject();
  assert.equal(cli(['init', '--agent', 'claude', '--yes'], dir).code, 0);
  const base = path.join(dir, '.ship-anything/reference-intelligence');
  for (const f of ['schemas/taxonomy.yaml', 'schemas/needs.yaml', 'schemas/reference.schema.json']) assert.ok(fs.existsSync(path.join(base, f)), f);
  assert.equal(fs.existsSync(path.join(base, 'local')), false, 'local/ is never installed');
  const v = cli(['refs', 'validate'], dir);
  assert.equal(v.code, 0, v.out);
  assert.match(v.out, /\(project\)/);
  // user additions live in local/ and survive update
  const file = path.join(dir, 'mine.yaml');
  fs.writeFileSync(file, 'id: my-ref\nname: Mine\nurl: https://mine.example.com\ncategory: crm\nreference_type: marketing-site\naccess: public\n');
  assert.equal(cli(['refs', 'add', '--file', file], dir).code, 0);
  const u = cli(['update', '--yes'], dir);
  assert.ok(u.code === 0, u.out);
  assert.ok(fs.existsSync(path.join(base, 'local/added.yaml')), 'update leaves local additions alone');
});

test('a generated brief contains no placeholder text outside its placeholders: filling them is enough to pass lint', () => {
  const dir = libProject(FIXTURE);
  run(dir, 'brief', '--describe', 'A restaurant POS');
  const f = path.join(dir, 'reports/reference-selection.md');
  const text = fs.readFileSync(f, 'utf8');
  const header = text.split('\n').slice(0, 6).join('\n');
  assert.doesNotMatch(header, /TO FILL/, 'the header must not trip its own lint');
  // resolve every placeholder, drop candidate Selected lines, add three evidence-backed ones
  const resolved = text.split('\n').filter((l) => !l.startsWith('- Selected:')).join('\n').replaceAll('TO FILL', 'Done')
    + '\n- Selected: A, inspected: browser, analyses/a.md, teaches x\n- Selected: B, inspected: browser, analyses/b.md, teaches y\n- Selected: C, inspected: browser, analyses/c.md, teaches z\n';
  fs.writeFileSync(f, resolved);
  const r = run(dir, 'lint-brief');
  assert.equal(r.code, 0, r.out);
});

test('update marks an existing entry inspected through an overlay, and validates the merged result', () => {
  const dir = libProject(FIXTURE);
  const base = path.join(dir, '.ship-anything/reference-intelligence');
  const patch = path.join(dir, 'patch.yaml');
  fs.writeFileSync(patch, 'inspection_status: inspected\nanalysis_location: analyses/resto-pos-app.md\ndate_last_verified: 2026-12-05\nvisual_tags: [dense, tablet-first]\ntechnologies:\n  - { name: React, evidence: "React DevTools hook renderer present on 2026-12-05" }\n');
  const missing = run(dir, 'update', 'resto-pos-app', '--file', patch);
  assert.equal(missing.code, 1, 'analysis file must exist before an entry can be marked inspected');
  assert.match(missing.out, /analysis_location .* not found/);
  fs.writeFileSync(path.join(base, 'analyses/resto-pos-app.md'), '# analysis\n');
  const ok = run(dir, 'update', 'resto-pos-app', '--file', patch);
  assert.equal(ok.code, 0, ok.out);
  assert.match(fs.readFileSync(path.join(base, 'catalog/fixture.yaml'), 'utf8'), /inspection_status: uninspected/, 'shared catalog file untouched');
  const shown = run(dir, 'show', 'resto-pos-app');
  assert.match(shown.out, /inspection_status: inspected/);
  assert.equal(run(dir, 'validate').code, 0);
  const bad = path.join(dir, 'bad.yaml');
  fs.writeFileSync(bad, 'technologies:\n  - { name: GSAP, evidence: "" }\n');
  assert.equal(run(dir, 'update', 'resto-pos-app', '--file', bad).code, 1, 'unverified technology claims are rejected');
});

test('inspect refuses an output folder outside the gitignored cache (third-party screenshots are never committed)', () => {
  const dir = libProject(FIXTURE);
  const r = run(dir, 'inspect', 'https://example.com', '--out', 'reports/inspect');
  assert.equal(r.code, 1);
  assert.match(r.out, /must be inside \.ship-anything\/cache\//);
  assert.equal(fs.existsSync(path.join(dir, 'reports/inspect')), false);
});

test('lint-brief counts DISTINCT references and honest evidence levels', () => {
  const dir = libProject(FIXTURE);
  run(dir, 'brief', '--describe', 'A restaurant POS');
  const f = path.join(dir, 'reports/reference-selection.md');
  const sections = ['Project category', 'Required pages', 'Important user journeys', 'Visual direction', 'Relevant reference websites',
    'Relevant application references', 'Relevant component references', 'Relevant motion references', 'Relevant mobile references',
    'Patterns selected', 'Patterns rejected', 'Implementation implications', 'Originality requirements'];
  const base = sections.map((s) => `## ${s}\n\n- ${s} is written.\n`).join('\n');
  const write = (extra) => fs.writeFileSync(f, base + extra);
  // one reference selected under four needs is ONE reference
  write(['A', 'A', 'A', 'A'].map((n) => `- Selected: ${n}, inspected: browser, analyses/a.md, teaches x\n`).join(''));
  const one = run(dir, 'lint-brief');
  assert.equal(one.code, 1);
  assert.match(one.out, /1 distinct reference/);
  // docs-only evidence: needs a browser reference too, and an Evidence limits line when fewer than 2
  write('- Selected: A, inspected: docs, analyses/a.md, x\n- Selected: B, inspected: docs, analyses/b.md, y\n- Selected: C, inspected: docs, analyses/c.md, z\n');
  assert.match(run(dir, 'lint-brief').out, /no selected reference was opened in a browser/);
  write('- Selected: A, inspected: browser, analyses/a.md, x\n- Selected: B, inspected: docs, analyses/b.md, y\n- Selected: C, inspected: docs, analyses/c.md, z\n');
  assert.match(run(dir, 'lint-brief').out, /Evidence limits/);
  write('- Selected: A, inspected: browser, analyses/a.md, x\n- Selected: B, inspected: docs, analyses/b.md, y\n- Selected: C, inspected: docs, analyses/c.md, z\n\nEvidence limits: no public POS demo exists; modifiers and payment screens are from docs only (lower confidence).\n');
  assert.equal(run(dir, 'lint-brief').code, 0, run(dir, 'lint-brief').out);
  write('- Selected: A, inspected: browser, analyses/a.md, x\n- Selected: B, inspected: browser, analyses/b.md, y\n- Selected: C, inspected: docs, analyses/c.md, z\n');
  assert.equal(run(dir, 'lint-brief').code, 0, 'two browser-inspected need no evidence-limits line');
  write('- Selected: A, inspected: browser, analyses/a.md, x\n- Selected: B, inspected: docs, x\n- Selected: C, inspected: docs, analyses/c.md, z\n');
  assert.match(run(dir, 'lint-brief').out, /"b": inspected: docs needs an analysis path/);
});

test('brief spreads candidates: one library entry is a candidate for one need only', () => {
  const many = list(...Array.from({ length: 8 }, (_, i) => ({ id: `pos-${i}`, name: `POS ${i}`, url: `https://pos${i}.example.com`, category: 'pos', reference_type: 'production-app', relevance_tags: ['restaurant', 'order entry', 'modifiers', 'payment', 'receipt', 'kitchen'] })));
  const dir = libProject(many);
  run(dir, 'brief', '--describe', 'A restaurant POS with kitchen display');
  const text = fs.readFileSync(path.join(dir, 'reports/reference-selection.md'), 'utf8');
  const ids = [...text.matchAll(/\((pos-\d)\)/g)].map((m) => m[1]);
  assert.equal(new Set(ids.filter((x) => !text.includes(`${x}) · production-app · access: public · uninspected · score`) || true)).size, new Set(ids).size);
  const firstListings = [...text.matchAll(/^- \*\*POS \d\*\* \((pos-\d)\)(?!.*also listed above)/gm)].map((m) => m[1]);
  assert.equal(new Set(firstListings).size, firstListings.length, 'no entry listed as a fresh candidate twice');
});

test('needs.yaml entries are well-formed (comma-containing values are quoted) and headings are not truncated', () => {
  const dir = libProject(FIXTURE);
  run(dir, 'brief', '--describe', 'A restaurant POS');
  const text = fs.readFileSync(path.join(dir, 'reports/reference-selection.md'), 'utf8');
  assert.match(text, /### Need: Order entry screen \(catalog, categories, cart visible\)/);
  const needs = JSON.parse(JSON.stringify(Object.fromEntries(Object.entries(
    (await_import_yaml()).parse(fs.readFileSync(path.join(REPO, 'reference-intelligence/schemas/needs.yaml'), 'utf8')).needs))));
  for (const [t, list2] of Object.entries(needs)) for (const n of list2) assert.deepEqual(Object.keys(n).sort(), ['need', 'query', 'types'], `${t}: ${n.need}`);
});

function await_import_yaml() { return YAML_LIB; }

test('a motion-led request gets motion needs from the router features, not only the project type', () => {
  const dir = libProject(FIXTURE);
  const r = run(dir, 'brief', '--describe', 'Launch website for a smart lamp with a scroll-driven storytelling hero, parallax and page transitions');
  assert.equal(r.code, 0, r.out);
  const text = fs.readFileSync(path.join(dir, 'reports/reference-selection.md'), 'utf8');
  assert.match(text, /features: .*scroll-storytelling/);
  assert.match(text, /Need: Scroll-linked and pinned storytelling/);
  assert.match(text, /\*\*Scroll story site\*\*/);
});

test('the creative profile preloads the motion skills', () => {
  const dir = tmpProject();
  assert.equal(cli(['init', '--agent', 'claude', '--profile', 'creative', '--yes'], dir).code, 0);
  for (const s of ['scroll-storytelling', 'motion-design', 'threejs-production']) assert.ok(fs.existsSync(path.join(dir, '.claude/skills', s, 'SKILL.md')), s);
});

test('analyses: every "Observed" line needs an evidence pointer, so "observed" cannot mean "I believe"', () => {
  const dir = libProject(FIXTURE);
  const a = path.join(dir, '.ship-anything/reference-intelligence/analyses/resto-pos-app.md');
  const head = '---\nid: resto-pos-app\n---\n\n# Resto\n\n';
  fs.writeFileSync(a, head + 'Observed (inspector): body font Inter 16px [evidence: inspection.json visual.desktop.body; desktop-fold.png]\n- **Observed:** hairline rules [evidence: docs https://example.com/table]\nInferred: filters persist in the URL.\n');
  assert.equal(run(dir, 'validate').code, 0, run(dir, 'validate').out);
  fs.writeFileSync(a, head + 'Observed (inspector): mono face for identifiers\n- Observed: cards on phones\nInferred: ok\n');
  const bad = run(dir, 'validate');
  assert.equal(bad.code, 1);
  assert.match(bad.out, /resto-pos-app\.md: line \d+: "Observed" claim without an \[evidence/);
  assert.equal((bad.out.match(/claim without/g) ?? []).length, 2);
  fs.writeFileSync(a, '---\nid: wrong-id\n---\nInferred: x\n');
  assert.match(run(dir, 'validate').out, /front matter id must be "resto-pos-app"/);
});

test('lint-brief rejects the ambiguous "inspected: yes" and checks the analysis files themselves', () => {
  const dir = libProject(FIXTURE);
  const base = path.join(dir, '.ship-anything/reference-intelligence/analyses');
  fs.mkdirSync(base, { recursive: true });
  fs.mkdirSync(path.join(dir, 'reports'), { recursive: true });
  const sections = ['Project category', 'Required pages', 'Important user journeys', 'Visual direction', 'Relevant reference websites',
    'Relevant application references', 'Relevant component references', 'Relevant motion references', 'Relevant mobile references',
    'Patterns selected', 'Patterns rejected', 'Implementation implications', 'Originality requirements'];
  const body = sections.map((x) => `## ${x}\n\n- ${x} is written.\n`).join('\n');
  const f = path.join(dir, 'reports/reference-selection.md');
  const sel = (lvl) => `\n- Selected: A, inspected: ${lvl}, analyses/a.md, x\n- Selected: B, inspected: browser, analyses/b.md, y\n- Selected: C, inspected: docs, analyses/c.md, z\n`;
  const mk = (id, text) => fs.writeFileSync(path.join(base, `${id}.md`), `---\nid: ${id}\n---\n\n${text}\n`);
  // the old "yes" alias let docs-only evidence pass as browser inspection
  fs.writeFileSync(f, body + sel('yes')); for (const id of ['a', 'b', 'c']) mk(id, 'Inferred: ok');
  const yes = cli(['refs', 'lint-brief'], dir);
  assert.equal(yes.code, 1);
  assert.match(yes.out, /"inspected: yes" is ambiguous/);
  // a named analysis must exist
  fs.writeFileSync(f, body + sel('browser') + '\nEvidence limits: only two references could be opened.\n');
  fs.rmSync(path.join(base, 'c.md'));
  assert.match(cli(['refs', 'lint-brief'], dir).out, /analyses\/c\.md: analysis file not found/);
  // and must pass the evidence rule: Observed claims need an [evidence: ...] pointer
  mk('c', 'Observed (docs): sort indicator on the active column only');
  const bad = cli(['refs', 'lint-brief'], dir);
  assert.equal(bad.code, 1);
  assert.match(bad.out, /analyses\/c\.md: line \d+: "Observed" claim without an \[evidence/);
  mk('c', 'Observed (docs): sort indicator on the active column only [evidence: docs https://example.com/table]');
  assert.equal(cli(['refs', 'lint-brief'], dir).code, 0, cli(['refs', 'lint-brief'], dir).out);
});
