import { describe, expect, it } from 'vitest';
import { englishLetters } from '../data/en/alphabet';
import { PHONEMES } from '../data/en/phonemes';
import { englishSentences } from '../data/en/sentences';
import { SOUND_WORDS, soundWordsMeta } from '../data/en/soundWords';
import { englishStories } from '../data/en/story';
import { englishWords } from '../data/en/words';
import { createEmptySession, createEmptySnapshot, normalizeSnapshot, reduceProgress } from '../services/progressService';
import type { ActivityId, CurriculumMeta, DifficultyLevel, ProgressSnapshot, SkillId } from '../types/learning';
import {
  LEVEL_ORDER,
  SKILL_IDS,
  SKILL_PREREQUISITES,
  createEmptySkillMastery,
  levelResolver,
  normalizeAge,
  recordSkillSample,
  seedLevelFromAge,
  selectContent,
  skillForActivity,
  skillForAnswer,
  skillLevel,
  summarizeSelection,
} from './adaptive';
import { ROUND_LENGTH, filterByLevel, itemTier } from './level';
import { mulberry32, pickFresh } from './random';

/* ----------------------------------- helpers ----------------------------------- */

interface Learner {
  snapshot: ProgressSnapshot;
  age?: number;
  override?: DifficultyLevel;
}

const newLearner = (age?: number, override?: DifficultyLevel): Learner => ({ snapshot: createEmptySnapshot(), age, override });

let clock = 1;
/** Feed first-try answers through the real reducer, exactly as the app does. */
function answer(learner: Learner, activityId: ActivityId, results: boolean[], extra: { skill?: SkillId; questionId?: string } = {}): Learner {
  let state = { lifetime: learner.snapshot, session: createEmptySession(0) };
  for (const correct of results) {
    state = reduceProgress(
      state,
      { type: 'answer_submitted', result: { activityId, questionId: extra.questionId ?? `q${clock}`, correct, attempt: 1, response: '', expected: '', timestamp: clock++, ...(extra.skill ? { skill: extra.skill } : {}) } },
      { learnerAge: learner.age },
    );
  }
  return { ...learner, snapshot: state.lifetime };
}

const levelOf = (learner: Learner, skill: SkillId) => skillLevel(learner.snapshot.skillMastery, skill, { learnerAge: learner.age, override: learner.override });
const resolver = (learner: Learner) => levelResolver(learner.snapshot.skillMastery, { learnerAge: learner.age, override: learner.override });
const tiers = (items: readonly CurriculumMeta[]) => new Set(items.map(itemTier));
const rightTimes = (n: number) => Array<boolean>(n).fill(true);
const wrongTimes = (n: number) => Array<boolean>(n).fill(false);

/* ------------------------------------ the five scenarios ------------------------------------ */

describe('scenario 1: a 5-year-old beginner', () => {
  const kid = newLearner(5);

  it('starts every skill at Starter', () => {
    for (const skill of SKILL_IDS) expect(levelOf(kid, skill), skill).toBe('starter');
  });

  it('is only ever offered Starter content, across every kind of item', () => {
    const levelFor = resolver(kid);
    expect(tiers(selectContent(englishLetters, levelFor, 'letter-recognition'))).toEqual(new Set(['starter']));
    expect(tiers(selectContent(englishWords, levelFor, 'spelling'))).toEqual(new Set(['starter']));
    expect(tiers(selectContent(englishSentences, levelFor, 'grammar'))).toEqual(new Set(['starter']));
    expect(tiers(selectContent(englishStories, levelFor, 'fluency'))).toEqual(new Set(['starter']));
    // letters judged by the phonics tier (the sound game) are Starter too
    expect(tiers(selectContent(englishLetters, levelFor, 'phonics', 'phonics'))).toEqual(new Set(['starter']));
  });

  it('a learner with no age is Starter, never Adventurer', () => {
    for (const age of [undefined, Number.NaN, -3, 40, Infinity]) expect(seedLevelFromAge(age as number | undefined), String(age)).toBe('starter');
    expect(newLearner(undefined).snapshot.skillMastery['phonics'].attempts).toBe(0);
    expect(levelOf(newLearner(undefined), 'phonics')).toBe('starter');
  });

  it('age seeds 5 and under Starter, 6 Explorer, 7 and over Adventurer', () => {
    expect([3, 4, 5].map(seedLevelFromAge)).toEqual(['starter', 'starter', 'starter']);
    expect(seedLevelFromAge(6)).toBe('explorer');
    expect([7, 8, 11].map(seedLevelFromAge)).toEqual(['adventurer', 'adventurer', 'adventurer']);
    expect(seedLevelFromAge(6.9)).toBe('explorer');
    expect(normalizeAge('7')).toBeUndefined();
    expect(normalizeAge(7.8)).toBe(7);
  });
});

describe('scenario 2: a 7-year-old who struggles with sounds', () => {
  it('starts at Adventurer in a skill with no history', () => {
    const kid = newLearner(7);
    for (const skill of SKILL_IDS) expect(levelOf(kid, skill), skill).toBe('adventurer');
  });

  it('steps phonics down a tier at a time on low accuracy, and leaves the skills they have mastered where they were', () => {
    let kid = newLearner(7);
    kid = answer(kid, 'phonics', wrongTimes(3));
    expect(levelOf(kid, 'phonics'), 'three attempts are not enough evidence').toBe('adventurer');
    kid = answer(kid, 'phonics', wrongTimes(1));
    expect(levelOf(kid, 'phonics')).toBe('explorer');
    kid = answer(kid, 'phonics', wrongTimes(3));
    expect(levelOf(kid, 'phonics')).toBe('explorer');
    kid = answer(kid, 'phonics', wrongTimes(1));
    expect(levelOf(kid, 'phonics')).toBe('starter');
    kid = answer(kid, 'phonics', wrongTimes(6));
    expect(levelOf(kid, 'phonics'), 'Starter is the floor').toBe('starter');

    // the mastered skills are untouched
    kid = answer(kid, 'word-builder', rightTimes(6)); // spelling, doing well
    expect(levelOf(kid, 'spelling')).toBe('adventurer');
    expect(levelOf(kid, 'grammar')).toBe('adventurer');
    expect(levelOf(kid, 'vocabulary')).toBe('adventurer');
  });

  it('is offered Starter letters for the sound game, but Adventurer words for spelling', () => {
    let kid = newLearner(7);
    kid = answer(kid, 'phonics', wrongTimes(8));
    const levelFor = resolver(kid);
    const soundLetters = selectContent(englishLetters, levelFor, 'phonics', 'phonics');
    expect(tiers(soundLetters)).toEqual(new Set(['starter']));
    expect(soundLetters.length).toBe(englishLetters.filter((l) => l.level === 'starter').length);
    expect(tiers(selectContent(englishWords, levelFor, 'spelling'))).toEqual(new Set(['starter', 'explorer', 'adventurer']));
    // while their letter recognition still reaches every letter
    expect(selectContent(englishLetters, levelFor, 'letter-recognition')).toHaveLength(englishLetters.length);
  });

  it('a retry is practice, not evidence: only the first try at a question counts', () => {
    let kid = newLearner(7);
    let state = { lifetime: kid.snapshot, session: createEmptySession(0) };
    for (let i = 0; i < 6; i++) {
      state = reduceProgress(state, { type: 'answer_submitted', result: { activityId: 'phonics', questionId: `r${i}`, correct: false, attempt: 2, response: '', expected: '', timestamp: i } }, { learnerAge: 7 });
    }
    kid = { ...kid, snapshot: state.lifetime };
    expect(kid.snapshot.skillMastery.phonics.attempts).toBe(0);
    expect(levelOf(kid, 'phonics')).toBe('adventurer');
  });
});

describe('scenario 3: a 5-year-old who shows mastery progresses to Explorer', () => {
  it('promotes letter-recognition and phonics at >= 80% over at least 5 attempts', () => {
    let kid = newLearner(5);
    kid = answer(kid, 'alphabet', rightTimes(5));
    kid = answer(kid, 'phonics', [true, true, true, true, false, true]); // 5 of 6 first tries
    expect(levelOf(kid, 'letter-recognition')).toBe('explorer');
    expect(levelOf(kid, 'phonics')).toBe('explorer');
    expect(skillLevel(kid.snapshot.skillMastery, 'vocabulary', { learnerAge: 5 }), 'other skills are untouched').toBe('starter');
  });

  it('needs the evidence: four right answers, or 3 of 5, is not enough', () => {
    expect(levelOf(answer(newLearner(5), 'alphabet', rightTimes(4)), 'letter-recognition')).toBe('starter');
    expect(levelOf(answer(newLearner(5), 'alphabet', [true, true, true, false, false]), 'letter-recognition')).toBe('starter');
    expect(levelOf(answer(newLearner(5), 'alphabet', [true, true, true, true, false]), 'letter-recognition'), '4 of 5 is 0.8').toBe('explorer');
  });

  it('then offers Explorer content, still never Adventurer', () => {
    let kid = newLearner(5);
    kid = answer(kid, 'alphabet', rightTimes(5));
    kid = answer(kid, 'phonics', rightTimes(5));
    const levelFor = resolver(kid);
    expect(tiers(selectContent(englishLetters, levelFor, 'letter-recognition'))).toEqual(new Set(['starter', 'explorer']));
    expect(tiers(selectContent(englishLetters, levelFor, 'phonics', 'phonics'))).toEqual(new Set(['starter', 'explorer']));
    // a skill they have not practised stays Starter
    expect(tiers(selectContent(englishSentences, levelFor, 'grammar'))).toEqual(new Set(['starter']));
  });

  it('counts a finished round as evidence for its skill, and a Match & Play game by the skill it trains', () => {
    expect(skillForActivity('alphabet')).toBe('letter-recognition');
    expect(skillForActivity('matching', 'sound-letter')).toBe('phonics');
    expect(skillForActivity('matching', 'letter-picture')).toBe('letter-recognition');
    expect(skillForActivity('matching', 'word-completion')).toBe('spelling');
    expect(skillForActivity('word-builder', 'story')).toBe('fluency');
    expect(skillForAnswer({ activityId: 'matching', questionId: 'sound-letter:b' })).toBe('phonics');
    expect(skillForAnswer({ activityId: 'matching', questionId: 'cat' })).toBe('spelling');
    expect(skillForAnswer({ activityId: 'matching', questionId: 'sound-letter:b', skill: 'blending' })).toBe('blending');

    const start = newLearner(5);
    let state = { lifetime: start.snapshot, session: createEmptySession(0) };
    state = reduceProgress(state, { type: 'activity_completed', completion: { activityId: 'alphabet', score: 5, total: 5, stars: 3, durationMs: 1, level: 'starter', timestamp: 1 } }, { learnerAge: 5 });
    expect(state.lifetime.skillMastery['letter-recognition']).toMatchObject({ attempts: 1, rollingAccuracy: 1, level: 'starter' });
    expect(state.lifetime.skillMastery['letter-recognition'].streak, 'a finished round does not move the streak').toBe(0);
  });

  it('will not push a skill past its foundations: Adventurer spelling waits for Explorer phonics', () => {
    let kid = newLearner(5);
    kid = answer(kid, 'word-builder', rightTimes(5)); // spelling -> explorer
    expect(levelOf(kid, 'spelling')).toBe('explorer');
    kid = answer(kid, 'word-builder', rightTimes(8));
    expect(levelOf(kid, 'spelling'), 'phonics is still Starter').toBe('explorer');
    kid = answer(kid, 'phonics', rightTimes(5)); // phonics -> explorer
    kid = answer(kid, 'word-builder', rightTimes(1));
    expect(levelOf(kid, 'spelling')).toBe('adventurer');
    expect(SKILL_PREREQUISITES.spelling).toContain('phonics');
  });
});

describe('scenario 4: a confident 7-year-old reader reaches Adventurer content', () => {
  it('is offered every tier, including the hardest items', () => {
    let kid = newLearner(7);
    kid = answer(kid, 'word-builder', rightTimes(10));
    kid = answer(kid, 'sentences', rightTimes(10));
    kid = answer(kid, 'alphabet', rightTimes(10));
    for (const skill of ['spelling', 'grammar', 'letter-recognition'] as const) expect(levelOf(kid, skill), skill).toBe('adventurer');
    const levelFor = resolver(kid);
    expect(tiers(selectContent(englishWords, levelFor, 'spelling'))).toEqual(new Set(['starter', 'explorer', 'adventurer']));
    expect(selectContent(englishWords, levelFor, 'spelling')).toHaveLength(englishWords.length);
    expect(selectContent(englishLetters, levelFor, 'letter-recognition')).toHaveLength(26);
    expect(selectContent(englishSentences, levelFor, 'grammar')).toHaveLength(englishSentences.length);
    expect(selectContent(englishStories, levelFor, 'fluency')).toHaveLength(englishStories.length);
  });

  it('a 5-year-old can earn Adventurer too, one tier at a time', () => {
    let kid = newLearner(5);
    kid = answer(kid, 'alphabet', rightTimes(5));
    expect(levelOf(kid, 'letter-recognition')).toBe('explorer');
    kid = answer(kid, 'alphabet', rightTimes(5));
    expect(levelOf(kid, 'letter-recognition')).toBe('adventurer');
    kid = answer(kid, 'alphabet', rightTimes(5));
    expect(levelOf(kid, 'letter-recognition'), 'Adventurer is the ceiling').toBe('adventurer');
  });

  it('respects an explicit level override while still recording mastery underneath', () => {
    let kid = newLearner(9, 'starter');
    expect(levelOf(kid, 'spelling')).toBe('starter');
    kid = answer(kid, 'phonics', wrongTimes(8));
    kid = answer(kid, 'alphabet', rightTimes(5));
    expect(levelOf(kid, 'letter-recognition'), 'the override still decides what is shown').toBe('starter');
    expect(kid.snapshot.skillMastery['letter-recognition']).toMatchObject({ attempts: 5, level: 'adventurer' });
    expect(kid.snapshot.skillMastery.phonics.level, 'underneath, phonics stepped down').toBe('starter');
    // drop the override: the recorded mastery takes over
    expect(skillLevel(kid.snapshot.skillMastery, 'phonics', { learnerAge: 9 })).toBe('starter');
    expect(skillLevel(kid.snapshot.skillMastery, 'letter-recognition', { learnerAge: 9 })).toBe('adventurer');
  });
});

describe('scenario 5: sparse or empty tiers never pull in Adventurer content', () => {
  const item = (id: string, level: CurriculumMeta['level']) => ({ id, level, skill: 'spelling' as const });
  const sparse = [item('s1', 'starter'), item('s2', 'starter'), item('e1', 'explorer'), item('a1', 'adventurer'), item('a2', 'adventurer'), item('a3', 'adventurer')];
  const at = (level: DifficultyLevel) => () => level;

  it('Starter with fewer items than a round returns just those, not a top-up from above', () => {
    const got = selectContent(sparse, at('starter'), 'spelling');
    expect(got.map((i) => i.id)).toEqual(['s1', 's2']);
    expect(got.length).toBeLessThan(ROUND_LENGTH);
    expect(summarizeSelection(got, ROUND_LENGTH)).toMatchObject({ sparse: true, empty: false, byTier: { starter: 2, explorer: 0, adventurer: 0 } });
  });

  it('Explorer with a short pool steps DOWN to Starter items, never up', () => {
    const got = selectContent(sparse, at('explorer'), 'spelling');
    expect(got.map((i) => i.id).sort()).toEqual(['e1', 's1', 's2']);
    expect(got.some((i) => itemTier(i) === 'adventurer')).toBe(false);
  });

  it('a round built from the selection never contains an Adventurer item, for any seed', () => {
    for (const level of ['starter', 'explorer'] as const) {
      const pool = selectContent(sparse, at(level), 'spelling');
      for (let seed = 1; seed <= 40; seed++) {
        const picks = pickFresh(pool, ROUND_LENGTH, new Set(), mulberry32(seed));
        expect(picks.every((p) => itemTier(p) !== 'adventurer'), `${level}/${seed}`).toBe(true);
      }
    }
  });

  it('with nothing at or below the level the result is empty (a coming-soon screen), not Adventurer items', () => {
    const onlyHard = [item('a1', 'adventurer'), item('a2', 'adventurer')];
    for (const level of ['starter', 'explorer'] as const) {
      const got = selectContent(onlyHard, at(level), 'spelling');
      expect(got).toEqual([]);
      expect(summarizeSelection(got, ROUND_LENGTH).empty).toBe(true);
    }
    expect(selectContent([], at('starter'), 'spelling')).toEqual([]);
  });

  it('an item with no level is Starter, and the old numbers 1 | 2 | 3 still mean the three tiers', () => {
    const legacy = [{ id: 'n' }, { id: 'one', level: 1 as const }, { id: 'two', level: 2 as const }, { id: 'three', level: 3 as const }];
    expect(itemTier(legacy[0] as CurriculumMeta)).toBe('starter');
    expect(selectContent(legacy, at('starter'), 'spelling').map((i) => i.id)).toEqual(['n', 'one']);
    expect(filterByLevel(legacy, 'explorer').map((i) => i.id)).toEqual(['n', 'one', 'two']);
  });

  it('judges each item by its own skill, so a weak skill hides only its own harder items', () => {
    const mixed = [
      { id: 'b1', level: 'starter' as const, skill: 'blending' as const },
      { id: 'b2', level: 'adventurer' as const, skill: 'blending' as const },
      { id: 'p1', level: 'starter' as const, skill: 'spelling' as const },
      { id: 'p2', level: 'adventurer' as const, skill: 'spelling' as const },
    ];
    const levelFor = (skill: SkillId): DifficultyLevel => (skill === 'spelling' ? 'adventurer' : 'starter');
    expect(selectContent(mixed, levelFor, 'spelling').map((i) => i.id)).toEqual(['b1', 'p1', 'p2']);
  });
});

/* ----------------------------------- the engine itself ----------------------------------- */

describe('recording mastery', () => {
  it('is pure: the input is never mutated, and the same samples give the same result', () => {
    const empty = createEmptySkillMastery();
    const frozen = JSON.stringify(empty);
    const a = recordSkillSample(empty, 'phonics', { success: 1, affectsStreak: true }, 5);
    const b = recordSkillSample(empty, 'phonics', { success: 1, affectsStreak: true }, 5);
    expect(JSON.stringify(empty)).toBe(frozen);
    expect(a).toEqual(b);
    expect(a.phonics).toMatchObject({ attempts: 1, tierAttempts: 1, streak: 1, rollingAccuracy: 1, level: 'starter' });
  });

  it('the first sample fixes the starting tier from age, and a later change of age cannot rewrite it', () => {
    const first = recordSkillSample(createEmptySkillMastery(), 'phonics', { success: 1, affectsStreak: true }, 7);
    expect(first.phonics.level).toBe('adventurer');
    const later = recordSkillSample(first, 'phonics', { success: 1, affectsStreak: true }, 4);
    expect(later.phonics.level).toBe('adventurer');
  });

  it('the streak counts consecutive first-try successes and resets on a miss', () => {
    let kid = answer(newLearner(5), 'phonics', [true, true, true]);
    expect(kid.snapshot.skillMastery.phonics.streak).toBe(3);
    kid = answer(kid, 'phonics', [false]);
    expect(kid.snapshot.skillMastery.phonics.streak).toBe(0);
  });

  it('restarts the evidence after a tier change, so one good round cannot promote twice', () => {
    let kid = answer(newLearner(5), 'alphabet', rightTimes(5));
    expect(kid.snapshot.skillMastery['letter-recognition']).toMatchObject({ level: 'explorer', tierAttempts: 0, attempts: 5 });
    kid = answer(kid, 'alphabet', rightTimes(4));
    expect(levelOf(kid, 'letter-recognition')).toBe('explorer');
  });
});

describe('saved progress', () => {
  it('an old save with no mastery loads with every skill at "no history"', () => {
    const old = { version: 1, stars: 4, activitiesCompleted: 2 };
    const snap = normalizeSnapshot(old);
    expect(snap.stars).toBe(4);
    for (const skill of SKILL_IDS) expect(snap.skillMastery[skill]).toEqual({ level: 'starter', rollingAccuracy: 0, streak: 0, attempts: 0, tierAttempts: 0 });
  });

  it('mastery survives a save and load, and damaged entries fall back to "no history" for that skill only', () => {
    const kid = answer(newLearner(5), 'alphabet', rightTimes(5));
    const reloaded = normalizeSnapshot(JSON.parse(JSON.stringify(kid.snapshot)));
    expect(reloaded.skillMastery['letter-recognition']).toEqual(kid.snapshot.skillMastery['letter-recognition']);

    const damaged = normalizeSnapshot({ skillMastery: { phonics: { level: 'wizard', attempts: 9 }, spelling: { level: 'explorer', attempts: 6, rollingAccuracy: 7, streak: -2, tierAttempts: 99 }, grammar: 'nope' } });
    expect(damaged.skillMastery.phonics.attempts).toBe(0);
    expect(damaged.skillMastery.spelling).toEqual({ level: 'explorer', rollingAccuracy: 1, streak: 0, attempts: 6, tierAttempts: 6 });
    expect(damaged.skillMastery.grammar.attempts).toBe(0);
    expect(normalizeSnapshot(null).skillMastery.phonics.attempts).toBe(0);
  });
});

/* ------------------------------ the shipped English curriculum ------------------------------ */

describe('the English pack is tagged for all three levels and all eight skills', () => {
  const collections: [string, readonly CurriculumMeta[]][] = [
    ['letters', englishLetters],
    ['phonemes', Object.values(PHONEMES)],
    ['words', englishWords],
    ['sentences', englishSentences],
    ['stories', englishStories],
  ];

  it.each(collections)('every %s item has a level, skill, difficulty and the skill’s prerequisites', (_name, items) => {
    expect(items.length).toBeGreaterThan(0);
    for (const item of items) {
      expect(LEVEL_ORDER).toContain(item.level);
      expect(SKILL_IDS).toContain(item.skill);
      expect([1, 2, 3]).toContain(item.difficulty);
      expect(item.prerequisites).toEqual([...SKILL_PREREQUISITES[item.skill as SkillId]]);
    }
  });

  it.each(collections)('%s populate Starter, Explorer and Adventurer', (_name, items) => {
    expect(tiers(items)).toEqual(new Set(['starter', 'explorer', 'adventurer']));
  });

  it('every skill has Starter content, so a child can start (and be promoted) in each one', () => {
    const all = [...englishLetters, ...Object.values(PHONEMES), ...englishWords, ...englishSentences, ...englishStories, ...Object.keys(SOUND_WORDS).map((id) => soundWordsMeta(id))];
    for (const skill of SKILL_IDS) {
      expect(all.some((i) => i.skill === skill && i.level === 'starter'), skill).toBe(true);
    }
  });

  it('sound words follow their letter’s tier and are phonics items', () => {
    for (const letter of englishLetters) {
      const meta = soundWordsMeta(letter.id);
      expect(meta.level).toBe(letter.level);
      expect(meta.skill).toBe('phonics');
    }
  });

  it('a Starter learner can fill a whole round from every activity pool', () => {
    const levelFor = resolver(newLearner(5));
    expect(selectContent(englishWords, levelFor, 'spelling').length).toBeGreaterThanOrEqual(ROUND_LENGTH);
    expect(selectContent(englishSentences, levelFor, 'grammar').length).toBeGreaterThanOrEqual(ROUND_LENGTH);
    expect(selectContent(englishLetters, levelFor, 'letter-recognition').length).toBeGreaterThanOrEqual(ROUND_LENGTH);
    expect(selectContent(englishStories, levelFor, 'fluency').length).toBeGreaterThan(0);
    const starterLetters = selectContent(englishLetters, levelFor, 'letter-recognition');
    expect(new Set(starterLetters.map((l) => l.sound.symbol)).size, 'no two Starter letters share a sound').toBe(starterLetters.length);
  });

  it('keeps the first story a Starter one, so the story screen opens as before', () => {
    expect(englishStories[0]?.id).toBe('rod-and-cone');
    expect(englishStories[0]?.level).toBe('starter');
  });
});
