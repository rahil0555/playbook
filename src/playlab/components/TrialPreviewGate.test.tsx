import { act, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { audioLog } from '../test/fakeAudio';
import { createEmptySnapshot, createMemoryAdapter } from '../services/progressService';
import type { ActivityId } from '../types/learning';
import { renderPlayLab } from '../test/utils';
import { TRIAL_PREVIEW_MS } from './TrialPreviewGate';

const SETTLED = { timeout: 15_000 } as const;
const PREVIEW_NAME = /look what.s next/i;
const WALL_NAME = /free trial complete/i;

/** Three finished lessons: the trial is over. `story` lessons are scene counts. */
function trialDone(extra: Partial<Record<ActivityId, number>> = {}) {
  const snap = createEmptySnapshot();
  const lessons = { 'word-builder': 1, sentences: 1, matching: 1, ...extra };
  for (const [id, n] of Object.entries(lessons) as [ActivityId, number][]) snap.perActivity[id] = { ...snap.perActivity[id], completed: n, lessonsCompleted: n };
  return createMemoryAdapter(snap);
}

const card = async (title: string) => (await screen.findByText(title, { selector: 'span' }, SETTLED)).closest('button') as HTMLElement;
const advance = (ms: number) => act(async () => { await vi.advanceTimersByTimeAsync(ms); });
const bar = () => screen.getByRole('progressbar', { name: /next lesson is getting ready/i });

describe('the 9-second anticipation preview', () => {
  beforeEach(() => {
    // only the timers: the preview's countdown is what is under test, not the animation frames
    vi.useFakeTimers({ shouldAdvanceTime: true, toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval'] });
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('is nine seconds long, inside the 8-10 second window', () => {
    expect(TRIAL_PREVIEW_MS).toBe(9000);
    expect(TRIAL_PREVIEW_MS).toBeGreaterThanOrEqual(8000);
    expect(TRIAL_PREVIEW_MS).toBeLessThanOrEqual(10_000);
  });

  it('opens with "Look what’s next!", Edu says it, and a countdown bar starts at zero', async () => {
    const { user } = renderPlayLab({ progressAdapter: trialDone() });
    await user.click(await card('Word Builder'));
    const dialog = await screen.findByRole('dialog', { name: PREVIEW_NAME }, SETTLED);
    expect(dialog).toHaveAttribute('aria-modal', 'true');
    expect(dialog).toHaveFocus();
    expect(within(dialog).getByRole('heading', { name: /look what.s next/i })).toBeInTheDocument();
    expect(bar()).toHaveAttribute('aria-valuemin', '0');
    expect(bar()).toHaveAttribute('aria-valuemax', '9');
    expect(bar()).toHaveAttribute('aria-valuenow', '0');
    expect(audioLog.some((e) => /look what.s next/i.test(e.text ?? ''))).toBe(true);
  });

  it('teases the upcoming word with empty outlines and its clue, never its letters', async () => {
    const { user } = renderPlayLab({ progressAdapter: trialDone() });
    await user.click(await card('Word Builder'));
    const dialog = await screen.findByRole('dialog', { name: PREVIEW_NAME }, SETTLED);
    // three lessons are done, so the next word of the adventurer list is the fourth: BAT
    expect(within(dialog).getByText('A flying animal that sleeps upside down.')).toBeInTheDocument();
    expect(dialog.querySelectorAll('[data-preview-slots] > span')).toHaveLength(3);
    expect(within(dialog).getByText(/Your next lesson: Word Builder/)).toBeInTheDocument();
    expect(dialog.textContent).not.toMatch(/\bbat\b/i);
  });

  it('teases the next story sentence with its first word left blank', async () => {
    const { user } = renderPlayLab({ progressAdapter: trialDone() });
    await user.click(await screen.findByRole('button', { name: 'Spell the story' }, SETTLED));
    const dialog = await screen.findByRole('dialog', { name: PREVIEW_NAME }, SETTLED);
    expect(dialog.querySelector('[data-preview-sentence]')).toHaveTextContent('Rod and Cone _____ two monsters in one!');
    expect(within(dialog).getByText(/Your next lesson: Story words/)).toBeInTheDocument();
  });

  it('fills the bar second by second, and shows the wall only after the nine seconds', async () => {
    const { user } = renderPlayLab({ progressAdapter: trialDone() });
    await user.click(await card('Word Builder'));
    await screen.findByRole('dialog', { name: PREVIEW_NAME }, SETTLED);

    await advance(4000);
    expect(bar()).toHaveAttribute('aria-valuenow', '4');
    expect(bar()).toHaveAttribute('aria-valuetext', '5 seconds to go');
    expect(screen.queryByRole('dialog', { name: WALL_NAME })).toBeNull();

    await advance(4500);
    expect(screen.queryByRole('dialog', { name: WALL_NAME })).toBeNull(); // 8.5 s: still the teaser
    await advance(600);
    expect(await screen.findByRole('dialog', { name: WALL_NAME })).toBeInTheDocument();
  });

  it('then keeps the teaser in sight behind the wall, blurred, out of the way of keyboards and screen readers', async () => {
    const { user, container } = renderPlayLab({ progressAdapter: trialDone() });
    await user.click(await card('Word Builder'));
    await screen.findByRole('dialog', { name: PREVIEW_NAME }, SETTLED);
    await advance(TRIAL_PREVIEW_MS + 100);
    await screen.findByRole('dialog', { name: WALL_NAME });

    const teaser = container.ownerDocument.querySelector<HTMLElement>('[data-trial-preview]')!;
    expect(teaser).toBeInTheDocument();
    expect(teaser).toHaveAttribute('data-phase', 'wall');
    expect(teaser).toHaveAttribute('aria-hidden', 'true');
    expect(teaser.className).toMatch(/blur-md/);
    expect(teaser.querySelector('button, input, a')).toBeNull(); // nothing left to tab to behind the wall
    expect(teaser.querySelector('[data-preview-card]')).not.toBeNull(); // but the picture is still there
    expect(screen.getAllByRole('dialog')).toHaveLength(1);
  });

  it('a grown-up can tap "Unlock now" to go straight to the wall', async () => {
    const { user } = renderPlayLab({ progressAdapter: trialDone() });
    await user.click(await card('Word Builder'));
    await screen.findByRole('dialog', { name: PREVIEW_NAME }, SETTLED);
    await user.click(screen.getByRole('button', { name: 'Unlock now' }));
    expect(await screen.findByRole('dialog', { name: WALL_NAME })).toBeInTheDocument();
    // and the countdown that was running does not open anything a second time
    await advance(TRIAL_PREVIEW_MS + 1000);
    expect(screen.getAllByRole('dialog')).toHaveLength(1);
  });

  it('Escape and "Not now" leave during the teaser, back to Home, and the wall never appears', async () => {
    const { user } = renderPlayLab({ progressAdapter: trialDone() });
    await user.click(await card('Word Builder'));
    await screen.findByRole('dialog', { name: PREVIEW_NAME }, SETTLED);
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(await screen.findByRole('heading', { level: 1, name: /Hello/ })).toBeInTheDocument();
    await advance(TRIAL_PREVIEW_MS + 1000);
    expect(screen.queryByRole('dialog')).toBeNull();

    await user.click(await card('Sentence Fun'));
    await screen.findByRole('dialog', { name: PREVIEW_NAME }, SETTLED);
    await user.click(screen.getByRole('button', { name: 'Not now' }));
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('opens nothing for a learner who is still inside the trial, or has subscribed', async () => {
    const early = renderPlayLab({ progressAdapter: createMemoryAdapter() });
    await early.user.click(await card('Word Builder'));
    await screen.findByRole('heading', { level: 1, name: 'Magic Letters' }, SETTLED);
    await advance(TRIAL_PREVIEW_MS + 1000);
    expect(screen.queryByRole('dialog')).toBeNull();
    early.unmount();

    const paid = renderPlayLab({ progressAdapter: trialDone(), unlocked: true });
    await paid.user.click(await card('Word Builder'));
    await screen.findByRole('heading', { level: 1, name: 'Magic Letters' }, SETTLED);
    expect(screen.queryByRole('dialog')).toBeNull();
  });
});
