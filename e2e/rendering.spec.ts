import { expect, test } from './fixtures';

import { scoreOf, solve } from './helpers';

const LONG_PROGRESSION = Array(8).fill('I IV V I')
  .join(' ');

test('gives every note a unique id across solutions, for highlighting', async ({ page }) => {
  await page.goto('/');

  await solve(page, 'C', 'I IV V I');
  await solve(page, 'C', 'I IV V I');

  const ids = await page.locator('.solution-score [id]').evaluateAll(elements => elements.map(element => element.id));
  expect(new Set(ids).size).toBe(ids.length);
});

test('fits a phone screen without scrolling sideways', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 900 });
  await page.goto('/');
  const overflow = () => page.evaluate(() => document.documentElement.scrollWidth - innerWidth);

  expect(await overflow()).toBeLessThanOrEqual(0);
  await solve(page, 'C', LONG_PROGRESSION, 'greedy');
  expect(await overflow()).toBeLessThanOrEqual(0);
});

test('wraps a long progression to fit a narrow screen', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 900 });
  await page.goto('/');

  const score = scoreOf(await solve(page, 'C', LONG_PROGRESSION, 'greedy'));

  expect(await score.locator('g.system').count()).toBeGreaterThan(1);
  // fits its container without scrolling sideways, and without being shrunk out of legibility
  const container = score.locator('..');
  expect(await container.evaluate(element => element.scrollWidth - element.clientWidth)).toBeLessThanOrEqual(0);
  const { shown, natural } = await score.evaluate(svg => ({ shown: svg.getBoundingClientRect().width, natural: parseFloat(svg.getAttribute('width')!) }));
  expect(shown / natural).toBeGreaterThan(0.9);
});

test('re-flows the score when the window is resized', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/');

  const systems = scoreOf(await solve(page, 'C', LONG_PROGRESSION, 'greedy')).locator('g.system');
  const wide = await systems.count();

  await page.setViewportSize({ width: 600, height: 900 });
  await expect.poll(() => systems.count()).toBeGreaterThan(wide);
});
