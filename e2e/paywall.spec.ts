import type { Page } from '@playwright/test';
import { expect, test } from './helpers';

/**
 * The 3-lesson free trial, the 9-second "Look what's next!" teaser and the end-of-trial wall, driven in a real browser against
 * the built app.
 *
 * The trial counts finished lessons from the EXISTING progress snapshot, so a test seeds the same localStorage key the app writes
 * (edurance.playlab.progress.v1) to stand for "the child has already played three lessons". No product DOM is instrumented.
 * The payment server is stubbed (the preview server has no /api): `{ mode: 'demo' }` is what a server with no Cashfree keys answers.
 */
const PROGRESS_KEY = 'edurance.playlab.progress.v1';
const ENTITLEMENT_KEY = 'edurance.playlab.entitlement.v1';
const ACTIVITY_IDS = ['alphabet', 'phonics', 'word-builder', 'sentences', 'matching', 'story'];

/** A snapshot the app's own store can read, with this many finished lessons in each activity. */
function snapshot(lessons: Record<string, number>) {
  const perActivity = Object.fromEntries(
    ACTIVITY_IDS.map((id) => {
      const n = lessons[id] ?? 0;
      return [id, { started: n, answered: n, correct: n, firstTryCorrect: n, completed: n, lessonsCompleted: n, bestStars: n ? 3 : 0 }];
    }),
  );
  const rounds = Object.values(lessons).reduce((a, b) => a + b, 0);
  return { version: 1, stars: rounds * 3, activitiesStarted: rounds, questionsAnswered: 0, correctAnswers: 0, firstTryCorrect: 0, activitiesCompleted: rounds, perActivity, exploredLetters: [], matchingVariantsDone: [], badges: [], recent: [] };
}

/** Three finished lessons: the free trial is over. */
async function seedTrialDone(page: Page) {
  await page.addInitScript(([key, value]) => window.localStorage.setItem(key as string, value as string), [PROGRESS_KEY, JSON.stringify(snapshot({ 'word-builder': 1, sentences: 1, matching: 1 }))] as const);
}

/** What a server with no Cashfree keys answers, so the demo unlock path can be taken. */
async function demoServer(page: Page) {
  await page.route('**/api/cashfree/create-order', (route) => route.fulfill({ json: { mode: 'demo' } }));
}

const wall = (page: Page) => page.getByRole('dialog', { name: /free trial complete/i });
const teaser = (page: Page) => page.getByRole('dialog', { name: /look what.s next/i });
/** Each activity screen is its own lazy-loaded chunk, so the FIRST open of a route pays the import. */
const SETTLED = { timeout: 30_000 } as const;
const openScreen = (page: Page, name: RegExp) => expect(page.getByRole('heading', { level: 1, name })).toBeVisible(SETTLED);
const home = (page: Page) => expect(page.getByRole('heading', { level: 1, name: /Hello/ })).toBeVisible();

/** Click a gated card, skip the countdown as a grown-up would, and wait for the wall. */
async function openWall(page: Page, name = /Word Builder/) {
  await page.getByRole('button', { name }).first().click();
  await expect(teaser(page)).toBeVisible(SETTLED);
  // dispatched, not clicked: on a busy machine the nine seconds can pass while Playwright waits for the button to be "stable"
  await page.getByRole('button', { name: 'Unlock now' }).dispatchEvent('click', undefined, { timeout: 3000 }).catch(() => undefined);
  await expect(wall(page)).toBeVisible({ timeout: 15_000 });
}

async function passGate(page: Page) {
  const dialog = wall(page);
  const label = await dialog.getByText(/What is \d+ \+ \d+\?/).innerText();
  const [, a, b] = label.match(/(\d+) \+ (\d+)/)!;
  await dialog.getByLabel(/What is \d+ \+ \d+\?/).fill(String(Number(a) + Number(b)));
  await dialog.getByRole('button', { name: 'Continue to payment' }).click();
  await expect(dialog.getByLabel(/mobile number/i)).toBeVisible();
}

async function pay(page: Page) {
  const dialog = wall(page);
  await dialog.getByLabel(/mobile number/i).fill('98765 43210');
  await dialog.getByRole('button', { name: /^Pay .* securely$/ }).click();
}

test.describe('the free trial and its wall', () => {
  // these specs are about the trial itself: the device is NOT a subscriber's
  test.use({ unlocked: false });

  test('a fresh child plays a skill activity with no wall', async ({ page }) => {
    await page.goto('/');
    await home(page);
    await page.getByRole('button', { name: /Word Builder/ }).first().click();
    await openScreen(page, /Magic Letters/);
    await expect(page.getByRole('dialog')).toHaveCount(0);
  });

  test('after three lessons, a gated card shows the teaser (not the wall), with a countdown, and the child stays on Home', async ({ page }) => {
    await seedTrialDone(page);
    await page.goto('/');
    await home(page);
    await page.getByRole('button', { name: /Word Builder/ }).first().click();

    await expect(teaser(page)).toBeVisible(SETTLED);
    await expect(wall(page)).toHaveCount(0);
    await expect(teaser(page)).toBeFocused();
    const bar = page.getByRole('progressbar', { name: /next lesson is getting ready/i });
    await expect(bar).toHaveAttribute('aria-valuemax', '9');
    await expect(page.getByRole('heading', { level: 1, name: /Hello/ })).toBeVisible();
  });

  test('the wall follows the nine-second countdown on its own, over the blurred teaser', async ({ page }) => {
    await seedTrialDone(page);
    await page.goto('/');
    await page.getByRole('button', { name: /Sentence Fun/ }).first().click();
    await expect(teaser(page)).toBeVisible(SETTLED);
    await expect(wall(page)).toHaveCount(0);

    await expect(wall(page)).toBeVisible({ timeout: 15_000 });
    const preview = page.locator('[data-trial-preview]');
    await expect(preview).toHaveAttribute('data-phase', 'wall');
    await expect(preview).toHaveAttribute('aria-hidden', 'true');
    expect(await preview.evaluate((el) => getComputedStyle(el).filter)).toMatch(/blur/);
    await expect(wall(page)).toBeFocused();
  });

  test('the three plans, their prices and the ways to pay are on the wall', async ({ page }) => {
    await seedTrialDone(page);
    await page.goto('/');
    await openWall(page);
    const dialog = wall(page);
    await expect(dialog.getByText('₹399')).toBeVisible();
    await expect(dialog.getByText('₹1,799')).toBeVisible();
    await expect(dialog.getByText('₹2,999')).toBeVisible();
    await expect(dialog.getByText(/Most Popular/)).toBeVisible();
    await expect(dialog.getByText(/Best Value/)).toBeVisible();
    await expect(dialog.getByText('UPI QR • GPay • PhonePe • Paytm • Cards • Net Banking • AutoPay')).toBeVisible();
  });

  test('every skill card is locked, and Letter Playground and Sound Discovery stay open', async ({ page }) => {
    await seedTrialDone(page);
    await page.goto('/');
    await home(page);
    for (const id of ['word-builder', 'sentences', 'matching']) await expect(page.locator(`[data-activity="${id}"][data-locked="true"]`)).toBeVisible();
    for (const id of ['alphabet', 'phonics']) await expect(page.locator(`[data-activity="${id}"][data-locked="true"]`)).toHaveCount(0);

    await page.getByRole('button', { name: /Letter Playground/ }).click();
    await openScreen(page, /Letter Playground/);
    await expect(page.getByRole('dialog')).toHaveCount(0);
  });

  test('the Discover tab of Sound Discovery is free, its quiz is a lesson behind the wall', async ({ page }) => {
    await seedTrialDone(page);
    await page.goto('/');
    await page.getByRole('button', { name: /Sound Discovery/ }).click();
    await openScreen(page, /Sound Discovery/);
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await page.getByRole('tab', { name: 'Listen & choose' }).click();
    await expect(teaser(page)).toBeVisible(SETTLED);
  });

  test('a grown-up pays (demo server), the wall closes and the child lands in the lesson they wanted', async ({ page }) => {
    await seedTrialDone(page);
    await demoServer(page);
    await page.goto('/');
    await openWall(page);
    await passGate(page);
    await pay(page);
    await expect(wall(page)).toHaveCount(0);
    await openScreen(page, /Magic Letters/);
    const entitlement = await page.evaluate((key) => JSON.parse(window.localStorage.getItem(key) ?? '{}'), ENTITLEMENT_KEY);
    expect(entitlement).toMatchObject({ unlocked: true, planId: 'six-month', orderId: null });
  });

  test('a phone number is needed, and a wrong sum never reaches it', async ({ page }) => {
    await seedTrialDone(page);
    await page.goto('/');
    await openWall(page);
    const dialog = wall(page);
    await dialog.getByLabel(/What is \d+ \+ \d+\?/).fill('0');
    await dialog.getByRole('button', { name: 'Continue to payment' }).click();
    await expect(dialog.getByRole('alert')).toHaveText(/not quite right/i);
    await expect(dialog.getByLabel(/mobile number/i)).toHaveCount(0);

    await passGate(page);
    await dialog.getByLabel(/mobile number/i).fill('12345');
    await dialog.getByRole('button', { name: /^Pay .* securely$/ }).click();
    await expect(dialog.getByRole('alert')).toHaveText(/10-digit/i);
  });

  test('an endpoint that answers with something other than a payment order never unlocks anything', async ({ page }) => {
    await seedTrialDone(page);
    // what a dev server with no /api answers: a web page, with a 200
    await page.route('**/api/cashfree/create-order', (route) => route.fulfill({ status: 200, contentType: 'text/html', body: '<!doctype html><title>PlayLab</title>' }));
    await page.goto('/');
    await openWall(page);
    await passGate(page);
    await pay(page);
    await expect(wall(page).getByRole('alert')).toHaveText(/could not start the payment/i);
    await expect(wall(page)).toBeVisible();
  });

  test('the purchase survives a reload', async ({ page }) => {
    await seedTrialDone(page);
    await demoServer(page);
    await page.goto('/');
    await openWall(page);
    await passGate(page);
    await pay(page);
    await openScreen(page, /Magic Letters/);

    await page.goto('/');
    await home(page);
    await expect(page.locator('[data-locked="true"]')).toHaveCount(0);
    await page.getByRole('button', { name: /Sentence Fun/ }).first().click();
    await openScreen(page, /Build the Sentence|Finish the Sentence/);
    await expect(page.getByRole('dialog')).toHaveCount(0);
  });

  test('Escape and "Not now" return the child to Home, from the teaser and from the wall', async ({ page }) => {
    await seedTrialDone(page);
    await page.goto('/');
    await page.getByRole('button', { name: /Word Builder/ }).first().click();
    await expect(teaser(page)).toBeVisible(SETTLED);
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await home(page);

    await openWall(page, /Match & Play/);
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await home(page);

    await openWall(page, /Sentence Fun/);
    await wall(page).getByRole('button', { name: /Not now/ }).click();
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await home(page);
  });

  test('My Stars stays reachable once the wall is closed', async ({ page }) => {
    await seedTrialDone(page);
    await page.goto('/');
    await openWall(page);
    await page.keyboard.press('Escape');
    await page.getByRole('button', { name: /My Stars/ }).first().click();
    await openScreen(page, /My Stars/);
    await expect(page.getByRole('dialog')).toHaveCount(0);
  });
});
