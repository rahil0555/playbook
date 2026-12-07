import type { ActivityDefinition, ActivityId, PlayLabView } from '../types/learning';

export const ACTIVITIES: ActivityDefinition[] = [
  {
    id: 'alphabet',
    title: 'Letter Playground',
    tagline: 'Tap a letter and watch it dance!',
    instruction: 'Tap any letter. Tap the big letter again to play it again, or drag it around.',
    accent: 'coral',
    illustration: 'apple',
    cta: 'Play with letters',
  },
  {
    id: 'phonics',
    title: 'Sound Discovery',
    tagline: 'Letters have names AND sounds.',
    instruction: 'Pick a letter to hear its name and its sound, then try the listening game.',
    accent: 'sky',
    illustration: 'whale',
    cta: 'Discover sounds',
  },
  {
    id: 'word-builder',
    title: 'Word Builder',
    tagline: 'Drag magic letters into place.',
    instruction: 'Look at the picture. Drag each letter onto its glowing outline to spell the word.',
    accent: 'brand',
    illustration: 'cat',
    cta: 'Build words',
  },
  {
    id: 'sentences',
    title: 'Sentence Fun',
    tagline: 'Put words together and read aloud.',
    instruction: 'Tap the words to finish each sentence.',
    accent: 'sun',
    illustration: 'bird',
    cta: 'Make sentences',
  },
  {
    id: 'matching',
    title: 'Match & Play',
    tagline: 'Three little games to match, listen and spell.',
    instruction: 'Pick a game, then match the pairs.',
    accent: 'plum',
    illustration: 'kite',
    cta: 'Start matching',
  },
];

/**
 * Story Words: the read-along story. It is not one of the five cards on the home grid (it has its own button on Home), but it
 * is a real activity for progress, the free trial and the paywall, so it is tracked under 'story' and never as 'word-builder'.
 */
export const STORY_ACTIVITY: ActivityDefinition = {
  id: 'story',
  title: 'Story words',
  tagline: 'Read a story and spell its words.',
  instruction: 'Spell each underlined word in the sentence. Tap any word to hear it.',
  accent: 'plum',
  illustration: 'book',
  cta: 'Spell the story',
};

/** The five activities of the home grid, in order. "Next activity" walks this list. */
const HOME_ACTIVITY_IDS: ActivityId[] = ACTIVITIES.map((a) => a.id);

/** Every activity progress is kept for: the home grid, then Story Words. */
export const ACTIVITY_IDS: ActivityId[] = [...HOME_ACTIVITY_IDS, STORY_ACTIVITY.id];

/** Every screen PlayLab can show; handy for validating a route param in the host app. */
export const PLAYLAB_VIEWS: readonly PlayLabView[] = ['home', 'progress', ...ACTIVITY_IDS];

export const isPlayLabView = (value: unknown): value is PlayLabView => typeof value === 'string' && (PLAYLAB_VIEWS as readonly string[]).includes(value);

export function getActivity(id: ActivityId): ActivityDefinition {
  const found = id === STORY_ACTIVITY.id ? STORY_ACTIVITY : ACTIVITIES.find((a) => a.id === id);
  if (!found) throw new Error(`Unknown activity: ${id}`);
  return found;
}

/** The activity that follows `id` in the home-screen order (wraps around). Story Words leads back to the start of the loop. */
export function nextActivityId(id: ActivityId): ActivityId {
  const i = HOME_ACTIVITY_IDS.indexOf(id);
  return HOME_ACTIVITY_IDS[(i + 1) % HOME_ACTIVITY_IDS.length] ?? 'alphabet';
}
