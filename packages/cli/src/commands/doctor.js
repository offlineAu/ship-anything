import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { createRequire } from 'node:module';
import YAML from 'yaml';
import { ADAPTERS } from '../lib/adapters.js';
import { version, which } from '../lib/detect.js';
import { loadManifest } from '../lib/installer.js';
import { ui } from '../lib/ui.js';

const OPTIONAL_TOOLS = [
  ['docker', 'containers / infrastructure-agent'],
  ['ffmpeg', 'video-editing, sound-design, render verification'],
  ['ffprobe', 'video verification'],
  ['blender', 'blender-production (headless renders)'],
  ['python3', 'helper scripts, some upstream skills'],
  ['gh', 'GitHub research, CI inspection'],
  ['rtk', 'optional terminal-output compression (user-installed)'],
];

/** Where a Playwright package can be loaded from, in the order the inspector script tries. */
function findPlaywright(target) {
  const env = process.env.PLAYWRIGHT_MODULE_PATH;
  if (env) return fs.existsSync(env) ? { where: `PLAYWRIGHT_MODULE_PATH=${env}` } : { bad: env };
  const req = createRequire(path.join(target, 'noop.js'));
  for (const name of ['playwright', '@playwright/test', 'playwright-core']) {
    try { return { where: `${name} (${path.dirname(req.resolve(`${name}/package.json`)).replace(os.homedir(), '~')})` }; } catch { /* try the next */ }
  }
  return null;
}

/** A Chromium build in Playwright's browser cache (the inspector and e2e tests drive it). */
function findChromium() {
  const env = process.env.PLAYWRIGHT_BROWSERS_PATH;
  const dirs = env && env !== '0' ? [env]
    : os.platform() === 'darwin' ? [path.join(os.homedir(), 'Library/Caches/ms-playwright')]
      : os.platform() === 'win32' ? [path.join(process.env.LOCALAPPDATA ?? '', 'ms-playwright')]
        : [path.join(os.homedir(), '.cache/ms-playwright')];
  for (const d of dirs) {
    try { const hit = fs.readdirSync(d).find((n) => /^chromium(_headless_shell)?-\d+/.test(n)); if (hit) return hit; } catch { /* missing cache */ }
  }
  return null;
}

export async function run(args, opts) {
  const target = path.resolve(opts.cwd ?? process.cwd());
  const rows = [];
  const add = (group, name, status, detail) => rows.push({ group, name, status, detail });

  const [major] = process.versions.node.split('.').map(Number);
  add('required', 'Node.js', major >= 20 ? 'ok' : 'fail', `v${process.versions.node} (need ≥ 20)`);
  const git = version('git');
  add('required', 'git', git ? 'ok' : 'fail', git ?? 'not found on PATH');
  add('platform', 'OS', 'ok', `${os.platform()} ${os.release()} ${os.arch()}`);

  for (const [id, a] of Object.entries(ADAPTERS)) {
    if (id === 'generic') continue;
    const bin = a.bin.find((b) => which(b));
    const v = bin ? version(bin) : null;
    add('agents', a.label, bin ? 'ok' : 'info', bin ? (v ?? `${bin} (version unknown)`) : 'not installed (optional)');
  }

  const manifest = loadManifest(target);
  const installed = manifest.agents ?? [];
  if (!installed.length) add('project', 'installation', 'info', 'not initialised here — run `ship-anything init`');
  else {
    add('project', 'installation', 'ok', `agents: ${installed.join(', ')} · ${Object.keys(manifest.files).length} managed files`);
    for (const dir of new Set(installed.map((i) => ADAPTERS[i]?.skillsDir).filter(Boolean))) {
      const abs = path.join(target, dir);
      const n = fs.existsSync(abs) ? fs.readdirSync(abs).filter((d) => fs.existsSync(path.join(abs, d, 'SKILL.md'))).length : 0;
      add('project', dir, n ? 'ok' : 'fail', `${n} skills`);
    }
    for (const f of ['.ship-anything/config.yaml', '.ship-anything/registry.yaml']) {
      try { YAML.parse(fs.readFileSync(path.join(target, f), 'utf8')); add('project', f, 'ok', 'valid YAML'); }
      catch (e) { add('project', f, 'fail', e.code === 'ENOENT' ? 'missing' : e.message.split('\n')[0]); }
    }
  }

  // Capabilities added by recent releases: what each needs, and how to fix it. Missing ones are advice, never failures.
  const cap = (name, ok, good, fix) => add('capabilities', name, ok ? 'ok' : 'warn', ok ? good : fix);
  cap('modern-web-guidance (Node ≥ 22)', major >= 22, `Node ${process.versions.node}: \`npx -y modern-web-guidance@<pin>\` can run`, `Node ${process.versions.node} is too old for the tool; the skill falls back to MDN/web.dev via library-docs-lookup (upgrade to Node 22+ to use it)`);
  const tel = String(process.env.DISABLE_TELEMETRY ?? '').toLowerCase();
  cap('DISABLE_TELEMETRY', tel === '1' || tel === 'true', 'set: upstream tool telemetry is off in this shell', 'not set here. The skill prefixes every command with it, but export it in your shell profile too (the tool sends agent-written search queries to Google otherwise)');
  const pw = findPlaywright(target);
  cap('Playwright (refs inspect, e2e)', !!pw && !pw.bad, pw?.where ?? '', pw?.bad ? `PLAYWRIGHT_MODULE_PATH points at a missing path: ${pw.bad}` : 'not found from here: run `npm i -D playwright` (or @playwright/test) in the project, or set PLAYWRIGHT_MODULE_PATH to an existing install');
  const chromium = findChromium();
  cap('Chromium for Playwright', !!chromium, `${chromium} in the Playwright cache`, 'no Chromium build found: run `npx playwright install chromium`');
  cap('craft-anything-cli (default analysis engine)', !!which('craft-anything-cli'), `${which('craft-anything-cli')} (pin v0.7.0; MCP: \`claude mcp add --scope user --transport stdio craft-anything -- craft-anything-cli mcp --clean-room\`)`, 'not on PATH: build tag v0.7.0 with `cargo install --locked --path apps/craft-anything-cli`; the reverse-engineering skills fall back to manual tools');
  cap('npx / npm', !!which('npx'), `${version('npm') ?? 'npm'} on PATH`, 'npx not found: needed by the pinned tools (modern-web-guidance) and `ship-anything` itself');
  if (installed.length) {
    const lib = path.join(target, '.ship-anything/reference-intelligence/schemas/taxonomy.yaml');
    cap('reference library', fs.existsSync(lib), 'installed (run `ship-anything refs validate`)', 'not installed in this project: run `ship-anything update` to add it');
    const hasMwp = ['.claude/skills', '.agents/skills', '.ship-anything/skills'].some((d) => fs.existsSync(path.join(target, d, 'modern-web-platform', 'SKILL.md')));
    cap('modern-web-platform skill', hasMwp, 'installed', 'not installed in this project: run `ship-anything update` (it needs a CLI version ≥ 0.1.5)');
  }

  for (const [bin, why] of OPTIONAL_TOOLS) {
    const p = which(bin);
    add('optional', bin, p ? 'ok' : 'info', p ? why : `not found — needed only for ${why}`);
  }

  if (opts.json) { console.log(JSON.stringify(rows, null, 2)); }
  else {
    ui.heading('ship-anything doctor');
    let group = '';
    for (const r of rows) {
      if (r.group !== group) { group = r.group; ui.line(`\n${group}`); }
      const mark = { ok: '✔', fail: '✖', info: '·', warn: '!' }[r.status];
      ui.line(`  ${mark} ${r.name.padEnd(28)} ${r.detail}`);
    }
  }
  const failed = rows.filter((r) => r.status === 'fail');
  if (!opts.json) ui.line('');
  if (failed.length) { ui.error(`${failed.length} check(s) failed`); return 1; }
  if (!opts.json) ui.ok('all required checks passed');
  return 0;
}

export const help = `ship-anything doctor [--json] [--cwd <dir>]

Checks Node.js, git, installed coding agents, this project's SHIP ANYTHING installation
(skill directories, config/registry validity), the capabilities recent releases rely on
(Node 22 for modern-web-guidance, telemetry opt-out, Playwright and Chromium for refs inspect,
the reference library) and optional creative/infra tools. Missing capabilities print a fix as
advice (!); only Node and git are required. Never installs anything.`;
