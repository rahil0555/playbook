import type { ContentPack } from '../../types/learning';
import { englishLetters } from './alphabet';
import { englishSentences } from './sentences';
import { englishStories } from './story';
import { englishWords } from './words';

export const englishPack: ContentPack = {
  language: 'en',
  label: 'English',
  speechLang: 'en-US',
  letters: englishLetters,
  words: englishWords,
  sentences: englishSentences,
  stories: englishStories,
};

/* The curriculum catalogue, re-exported so a screen or a test can reach it from one place.
 * It is deliberately NOT inside englishPack: the playable pool and the story reel are fixed-size rounds that the
 * existing specs assert, while the pilot content is a per-unit catalogue promoted into those pools as units ship. */
export { PROGRAMME_TOTALS, UNITS, WAVES, LEVELS, unitById, unitsForLevel, unitsInWave, levelOfUnit } from './units';
export type { CurriculumLevel, CurriculumLevelInfo, CurriculumUnit, RolloutWave, RolloutWaveInfo } from './units';
export { STANDARDS_CROSSWALK, QA_RULES, qaRule } from './standards';
export type { QaRule, StandardsRow, StandardsStrand } from './standards';
export { pilotWords } from './pilotWords';
export { PILOT_STORY_LIST, pilotStories, pilotScenesOf, pilotStoriesForLevel } from './pilotStories';
export type { PilotStoryInfo } from './pilotStories';
export { PILOT_TOTALS, PILOT_UNIT_IDS, unitContent, unitScenes, unitStories, unitVocabulary } from './pilotIndex';
export type { PilotUnitId } from './pilotIndex';
export { SOUND_WORDS, soundWordsFor, soundWordsMeta } from './soundWords';
export { PHONEMES } from './phonemes';

