import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { cli, tmpProject } from './helpers.js';

const route = (args, dir = tmpProject()) => {
  const r = cli(['route', '--json', ...args], dir);
  return { code: r.code, res: r.code <= 2 && r.out.trim().startsWith('{') ? JSON.parse(r.out) : null, out: r.out };
};
const ids = (list) => list.map((x) => x.id);
const pkg = (dir, rel, deps, dev = {}) => {
  fs.mkdirSync(path.join(dir, rel), { recursive: true });
  fs.writeFileSync(path.join(dir, rel, 'package.json'), JSON.stringify({ dependencies: deps, devDependencies: dev }));
};

test('a SaaS dashboard request routes to dashboard skills, the design director and the visual QA reviewer', () => {
  const { code, res } = route(['--describe', 'Build an analytics dashboard for a B2B SaaS with tables and KPI charts']);
  assert.equal(code, 0);
  assert.deepEqual(ids(res.types), ['saas-dashboard']);
  for (const s of ['dashboard-ui', 'frontend-design-direction', 'design-system-engineering']) assert.ok(ids(res.skills).includes(s), s);
  for (const a of ['design-director', 'frontend-qa-reviewer', 'frontend-agent']) assert.ok(ids(res.agents).includes(a), a);
  assert.ok(!ids(res.skills).includes('commerce-ux'));
  assert.ok(!ids(res.skills).includes('threejs-production'), 'no 3D for an ordinary dashboard');
});

test('an ecommerce request routes to commerce UX, not dashboard patterns', () => {
  const { res } = route(['--describe', 'An online store with product catalog, cart and checkout']);
  assert.deepEqual(ids(res.types), ['ecommerce']);
  assert.ok(ids(res.skills).includes('commerce-ux'));
  assert.ok(!ids(res.skills).includes('dashboard-ui'));
});

test('reverse-engineering routes the core skill, and explicit upstream selection assigns only its matching guide', () => {
  const base = route(['--describe', 'Reverse engineer an undocumented binary format']).res;
  assert.deepEqual(ids(base.types), ['reverse-engineering']);
  assert.ok(ids(base.skills).includes('reverse-engineering'));
  assert.ok(!ids(base.skills).includes('rea-analysis'));
  assert.ok(!ids(base.skills).includes('craft-anything-analysis'));

  const rea = route(['--describe', 'Reverse engineer this app with rea-agents']).res;
  assert.ok(ids(rea.skills).includes('rea-analysis'));
  assert.ok(rea.assignments.find((a) => a.agent === 'research-agent').skills.includes('rea-analysis'));
  assert.ok(!ids(rea.skills).includes('craft-anything-analysis'));

  const craft = route(['--describe', 'Reverse engineer my binary with craft-anything-cli']).res;
  assert.ok(ids(craft.skills).includes('reverse-engineering'));
  assert.ok(ids(craft.skills).includes('craft-anything-analysis'));
  assert.ok(craft.assignments.find((a) => a.agent === 'research-agent').skills.includes('craft-anything-analysis'));
  assert.ok(!ids(craft.skills).includes('rea-analysis'));
});

test('stack-specific skills activate only when the stack is detected', () => {
  const react = tmpProject(); pkg(react, '.', { react: '19.0.0', 'react-dom': '19.0.0' });
  const r1 = route(['--type', 'marketing-site'], react).res;
  const rp = r1.skills.find((s) => s.id === 'react-patterns');
  assert.ok(rp, 'react-patterns active for a React project');
  assert.match(rp.reasons.join(), /stack:react \(npm:react\)/);

  const vue = tmpProject(); pkg(vue, '.', { vue: '3.5.0' });
  const r2 = route(['--type', 'marketing-site'], vue).res;
  assert.ok(Object.keys(r2.stack.detected).includes('vue'));
  assert.ok(!ids(r2.skills).includes('react-patterns'), 'never force React patterns on a Vue project');

  const none = route(['--type', 'marketing-site']).res;
  assert.deepEqual(Object.keys(none.stack.detected), []);
  assert.ok(!ids(none.skills).includes('react-patterns'));
});

test('monorepo workspaces under apps/* are inspected', () => {
  const dir = tmpProject();
  pkg(dir, '.', {}, {});
  pkg(dir, 'apps/web', { react: '19.0.0', three: '0.180.0', '@react-three/fiber': '9.0.0', gsap: '3.13.0' });
  const { res } = route(['--type', 'creative-site'], dir);
  for (const s of ['react-patterns', 'threejs-production', 'scroll-storytelling']) assert.ok(ids(res.skills).includes(s), s);
  assert.ok(res.stack.manifests.includes(path.join('apps', 'web', 'package.json')));
});

test('feature keywords add scroll storytelling and 3D on top of the project type', () => {
  const { res } = route(['--describe', 'Premium pizza website with a scroll-driven exploded 3D pizza and parallax storytelling']);
  for (const s of ['scroll-storytelling', 'threejs-production', 'motion-design']) assert.ok(ids(res.skills).includes(s), s);
  for (const a of ['motion-agent', 'threejs-agent']) assert.ok(ids(res.agents).includes(a), a);
});

test('every agent assignment respects max_skills_per_task', () => {
  const dir = tmpProject(); pkg(dir, '.', { react: '19.0.0', gsap: '3', three: '0.180.0' }, { '@playwright/test': '1.50.0' });
  const { res } = route(['--describe', 'creative portfolio with 3d scroll storytelling, animated forms and charts'], dir);
  assert.ok(res.assignments.length > 0);
  for (const a of res.assignments) assert.ok(a.skills.length <= res.cap, `${a.agent} has ${a.skills.length}`);
});

test('unknown --type is rejected and an unmatched request activates nothing', () => {
  const r = cli(['route', '--type', 'spaceship'], tmpProject());
  assert.equal(r.code, 1);
  assert.match(r.out, /Unknown project type: spaceship/);
  const { code, res } = route(['--describe', 'zzz qqq']);
  assert.equal(code, 0);
  assert.deepEqual(res.types, []);
});

test('routing.yaml references only agents and skills that exist', () => {
  const { res } = route(['--type', 'saas-dashboard,ecommerce,marketing-site,creative-site,3d-product,redesign', '--describe', 'scroll 3d animation form chart']);
  assert.deepEqual(res.unknown, []);
});

test('domain skills are assigned to an owner, and feature skills go to the agent the feature brought in', () => {
  const dir = tmpProject(); pkg(dir, '.', { react: '19.0.0' });
  const { res } = route(['--describe', 'admin dashboard for a storefront with checkout, plus a scroll storytelling landing page'], dir);
  const owner = (s) => res.assignments.find((a) => a.skills.includes(s))?.agent;
  for (const s of ['dashboard-ui', 'react-patterns', 'scroll-storytelling']) assert.ok(owner(s), `${s} has an owner`);
  assert.equal(owner('scroll-storytelling'), 'motion-agent');
  assert.equal(owner('react-patterns'), 'frontend-agent');
  assert.ok(!res.unassigned.includes('dashboard-ui'));
});

test('regression: the Tallyroom benchmark brief routes to saas-dashboard with backend owners', () => {
  const brief = 'Build Tallyroom, a web app where small teams submit expenses and managers approve them. Employees sign in; managers see a team queue table with sorting, filters and pagination; an overview page with real KPIs and one chart.';
  const { res } = route(['--describe', brief]);
  assert.equal(res.types[0].id, 'saas-dashboard');
  const owner = (s) => res.assignments.find((a) => a.skills.includes(s))?.agent;
  assert.equal(owner('dashboard-ui'), 'frontend-agent', 'the implementer owns dashboard patterns');
  assert.equal(owner('authentication-and-authorization'), 'backend-agent');
  assert.ok(owner('api-development'));
});

test('an LLM app routes to the ai-engineer with integration, grounding and eval skills', () => {
  const { res } = route(['--describe', 'A support chatbot that answers from our docs using OpenRouter and NVIDIA NIM models, with RAG and citations']);
  assert.ok(ids(res.types).includes('ai-app'));
  for (const s of ['llm-integration', 'llm-grounding', 'llm-evals']) assert.ok(ids(res.skills).includes(s), s);
  const owner = (s) => res.assignments.find((a) => a.skills.includes(s))?.agent;
  assert.equal(owner('llm-integration'), 'ai-engineer');
  assert.equal(owner('llm-grounding'), 'ai-engineer');
});

test('Python manifests are detected (requirements.txt and pyproject.toml)', () => {
  const dir = tmpProject();
  fs.writeFileSync(path.join(dir, 'requirements.txt'), '# deps\nopenai==1.99.0\nfastapi>=0.110\n-r other.txt\n');
  const r1 = route(['--type', 'ai-app'], dir).res;
  assert.match(r1.skills.find((s) => s.id === 'llm-integration').reasons.join(), /stack:openai-sdk \(pip:openai\)/);
  const dir2 = tmpProject();
  fs.writeFileSync(path.join(dir2, 'pyproject.toml'), '[project]\nname = "x"\ndependencies = ["langchain-core>=0.3", "litellm[proxy]==1.50"]\n');
  const r2 = route(['--type', 'web-app'], dir2).res;
  assert.ok(Object.keys(r2.stack.detected).includes('langchain'));
  assert.ok(Object.keys(r2.stack.detected).includes('litellm'));
  assert.ok(Object.keys(r2.stack.detected).includes('python'));
});

test('modern-web-platform is assigned to the frontend agent for UI work (not deferred), and not for backend-only requests', () => {
  for (const describe of ['SaaS dashboard with data tables, filters and a settings dialog', 'An online store with product pages, cart and checkout', 'Marketing landing page for a new product']) {
    const { res } = route(['--describe', describe]);
    const fe = res.assignments.find((a) => a.agent === 'frontend-agent');
    assert.ok(fe.skills.includes('modern-web-platform'), `${describe}: ${fe.skills} / later ${fe.deferred}`);
  }
  const be = route(['--type', 'ai-app', '--describe', 'REST API with SQL storage and background jobs']).res;
  assert.ok(!be.assignments.find((a) => a.agent === 'backend-agent').skills.includes('modern-web-platform'));
});

test('a pixel-exact recreation request routes the brief skill to the design director and the frontend agent', () => {
  const { res } = route(['--describe', 'recreate this hero slider pixel-perfect: a landing page with a product slider']);
  assert.ok(res.features.some((f) => f.id === 'exact-recreation'), 'exact-recreation feature is matched');
  assert.ok(res.skills.some((s) => s.id === 'exact-recreation-briefs'));
  assert.deepEqual(res.unknown, []);
  const owner = res.assignments.find((a) => a.skills.includes('exact-recreation-briefs'))?.agent;
  assert.ok(['design-director', 'frontend-agent'].includes(owner), `owner was ${owner}`);
});

test('an ordinary dashboard request does not activate the brief skill', () => {
  const { res } = route(['--describe', 'admin dashboard with a team queue table and approvals']);
  assert.ok(!res.skills.some((s) => s.id === 'exact-recreation-briefs'));
});
