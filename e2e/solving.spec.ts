import { expect, test } from './fixtures';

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

test('stops a long-running solve', async ({ page }) => {
  await page.goto('/');
  // the longest sample with the exhaustive search takes minutes
  await page.selectOption('#sample', { label: 'i viio65 i6 iv i ii042 V6 i i6 V65/iv iv V65/V i64 V7 i' });
  await page.getByRole('button', { name: 'Load Parameters' }).click();
  await page.selectOption('#search', 'depth');

  await page.getByRole('button', { name: 'Submit' }).click();
  await page.getByRole('button', { name: 'Stop' }).click();

  await expect(page.getByRole('button', { name: 'Submit' })).toBeVisible();
  await expect(solutions(page)).toHaveCount(0);
  await expect(page.getByText(/Could not|Error/)).toHaveCount(0);

  // and solving works again afterwards
  await solve(page, 'C', 'I IV V I');
});

test('explains invalid parameters instead of solving them', async ({ page }) => {
  await page.goto('/');
  await page.fill('#key', 'H');
  await page.fill('#numerals', 'I X I');
  await page.getByRole('button', { name: 'Submit' }).click();

  await expect(page.getByRole('alert')).toHaveText([ 'Enter a key, like C, Bb or F#m' ]);
  await expect(solutions(page)).toHaveCount(0);

  // with a key, the numerals can be checked against it
  await page.fill('#key', 'C');
  await expect(page.getByRole('alert')).toHaveText([ '"X" isn\'t a roman numeral, like I, ii65 or V7/V' ]);

  await page.fill('#numerals', 'I V I');
  await expect(page.getByRole('alert')).toHaveCount(0);
  await submit(page);
});
