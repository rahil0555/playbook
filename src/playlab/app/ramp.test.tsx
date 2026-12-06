import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { createEmptySnapshot, createMemoryAdapter } from '../services/progressService';
import { renderPlayLab } from '../test/utils';
import type { SkillId, SkillMastery } from '../types/learning';

/** The ramp as a child sees it: the same screens, with the scaffolding of the tier each skill is at. */

const FOUND = { rollingAccuracy: 0.9, streak: 3, attempts: 12, tierAttempts: 6 } as const;

/** A saved learner with these skills at these tiers (everything else has no history). */
function savedAt(levels: Partial<Record<SkillId, SkillMastery['level']>>) {
  const snapshot = createEmptySnapshot();
  for (const [skill, level] of Object.entries(levels) as [SkillId, SkillMastery['level']][]) snapshot.skillMastery[skill] = { ...FOUND, level };
  return createMemoryAdapter(snapshot);
}

const letterButtons = () => document.querySelectorAll('ul[aria-label="Alphabet"] button[data-letter]');

describe('Letter Playground follows the letter-recognition tier', () => {
  it('a 5-year-old beginner meets ten Starter letters, not the whole alphabet', async () => {
    renderPlayLab({ initialActivity: 'alphabet', level: undefined, learnerAge: 5 });
    await screen.findByRole('heading', { level: 1, name: /Letter Playground/ });
    expect(letterButtons()).toHaveLength(10);
    expect(screen.queryByRole('button', { name: /^Letter Z,/ })).toBeNull();
    expect(screen.getByRole('button', { name: /^Letter A,/ })).toBeInTheDocument();
  });

  it('shows the whole alphabet to a 7-year-old, and opens more letters for a child who has shown they know them', async () => {
    renderPlayLab({ initialActivity: 'alphabet', level: undefined, learnerAge: 7 });
    await screen.findByRole('heading', { level: 1, name: /Letter Playground/ });
    expect(letterButtons()).toHaveLength(26);
  });

  it('opens the Explorer letters once letter-recognition is at Explorer, even for a 5-year-old', async () => {
    renderPlayLab({ initialActivity: 'alphabet', level: undefined, learnerAge: 5, progressAdapter: savedAt({ 'letter-recognition': 'explorer' }) });
    await screen.findByRole('heading', { level: 1, name: /Letter Playground/ });
    await screen.findByRole('button', { name: /^Letter E,/ });
    expect(letterButtons()).toHaveLength(17);
    expect(screen.queryByRole('button', { name: /^Letter Z,/ })).toBeNull();
  });
});

describe('Match & Play follows the tier', () => {
  it.each([
    ['a Starter child', { learnerAge: 5 }, 3],
    ['an Explorer child', { learnerAge: 6 }, 4],
    ['an Adventurer child', { learnerAge: 7 }, 5],
  ])('%s plays a board of %i pairs', async (_who, props, pairs) => {
    const { user } = renderPlayLab({ initialActivity: 'matching', level: undefined, ...props });
    await user.click(await screen.findByRole('button', { name: /Letter ↔ Picture/ }));
    expect(await screen.findByText(`Pairs matched: 0 of ${pairs}`)).toBeInTheDocument();
  });
});

describe('Sound Discovery follows the phonics tier', () => {
  it('offers three letters to choose from at Starter and four at Explorer', async () => {
    const starter = renderPlayLab({ initialActivity: 'phonics', level: undefined, learnerAge: 5 });
    await starter.user.click(await screen.findByRole('tab', { name: 'Listen & choose' }));
    expect(await screen.findAllByRole('button', { name: /^Letter [A-Z] [a-z]/ })).toHaveLength(3);
    starter.unmount();

    const explorer = renderPlayLab({ initialActivity: 'phonics', level: undefined, learnerAge: 6 });
    await explorer.user.click(await screen.findByRole('tab', { name: 'Listen & choose' }));
    expect(await screen.findAllByRole('button', { name: /^Letter [A-Z] [a-z]/ })).toHaveLength(4);
  });

  it('only quizzes the Starter letters to a child whose phonics is at Starter, even at age 9', async () => {
    const { user } = renderPlayLab({ initialActivity: 'phonics', level: undefined, learnerAge: 9, progressAdapter: savedAt({ phonics: 'starter' }) });
    await user.click(await screen.findByRole('tab', { name: 'Listen & choose' }));
    const choices = await screen.findAllByRole('button', { name: /^Letter [A-Z] [a-z]/ });
    const starterLetters = new Set('abcdfhmpst'.split(''));
    for (const c of choices) expect(starterLetters.has(c.getAttribute('data-choice') ?? ''), c.getAttribute('aria-label') ?? '').toBe(true);
  });
});

describe('Magic Letters follows the tier of each word’s skill', () => {
  it('a 5-year-old whose spelling and blending have both reached Explorer gets one decoy letter', async () => {
    renderPlayLab({ initialActivity: 'word-builder', level: undefined, learnerAge: 5, progressAdapter: savedAt({ spelling: 'explorer', blending: 'explorer' }) });
    await screen.findByRole('heading', { level: 1, name: 'Magic Letters' });
    await screen.findAllByLabelText(/^Slot \d, empty/);
    expect(document.querySelectorAll('[data-magic-tile][data-decoy="true"]')).toHaveLength(1);
  });

  it('a 7-year-old whose spelling and blending have fallen back to Starter gets three-letter words and no decoys', async () => {
    renderPlayLab({ initialActivity: 'word-builder', level: undefined, learnerAge: 7, progressAdapter: savedAt({ spelling: 'starter', blending: 'starter' }) });
    await screen.findByRole('heading', { level: 1, name: 'Magic Letters' });
    await screen.findAllByLabelText(/^Slot \d, empty/);
    expect(document.querySelectorAll('[data-magic-slot]')).toHaveLength(3);
    expect(document.querySelectorAll('[data-magic-tile][data-decoy="true"]')).toHaveLength(0);
  });
});

describe('Story Words follows the story skills', () => {
  it('a Starter reader is given four stories, and the screen says so', async () => {
    renderPlayLab({ initialActivity: 'story', level: undefined, learnerAge: 5 });
    expect(await screen.findByText(/Sentence 1 of 4, word 1 of 3/)).toBeInTheDocument();
  });
});
