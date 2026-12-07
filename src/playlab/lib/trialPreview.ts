import type { ActivityId, ContentPack, DifficultyLevel, IllustrationId, ProgressSnapshot, SkillId } from '../types/learning';
import { getActivity } from '../data/activities';
import { selectContent } from './adaptive';
import { trialLessonsCompleted } from './credits';

/**
 * The teaser the end-of-trial wall shows: what the NEXT lesson would have been, so the child wants to carry on.
 * Pure: the same progress gives the same preview. It never shows an answer (a word's letters are blank outlines).
 */
export interface TrialPreview {
  activityId: ActivityId;
  /** the activity's name */
  title: string;
  /** the picture of the lesson */
  illustration: IllustrationId;
  /** one kid-friendly line about what they would do */
  prompt: string;
  /** a sentence with its missing word as a gap, when the lesson is a sentence */
  sentence?: string;
  /** empty outlines for the letters of the next word (never the letters) */
  slots: number;
  /** a few tiles to show (the letters of a matching round, the words of a sentence) */
  chips: string[];
}

/** The nth item of a list, wrapping round. */
const nth = <T>(items: readonly T[], n: number): T | undefined => (items.length ? items[((n % items.length) + items.length) % items.length] : undefined);

/** The first occurrence of `word` in `sentence` as a gap, whatever its case or the punctuation next to it. */
export function gapOut(sentence: string, word: string): string {
  const escaped = word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return sentence.replace(new RegExp(`\\b${escaped}\\b`, 'i'), '_____');
}

export function buildTrialPreview(
  activityId: ActivityId,
  content: ContentPack,
  state: ProgressSnapshot | null | undefined,
  levelFor: (skill: SkillId) => DifficultyLevel,
): TrialPreview {
  const activity = getActivity(activityId);
  const done = trialLessonsCompleted(state);
  const base: TrialPreview = { activityId, title: activity.title, illustration: activity.illustration, prompt: activity.tagline, slots: 0, chips: [] };

  switch (activityId) {
    case 'word-builder': {
      const word = nth(selectContent(content.words, levelFor, 'spelling'), done);
      return word ? { ...base, illustration: word.illustration, prompt: word.clue, slots: word.text.length } : base;
    }
    case 'story': {
      const scenes = selectContent(content.stories ?? [], levelFor, 'fluency');
      const scene = nth(scenes, Math.max(0, state?.perActivity?.story?.lessonsCompleted ?? 0));
      if (!scene) return base;
      const first = scene.targets[0];
      return { ...base, prompt: 'Spell the missing word to finish the story.', sentence: first ? gapOut(scene.sentence, first) : scene.sentence, slots: first?.length ?? 0 };
    }
    case 'sentences': {
      const sentence = nth(selectContent(content.sentences, levelFor, 'grammar'), done);
      if (!sentence) return base;
      const text = `${sentence.words.join(' ')}${sentence.punctuation}`;
      if (sentence.mode === 'fill' && sentence.blankIndex !== undefined) {
        const missing = sentence.words[sentence.blankIndex] ?? '';
        return { ...base, illustration: sentence.illustration, prompt: 'Which word finishes the sentence?', sentence: gapOut(text, missing) };
      }
      return { ...base, illustration: sentence.illustration, prompt: 'Put the words in order to make a sentence.', chips: [...sentence.words].reverse() };
    }
    case 'matching':
    case 'phonics': {
      const letters = selectContent(content.letters, levelFor, activityId === 'phonics' ? 'phonics' : 'letter-recognition', activityId === 'phonics' ? 'phonics' : 'letter-recognition');
      const start = done * 3;
      const picks = [0, 1, 2].map((i) => nth(letters, start + i)).filter((l) => !!l);
      return {
        ...base,
        illustration: picks[0]?.word.illustration ?? base.illustration,
        prompt: activityId === 'phonics' ? 'Listen to the sound, then pick the letter that makes it.' : 'Match each letter to its picture.',
        chips: picks.map((l) => l.upper),
      };
    }
    default:
      return base;
  }
}
