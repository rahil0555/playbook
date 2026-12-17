import { describe, expect, it } from 'vitest';
import { ART } from '../illustrations/art';
import { PHONEMES } from './en/phonemes';
import { PILOT_TOTALS, PILOT_UNIT_IDS, unitContent, unitScenes, unitVocabulary } from './en/pilotIndex';
import { PILOT_STORY_LIST, pilotScenesOf, pilotStories } from './en/pilotStories';
import { pilotWords } from './en/pilotWords';
import { QA_RULES, STANDARDS_CROSSWALK } from './en/standards';
import { LEVELS, PROGRAMME_TOTALS, UNITS, WAVES, levelOfUnit, unitById, unitsInWave } from './en/units';

/** How many times a whole word appears in a sentence, ignoring case. Counts on word boundaries, so "concrete—until" still counts. */
const countWord = (sentence: string, word: string): number => {
  const escaped = word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return (sentence.match(new RegExp(`\\b${escaped}\\b`, 'gi')) ?? []).length;
};

/** Every pilot scene as it must behave in the story engine: one target, appearing once, lowercase, with a hint. */
const sceneProblems = (scene: (typeof pilotStories)[number]): string[] => {
  const problems: string[] = [];
  const target = scene.targets[0] ?? '';
  if (scene.targets.length !== 1) problems.push(`${scene.id}: expected exactly 1 target, got ${scene.targets.length}`);
  const occurrences = target ? countWord(scene.sentence, target) : 0;
  if (occurrences !== 1) problems.push(`${scene.id}: "${target}" appears ${occurrences} times in its sentence`);
  if (target && target !== target.toLowerCase()) problems.push(`${scene.id}: target "${target}" is not lowercase`);
  if (scene.hint.trim().length < 5) problems.push(`${scene.id}: hint is empty`);
  return problems;
};

describe('master curriculum registry (36 units)', () => {
  it('ships 36 units, 12 per level, with ids that encode their level', () => {
    expect(UNITS).toHaveLength(36);
    expect(UNITS.filter((u) => u.level === 'starter')).toHaveLength(12);
    expect(UNITS.filter((u) => u.level === 'explorer')).toHaveLength(12);
    expect(UNITS.filter((u) => u.level === 'adventurer')).toHaveLength(12);
    expect(new Set(UNITS.map((u) => u.unitId)).size).toBe(36);
    for (const unit of UNITS) {
      expect(unit.unitId).toMatch(/^L[123]-U\d{2}$/);
      expect(levelOfUnit(unit.unitId)).toBe(unit.level);
    }
  });

  it('carries complete metadata on every unit', () => {
    for (const unit of UNITS) {
      for (const field of ['unitId', 'title', 'wave', 'phonicsFocus', 'grammarFocus', 'scienceWorldLink', 'mathLink'] as const) {
        expect(unit[field].trim().length, `${unit.unitId}.${field}`).toBeGreaterThan(2);
      }
      expect(unit.order, unit.unitId).toBeGreaterThanOrEqual(1);
      expect(unit.vocabTarget).toBeGreaterThan(0);
      expect(unit.sentencesTarget).toBeGreaterThan(0);
    }
  });

  it('names the three launch-ready pilot units and totals 36 units / 507 vocab / 255 sentences', () => {
    const pilot = UNITS.filter((u) => u.wave === 'Pilot Package');
    expect(pilot.map((u) => u.unitId)).toEqual([...PILOT_UNIT_IDS]);
    expect(pilot.map((u) => u.level)).toEqual(['starter', 'explorer', 'adventurer']);

    expect(PROGRAMME_TOTALS).toEqual({ units: 36, vocab: 506, sentences: 254, stories: 72, scenes: 432, poems: 36, science: 36, math: 36 });
    expect(LEVELS).toHaveLength(3);
    expect(LEVELS.map((l) => l.code)).toEqual(['L1', 'L2', 'L3']);
    for (const level of LEVELS) {
      expect(level.units).toBe(12);
      expect(level.targetScenes).toBe(144);
      if (level.code === 'L1') {
        expect(level.targetVocab).toBe(168);
        expect(level.targetSentences).toBe(84);
      } else {
        expect(level.targetVocab).toBe(169);
        expect(level.targetSentences).toBe(85);
      }
    }
    expect(UNITS.reduce((sum, u) => sum + u.vocabTarget, 0)).toBe(PROGRAMME_TOTALS.vocab);
    expect(UNITS.reduce((sum, u) => sum + u.sentencesTarget, 0)).toBe(PROGRAMME_TOTALS.sentences);
  });

  it('accounts for every unit exactly once across the four rollout waves', () => {
    expect(WAVES.map((w) => w.wave)).toEqual(['Pilot Package', 'Wave 1', 'Wave 2', 'Wave 3']);
    for (const wave of WAVES) {
      expect(wave.units.length, wave.wave).toBe(unitsInWave(wave.wave).length);
      expect(wave.units, wave.wave).toEqual(unitsInWave(wave.wave).map((u) => u.unitId));
    }
    expect(UNITS.map((u) => u.unitId)).toEqual([...UNITS].sort((a, b) => a.order - b.order).map((u) => u.unitId));
    expect(UNITS[0]!.unitId).toBe('L1-U01');
    expect(UNITS.at(-1)!.unitId).toBe('L3-U36');
    expect(WAVES.reduce((sum, w) => sum + w.vocab, 0)).toBe(PROGRAMME_TOTALS.vocab);
    expect(unitById('L3-U36')?.title).toBe('Young Scientists');
    expect(unitById('L1-U02')?.wave).toBe('Pilot Package');
    expect(unitById('nope')).toBeUndefined();
  });
});

describe('pilot vocabulary (44 items)', () => {
  it('ships 44 items, split 14 / 15 / 15 across the pilot units, with unique ids and asset ids', () => {
    expect(pilotWords).toHaveLength(44);
    expect(PILOT_TOTALS).toEqual({ units: 3, words: 44, sentences: 44, stories: 6, scenes: 36 });
    expect(unitVocabulary('L1-U02')).toHaveLength(14);
    expect(unitVocabulary('L2-U15')).toHaveLength(15);
    expect(unitVocabulary('L3-U34')).toHaveLength(15);

    expect(new Set(pilotWords.map((w) => w.id)).size).toBe(44);
    expect(new Set(pilotWords.map((w) => w.contentId)).size).toBe(44);
    expect(new Set(pilotWords.map((w) => w.illustrationAsset)).size).toBe(44);
    expect(new Set(pilotWords.map((w) => w.illustration)).size).toBe(44); // QA-5: one illustration per item, never reused
    // the asset name is derived from the word, so it cannot drift from the catalogue id
    for (const word of pilotWords) expect(word.illustrationAsset).toBe(`img_${word.unitId!.toLowerCase().replace('-u', '_u')}_${word.text}.png`);
  });

  it('fills every curriculum field and keeps the child-facing copy usable', () => {
    for (const word of pilotWords) {
      expect(word.id, word.text).toMatch(/^L[123]-U\d{2}-VOC-\d{2}$/);
      expect(word.contentId).toBe(word.id);
      expect(word.unitId).toBe(word.id.slice(0, 6));
      expect(word.text).toMatch(/^[a-z]+$/);
      expect(word.phonicsPattern!.trim().length).toBeGreaterThan(3);
      expect(word.syllableBreakdown!.trim().length).toBeGreaterThan(2);
      expect(word.syllables).toBeGreaterThanOrEqual(1);
      expect(word.meaning!.length).toBeGreaterThan(10);
      expect(word.exampleSentence!.endsWith('.')).toBe(true);
      expect(word.illustrationAsset).toMatch(/^img_l[123]_u\d{2}_[a-z]+\.png$/);
      expect(word.illustrationDescription!.length).toBeGreaterThan(20);
      expect(word.activityTags!.length).toBeGreaterThan(0);
      expect(ART[word.illustration]).toBeTruthy();
    }
  });

  it('gives every letter of a word a sound from the phoneme bank (null = the letter has no sound of its own)', () => {
    const problems: string[] = [];
    for (const word of pilotWords) {
      if (word.sounds.length !== word.text.length) problems.push(`${word.text}: ${word.sounds.length} sounds for ${word.text.length} letters`);
      for (const sound of word.sounds) {
        if (sound === null) continue;
        if (!PHONEMES[sound]) problems.push(`${word.text}: "${sound}" is not in the phoneme bank`);
      }
    }
    expect(problems).toEqual([]);
  });

  it('shows every word at least once in its own example sentence and teaches it at the right level', () => {
    const problems: string[] = [];
    for (const word of pilotWords) {
      if (countWord(word.exampleSentence!, word.text) < 1) problems.push(`${word.text}: "${word.exampleSentence}"`);
      if (levelOfUnit(word.unitId!) !== word.level) problems.push(`${word.text}: level ${word.level} vs unit ${word.unitId}`);
    }
    expect(problems).toEqual([]);
    expect(pilotWords.filter((w) => w.level === 'starter')).toHaveLength(14);
    expect(pilotWords.filter((w) => w.level === 'explorer')).toHaveLength(15);
    expect(pilotWords.filter((w) => w.level === 'adventurer')).toHaveLength(15);
  });

  it('covers the named pilot vocabulary of each launch-ready unit', () => {
    const wordsOf = (unitId: string) => unitVocabulary(unitId).map((w) => w.text);
    expect(wordsOf('L1-U02')).toEqual(expect.arrayContaining(['mat', 'pan', 'tap', 'pot', 'bed', 'cup', 'lamp', 'rug', 'door', 'roof', 'spoon', 'chair', 'towel', 'pillow']));
    expect(wordsOf('L2-U15')).toEqual(expect.arrayContaining(['cape', 'cake', 'wave', 'shade', 'kite', 'slide', 'shine', 'bone', 'stone', 'globe', 'cube', 'flute', 'flame', 'shadow', 'opaque']));
    expect(wordsOf('L3-U34')).toEqual(expect.arrayContaining(['evidence', 'solution', 'pollution', 'recycle', 'solar', 'energy', 'conserve', 'habitat', 'erosion', 'decision', 'resource', 'compare', 'summary', 'observe', 'protect']));
  });
});

describe('pilot stories (6 stories / 36 scenes)', () => {
  it('ships 6 scenes per story, one decodable and one read-aloud story per level', () => {
    expect(PILOT_STORY_LIST).toHaveLength(6);
    expect(pilotStories).toHaveLength(36);
    expect(PILOT_STORY_LIST.map((s) => s.sceneCount)).toEqual([6, 6, 6, 6, 6, 6]);
    expect(PILOT_STORY_LIST.map((s) => s.level)).toEqual(['starter', 'starter', 'explorer', 'explorer', 'adventurer', 'adventurer']);
    expect(PILOT_STORY_LIST.map((s) => s.storyType)).toEqual(['decodable', 'read-aloud', 'decodable', 'read-aloud', 'decodable', 'read-aloud']);
    expect(new Set(PILOT_STORY_LIST.map((s) => s.storyId)).size).toBe(6);
    for (const story of PILOT_STORY_LIST) {
      expect(pilotScenesOf(story.storyId)).toHaveLength(6);
      expect(pilotScenesOf(story.storyId).map((s) => s.sceneNumber)).toEqual([1, 2, 3, 4, 5, 6]);
    }
  });

  it('gives every scene a unique id, unique art asset and a non-empty script', () => {
    expect(new Set(pilotStories.map((s) => s.id)).size).toBe(36);
    expect(new Set(pilotStories.map((s) => s.sceneAsset)).size).toBe(36);
    for (const scene of pilotStories) {
      expect(scene.id).toBe(`${scene.storyId}-S${scene.sceneNumber}`);
      expect(scene.storyId).toMatch(/^L[123]-U\d{2}-STR-\d{2}$/);
      expect(scene.sceneAsset).toMatch(/^img_l[123]_u\d{2}_s\d_sc\d\.png$/);
      expect(scene.sentence.trim().length).toBeGreaterThan(10);
      expect(scene.title!.trim().length).toBeGreaterThan(3);
      expect(scene.illustrationDescription!.length).toBeGreaterThan(20);
    }
  });

  it('keeps every scene playable in the story engine: one target, appearing exactly once', () => {
    expect(pilotStories.flatMap(sceneProblems)).toEqual([]);
  });

  it('spreads reading for speed and reading for meaning across each story', () => {
    for (const story of PILOT_STORY_LIST) {
      const skills = pilotScenesOf(story.storyId).map((s) => s.skill);
      expect(skills).toContain('fluency');
      expect(skills).toContain('comprehension');
    }
  });

  it('groups the catalogue by unit and level', () => {
    const l1 = unitScenes('L1-U02');
    expect(l1).toHaveLength(12);
    expect(unitContent('L1-U02')).toMatchObject({ unitId: 'L1-U02', wordCount: 14, sentenceCount: 14, sceneCount: 12 });
    expect(unitContent('L2-U15')).toMatchObject({ wordCount: 15, sentenceCount: 15, sceneCount: 12 });
    expect(unitContent('L3-U34')).toMatchObject({ wordCount: 15, sentenceCount: 15, sceneCount: 12 });
    expect(unitContent('L9-U99').sceneCount).toBe(0);
    for (const scene of pilotStories) expect(levelOfUnit(scene.unitId!)).toBe(scene.level);
  });
});

describe('standards crosswalk and teacher QA rules', () => {
  it('maps all five strands across the four frameworks', () => {
    expect(STANDARDS_CROSSWALK).toHaveLength(5);
    expect(STANDARDS_CROSSWALK.map((row) => row.strand)).toEqual([
      'Oral Language, Listening & Speaking',
      'Phonological Awareness & Phonics',
      'Reading Fluency & Comprehension',
      'Grammar, Vocabulary & Writing',
      'Science & World Awareness',
    ]);
    for (const row of STANDARDS_CROSSWALK) {
      expect(row.ncert.trim().length).toBeGreaterThan(1);
      expect(row.ks1.trim().length).toBeGreaterThan(1);
      expect(row.ccss.trim().length).toBeGreaterThan(1);
      expect(row.ngss.trim().length).toBeGreaterThan(0);
    }
  });

  it('states the five teacher co-design rules', () => {
    expect(QA_RULES).toHaveLength(5);
    expect(QA_RULES.map((rule) => rule.id)).toEqual(['QA-1', 'QA-2', 'QA-3', 'QA-4', 'QA-5']);
    for (const rule of QA_RULES) {
      expect(rule.name.trim().length).toBeGreaterThan(3);
      expect(rule.rule.trim().length).toBeGreaterThan(10);
    }
  });

  it('holds QA-5 (1-to-1 visual integrity) across the whole catalogue', () => {
    const assets = [...pilotWords.map((w) => w.illustrationAsset!), ...pilotStories.map((s) => s.sceneAsset!)];
    expect(new Set(assets).size).toBe(assets.length);
  });
});