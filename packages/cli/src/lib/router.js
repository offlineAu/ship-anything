// Skill router: picks the agents and skills a frontend task needs from .ship-anything/routing.yaml.
// Project type comes from --type or keyword scoring of the request; stack-specific skills activate only
// when the stack is detected in the project's manifests. Output includes the reason for every pick and a
// per-agent assignment capped at max_skills_per_task.
import fs from 'node:fs';
import path from 'node:path';
import YAML from 'yaml';
import { listAgents, listSkills } from './content.js';

export function loadRouting(contentRoot) {
  return YAML.parse(fs.readFileSync(path.join(contentRoot, '.ship-anything/routing.yaml'), 'utf8'));
}

const norm = (s) => ` ${String(s ?? '').toLowerCase().replace(/[^a-z0-9.+#-]+/g, ' ')} `;
const hit = (text, kw) => {
  const k = String(kw).toLowerCase().replace(/[^a-z0-9.+#-]+/g, ' ').trim();
  // singular/plural-insensitive: "table" matches "tables", "approvals" matches "approval"
  return [k, `${k}s`, `${k}es`, k.endsWith('s') ? k.slice(0, -1) : null].some((v) => v && text.includes(` ${v} `));
};

/** Read dependency names from package.json files at the root, apps/*, packages/* (monorepos). */
export function detectStack(projectRoot, routing) {
  const deps = new Set(); const pips = new Set(); const files = new Set(); const manifests = [];
  const dirs = [projectRoot];
  for (const sub of ['apps', 'packages']) {
    const p = path.join(projectRoot, sub);
    if (fs.existsSync(p)) for (const d of fs.readdirSync(p, { withFileTypes: true })) if (d.isDirectory()) dirs.push(path.join(p, d.name));
  }
  for (const dir of dirs) {
    const pj = path.join(dir, 'package.json');
    if (fs.existsSync(pj)) {
      try {
        const j = JSON.parse(fs.readFileSync(pj, 'utf8'));
        for (const k of ['dependencies', 'devDependencies', 'peerDependencies']) for (const n of Object.keys(j[k] ?? {})) deps.add(n);
        manifests.push(path.relative(projectRoot, pj) || 'package.json');
      } catch { /* unreadable manifest: ignore */ }
    }
    // Python: requirements*.txt and pyproject.toml (dependency names only, lowercased)
    for (const f of fs.readdirSync(dir).filter((x) => /^requirements.*\.txt$/.test(x) || x === 'pyproject.toml')) {
      const text = fs.readFileSync(path.join(dir, f), 'utf8');
      const names = f === 'pyproject.toml'
        ? [...text.matchAll(/["']([A-Za-z0-9][A-Za-z0-9._-]*)\s*(?:\[[^\]]*\])?\s*(?:[<>=!~;][^"']*)?["']/g)].map((m) => m[1])
        : text.split(/\r?\n/).map((l) => l.trim()).filter((l) => l && !l.startsWith('#') && !l.startsWith('-')).map((l) => l.split(/[\s<>=!~;[]/)[0]);
      for (const n of names) pips.add(n.toLowerCase().replace(/_/g, '-'));
      manifests.push(path.relative(projectRoot, path.join(dir, f)) || f);
    }
    for (const f of fs.readdirSync(dir)) files.add(f);
  }
  const detected = {};
  for (const [name, rule] of Object.entries(routing.stacks ?? {})) {
    const npm = [...(rule.npm ?? []).filter((d) => deps.has(d)), ...(rule.pip ?? []).filter((d) => pips.has(d)).map((d) => `pip:${d}`)];
    const fl = (rule.files ?? []).filter((f) => files.has(f));
    if (npm.length || ((rule.files ?? []).length && fl.length === rule.files.length)) detected[name] = { via: [...npm.map((d) => (d.startsWith('pip:') ? d : `npm:${d}`)), ...fl.map((f) => `file:${f}`)], skills: rule.skills ?? [] };
  }
  return { detected, manifests };
}

export function scoreTypes(routing, describe) {
  const text = norm(describe);
  return Object.entries(routing.project_types ?? {})
    .map(([id, t]) => ({ id, matched: (t.keywords ?? []).filter((k) => hit(text, k)) }))
    .map((s) => ({ ...s, score: s.matched.length }))
    .sort((a, b) => b.score - a.score);
}

/**
 * route({ contentRoot, projectRoot, type, describe }) → { types, features, stack, agents, skills, assignments, unknown }
 */
export function route({ contentRoot, projectRoot, type, describe = '' }) {
  const routing = loadRouting(contentRoot);
  const skillDefs = listSkills(contentRoot).filter((s) => s.data);
  const knownSkills = new Set(skillDefs.map((s) => s.id));
  const primary = Object.fromEntries(skillDefs.map((s) => [s.id, s.data.metadata?.agents ?? []]));
  const agentDefs = listAgents(contentRoot).filter((a) => a.data);
  const knownAgents = new Set(agentDefs.map((a) => a.id));
  const why = new Map(); const whyAgent = new Map();
  const addSkill = (s, reason) => { if (!why.has(s)) why.set(s, []); why.get(s).push(reason); };
  const addAgent = (a, reason) => { if (!whyAgent.has(a)) whyAgent.set(a, []); whyAgent.get(a).push(reason); };

  let types = [];
  if (type) {
    for (const t of String(type).split(',').map((x) => x.trim()).filter(Boolean)) {
      if (!routing.project_types?.[t]) throw new Error(`Unknown project type: ${t}. Known: ${Object.keys(routing.project_types).join(', ')}`);
      types.push({ id: t, matched: ['--type'] });
    }
  } else {
    const scored = scoreTypes(routing, describe);
    if (scored[0]?.score > 0) types = scored.filter((s) => s.score === scored[0].score).slice(0, 2);
  }
  for (const t of types) {
    const def = routing.project_types[t.id];
    for (const s of def.skills ?? []) addSkill(s, `type:${t.id}`);
    for (const a of def.agents ?? []) addAgent(a, `type:${t.id}`);
  }
  const text = norm(describe);
  const features = [];
  for (const [id, f] of Object.entries(routing.features ?? {})) {
    const m = (f.keywords ?? []).filter((k) => hit(text, k));
    if (!m.length) continue;
    features.push({ id, matched: m });
    for (const s of f.skills ?? []) addSkill(s, `feature:${id} ("${m[0]}")`);
    for (const a of f.agents ?? []) addAgent(a, `feature:${id}`);
  }
  const stack = detectStack(projectRoot, routing);
  for (const [id, d] of Object.entries(stack.detected)) for (const s of d.skills) addSkill(s, `stack:${id} (${d.via.join(', ')})`);

  const unknown = [...why.keys()].filter((s) => !knownSkills.has(s)).concat([...whyAgent.keys()].filter((a) => !knownAgents.has(a)));
  const skills = [...why.entries()].filter(([s]) => knownSkills.has(s)).map(([id, reasons]) => ({ id, reasons }));
  const agents = [...whyAgent.entries()].filter(([a]) => knownAgents.has(a)).map(([id, reasons]) => ({ id, reasons }));

  // Per-agent assignment. Specific skills first (stack > feature > type, in routing order), each given
  // to ONE active agent that lists it (required before optional, then the least-loaded agent);
  // remaining slots are filled with each agent's own required skills. Capped at max_skills_per_task.
  const cap = routing.max_skills_per_task ?? 3;
  const rank = (reasons) => Math.min(...reasons.map((r) => (r.startsWith('stack:') ? 0 : r.startsWith('feature:') ? 1 : 2)));
  const ordered = skills.map((s, i) => ({ ...s, i, rank: rank(s.reasons) })).sort((x, y) => x.rank - y.rank || x.i - y.i);
  const defs = Object.fromEntries(agents.map((a) => [a.id, agentDefs.find((x) => x.id === a.id).data]));
  const slots = Object.fromEntries(agents.map((a) => [a.id, []]));
  const deferred = Object.fromEntries(agents.map((a) => [a.id, []]));
  const claimed = new Set();
  for (const s of ordered) {
    const cands = agents.map((a) => a.id)
      .map((id) => ({ id, req: (defs[id].required_skills ?? []).includes(s.id), opt: (defs[id].optional_skills ?? []).includes(s.id),
        same: (whyAgent.get(id) ?? []).some((r) => s.reasons.some((sr) => sr.split(' ')[0] === r)) }))
      .filter((c) => c.req || c.opt)
      .map((c) => ({ ...c, pri: primary[s.id].includes(c.id) ? primary[s.id].indexOf(c.id) : 99 }))
      .sort((x, y) => (y.same - x.same) || (y.req - x.req) || (x.pri - y.pri) || (slots[x.id].length - slots[y.id].length));
    const free = cands.find((c) => slots[c.id].length < cap);
    if (free) { slots[free.id].push(s.id); claimed.add(s.id); }
    else if (cands.length) { deferred[cands[0].id].push(s.id); claimed.add(s.id); }
  }
  const active = new Set(skills.map((s) => s.id));
  for (const a of agents) {
    for (const r of (defs[a.id].required_skills ?? []).filter((x) => active.has(x))) {
      if (slots[a.id].length >= cap) break;
      if (!slots[a.id].includes(r)) { slots[a.id].push(r); claimed.add(r); }
    }
  }
  const assignments = agents.map((a) => ({ agent: a.id, skills: slots[a.id], deferred: deferred[a.id] }));
  const unassigned = skills.map((s) => s.id).filter((s) => !claimed.has(s));
  return { types, features, stack, agents, skills, assignments, unassigned, unknown, cap };
}
