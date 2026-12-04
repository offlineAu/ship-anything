import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import YAML from 'yaml';
import { cli, tmpProject, REPO } from './helpers.js';

const TEMPLATE = path.join(REPO, '.ship-anything/templates/acceptance.yaml');
const ACC = '.ship-anything/state/acceptance.yaml';

function write(dir, rel, text) {
  fs.mkdirSync(path.dirname(path.join(dir, rel)), { recursive: true });
  fs.writeFileSync(path.join(dir, rel), text);
}
/** A project where every check is PASS with valid artifact evidence. */
function passingProject(mutate = () => {}) {
  const dir = tmpProject();
  const doc = YAML.parse(fs.readFileSync(TEMPLATE, 'utf8'));
  doc.product = 'Test product';
  for (const g of Object.values(doc.gates)) for (const c of g.checks) { c.status = 'PASS'; c.evidence = [{ artifact: 'reports/evidence.md' }]; }
  write(dir, 'reports/evidence.md', 'real evidence\n');
  write(dir, doc.feature_matrix, '| feature | status |\n');
  write(dir, doc.test_report, '42 passed\n');
  doc.independent_review = { reviewer: 'frontend-qa-reviewer (separate session)', date: '2026-12-04', report: 'reports/independent-review.md', verdict: 'APPROVED' };
  write(dir, 'reports/independent-review.md', 'reviewed from a fresh clone\n');
  mutate(doc, dir);
  write(dir, ACC, YAML.stringify(doc));
  return dir;
}
const check = (doc, id) => Object.values(doc.gates).flatMap((g) => g.checks).find((c) => c.id === id);

test('gates without an acceptance file explains how to create one', () => {
  const r = cli(['gates'], tmpProject());
  assert.equal(r.code, 1);
  assert.match(r.out, /gates init/);
});

test('gates init creates the template and a fresh record is NOT DELIVERED', () => {
  const dir = tmpProject();
  assert.equal(cli(['gates', 'init'], dir).code, 0);
  assert.ok(fs.existsSync(path.join(dir, ACC)));
  const r = cli(['gates'], dir);
  assert.equal(r.code, 1, r.out);
  assert.match(r.out, /NOT DELIVERED/);
});

test('every check passing with real evidence is DELIVERED', () => {
  const r = cli(['gates'], passingProject());
  assert.equal(r.code, 0, r.out);
  assert.match(r.out, /DELIVERED: every gate passed with evidence/);
});

test('PASS without evidence, or with only a note, does not count', () => {
  const dir = passingProject((doc) => {
    check(doc, 'forms').evidence = [];
    check(doc, 'crud').evidence = [{ note: 'looked fine to me' }];
  });
  const r = cli(['gates', '--json'], dir);
  assert.equal(r.code, 1);
  const res = JSON.parse(r.out);
  const f = res.gates.find((g) => g.id === 'G3_functionality');
  assert.equal(f.effective, 'FAIL');
  assert.match(f.checks.find((c) => c.id === 'forms').why.join(), /PASS without evidence/);
  assert.match(f.checks.find((c) => c.id === 'crud').why.join(), /note is context/);
});

test('a command recorded with a non-zero exit code fails the check', () => {
  const dir = passingProject((doc) => { check(doc, 'unit-tests').evidence = [{ command: 'npm test', exit_code: 1, result: '3 failed', run_at: '2026-12-04' }]; });
  const res = JSON.parse(cli(['gates', '--json'], dir).out);
  assert.equal(res.verdict, 'NOT_DELIVERED');
});

test('artifacts must exist and stay inside the project', () => {
  const dir = passingProject((doc) => {
    check(doc, 'e2e-tests').evidence = [{ artifact: 'reports/missing.json' }];
    check(doc, 'secrets').evidence = [{ artifact: '../../etc/hosts' }];
  });
  const res = JSON.parse(cli(['gates', '--json'], dir).out);
  const why = res.gates.flatMap((g) => g.checks).filter((c) => c.effective === 'FAIL').flatMap((c) => c.why).join(' ');
  assert.match(why, /does not exist/);
  assert.match(why, /outside the project/);
});

test('unfinished or silently descoped plan tasks fail "No silent scope reduction"', () => {
  const dir = passingProject((doc, d) => {
    write(d, '.ship-anything/state/plan.yaml', YAML.stringify({ tasks: [
      { id: 'T-1', status: 'VERIFIED' }, { id: 'T-2', status: 'IN_PROGRESS' }, { id: 'T-3', status: 'DESCOPED' },
    ] }));
  });
  const res = JSON.parse(cli(['gates', '--json'], dir).out);
  const c = res.gates.flatMap((g) => g.checks).find((x) => x.id === 'no-silent-scope-reduction');
  assert.equal(c.effective, 'FAIL');
  assert.match(c.why.join(' '), /T-2 is IN_PROGRESS/);
  assert.match(c.why.join(' '), /T-3 is DESCOPED without a recorded reason/);
});

test('missing feature matrix fails its check even when marked PASS', () => {
  const dir = passingProject((doc, d) => { doc.feature_matrix = 'docs/nope.md'; });
  const res = JSON.parse(cli(['gates', '--json'], dir).out);
  assert.equal(res.gates.flatMap((g) => g.checks).find((c) => c.id === 'feature-matrix').effective, 'FAIL');
});

test('an external blocker with a reason gives BLOCKED (exit 3); without a reason it fails', () => {
  const ok = passingProject((doc) => { Object.assign(check(doc, 'external-integrations'), { status: 'BLOCKED', reason: 'client has not issued payment API credentials' }); });
  assert.equal(cli(['gates'], ok).code, 3);
  const bad = passingProject((doc) => { Object.assign(check(doc, 'external-integrations'), { status: 'BLOCKED', evidence: [] }); });
  assert.equal(cli(['gates'], bad).code, 1);
});

test('--rerun catches evidence that no longer reproduces', () => {
  const dir = passingProject((doc) => {
    check(doc, 'unit-tests').evidence = [{ command: 'node -e "process.exit(1)"', exit_code: 0, result: 'claimed pass', run_at: '2026-12-04', rerun: true }];
  });
  assert.equal(cli(['gates'], dir).code, 0, 'recorded evidence alone looks fine');
  const r = cli(['gates', '--rerun', '--yes'], dir);
  assert.equal(r.code, 1, r.out);
  assert.match(r.out, /exit 1/);
  assert.match(r.out, /NOT DELIVERED/);
});

test('--rerun without confirmation is not DELIVERED, and identical commands run once', () => {
  const dir = passingProject((doc) => {
    for (const id of ['unit-tests', 'integration-tests', 'e2e-tests']) {
      check(doc, id).evidence = [{ command: 'node -e "process.exit(0)"', exit_code: 0, result: 'ok', run_at: '2026-12-04', rerun: true }];
    }
  });
  const skipped = cli(['gates', '--rerun'], dir);
  assert.equal(skipped.code, 1, skipped.out);
  assert.match(skipped.out, /--rerun was requested but the commands were not executed/);
  const ran = cli(['gates', '--rerun', '--yes'], dir);
  assert.equal(ran.code, 0, ran.out);
  assert.match(ran.out, /Re-running 1 recorded evidence command\(s\) \(3 checks\)/);
});

test('all gates with evidence but no independent review stop at SELF-VERIFIED (exit 4)', () => {
  const dir = passingProject((doc) => { doc.independent_review = { reviewer: '', date: '', report: '', verdict: '' }; });
  const r = cli(['gates'], dir);
  assert.equal(r.code, 4, r.out);
  assert.match(r.out, /SELF-VERIFIED/);
  const notApproved = passingProject((doc) => { doc.independent_review.verdict = 'NOT_APPROVED'; });
  assert.equal(cli(['gates'], notApproved).code, 4);
});
