import { screen } from '@testing-library/react';
import type { UserEvent } from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { renderPlayLab } from '../../test/utils';

// two short sentences, so the whole story can be finished in a few taps
vi.mock('../../data/en/story', () => {
  const englishStories = [
    { id: 'we-are', sentence: 'We are here.', targets: ['are'], hint: 'Two friends.' },
    { id: 'one-sun', sentence: 'One sun is up.', targets: ['one'], hint: 'The first number.' },
  ];
  return { englishStories, englishStory: englishStories[0] };
});

const realTile = (value: string) => [...document.querySelectorAll<HTMLElement>(`ul[aria-label="Loose letters"] [data-magic-tile][data-value="${value}"]`)].find((t) => t.dataset.decoy === 'false')!;
const slot = (i: number) => document.querySelector<HTMLElement>(`[data-magic-slot="${i}"]`)!;

async function spell(user: UserEvent, word: string) {
  await screen.findAllByLabelText(/^Slot \d, empty/);
  for (const [i, letter] of [...word].entries()) {
    await user.click(realTile(letter));
    await user.click(slot(i));
  }
}

describe('finishing the story', () => {
  it('is tracked as "story", never as "word-builder": its answers, rounds and lessons are its own', async () => {
    const onAnswerSubmit = vi.fn();
    const onActivityComplete = vi.fn();
    const { user, adapter } = renderPlayLab({ initialActivity: 'story', onAnswerSubmit, onActivityComplete });
    await screen.findByText('Sentence 1 of 2, word 1 of 1');
    await spell(user, 'are');
    await screen.findByRole('button', { name: 'Hear “One”' }, { timeout: 6000 });
    await spell(user, 'one');
    await screen.findByText('You spelled every word in all 2 sentences!', {}, { timeout: 8000 });

    expect(onAnswerSubmit.mock.calls.length).toBeGreaterThan(0);
    for (const [answer] of onAnswerSubmit.mock.calls) expect(answer.activityId).toBe('story');
    expect(onActivityComplete).toHaveBeenCalledTimes(1);
    expect(onActivityComplete.mock.calls[0]![0]).toMatchObject({ activityId: 'story', total: 2 });
    const saved = adapter.load() as { perActivity: Record<string, { started: number; completed: number; lessonsCompleted: number; correct: number }> };
    expect(saved.perActivity.story).toMatchObject({ started: 1, completed: 1, lessonsCompleted: 2 }); // a lesson per sentence
    expect(saved.perActivity['word-builder']).toMatchObject({ started: 0, completed: 0, lessonsCompleted: 0, correct: 0 });
  }, 25000);

  it('each finished sentence is a trial lesson: the last free one opens the teaser of the next, then the wall, and a purchase resumes the story where it was', async () => {
    // one free lesson, so the first sentence ends the trial
    const { user } = renderPlayLab({ initialActivity: 'story', paywall: { freeLessons: 1 } });
    await screen.findByText('Sentence 1 of 2, word 1 of 1');
    await spell(user, 'are');
    const preview = await screen.findByRole('dialog', { name: /look what.s next/i }, { timeout: 9000 });
    // the teaser is the sentence that comes next, and the story behind it has moved on to it
    expect(preview.querySelector('[data-preview-sentence]')).toHaveTextContent('_____ sun is up.');
    expect(screen.getByText('Sentence 2 of 2, word 1 of 1')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Unlock now' }));
    const wall = await screen.findByRole('dialog', { name: /free trial complete/i });
    expect(wall).toHaveTextContent(/Story words/);
  }, 25000);

  it('moves from one sentence to the next, then says every sentence is done once the last word is spelled', async () => {
    const { user } = renderPlayLab({ initialActivity: 'story' });
    expect(await screen.findByText('Sentence 1 of 2, word 1 of 1')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Hear “are”' })).toHaveAttribute('data-state', 'target');

    await spell(user, 'are');
    // no Next button: the next sentence comes by itself once the celebration is over
    expect(await screen.findByRole('button', { name: 'Hear “One”' }, { timeout: 6000 })).toHaveAttribute('data-state', 'target');
    expect(screen.getByText('Sentence 2 of 2, word 1 of 1')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Hear “are”' })).toBeNull();

    await spell(user, 'one');
    expect(await screen.findByText('You spelled every word in all 2 sentences!', {}, { timeout: 8000 })).toBeInTheDocument();
  }, 20000);
});
