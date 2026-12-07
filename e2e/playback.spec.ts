import { expect, test } from '@playwright/test';

import { expectPlaying, solutions, solve } from './helpers';

// Playback steps through a chord a second, so these wait for the highlight rather than fixed delays
test.describe('playback', () => {
  test('highlights each chord in turn, then clears', async ({ page }) => {
    await page.goto('/');
    const solution = await solve(page, 'C', 'I IV V I');

    await solution.getByRole('button', { name: 'Play' }).click();

    for(const chord of [ 0, 1, 2, 3 ]) {
      await expectPlaying(solution, [ chord ]);
    }
    await expectPlaying(solution, []);
  });

  test('restarts from the first chord when played again', async ({ page }) => {
    await page.goto('/');
    const solution = await solve(page, 'C', 'I IV V I');
    const play = solution.getByRole('button', { name: 'Play' });

    await play.click();
    await expectPlaying(solution, [ 2 ]);
    await play.click();

    await expectPlaying(solution, [ 0 ]);
    await expectPlaying(solution, [ 1 ]);
  });

  test('deleting a solution mid-playback leaves the others playable', async ({ page }) => {
    await page.goto('/');
    await solve(page, 'C', 'I IV V I');
    const playing = await solve(page, 'Am', 'i iv V i');

    await playing.getByRole('button', { name: 'Play' }).click();
    await expectPlaying(playing, [ 1 ]);
    await playing.getByRole('button', { name: 'Delete' }).click();
    await expect(solutions(page)).toHaveCount(1);

    const remaining = solutions(page).first();
    await remaining.getByRole('button', { name: 'Play' }).click();
    await expectPlaying(remaining, [ 0 ]);
    await expectPlaying(remaining, [ 1 ]);
    await expect(page.getByText('Could not')).toHaveCount(0);
  });
});
