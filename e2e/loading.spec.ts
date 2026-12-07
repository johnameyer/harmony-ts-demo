import { expect, test } from '@playwright/test';

import { recordWorkers, scoreOf, solutions, solve } from './helpers';

test('loads the renderer once, when the page is idle', async ({ page }) => {
  const workers = recordWorkers(page);
  await page.goto('/');

  // Verovio is preloaded before anything is solved, so the first score doesn't wait for it
  await expect.poll(workers).toContain('renderer');

  await solve(page, 'C', 'I IV V I');
  await solve(page, 'C', 'I V I');
  expect((await workers()).filter(name => name === 'renderer')).toHaveLength(1);
});

test('recovers when the renderer fails to load', async ({ page, context }) => {
  // find the renderer's script, which has a content hash in its name
  let rendererUrl: string | undefined;
  page.on('worker', async worker => {
    if(await worker.evaluate(() => self.name) === 'renderer') {
      rendererUrl = worker.url();
    }
  });
  await page.goto('/');
  await expect.poll(() => rendererUrl).toBeDefined();

  let blocked = true;
  await context.route(rendererUrl!, route => blocked ? route.abort() : route.continue());
  const fresh = await context.newPage();
  await fresh.goto('/');
  await fresh.fill('#key', 'C');
  await fresh.fill('#numerals', 'I IV V I');
  await fresh.getByRole('button', { name: 'Submit' }).click();
  await expect(solutions(fresh).first()).toContainText('Could not render solution', { timeout: 60_000 });

  blocked = false;
  const recovered = await solve(fresh, 'C', 'I V I');
  await expect(scoreOf(recovered)).toBeVisible();
});
