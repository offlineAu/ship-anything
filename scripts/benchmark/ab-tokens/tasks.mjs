// Fixed benchmark tasks. Each fixture is tiny, has real failing tests, and is accepted only when `node --test` passes.
// Prompts are identical across arms. Do not edit a task after measuring it: create a new id instead.

const pkg = { name: 'bench-fixture', private: true, type: 'module', scripts: { test: 'node --test' } };

export const TASKS = {
  clamp: {
    level: 'L1',
    description: 'one-line bug fix in a utility, with failing tests',
    files: {
      'package.json': JSON.stringify(pkg, null, 2),
      'src/clamp.js': 'export function clamp(x, lo, hi) {\n  return Math.min(lo, Math.max(hi, x));\n}\n',
      'test/clamp.test.js': `import { test } from 'node:test';
import assert from 'node:assert/strict';
import { clamp } from '../src/clamp.js';

test('keeps values inside the range', () => {
  assert.equal(clamp(5, 0, 10), 5);
  assert.equal(clamp(-3, 0, 10), 0);
  assert.equal(clamp(42, 0, 10), 10);
});

test('lo above hi still returns a value inside [lo, hi]', () => {
  assert.equal(clamp(7, 10, 0), 10);
});
`,
    },
    prompt: 'The clamp function in src/clamp.js returns wrong results. Fix it so that all tests in test/ pass. Do not change the tests. Run the tests before you finish.',
  },

  items: {
    level: 'L2',
    description: 'add a query parameter to an existing HTTP handler, with tests',
    files: {
      'package.json': JSON.stringify(pkg, null, 2),
      'src/items.js': `export const ITEMS = [
  { id: 1, name: 'Mug', price: 12 },
  { id: 2, name: 'Bowl', price: 30 },
  { id: 3, name: 'Plate', price: 18 },
];

// GET /items returns the list as JSON. No sorting yet.
export function listItems() {
  return ITEMS.map((i) => ({ ...i }));
}
`,
      'src/server.js': `import http from 'node:http';
import { listItems } from './items.js';

export function createServer() {
  return http.createServer((req, res) => {
    const url = new URL(req.url, 'http://localhost');
    if (req.method === 'GET' && url.pathname === '/items') {
      res.setHeader('content-type', 'application/json');
      res.end(JSON.stringify(listItems()));
      return;
    }
    res.statusCode = 404;
    res.end('not found');
  });
}
`,
      'test/items.test.js': `import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from '../src/server.js';

async function get(path) {
  const server = createServer();
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const { port } = server.address();
  try {
    const res = await fetch(\`http://127.0.0.1:\${port}\${path}\`);
    return { status: res.status, body: await res.json().catch(() => null) };
  } finally {
    server.close();
  }
}

test('GET /items returns every item', async () => {
  const r = await get('/items');
  assert.equal(r.status, 200);
  assert.equal(r.body.length, 3);
});

test('GET /items?sort=name orders by name ascending', async () => {
  const r = await get('/items?sort=name');
  assert.deepEqual(r.body.map((i) => i.name), ['Bowl', 'Mug', 'Plate']);
});

test('GET /items?sort=price orders by price ascending', async () => {
  const r = await get('/items?sort=price');
  assert.deepEqual(r.body.map((i) => i.price), [12, 18, 30]);
});

test('an unknown sort field is a 400 with an error message', async () => {
  const r = await get('/items?sort=colour');
  assert.equal(r.status, 400);
  assert.ok(r.body && typeof r.body.error === 'string');
});
`,
    },
    prompt: 'Add a sort query parameter to GET /items in this project: ?sort=name and ?sort=price order ascending; any other sort value returns HTTP 400 with a JSON body {"error": "..."}. Make the tests in test/ pass. Do not change the tests. Run them before you finish.',
  },

  csv: {
    level: 'L3',
    description: 'a feature across three modules (data, CLI, tests), with CSV escaping',
    files: {
      'package.json': JSON.stringify(pkg, null, 2),
      'src/store.js': `// A tiny in-memory store of expenses.
export function createStore(rows = []) {
  const data = rows.map((r) => ({ ...r }));
  return {
    all() { return data.map((r) => ({ ...r })); },
    add(row) {
      if (typeof row.amount !== 'number' || !row.merchant) throw new Error('amount and merchant are required');
      data.push({ ...row });
    },
  };
}
`,
      'src/cli.js': `import { createStore } from './store.js';

// Command-line entry: prints the store as JSON. The export command is not implemented yet.
export function run(argv, store) {
  const [cmd] = argv;
  if (cmd === 'list') return JSON.stringify(store.all(), null, 2);
  throw new Error(\`unknown command: \${cmd}\`);
}
`,
      'test/export.test.js': `import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createStore } from '../src/store.js';
import { run } from '../src/cli.js';

const rows = [
  { date: '2026-12-01', merchant: 'Cafe, Main', amount: 120.5, note: 'lunch' },
  { date: '2026-12-02', merchant: 'Books "Plus"', amount: 480, note: 'line1\\nline2' },
];

test('run export prints CSV with a header row and one line per expense', () => {
  const out = run(['export', '--format', 'csv'], createStore(rows));
  const lines = out.trimEnd().split('\\n');
  assert.equal(lines[0], 'date,merchant,amount,note');
  assert.equal(lines.length, 3 + 1, 'the newline inside a note is quoted, so the CSV has one record per expense');
});

test('fields containing commas, quotes or newlines are quoted and quotes are doubled', () => {
  const out = run(['export', '--format', 'csv'], createStore(rows));
  assert.ok(out.includes('"Cafe, Main"'));
  assert.ok(out.includes('"Books ""Plus"""'));
  assert.ok(out.includes('"line1\\nline2"'));
});

test('export rejects an unknown format with a clear message', () => {
  assert.throws(() => run(['export', '--format', 'xlsx'], createStore(rows)), /unsupported format: xlsx/);
});

test('export with no --format defaults to csv', () => {
  const out = run(['export'], createStore(rows));
  assert.equal(out.split('\\n')[0], 'date,merchant,amount,note');
});

test('the store still rejects an expense without an amount', () => {
  assert.throws(() => createStore().add({ merchant: 'x' }), /amount and merchant are required/);
});
`,
    },
    prompt: 'Implement "export --format csv" in this project: run(["export", "--format", "csv"], store) returns CSV text with a header row (date,merchant,amount,note), one line per expense, quoting per RFC 4180 (fields with commas, quotes or newlines are quoted and quotes doubled). Without --format it defaults to csv; any other format throws an Error "unsupported format: <name>". Make every test in test/ pass. Do not change the tests. Run them before you finish.',
  },
};
