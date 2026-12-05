# Adversarial e2e kit

Builders keep marking "adversarial states verified" without running them. These cases were each missed by a
self-reviewed build and then found by an independent reviewer. Copy them into the project's Playwright suite
(adapt selectors), run them against the PRODUCTION build with a seeded database, and cite the Playwright
report or the test names as evidence for the G8 `ui-states` check.

```js
// 1. Slow refetch must never leave stale rows under a new filter.
test('latest filter wins when responses arrive out of order', async ({ page }) => {
  await page.route('**/api/items**', async (route) => {
    const status = new URL(route.request().url()).searchParams.get('status');
    if (status === 'approved') await new Promise((r) => setTimeout(r, 3000)); // the FIRST request is the slow one
    await route.continue();
  });
  await page.goto('/queue');
  await page.getByLabel('Status').selectOption('approved'); // slow
  await page.getByLabel('Status').selectOption('rejected'); // fast, answers first
  await page.waitForTimeout(3500);                          // let the slow one land
  const statuses = await page.locator('[data-status]').evaluateAll((els) => els.map((e) => e.dataset.status));
  expect(new Set(statuses)).toEqual(new Set(['rejected']));  // fix: abort or ignore stale responses (AbortController / request id)
});

// 2. Long unbroken input must not break layout (names, emails, ids, URLs).
for (const width of [1440, 768, 390, 320]) {
  test(`long unbroken values keep the layout at ${width}px`, async ({ page, request }) => {
    await request.post('/api/items', { data: { name: 'x'.repeat(80), ref: 'y'.repeat(40) } }); // valid per the API
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/queue');
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow).toBeLessThanOrEqual(0); // fix: overflow-wrap:anywhere, min-width:0 on flex/grid children, truncate with title
  });
}

// 3. Focus must stay somewhere sensible after actions (axe cannot see this).
test('focus never drops to <body> after actions', async ({ page }) => {
  await page.goto('/queue');
  for (const act of [
    () => page.getByRole('columnheader', { name: 'Amount' }).getByRole('button').press('Enter'), // sort
    () => page.getByRole('button', { name: 'Next' }).click(),                                    // pager
    () => page.getByRole('button', { name: 'Review' }).first().click(),                          // open dialog
  ]) {
    await act();
    const tag = await page.evaluate(() => document.activeElement?.tagName);
    expect(tag).not.toBe('BODY');
  }
  // dialogs: focus moves in on open and returns to the trigger on close; a submit with errors moves focus to the summary.
  // A submit button that disables itself while busy loses focus (use aria-busy and keep it focusable); a removed
  // "Skip intro" button or a page-transition curtain must hand focus to the next sensible element.
});

// 4. Session expiry in the middle of a form keeps the draft and says why.
test('draft survives session expiry', async ({ page, context }) => {
  await page.goto('/new');
  await page.getByLabel('Merchant').fill('Draft merchant');
  await context.clearCookies();                       // the session is gone
  await page.getByRole('button', { name: 'Submit' }).click();
  await expect(page.getByText(/session (has )?expired|sign in again/i)).toBeVisible();
  // after signing in again the form (or a restored draft) still contains "Draft merchant"
});

// 5. Backend down on a fresh load shows "can't reach the server", not the sign-in page.
test('API outage is not mistaken for signed-out', async ({ page }) => {
  await page.route('**/api/**', (route) => route.abort());
  await page.goto('/queue');
  await expect(page.getByText(/can.?t reach|unavailable|try again/i)).toBeVisible();
  await expect(page.getByRole('button', { name: /sign in/i })).toHaveCount(0);
});

// 6. Bad or stale URL params recover (page=99, sort=bogus, impossible date ranges typed by keyboard).
for (const url of ['/queue?page=99', '/queue?sort=bogus', '/queue?status=zzz', '/queue?from=2026-12-31&to=2026-01-01']) {
  test(`recovers from ${url}`, async ({ page }) => {
    await page.goto(url);
    await expect(page.getByRole('table').or(page.getByText(/no results|nothing/i))).toBeVisible();
    await expect(page.getByText(/invalid|error/i)).toHaveCount(0); // or a visible Clear filters that works
  });
}
```

Also run the layout check at 320 px for every page and the keyboard-only journey for the primary task.
Evidence: the list of test names above plus the Playwright report path (an `artifact:` in `acceptance.yaml`).
