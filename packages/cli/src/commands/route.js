import fs from 'node:fs';
import path from 'node:path';
import { findContentRoot } from '../lib/content.js';
import { route, loadRouting, scoreTypes } from '../lib/router.js';
import { ui } from '../lib/ui.js';

export async function run(args, opts) {
  const projectRoot = path.resolve(opts.cwd ?? process.cwd());
  const describe = [opts.describe, ...args].filter(Boolean).join(' ');
  let r;
  try { r = route({ contentRoot: findContentRoot(), projectRoot, type: opts.type, describe }); }
  catch (e) { ui.error(e.message); return 1; }
  if (opts.json) { console.log(JSON.stringify(r, null, 2)); return r.unknown.length ? 2 : 0; }
  ui.heading('ship-anything route');
  ui.info(`project type: ${r.types.length ? r.types.map((t) => `${t.id} (${t.matched.join(', ')})`).join(' + ') : 'none matched; pass --type or a clearer --describe'}`);
  if (!opts.type && describe) {
    const also = scoreTypes(loadRouting(findContentRoot()), describe).filter((t) => t.score > 0 && !r.types.some((x) => x.id === t.id)).slice(0, 2);
    if (also.length) ui.info(`also matched: ${also.map((t) => `${t.id} (${t.matched.join(', ')})`).join(', ')}; pass --type to combine`);
  }
  if (r.features.length) ui.info(`features: ${r.features.map((f) => f.id).join(', ')}`);
  ui.info(`stack: ${Object.keys(r.stack.detected).length ? Object.entries(r.stack.detected).map(([k, v]) => `${k} (${v.via.join(', ')})`).join(', ') : 'nothing detected'}${r.stack.manifests.length ? ` · from ${r.stack.manifests.join(', ')}` : ''}`);
  ui.line('');
  ui.line(`Activate (max ${r.cap} skills per task contract):`);
  const onDemand = (id) => fs.existsSync(path.join(projectRoot, '.ship-anything/skills', id));
  const label = (id) => (onDemand(id) ? `${id}*` : id);
  for (const a of r.assignments) ui.line(`  ${a.agent.padEnd(22)} ${a.skills.map(label).join(', ') || '(no routed skills)'}${a.deferred.length ? `  · later: ${a.deferred.map(label).join(', ')}` : ''}`);
  if (r.skills.some((s) => onDemand(s.id))) ui.line('  * not preloaded by this install profile: read .ship-anything/skills/<name>/SKILL.md when the task starts');
  if (r.unassigned.length) ui.line(`  unassigned (orchestrator decides): ${r.unassigned.join(', ')}`);
  if (opts.verbose) { ui.line(''); for (const s of r.skills) ui.line(`  ${s.id.padEnd(28)} ← ${s.reasons.join('; ')}`); }
  if (r.unknown.length) { ui.warn(`routing.yaml references unknown agents/skills: ${r.unknown.join(', ')}`); return 2; }
  return 0;
}

export const help = `ship-anything route [--type <type>[,type]] [--describe "<request>"] [--json] [--verbose] [--cwd <dir>]

Picks the agents and skills a frontend task needs (rules: .ship-anything/routing.yaml). The project type
comes from --type or keywords in --describe; stack-specific skills (e.g. react-patterns) activate only
when the stack is detected in package.json (root, apps/*, packages/*) or marker files. Prints a
per-agent assignment capped at max_skills_per_task. --verbose shows why each skill was picked.

Types: saas-dashboard, ecommerce, marketing-site, creative-site, 3d-product, redesign`;
