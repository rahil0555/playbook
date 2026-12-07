import { describe, expect, it } from 'vitest';
import { englishPack } from '../data/en';
import { createEmptySnapshot } from '../services/progressService';
import type { ActivityId, ContentPack, DifficultyLevel } from '../types/learning';
import { buildTrialPreview, gapOut } from './trialPreview';

const at = (level: DifficultyLevel) => () => level;

function played(lessons: Partial<Record<ActivityId, number>>) {
  const snap = createEmptySnapshot();
  for (const [id, n] of Object.entries(lessons) as [ActivityId, number][]) snap.perActivity[id] = { ...snap.perActivity[id], lessonsCompleted: n };
  return snap;
}

describe('the lesson teaser', () => {
  it('Word Builder: the next word as its picture, clue and empty outlines, never its letters', () => {
    const p = buildTrialPreview('word-builder', englishPack, played({ 'word-builder': 3 }), at('adventurer'));
    const word = englishPack.words[3]!;
    expect(p).toMatchObject({ activityId: 'word-builder', title: 'Word Builder', illustration: word.illustration, prompt: word.clue, slots: word.text.length, chips: [] });
    expect(JSON.stringify({ ...p, illustration: undefined })).not.toContain(`"${word.text}"`); // the picture is shown; the letters are not
  });

  it('moves on as lessons are finished, and wraps round', () => {
    const next = (n: number) => buildTrialPreview('word-builder', englishPack, played({ 'word-builder': n }), at('adventurer')).prompt;
    expect(next(3)).not.toBe(next(4));
    expect(next(3 + englishPack.words.length)).toBe(next(3));
  });

  it('never teases a lesson above the child’s level', () => {
    for (let n = 0; n < 30; n++) {
      const p = buildTrialPreview('word-builder', englishPack, played({ 'word-builder': n }), at('starter'));
      expect(p.slots, String(n)).toBe(3);
    }
  });

  it('Story Words: the next sentence, by sentences finished, with its first word left blank', () => {
    const first = buildTrialPreview('story', englishPack, played({ story: 0 }), at('adventurer'));
    expect(first.sentence).toBe('Rod and Cone _____ two monsters in one!');
    expect(first.slots).toBe(3);
    const third = buildTrialPreview('story', englishPack, played({ story: 2 }), at('adventurer'));
    expect(third.sentence).toBe('I can see a _____ sun in the sky.');
  });

  it('Sentence Fun: a fill-in sentence shows its gap, an arrange sentence shows its words out of order', () => {
    const fill = buildTrialPreview('sentences', { ...englishPack, sentences: [englishPack.sentences[1]!] }, played({}), at('adventurer'));
    expect(fill.sentence).toBe('I like _____.');
    expect(fill.chips).toEqual([]);
    const arrange = buildTrialPreview('sentences', { ...englishPack, sentences: [englishPack.sentences[0]!] }, played({}), at('adventurer'));
    expect(arrange.chips).toEqual(['sleeping', 'is', 'cat', 'The']);
    expect(arrange.sentence).toBeUndefined();
  });

  it('Match & Play and the Sound quiz: a few letters to pair up', () => {
    const match = buildTrialPreview('matching', englishPack, played({}), at('starter'));
    expect(match.chips).toHaveLength(3);
    expect(match.prompt).toMatch(/Match each letter/);
    const quiz = buildTrialPreview('phonics', englishPack, played({}), at('starter'));
    expect(quiz.chips).toHaveLength(3);
    expect(quiz.prompt).toMatch(/Listen/);
  });

  it('falls back to the activity itself when there is nothing at the child’s level to show', () => {
    const empty: ContentPack = { ...englishPack, words: [], stories: [], sentences: [], letters: [] };
    for (const id of ['word-builder', 'story', 'sentences', 'matching', 'phonics'] as const) {
      const p = buildTrialPreview(id, empty, played({}), at('starter'));
      expect(p.title.length, id).toBeGreaterThan(0);
      expect(p.prompt.length, id).toBeGreaterThan(0);
      expect(p.chips, id).toEqual([]);
      expect(p.slots, id).toBe(0);
    }
  });

  it('is the same for the same progress', () => {
    const a = buildTrialPreview('sentences', englishPack, played({ sentences: 2 }), at('adventurer'));
    expect(buildTrialPreview('sentences', englishPack, played({ sentences: 2 }), at('adventurer'))).toEqual(a);
  });
});

describe('gapOut', () => {
  it('blanks the first whole word, whatever its case, and leaves the punctuation', () => {
    expect(gapOut('Where is my blue hat?', 'where')).toBe('_____ is my blue hat?');
    expect(gapOut('Look! A frog can jump high.', 'look')).toBe('_____! A frog can jump high.');
    expect(gapOut('One one one', 'one')).toBe('_____ one one');
  });

  it('does not blank part of a longer word, and is safe with odd characters', () => {
    expect(gapOut('The cat sat.', 'at')).toBe('The cat sat.');
    expect(gapOut('Hello (world)', 'a.b')).toBe('Hello (world)');
  });
});
