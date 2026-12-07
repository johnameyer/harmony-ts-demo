import { expect, test } from '@playwright/test';

import { numerals, scoreOf, solutions, solve, submit } from './helpers';

test('solves a sample progression and renders it as a score', async ({ page }) => {
  await page.goto('/');

  await page.selectOption('#sample', { label: 'I vi I6 viio65/ii ii ii65 I64 V7 I' });
  await page.getByRole('button', { name: 'Load Parameters' }).click();
  await expect(page.locator('#key')).toHaveValue('D');

  const score = scoreOf(await submit(page));
  // four voices for each of the nine chords, each labelled with its roman numeral
  await expect(score.locator('g.note')).toHaveCount(36);
  await expect(score.locator('g.harm')).toHaveCount(9);
  await expect(score.locator('g.harm').first()).toHaveText('I');
  // the numerals' font, which stacks inversion figures
  expect(await page.evaluate(async () => {
    await document.fonts.ready;
    return document.fonts.check('16px Campania');
  })).toBe(true);
});

test('lists the newest solution first, and deletes solutions', async ({ page }) => {
  await page.goto('/');

  await solve(page, 'C', 'I IV V I');
  await solve(page, 'Am', 'i iv V i');
  await expect(numerals(solutions(page).nth(0)).first()).toHaveText('i');
  await expect(numerals(solutions(page).nth(1)).first()).toHaveText('I');

  await solutions(page).first()
    .getByRole('button', { name: 'Delete' })
    .click();
  await expect(solutions(page)).toHaveCount(1);
  await expect(numerals(solutions(page).first()).first()).toHaveText('I');
});
