import { screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { renderPlayLab } from '../../test/utils';

// A fixed round that starts with an "arrange the words" sentence ("The cat is sleeping.").
vi.mock('../../lib/random', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../lib/random')>();
  return {
    ...actual,
    pickFresh: <T extends { id: string }>(pool: readonly T[]) => ['s1', 's3'].map((id) => pool.find((p) => p.id === id)).filter((x): x is T => !!x),
  };
});

const firstSlot = () => document.querySelector<HTMLElement>('[data-slot="0"]')!;

describe('Sentence Fun scaffolding follows the grammar tier', () => {
  it('Starter shows the first word faintly in its slot, as a guide', async () => {
    renderPlayLab({ initialActivity: 'sentences', level: undefined, learnerAge: 5 });
    await screen.findByRole('heading', { level: 1, name: /Build the Sentence/ }, { timeout: 5000 });
    expect(firstSlot().textContent).toBe('The');
    expect(firstSlot().querySelector('[aria-hidden="true"]')).not.toBeNull(); // a guide, not a placed word
    expect(firstSlot()).toHaveAttribute('data-state', 'empty');
    // the other slots keep only their number: just the start is given
    expect(document.querySelector('[data-slot="1"]')!.textContent).toBe('2');
  });

  it('Explorer and Adventurer give no guide', async () => {
    renderPlayLab({ initialActivity: 'sentences', level: undefined, learnerAge: 6 });
    await screen.findByRole('heading', { level: 1, name: /Build the Sentence/ }, { timeout: 5000 });
    expect(firstSlot().textContent).toBe('1');
  });
});
