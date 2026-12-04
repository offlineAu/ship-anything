import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { findContentRoot } from '../lib/content.js';
import { ACCEPTANCE, evaluate, loadAcceptance, rerunnable } from '../lib/gates.js';
import { confirm, ui } from '../lib/ui.js';

const ICON = { PASS: '✔', FAIL: '✖', PENDING: '·', BLOCKED: '!', NOT_APPLICABLE: '–' };
const EXIT = { DELIVERED: 0, NOT_DELIVERED: 1, BLOCKED: 3, SELF_VERIFIED: 4 };

export async function run(args, opts) {
  const root = path.resolve(opts.cwd ?? process.cwd());
  if (args[0] === 'init') return init(root);

  const loaded = loadAcceptance(root);
  if (loaded.missing) { ui.error(`No ${ACCEPTANCE}. Create it with: ship-anything gates init`); return 1; }
  if (loaded.error) { ui.error(`${ACCEPTANCE} does not parse: ${loaded.error}`); return 1; }
  const result = evaluate(root, loaded.doc);

  if (opts.rerun) {
    const cmds = rerunnable(loaded.doc);
    const unique = [...new Set(cmds.map((c) => c.command))];
    if (!cmds.length) ui.info('No evidence commands are marked `rerun: true`.');
    else {
      ui.heading(`Re-running ${unique.length} recorded evidence command(s) (${cmds.length} checks)`);
      for (const c of unique) ui.line(`  ${c}`);
      const ok = opts.yes || await confirm(`Run these ${unique.length} command(s) in ${root}?`);
      if (!ok) {
        // A requested verification that didn't happen must not end in a DELIVERED verdict.
        ui.warn('Not re-run (no confirmation; pass --yes in non-interactive shells).');
        result.rerunSkipped = true;
        if (result.verdict === 'DELIVERED') result.verdict = 'NOT_DELIVERED';
      } else {
        for (const command of unique) {
          const r = spawnSync(command, { cwd: root, shell: true, encoding: 'utf8', timeout: 15 * 60 * 1000 });
          const code = r.status ?? 'timeout';
          ui[code === 0 ? 'ok' : 'error'](`${command} → exit ${code}`);
          if (code === 0) continue;
          for (const c of cmds.filter((x) => x.command === command)) {
            const g = result.gates.find((x) => x.id === c.gate); const ch = g?.checks.find((x) => x.id === c.check);
            if (ch) { ch.effective = 'FAIL'; ch.why.push(`re-run of "${command}" exited ${code} (recorded ${c.recorded})`); g.effective = 'FAIL'; }
          }
          result.verdict = 'NOT_DELIVERED';
        }
      }
    }
  }

  if (opts.json) { console.log(JSON.stringify(result, null, 2)); return EXIT[result.verdict]; }
  ui.heading(`acceptance gates → ${loaded.doc.product ?? root}`);
  for (const g of result.gates) {
    ui.line(`${ICON[g.effective] ?? '?'} ${g.title.padEnd(22)} ${g.effective}`);
    for (const c of g.checks) {
      if (c.effective === 'PASS' && !opts.verbose) continue;
      const declared = c.declared !== c.effective ? ` (declared ${c.declared})` : '';
      ui.line(`    ${ICON[c.effective] ?? '?'} ${c.check}${declared}${c.reason && c.effective !== 'PASS' ? ` — ${c.reason}` : ''}`);
      for (const w of c.why) ui.line(`        ↳ ${w}`);
    }
  }
  for (const w of result.warnings) ui.warn(w);
  if (result.verdict === 'SELF_VERIFIED') for (const w of result.reviewIssues) ui.warn(w);
  const label = result.rerunSkipped ? 'NOT DELIVERED: --rerun was requested but the commands were not executed' : { DELIVERED: 'DELIVERED: every gate passed with evidence and an independent review is on record', SELF_VERIFIED: 'SELF-VERIFIED: every gate has evidence, but no independent review is recorded. Not DELIVERED yet', BLOCKED: 'BLOCKED: no failures, but external blockers remain', NOT_DELIVERED: 'NOT DELIVERED: gates are failing or pending' }[result.verdict];
  (result.verdict === 'DELIVERED' ? ui.ok : result.verdict === 'BLOCKED' ? ui.warn : ui.error)(label);
  return EXIT[result.verdict];
}

function init(root) {
  const dest = path.join(root, ACCEPTANCE);
  if (fs.existsSync(dest)) { ui.info(`${ACCEPTANCE} already exists; not overwritten.`); return 0; }
  const src = path.join(findContentRoot(), '.ship-anything/templates/acceptance.yaml');
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.copyFileSync(src, dest);
  ui.ok(`Created ${ACCEPTANCE}. Fill in evidence as gates are met; run \`ship-anything gates\` to check.`);
  return 0;
}

export const help = `ship-anything gates [init] [--rerun] [--yes] [--json] [--verbose] [--cwd <dir>]

Checks the final production acceptance gates in ${ACCEPTANCE}
(policy: .ship-anything/policies/acceptance-gates.md). A check marked PASS only counts when it carries
evidence: a command with exit code 0, a result excerpt and a date, or an artifact that exists in the
project. Notes never count. Unfinished or silently descoped tasks in plan.yaml fail
"No silent scope reduction".

  init      create ${ACCEPTANCE} from the template
  --rerun   execute evidence commands marked \`rerun: true\` again and fail checks whose exit code changed
            (lists the commands and asks first; --yes to skip the question)

Exit codes: 0 DELIVERED · 1 NOT DELIVERED · 3 BLOCKED (external blockers only) · 4 SELF-VERIFIED
(all gates have evidence but no independent review is recorded in independent_review)`;
