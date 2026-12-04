// Final production acceptance gates (policy: .ship-anything/policies/acceptance-gates.md).
// evaluate() is pure apart from reading the filesystem: it never trusts a status on its own.
// A check only counts as PASS when it carries real evidence; plan.yaml is cross-checked so
// unfinished or silently dropped tasks cannot hide behind a PASS.
import fs from 'node:fs';
import path from 'node:path';
import YAML from 'yaml';

export const ACCEPTANCE = '.ship-anything/state/acceptance.yaml';
export const PLAN = '.ship-anything/state/plan.yaml';
const STATUSES = ['PENDING', 'PASS', 'FAIL', 'BLOCKED', 'NOT_APPLICABLE'];
const DONE_TASK = ['VERIFIED', 'DEPLOYED', 'SHIPPED', 'DESCOPED'];

function insideProject(root, rel) {
  if (typeof rel !== 'string' || !rel.trim()) return null;
  const abs = path.resolve(root, rel);
  return abs === root || abs.startsWith(root + path.sep) ? abs : null;
}
const blank = (v) => v === undefined || v === null || String(v).trim() === '' || /^<.*>$/.test(String(v).trim());

/** Evidence item → { ok, why } */
export function judgeEvidence(item, root) {
  if (!item || typeof item !== 'object') return { ok: false, why: 'evidence item is not an object' };
  if ('command' in item) {
    if (blank(item.command)) return { ok: false, why: 'command is empty' };
    if (item.exit_code !== 0) return { ok: false, why: `"${item.command}" recorded exit code ${item.exit_code ?? 'missing'}` };
    if (blank(item.result)) return { ok: false, why: `"${item.command}" has no result excerpt` };
    if (blank(item.run_at)) return { ok: false, why: `"${item.command}" has no run_at date` };
    return { ok: true };
  }
  if ('artifact' in item) {
    const abs = insideProject(root, item.artifact);
    if (!abs) return { ok: false, why: `artifact path "${item.artifact}" is outside the project` };
    if (!fs.existsSync(abs)) return { ok: false, why: `artifact "${item.artifact}" does not exist` };
    if (fs.statSync(abs).isFile() && fs.statSync(abs).size === 0) return { ok: false, why: `artifact "${item.artifact}" is empty` };
    return { ok: true };
  }
  if ('note' in item) return { ok: false, why: 'a note is context, not evidence' };
  return { ok: false, why: 'unknown evidence type (use command, artifact or note)' };
}

function readYaml(file) {
  try { return { doc: YAML.parse(fs.readFileSync(file, 'utf8')) }; }
  catch (e) { return { error: e.message }; }
}

/** Cross-check plan.yaml for unfinished or silently descoped tasks. */
export function planIssues(root) {
  const file = path.join(root, PLAN);
  if (!fs.existsSync(file)) return [];
  const { doc, error } = readYaml(file);
  if (error) return [`plan.yaml does not parse: ${error}`];
  const tasks = [...(doc?.tasks ?? []), ...(doc?.waves ?? []).flatMap((w) => (w && typeof w === 'object' && !Array.isArray(w) ? w.tasks ?? [] : []))]
    .filter((t) => t && typeof t === 'object' && t.id);
  const issues = [];
  for (const t of tasks) {
    if (!DONE_TASK.includes(t.status)) issues.push(`plan task ${t.id} is ${t.status ?? 'without status'} (needs VERIFIED, DEPLOYED, SHIPPED or DESCOPED)`);
    else if (t.status === 'DESCOPED' && blank(t.reason)) issues.push(`plan task ${t.id} is DESCOPED without a recorded reason (silent scope reduction)`);
  }
  return issues;
}

export function evaluate(root, doc) {
  const problems = []; const warnings = [];
  if (!doc || typeof doc !== 'object' || !doc.gates) return { verdict: 'NOT_DELIVERED', gates: [], problems: ['acceptance.yaml has no gates'], warnings };
  if (blank(doc.product)) warnings.push('product name is still a placeholder');
  const plan = planIssues(root);
  const gates = [];
  for (const [gid, gate] of Object.entries(doc.gates)) {
    const checks = [];
    for (const c of gate?.checks ?? []) {
      const status = String(c.status ?? 'PENDING').toUpperCase();
      const why = [];
      let effective = status;
      if (!STATUSES.includes(status)) { effective = 'FAIL'; why.push(`unknown status "${c.status}"`); }
      const ev = (c.evidence ?? []).map((e) => judgeEvidence(e, root));
      if (status === 'PASS') {
        if (!ev.some((e) => e.ok)) { effective = 'FAIL'; why.push(ev.length ? `no valid evidence: ${ev.map((e) => e.why).join('; ')}` : 'PASS without evidence'); }
        for (const e of ev) if (!e.ok && /exit code/.test(e.why)) { effective = 'FAIL'; why.push(e.why); }
        if (c.id === 'no-silent-scope-reduction' && plan.length) { effective = 'FAIL'; why.push(...plan); }
        if (c.id === 'feature-matrix' && !(insideProject(root, doc.feature_matrix) && fs.existsSync(insideProject(root, doc.feature_matrix)))) { effective = 'FAIL'; why.push(`feature matrix "${doc.feature_matrix}" not found`); }
        if (c.id === 'test-report' && !(insideProject(root, doc.test_report) && fs.existsSync(insideProject(root, doc.test_report)))) { effective = 'FAIL'; why.push(`test report "${doc.test_report}" not found`); }
      }
      if ((status === 'BLOCKED' || status === 'NOT_APPLICABLE') && blank(c.reason)) { effective = 'FAIL'; why.push(`${status} needs a reason`); }
      if (status === 'FAIL' && blank(c.reason)) why.push('FAIL should state a reason and the follow-up task in `next`');
      checks.push({ id: c.id, check: c.check, declared: status, effective, why, reason: c.reason ?? null });
    }
    const has = (s) => checks.some((c) => c.effective === s);
    const effective = !checks.length ? 'FAIL' : has('FAIL') ? 'FAIL' : has('PENDING') ? 'PENDING' : has('BLOCKED') ? 'BLOCKED' : 'PASS';
    gates.push({ id: gid, title: gate?.title ?? gid, effective, checks });
  }
  const any = (s) => gates.some((g) => g.effective === s);
  let verdict = !gates.length || any('FAIL') || any('PENDING') ? 'NOT_DELIVERED' : any('BLOCKED') ? 'BLOCKED' : 'DELIVERED';
  // DELIVERED also needs an independent review on record: benchmarks showed same-agent verification
  // passing products that an independent reviewer then failed (forged-cookie PII leak, focus loss, 320px overflow).
  const review = doc.independent_review ?? {};
  const reviewIssues = [];
  if (blank(review.reviewer)) reviewIssues.push('independent_review.reviewer is empty (who reviewed, other than the implementing agent?)');
  if (blank(review.date)) reviewIssues.push('independent_review.date is empty');
  const rp = insideProject(root, review.report);
  if (!rp || !fs.existsSync(rp)) reviewIssues.push(`independent_review.report "${review.report ?? ''}" not found`);
  if (!['APPROVED', 'APPROVED_WITH_FINDINGS'].includes(String(review.verdict ?? '').toUpperCase())) reviewIssues.push(`independent_review.verdict is "${review.verdict ?? ''}" (needs APPROVED or APPROVED_WITH_FINDINGS)`);
  if (verdict === 'DELIVERED' && reviewIssues.length) verdict = 'SELF_VERIFIED';
  return { verdict, gates, problems, warnings, planIssues: plan, reviewIssues };
}

export function loadAcceptance(root) {
  const file = path.join(root, ACCEPTANCE);
  if (!fs.existsSync(file)) return { missing: true };
  const { doc, error } = readYaml(file);
  return error ? { error } : { doc };
}

/** Evidence commands marked `rerun: true`, for `gates --rerun`. */
export function rerunnable(doc) {
  const out = [];
  for (const [gid, gate] of Object.entries(doc?.gates ?? {})) {
    for (const c of gate?.checks ?? []) {
      for (const e of c.evidence ?? []) if (e && e.rerun === true && !blank(e.command)) out.push({ gate: gid, check: c.id, command: e.command, recorded: e.exit_code });
    }
  }
  return out;
}
