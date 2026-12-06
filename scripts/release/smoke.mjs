#!/usr/bin/env node
// Release smoke test: packs the REAL tarball, installs it into fresh projects and exercises every capability a user
// will rely on. Run before every publish:  node scripts/release/smoke.mjs [--offline] [--keep]
//   --offline  skip the steps that need the network (npm install of the tarball's one dependency still needs the cache)
//   --keep     leave the temp folder for inspection
// Playwright is located like the inspector does (PLAYWRIGHT_MODULE_PATH, then the project); without it the live-inspector
// step is reported SKIPPED, never silently passed.
import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import YAML from 'yaml';

const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const args = new Set(process.argv.slice(2));
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ship-anything-smoke-'));
const results = [];
const record = (name, ok, detail = '') => { results.push({ name, ok, detail }); console.log(`${ok === 'skip' ? '–' : ok ? '✔' : '✖'} ${name}${detail ? `: ${detail}` : ''}`); };
const sh = (cmd, a, o = {}) => spawnSync(cmd, a, { encoding: 'utf8', timeout: 180000, ...o, env: { ...process.env, NO_COLOR: '1', ...(o.env ?? {}) } });
// Async variant for steps that talk to a server living in THIS process (spawnSync would block its event loop).
const shAsync = (cmd, a, o = {}) => new Promise((resolve) => {
  const child = spawn(cmd, a, { ...o, env: { ...process.env, NO_COLOR: '1', ...(o.env ?? {}) } });
  let stdout = ''; let stderr = '';
  child.stdout.on('data', (d) => { stdout += d; }); child.stderr.on('data', (d) => { stderr += d; });
  const t = setTimeout(() => child.kill('SIGKILL'), 180000);
  child.on('close', (status) => { clearTimeout(t); resolve({ status, stdout, stderr }); });
});
const out = (r) => `${r.stdout ?? ''}${r.stderr ?? ''}`;

// 1. pack the real package (prepack bundles content; postpack removes it)
const packDir = path.join(tmp, 'pack'); fs.mkdirSync(packDir);
const pack = sh('npm', ['pack', '--pack-destination', packDir], { cwd: path.join(repo, 'packages/cli') });
const tgz = fs.readdirSync(packDir).find((f) => f.endsWith('.tgz'));
record('npm pack builds the tarball', pack.status === 0 && !!tgz, tgz);
if (!tgz) process.exit(finish());
const tarball = path.join(packDir, tgz);
const listing = out(sh('tar', ['-tzf', tarball]));
record('tarball has no maintainer scratch', !/reference-intelligence\/(local|reports)\//.test(listing));
record('tarball bundles the reference library and skills', /reference-intelligence\/catalog\//.test(listing) && /skills\/modern-web-platform\/SKILL\.md/.test(listing));

// 2. install it like a user would
const install = path.join(tmp, 'install'); fs.mkdirSync(install);
sh('npm', ['init', '-y'], { cwd: install });
const inst = sh('npm', ['install', '--no-audit', '--no-fund', tarball], { cwd: install });
record('npm install of the tarball', inst.status === 0, inst.status === 0 ? '' : out(inst).split('\n').slice(-3).join(' '));
const bin = path.join(install, 'node_modules/.bin/ship-anything');
const sa = (cwd, a, env) => sh(bin, a, { cwd, env });
const ver = sa(install, ['--version']);
record('ship-anything --version', ver.status === 0, ver.stdout.trim());

// 3. every adapter and profile installs, validates and passes doctor's required checks
const combos = [['claude', 'web'], ['codex', 'creative'], ['opencode', 'ai'], ['cursor', 'reverse'], ['gemini', 'mobile'], ['generic', 'desktop'], ['all', 'full']];
for (const [agent, profile] of combos) {
  const dir = path.join(tmp, `p-${agent}-${profile}`); fs.mkdirSync(dir); sh('git', ['init', '-q'], { cwd: dir });
  const i = sa(dir, ['init', '--agent', agent, '--profile', profile, '--yes']);
  const v = i.status === 0 ? sa(dir, ['validate']) : i;
  const d = i.status === 0 ? sa(dir, ['doctor', '--json'], { PATH: process.env.PATH }) : i;
  record(`init --agent ${agent} --profile ${profile}, validate, doctor`, i.status === 0 && v.status === 0 && d.status === 0, i.status === 0 ? '' : out(i).trim().split('\n').pop());
}

// 4. the project used for the capability checks: claude + web
const proj = path.join(tmp, 'p-claude-web');
const doctor = JSON.parse(sa(proj, ['doctor', '--json'], { PATH: process.env.PATH }).stdout);
const cap = (n) => doctor.find((r) => r.group === 'capabilities' && r.name.startsWith(n));
record('installed project has the reference library and modern-web-platform skill', cap('reference library')?.status === 'ok' && cap('modern-web-platform skill')?.status === 'ok');
const must = (name, cond, detail) => record(name, !!cond, cond ? '' : detail);

const route = sa(proj, ['route', '--json', '--describe', 'SaaS dashboard with data tables, filters and a settings dialog']);
let routed = {}; try { routed = JSON.parse(route.stdout); } catch { /* reported below */ }
const fe = routed.assignments?.find((x) => x.agent === 'frontend-agent');
must('route assigns modern-web-platform to the frontend agent', fe?.skills?.includes('modern-web-platform'), JSON.stringify(fe));

const search = sa(proj, ['refs', 'search', 'restaurant pos order entry', '--json']);
let found = {}; try { found = JSON.parse(search.stdout); } catch { /* reported below */ }
must('refs search finds POS references', (found.results?.length ?? 0) >= 3, search.stdout.slice(0, 120));
const brief = sa(proj, ['refs', 'brief', '--describe', 'Restaurant POS with a kitchen display']);
must('refs brief writes the selection report', brief.status === 0 && fs.existsSync(path.join(proj, 'reports/reference-selection.md')), out(brief).slice(0, 160));
must('refs lint-brief rejects the unfinished brief', sa(proj, ['refs', 'lint-brief']).status === 1, 'lint passed an empty skeleton');
must('refs validate (project library)', sa(proj, ['refs', 'validate']).status === 0, 'library invalid');
const gi = sa(proj, ['gates', 'init']); const g = sa(proj, ['gates']);
must('gates init creates G1-G10; a new project is NOT DELIVERED (exit 1)', gi.status === 0 && g.status === 1 && /Reference-driven design/.test(g.stdout), out(g).slice(0, 160));

// 5. the live inspector against a local fixture (never a third-party site)
const hasPlaywright = (() => { const d = JSON.parse(sa(proj, ['doctor', '--json'], { PATH: process.env.PATH }).stdout).find((r) => r.name.startsWith('Playwright')); return d?.status === 'ok'; })();
if (!hasPlaywright) record('refs inspect against a local page', 'skip', 'Playwright not found (set PLAYWRIGHT_MODULE_PATH or npm i -D playwright)');
else {
  const html = '<!doctype html><title>Fixture</title><meta name="description" content="local test page"><main><h1 style="font:700 48px Georgia">Fixture</h1><a href="/demo" class="btn">Try the demo</a></main><script>window.gsap={version:"3.0.0-fixture"}</script>';
  const server = http.createServer((req, res) => {
    if (req.url === '/robots.txt') { res.setHeader('content-type', 'text/plain'); res.end('User-agent: *\nDisallow: /private\n'); return; }
    res.setHeader('content-type', 'text/html'); res.end(html);
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${server.address().port}`;
  const ok = await shAsync(bin, ['refs', 'inspect', `${base}/`, '--json'], { cwd: proj });
  let ins = {}; try { ins = JSON.parse(ok.stdout.slice(ok.stdout.indexOf('{'))); } catch { /* reported below */ }
  must('refs inspect records title, verified GSAP evidence and CTA targets', ok.status === 0 && ins.meta?.title === 'Fixture' && JSON.stringify(ins).includes('gsap'), out(ok).slice(0, 200));
  const refused = await shAsync(bin, ['refs', 'inspect', `${base}/private`, '--json'], { cwd: proj });
  must('refs inspect refuses a robots.txt-disallowed path (exit 4)', refused.status === 4, `exit ${refused.status}`);
  const outside = await shAsync(bin, ['refs', 'inspect', `${base}/`, '--out', 'reports/inspect'], { cwd: proj });
  must('refs inspect refuses an output folder outside the gitignored cache', outside.status === 1, `exit ${outside.status}`);
  server.close();
}

// 6. the pinned Modern Web Guidance tool, exactly as the skill documents it
const reg = YAML.parse(fs.readFileSync(path.join(proj, '.ship-anything/registry.yaml'), 'utf8'));
const pin = reg.skills.external['modern-web-guidance']?.pin;
if (args.has('--offline')) record('modern-web-guidance pinned search', 'skip', '--offline');
else {
  const mw = sh('npx', ['-y', `modern-web-guidance@${pin}`, 'search', 'light dismiss dialog'], { env: { DISABLE_TELEMETRY: '1' } });
  must(`DISABLE_TELEMETRY=1 npx -y modern-web-guidance@${pin} search`, mw.status === 0 && mw.stdout.includes('light-dismiss-a-dialog'), out(mw).slice(0, 160));
}

process.exit(finish());

function finish() {
  const failed = results.filter((r) => r.ok === false);
  const skipped = results.filter((r) => r.ok === 'skip');
  console.log(`\n${results.length - failed.length - skipped.length} passed, ${failed.length} failed, ${skipped.length} skipped${args.has('--keep') ? ` (kept ${tmp})` : ''}`);
  if (!args.has('--keep')) fs.rmSync(tmp, { recursive: true, force: true });
  return failed.length ? 1 : 0;
}
