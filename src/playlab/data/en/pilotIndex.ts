import type { StoryScene, WordEntry } from '../../types/learning';
import { pilotStories, PILOT_STORY_LIST, pilotScenesOf, type PilotStoryInfo } from './pilotStories';
import { pilotWords } from './pilotWords';

/**
 * Per-unit lookups into the pilot catalogue, so a unit screen (or a test) asks one question — "what does L2-U15 ship?" —
 * instead of filtering the flat lists itself. The pilot units are the launch-ready units named in units.ts (Pilot Package).
 */

/** The pilot (launch-ready) units, one per level. */
export const PILOT_UNIT_IDS = ['L1-U02', 'L2-U15', 'L3-U34'] as const;

export type PilotUnitId = (typeof PILOT_UNIT_IDS)[number];

/** Vocabulary of one running unit, in catalogue order. */
export function unitVocabulary(unitId: string): WordEntry[] {
  return pilotWords.filter((word) => word.unitId === unitId);
}

/** Story summaries of one running unit, in catalogue order. */
export function unitStories(unitId: string): PilotStoryInfo[] {
  return PILOT_STORY_LIST.filter((story) => story.unitId === unitId);
}

/** All scenes of one running unit, in story order then scene order. */
export function unitScenes(unitId: string): StoryScene[] {
  return PILOT_STORY_LIST.filter((story) => story.unitId === unitId).flatMap((story) => pilotScenesOf(story.storyId));
}

/** Everything one running unit ships: its vocabulary, its scenes and the shape of that content. */
export function unitContent(unitId: string): {
  unitId: string;
  vocabulary: WordEntry[];
  scenes: StoryScene[];
  stories: PilotStoryInfo[];
  wordCount: number;
  sentenceCount: number;
  sceneCount: number;
} {
  const vocabulary = unitVocabulary(unitId);
  const scenes = unitScenes(unitId);
  return {
    unitId,
    vocabulary,
    scenes,
    stories: unitStories(unitId),
    wordCount: vocabulary.length,
    sentenceCount: vocabulary.filter((word) => Boolean(word.exampleSentence)).length,
    sceneCount: scenes.length,
  };
}

/** How much content the whole pilot package ships, across all three levels. */
export const PILOT_TOTALS = {
  units: PILOT_UNIT_IDS.length,
  words: pilotWords.length,
  sentences: pilotWords.filter((word) => Boolean(word.exampleSentence)).length,
  stories: PILOT_STORY_LIST.length,
  scenes: pilotStories.length,
} as const;
