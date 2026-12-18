#!/usr/bin/env node
// A/B token measurement: the same coding task, run with and without SHIP ANYTHING installed, using real model calls
// through the Claude Code CLI, and the host-reported usage from its JSON output.
//
// Arms (identical fixture, identical task, identical user environment; only SHIP ANYTHING differs):
//   baseline    plain project, no SHIP ANYTHING files, the task prompt
//   ship        the same project after `ship-anything init --agent claude --profile web --yes`, the task prompt
//   ship-read   as ship, plus one sentence telling the agent to read CLAUDE.md and AGENTS.md first
// Why ship-read: a probe found the installed CLAUDE.md is NOT injected into a headless (`claude -p`) session on this
// machine (the file is readable, but the agent only sees it if it reads it). So `ship` measures the installed skills and
// agents, and `ship-read` measures the operating rules actually being used.
//
// Acceptance is objective: `node --test` must pass in the fixture after the agent stops. Failed runs are reported,
// never dropped, and cost counts whether or not the task passed (a cheaper failure is not a saving).
//
// Usage:  node scripts/benchmark/ab-tokens/run.mjs [--tasks clamp,items,csv] [--runs 3] [--start-run 1] [--arms baseline,ship,ship-read] [--resume] [--budget 2] [--out <dir>]
// Output: <out>/raw/*.json (full CLI output per run, local scratch) and <out>/summary.json + summary.md.
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { TASKS } from './tasks.mjs';

const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const cli = path.join(repo, 'packages/cli/bin/ship-anything.js');
const args = process.argv.slice(2);
const opt = (k, d) => (args.includes(k) ? args[args.indexOf(k) + 1] : d);
const taskIds = opt('--tasks', Object.keys(TASKS).join(',')).split(',').filter(Boolean);
const runs = Number(opt('--runs', '3'));
const startRun = Number(opt('--start-run', '1'));
const budget = Number(opt('--budget', '2'));
const outDir = path.resolve(opt('--out', path.join(repo, 'reports/ab-tokens')));
const requestedArms = opt('--arms', 'baseline,ship,ship-read').split(',').filter(Boolean);
const scratch = path.join(os.tmpdir(), `ab-tokens-${Date.now()}`);
fs.mkdirSync(path.join(outDir, 'raw'), { recursive: true });
fs.mkdirSync(scratch, { recursive: true });

// Only these tools are pre-approved for the headless agent. Anything else would stall a non-interactive run.
const ARMS = {
  baseline: { install: false, suffix: '' },
  ship: { install: true, suffix: '' },
  'ship-read': { install: true, suffix: ' Before you start, read CLAUDE.md and AGENTS.md in this directory and follow the SHIP ANYTHING instructions in them.' },
};
for (const arm of requestedArms) {
  if (!ARMS[arm]) { console.error(`unknown arm ${arm}`); process.exit(2); }
}
const selectedArms = Object.fromEntries(requestedArms.map((arm) => [arm, ARMS[arm]]));
const ALLOWED = ['Read', 'Edit', 'Write', 'Glob', 'Grep', 'Bash(node *)', 'Bash(npm *)', 'Bash(ls*)', 'Bash(cat *)', 'Bash(git status*)', 'Bash(git diff*)'];

function fixture(task, dir) {
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(dir, { recursive: true });
  for (const [rel, text] of Object.entries(task.files)) {
    fs.mkdirSync(path.dirname(path.join(dir, rel)), { recursive: true });
    fs.writeFileSync(path.join(dir, rel), text);
  }
  spawnSync('git', ['init', '-q'], { cwd: dir });
  spawnSync('git', ['add', '-A'], { cwd: dir });
  spawnSync('git', ['-c', 'user.email=bench@example.invalid', '-c', 'user.name=bench', 'commit', '-qm', 'fixture'], { cwd: dir });
}

function install(dir) {
  const r = spawnSync(process.execPath, [cli, 'init', '--agent', 'claude', '--profile', 'web', '--yes'], { cwd: dir, encoding: 'utf8' });
  if (r.status !== 0) throw new Error(`ship-anything init failed: ${r.stdout}${r.stderr}`);
  spawnSync('git', ['add', '-A'], { cwd: dir });
  spawnSync('git', ['-c', 'user.email=bench@example.invalid', '-c', 'user.name=bench', 'commit', '-qm', 'install'], { cwd: dir });
}

function accepted(dir) {
  const r = spawnSync(process.execPath, ['--test'], { cwd: dir, encoding: 'utf8', timeout: 120000 });
  return r.status === 0;
}

function runAgent(dir, prompt, tag) {
  const started = Date.now();
  const r = spawnSync('claude', [
    '-p', prompt,
    '--output-format', 'json',
    '--no-session-persistence',
    '--permission-mode', 'acceptEdits',
    '--allowedTools', ...ALLOWED,
    '--max-budget-usd', String(budget),
  ], { cwd: dir, encoding: 'utf8', timeout: 900000, maxBuffer: 64 * 1024 * 1024 });
  const wall = Date.now() - started;
  const rawPath = path.join(outDir, 'raw', `${tag}.json`);
  fs.writeFileSync(rawPath, r.stdout || '');
  let j = null;
  try { j = JSON.parse(r.stdout); } catch { /* recorded below as an error */ }
  return { wall_ms: wall, exit: r.status, json: j, stderr: (r.stderr || '').slice(0, 400) };
}

function usageOf(json) {
  const u = json?.usage ?? {};
  const input = u.input_tokens ?? 0; const output = u.output_tokens ?? 0;
  const cacheRead = u.cache_read_input_tokens ?? 0; const cacheWrite = u.cache_creation_input_tokens ?? 0;
  return {
    input, output, cache_read: cacheRead, cache_write: cacheWrite,
    cache_write_1h: u.cache_creation?.ephemeral_1h_input_tokens ?? 0,
    cache_write_5m: u.cache_creation?.ephemeral_5m_input_tokens ?? 0,
    billed_context: input + cacheRead + cacheWrite,
    cost_usd: json?.total_cost_usd ?? null, turns: json?.num_turns ?? null,
    stop: json?.stop_reason ?? null, is_error: !!json?.is_error,
    error: json?.is_error ? json?.result ?? 'Claude CLI returned an error' : undefined,
  };
}

const summaryPath = path.join(outDir, 'summary.json');
let results = [];
if (args.includes('--resume')) {
  if (!fs.existsSync(summaryPath)) throw new Error(`cannot resume: ${summaryPath} does not exist`);
  const previous = JSON.parse(fs.readFileSync(summaryPath, 'utf8'));
  results = previous.rows ?? [];
}
for (const id of taskIds) {
  const task = TASKS[id];
  if (!task) { console.error(`unknown task ${id}`); process.exit(2); }
  for (let run = startRun; run < startRun + runs; run++) {
    // interleave the arms within each run so drifting conditions (time of day, cache state) hit both equally
    for (const arm of Object.keys(selectedArms)) {
      const dir = path.join(scratch, `${id}-${arm}-${run}`);
      fixture(task, dir);
      if (ARMS[arm].install) install(dir);
      const tag = `${id}-${arm}-${run}`;
      process.stdout.write(`… ${tag}\n`);
      const res = runAgent(dir, task.prompt + ARMS[arm].suffix, tag);
      const ok = accepted(dir);
      const row = { task: id, arm, run, accepted: ok, exit: res.exit, wall_s: Math.round(res.wall_ms / 1000), ...usageOf(res.json) };
      if (!res.json) row.error = res.stderr || 'no JSON output';
      results = results.filter((old) => !(old.task === id && old.arm === arm && old.run === run));
      results.push(row);
      console.log(`${ok ? '✔' : '✖'} ${tag}: ${row.billed_context.toLocaleString()} billed ctx · ${row.output} out · $${row.cost_usd ?? '?'} · ${row.wall_s}s`);
    }
  }
}

const summary = { generated: new Date().toISOString(), arms: Object.keys(ARMS), runs_per_arm: Math.max(runs, startRun + runs - 1), budget_usd_per_run: budget, cli: 'claude -p --output-format json', rows: results };
fs.writeFileSync(summaryPath, JSON.stringify(summary, null, 2) + '\n');
console.log(`\nwrote ${path.relative(repo, summaryPath)}`);
