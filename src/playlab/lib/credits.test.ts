import { describe, expect, it } from 'vitest';
import { createEmptySession, createEmptySnapshot, normalizeSnapshot, reduceProgress } from '../services/progressService';
import type { ActivityId, ProgressEvent, ProgressSnapshot } from '../types/learning';
import { DEFAULT_CREDITS_POLICY, TRIAL_LESSONS, allExhausted, evaluateCredits, isExhausted, isTrialEnded, trialLessonsCompleted, unitsLabel } from './credits';

/** A learner who has finished these lessons (the number of finished lessons in each activity). */
function played(lessons: Partial<Record<ActivityId, number>>): ProgressSnapshot {
  const snap = createEmptySnapshot();
  for (const [id, n] of Object.entries(lessons) as [ActivityId, number][]) snap.perActivity[id] = { ...snap.perActivity[id], completed: n, lessonsCompleted: n };
  return snap;
}

const play = (events: ProgressEvent[], from = createEmptySnapshot()) =>
  events.reduce((state, event) => reduceProgress(state, event), { lifetime: from, session: createEmptySession(0) }).lifetime;
const finished = (activityId: ActivityId, variant?: string): ProgressEvent => ({
  type: 'activity_completed',
  completion: { activityId, score: 4, total: 5, stars: 3, durationMs: 1, level: 'starter', variant, timestamp: 1 },
});

describe('the trial and tier policy', () => {
  it('is three free lessons across the skill activities; the Letter Playground is always free', () => {
    expect(TRIAL_LESSONS).toBe(3);
    expect(DEFAULT_CREDITS_POLICY.freeLessons).toBe(3);
    expect(DEFAULT_CREDITS_POLICY.alwaysFree).toEqual(['alphabet']);
    expect([...DEFAULT_CREDITS_POLICY.trialActivities].sort()).toEqual(['matching', 'phonics', 'sentences', 'story', 'word-builder']);
    // the old per-activity counters (12 / 12 / 16 / 4 / 2) are gone
    expect(JSON.stringify(DEFAULT_CREDITS_POLICY)).not.toMatch(/letters-explored|words-built|sentences-built|rounds-started/);
  });

  it('a new learner may open and start everything, with all three lessons left', () => {
    const fresh = createEmptySnapshot();
    for (const id of ['alphabet', 'phonics', 'word-builder', 'sentences', 'matching', 'story'] as const) {
      expect(evaluateCredits(id, fresh)).toMatchObject({ allowed: true, lessonAllowed: true, used: 0, free: 3, remaining: 3, ended: false });
    }
    expect(isTrialEnded(fresh)).toBe(false);
  });

  it('counts finished lessons across activities, not letters, answers or starts', () => {
    expect(trialLessonsCompleted(played({ 'word-builder': 1, sentences: 1 }))).toBe(2);
    expect(evaluateCredits('matching', played({ 'word-builder': 1, sentences: 1 }))).toMatchObject({ used: 2, remaining: 1, lessonAllowed: true });

    const busy = createEmptySnapshot();
    busy.exploredLetters = Array.from('abcdefghijklmnopqrstuvwxyz');
    busy.perActivity.phonics = { ...busy.perActivity.phonics, started: 40, answered: 99, correct: 99 };
    busy.perActivity.matching = { ...busy.perActivity.matching, started: 9 };
    busy.perActivity.alphabet = { ...busy.perActivity.alphabet, completed: 8, lessonsCompleted: 8 };
    expect(trialLessonsCompleted(busy)).toBe(0);
    expect(isTrialEnded(busy)).toBe(false);
  });

  it('ends on the third finished lesson, and then gates every skill activity but not the always-free ones', () => {
    const done = played({ 'word-builder': 1, sentences: 1, matching: 1 });
    expect(isTrialEnded(done)).toBe(true);
    expect(allExhausted(done)).toBe(true);
    for (const id of ['word-builder', 'sentences', 'matching', 'story'] as const) {
      expect(evaluateCredits(id, done), id).toMatchObject({ allowed: false, lessonAllowed: false, ended: true, remaining: 0, used: 3 });
      expect(isExhausted(id, done), id).toBe(true);
    }
    expect(evaluateCredits('alphabet', done)).toMatchObject({ allowed: true, lessonAllowed: true, alwaysFree: true });
  });

  it('Sound Discovery: the Discover tab stays open, only the quiz (a lesson) is gated', () => {
    const done = played({ phonics: 3 });
    expect(evaluateCredits('phonics', done)).toMatchObject({ allowed: true, lessonAllowed: false, ended: true });
  });

  it('the used count never goes past the allowance', () => {
    expect(evaluateCredits('word-builder', played({ 'word-builder': 11 }))).toMatchObject({ used: 3, free: 3, remaining: 0 });
  });

  it('a subscription wins outright', () => {
    const done = played({ 'word-builder': 5 });
    expect(evaluateCredits('word-builder', done, DEFAULT_CREDITS_POLICY, true)).toMatchObject({ allowed: true, lessonAllowed: true, ended: false });
  });

  it('a host can change the allowance or the lists, keeping the rest of the defaults', () => {
    const one = { freeLessons: 1 };
    expect(isTrialEnded(played({ matching: 1 }), one)).toBe(true);
    expect(evaluateCredits('word-builder', played({ matching: 1 }), { ...one, alwaysFree: ['alphabet', 'word-builder'] }).allowed).toBe(true);
    expect(evaluateCredits('story', played({ matching: 1 }), one).allowed).toBe(false);
    expect(evaluateCredits('story', createEmptySnapshot(), { freeLessons: 0 }).allowed).toBe(false);
  });

  it('missing or damaged progress is no usage', () => {
    expect(trialLessonsCompleted(null)).toBe(0);
    expect(trialLessonsCompleted(undefined)).toBe(0);
    expect(evaluateCredits('word-builder', null).allowed).toBe(true);
  });

  it('says a count in words', () => {
    expect(unitsLabel(1, 'lesson')).toBe('1 lesson');
    expect(unitsLabel(3, 'lesson')).toBe('3 lessons');
  });
});

describe('lessons in the saved progress', () => {
  it('a finished round is one lesson of its own activity', () => {
    const lifetime = play([finished('word-builder'), finished('matching', 'sound-letter'), finished('word-builder')]);
    expect(lifetime.perActivity['word-builder'].lessonsCompleted).toBe(2);
    expect(lifetime.perActivity.matching.lessonsCompleted).toBe(1);
    expect(trialLessonsCompleted(lifetime)).toBe(3);
  });

  it('Story Words has its own identity: it is never counted under word-builder', () => {
    const lifetime = play([
      { type: 'activity_started', activityId: 'story', timestamp: 1 },
      { type: 'answer_submitted', result: { activityId: 'story', questionId: 'are', correct: true, attempt: 1, response: 'are', expected: 'are', timestamp: 1 } },
      { type: 'lesson_completed', activityId: 'story', lessonId: 'rod-and-cone', timestamp: 2 },
    ]);
    expect(lifetime.perActivity.story).toMatchObject({ started: 1, answered: 1, correct: 1, lessonsCompleted: 1 });
    expect(lifetime.perActivity['word-builder']).toMatchObject({ started: 0, answered: 0, correct: 0, completed: 0, lessonsCompleted: 0 });
  });

  it('Story Words counts a lesson per finished sentence, so finishing the whole story adds none on top', () => {
    const lifetime = play([
      { type: 'lesson_completed', activityId: 'story', lessonId: 'a', timestamp: 1 },
      { type: 'lesson_completed', activityId: 'story', lessonId: 'b', timestamp: 2 },
      finished('story'),
    ]);
    expect(lifetime.perActivity.story).toMatchObject({ completed: 1, lessonsCompleted: 2 });
    expect(trialLessonsCompleted(lifetime)).toBe(2);
  });

  it('three finished sentences end the trial', () => {
    const lifetime = play(['a', 'b', 'c'].map((lessonId, i): ProgressEvent => ({ type: 'lesson_completed', activityId: 'story', lessonId, timestamp: i })));
    expect(isTrialEnded(lifetime)).toBe(true);
  });

  it('an old save with no lesson counts loads with one lesson per finished round', () => {
    const snap = normalizeSnapshot({ version: 1, perActivity: { 'word-builder': { completed: 2 }, sentences: { completed: 1, lessonsCompleted: 5 }, story: { started: 1 } } });
    expect(snap.perActivity['word-builder'].lessonsCompleted).toBe(2);
    expect(snap.perActivity.sentences.lessonsCompleted).toBe(5);
    expect(snap.perActivity.story).toMatchObject({ started: 1, lessonsCompleted: 0 });
    expect(trialLessonsCompleted(snap)).toBe(7);
  });
});
