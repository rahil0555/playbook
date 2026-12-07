import type { Page } from '@playwright/test';
import { expect, test } from './helpers';

/**
 * The trial, driven the way a child and a parent actually hit it: nothing about the wall is seeded. The first two lessons are
 * written to the device (a real child would have played them), and the THIRD lesson is played with real taps, so these tests prove
 * the whole sequence end to end: the stars, then the "Look what's next!" teaser, then the wall, then a purchase that resumes.
 * (e2e/paywall.spec.ts seeds all three lessons, which is faster but assumes the record the app would have written.)
 */
const PROGRESS_KEY = 'edurance.playlab.progress.v1';
const SETTLED = { timeout: 30_000 };

// the trial itself is under test: the device is not a subscriber's
test.use({ unlocked: false });

const perActivity = (id: string, n: number) => ({ started: n, answered: n, correct: n, firstTryCorrect: n, completed: n, lessonsCompleted: n, bestStars: n ? 3 : 0 });

/** Two finished lessons on the device: one lesson of free trial is left. */
async function twoLessonsDone(page: Page) {
  const done = { 'word-builder': 1, sentences: 1 } as Record<string, number>;
  const snap = {
    version: 1, stars: 6, activitiesStarted: 2, questionsAnswered: 0, correctAnswers: 0, firstTryCorrect: 0, activitiesCompleted: 2,
    perActivity: Object.fromEntries(['alphabet', 'phonics', 'word-builder', 'sentences', 'matching', 'story'].map((id) => [id, perActivity(id, done[id] ?? 0)])),
    exploredLetters: [], matchingVariantsDone: [], badges: [], recent: [],
  };
  await page.addInitScript(([key, value]) => window.localStorage.setItem(key as string, value as string), [PROGRESS_KEY, JSON.stringify(snap)] as const);
}

/** Play one Letter <-> Picture round with real taps, every pair right first time. */
async function playMatchingRound(page: Page) {
  await page.locator('[data-activity="matching"]').click(SETTLED);
  await page.locator('[data-game="letter-picture"]').click(SETTLED);
  await page.getByText(/Pairs matched: 0 of 5/).waitFor(SETTLED);
  const pairIds = await page.locator('[data-side="left"]').evaluateAll((els) => els.map((e) => (e as HTMLElement).dataset.pairId ?? ''));
  for (const id of pairIds) {
    await page.locator(`[data-side="left"][data-pair-id="${id}"]`).click(SETTLED);
    await page.locator(`[data-side="right"][data-pair-id="${id}"]`).click(SETTLED);
  }
}

const teaser = (page: Page) => page.getByRole('dialog', { name: /look what.s next/i });
const wall = (page: Page) => page.getByRole('dialog', { name: /free trial complete/i });

test('the real app renders its home screen, and the Letter Playground never meets a wall', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => window.localStorage.clear());
  await page.reload();
  await expect(page.getByRole('heading', { name: /Pick an activity/i })).toBeVisible(SETTLED);

  await page.locator('[data-activity="alphabet"]').click(SETTLED);
  await page.locator('button[aria-label^="Letter A,"]').waitFor(SETTLED);
  // far more than the old 12-letter allowance: each tap is a free letter
  for (const letter of 'ABCDEFGHIJKLMNOP') {
    const tile = page.locator(`button[aria-label^="Letter ${letter},"]`);
    await tile.waitFor({ state: 'attached', timeout: SETTLED.timeout });
    await tile.click({ force: true, timeout: SETTLED.timeout });
  }
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page.locator('button[aria-label^="Letter A,"]')).toBeVisible();
});

test('finishing the third lesson shows the stars, then the teaser, then the wall; a purchase starts the next lesson afresh', async ({ page }) => {
  await twoLessonsDone(page);
  await page.route('**/api/cashfree/create-order', (route) => route.fulfill({ json: { mode: 'demo' } }));
  await page.goto('/');
  await page.locator('[data-activity="phonics"]').waitFor(SETTLED);

  await playMatchingRound(page);
  // the child gets a moment with their stars before anything takes over
  await expect(page.getByRole('region', { name: /Amazing|Great work|You did it/ })).toBeVisible(SETTLED);
  await expect(teaser(page)).toBeVisible({ timeout: 15_000 });
  await expect(page.getByRole('progressbar', { name: /next lesson is getting ready/i })).toHaveAttribute('aria-valuemax', '9');

  // the countdown ends by itself: the wall comes over the same teaser
  await expect(wall(page)).toBeVisible({ timeout: 20_000 });
  await expect(wall(page)).toBeFocused();

  const dialog = wall(page);
  const label = (await dialog.locator('label[for="pl-paywall-answer"]').textContent()) ?? '';
  const [a, b] = (label.match(/(\d+)\s*\+\s*(\d+)/) ?? []).slice(1).map(Number);
  expect(a, `the wall asks a real sum, saw: ${label}`).toBeGreaterThan(0);
  await dialog.locator('#pl-paywall-answer').fill(String((a ?? 0) + (b ?? 0)));
  await dialog.getByRole('button', { name: 'Continue to payment' }).click();
  await dialog.getByLabel(/mobile number/i).fill('9876543210');
  await dialog.getByRole('button', { name: /^Pay .* securely$/ }).click();

  // back in Match & Play, at the games hub: the NEXT lesson, not the summary that was just played
  await expect(wall(page)).toHaveCount(0);
  await expect(page.getByText('Pick a game. Each one is a quick round of five.')).toBeVisible(SETTLED);
  expect(page.url()).toContain('matching');

  // and the purchase is remembered: nothing is locked any more
  await page.locator('[aria-label="Back to home"]').click();
  await expect(page.locator('[data-locked="true"]')).toHaveCount(0);
});
