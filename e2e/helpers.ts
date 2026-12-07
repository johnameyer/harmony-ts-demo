import { expect, Locator, Page } from '@playwright/test';

/** Every rendered solution, newest first. */
export function solutions(page: Page) {
  return page.locator('harmony-ts-demo-solution-renderer');
}

/** The score Verovio rendered for a solution. */
export function scoreOf(solution: Locator) {
  return solution.locator('.solution-score > svg');
}

/** The roman numerals labelling a solution's chords. */
export function numerals(solution: Locator) {
  return scoreOf(solution).locator('g.harm');
}

/** Submits the form and waits for the new solution's score to render, returning that solution. */
export async function submit(page: Page) {
  const count = await solutions(page).count();
  await page.getByRole('button', { name: 'Submit' }).click();
  await expect(solutions(page)).toHaveCount(count + 1, { timeout: 60_000 });
  const solution = solutions(page).first();
  await expect(scoreOf(solution)).toBeVisible({ timeout: 30_000 });
  return solution;
}

/** Solves a progression in the given key, returning the rendered solution. */
export async function solve(page: Page, key: string, numerals: string, search = 'default') {
  await page.fill('#key', key);
  await page.fill('#numerals', numerals);
  await page.selectOption('#search', search);
  return submit(page);
}

/** The indices of the chords currently highlighted as playing. */
function playingChords(solution: Locator) {
  // note ids end in c<chord index>
  return solution.locator('.note.playing').evaluateAll(notes => [ ...new Set(notes.map(note => Number(note.id.replace(/.*c/, '')))) ]);
}

/**
 * Waits until exactly `chords` are highlighted. Each chord is only highlighted for a second, so this checks
 * often rather than backing off, which could skip straight past it.
 */
export function expectPlaying(solution: Locator, chords: number[]) {
  return expect.poll(() => playingChords(solution), { intervals: [ 50 ], timeout: 15_000 }).toEqual(chords);
}

/** Records the names of the web workers the page starts, e.g. 'solver' and 'renderer'. */
export function recordWorkers(page: Page) {
  const names: Promise<string>[] = [];
  page.on('worker', worker => names.push(worker.evaluate(() => self.name)));
  return () => Promise.all(names);
}
