/**
 * Domain types for Edurance PlayLab: content, activities, answers and progress.
 * Nothing in this file depends on React.
 */

/** BCP-47-ish content language id. Only 'en' ships today; see docs/INTEGRATION.md to add 'hi'. */
export type LanguageCode = 'en' | 'hi' | (string & {});

/** Pre-K / K / Grade 1 style bands. Controls how much content is used and how much help is shown. */
export type DifficultyLevel = 'starter' | 'explorer' | 'adventurer';

/** The eight core K-2 literacy skills that mastery is tracked against. */
export type SkillId =
  | 'letter-recognition'
  | 'phonics'
  | 'blending'
  | 'spelling'
  | 'vocabulary'
  | 'grammar'
  | 'fluency'
  | 'comprehension';

/** Fine-grained difficulty inside one tier (1 = easiest). */
export type DifficultyRung = 1 | 2 | 3;

/**
 * Curriculum metadata carried by every content item. Every field is optional so a pack written before the difficulty ramp
 * stays valid: a missing `level` means 'starter' (never 'adventurer'), a missing `difficulty` means 1, and a missing `skill`
 * falls back to the skill of the activity that shows the item. The numbers 1 | 2 | 3 are the old `level` values and still read
 * as starter | explorer | adventurer.
 */
export interface CurriculumMeta {
  level?: DifficultyLevel | 1 | 2 | 3;
  skill?: SkillId;
  difficulty?: DifficultyRung;
  /** skills the learner should already be working at before this item (see lib/adaptive.ts) */
  prerequisites?: SkillId[];
}

/**
 * What progress, credits and the paywall are tracked under. 'story' (the read-along Story Words) is its own identity: it is
 * never logged as 'word-builder', so each can be gated, counted and resumed on its own.
 */
export type ActivityId = 'alphabet' | 'phonics' | 'word-builder' | 'sentences' | 'matching' | 'story';

/** Screens PlayLab can show. */
export type PlayLabView = 'home' | 'progress' | ActivityId;

export type AccentName = 'brand' | 'coral' | 'sun' | 'sky' | 'plum';

/** Ids of the locally drawn SVG illustrations (see src/playlab/illustrations). */
export type IllustrationId =
  | 'apple' | 'ball' | 'cat' | 'dog' | 'egg' | 'fish' | 'goat' | 'hat' | 'igloo' | 'jar'
  | 'kite' | 'lion' | 'moon' | 'nest' | 'orange' | 'pig' | 'quilt' | 'rabbit' | 'sun' | 'tree'
  | 'umbrella' | 'van' | 'whale' | 'fox' | 'yoyo' | 'zebra' | 'bat' | 'pen' | 'cup' | 'book'
  | 'mango' | 'bird'
  // ---- pilot curriculum illustrations (L1-U02, L2-U15, L3-U34) ----
  | 'mat' | 'pan' | 'tap' | 'pot' | 'bed' | 'lamp' | 'rug' | 'door' | 'roof' | 'spoon'
  | 'chair' | 'towel' | 'pillow'
  | 'cape' | 'cake' | 'wave' | 'shade' | 'slide' | 'shine' | 'bone' | 'stone' | 'globe'
  | 'cube' | 'flute' | 'flame' | 'shadow' | 'opaque'
  | 'evidence' | 'solution' | 'pollution' | 'recycle' | 'solar' | 'energy' | 'conserve'
  | 'habitat' | 'erosion' | 'decision' | 'resource' | 'compare' | 'summary' | 'observe' | 'protect';

/** Optional bundled audio file URLs. PlayLab ships NONE; the browser voice is used when absent. */
export interface AudioClipSet {
  name?: string;
  sound?: string;
  word?: string;
}

export interface LetterEntry extends CurriculumMeta {
  /** lowercase identifier, e.g. 'a' */
  id: string;
  upper: string;
  lower: string;
  /** How the letter is called, e.g. "ay" - NOT its sound. */
  name: string;
  /** Text handed to speech synthesis for the letter name. */
  nameSpeech: string;
  sound: {
    /** Kid-friendly phonics notation, e.g. "/ă/" */
    symbol: string;
    /** Text handed to speech synthesis for the phonetic sound (tune per voice). */
    speech: string;
    /** One-line parent/teacher hint. */
    tip: string;
  };
  word: { text: string; illustration: IllustrationId };
  vowel: boolean;
  audio?: AudioClipSet;
}

/**
 * A sound that Magic Letters teaches. Each sound is one entry in data/en/phonemes.ts, shared by every word that uses it.
 * Vowels say which vowel it is (short or long); consonants are the consonant. 'sh' and 'ng' are two-letter sounds.
 */
export type PhonemeId =
  | 'b' | 'd' | 'f' | 'g' | 'h' | 'k' | 'l' | 'm' | 'n' | 'ng' | 'p' | 'r' | 's' | 'sh' | 't' | 'w' | 'z'
  | 'a-short' | 'e-short' | 'i-short' | 'o-short' | 'u-short' | 'oo-short'
  | 'a-long' | 'i-long' | 'o-long' | 'oo-long' | 'schwa'
  /* ---- added by the pilot curriculum (L1-U02 / L2-U15 / L3-U34) ---- */
  | 'v' | 'ch' | 'air' | 'ow' | 'u-long' | 'zh';

export interface Phoneme extends CurriculumMeta {
  id: PhonemeId;
  /** the sound, for teachers, e.g. "/k/" or "/æ/" */
  symbol: string;
  /** a word that has this sound, for teachers (never spoken, so it cannot give an answer away) */
  example: string;
}

export interface WordEntry extends CurriculumMeta {
  id: string;
  /** lowercase, letters only */
  text: string;
  clue: string;
  illustration: IllustrationId;
  /**
   * The sound each letter makes in THIS word, one entry per letter, in order. `null` means the letter has no sound of its
   * own here: the second letter of a two-letter sound (the h in fish, the second o in book) or a silent letter (the e in kite).
   */
  sounds: readonly (PhonemeId | null)[];
  /* ---- optional curriculum fields (see data/en/units.ts). Absent on the original pack, which stays valid. ---- */
  /** Stable catalogue id, e.g. 'L1-U02-VOC-01'. */
  contentId?: string;
  /** The unit this word belongs to, e.g. 'L1-U02'. */
  unitId?: string;
  /** The phonics pattern taught by this word, e.g. 'Decodable (CVC)'. */
  phonicsPattern?: string;
  /** Teacher-facing breakdown, e.g. '/m/ - /a/ - /t/' or 'tow-el'. */
  syllableBreakdown?: string;
  /** Number of syllables, when known. */
  syllables?: number;
  /** Child-facing meaning. */
  meaning?: string;
  /** A simple sentence that shows the word in use. */
  exampleSentence?: string;
  /** Illustration asset id from the production art sheet, e.g. 'img_l1_u02_mat.png'. */
  illustrationAsset?: string;
  /** What the illustration must show, so art can be commissioned 1-to-1 (see QA-5 in standards.ts). */
  illustrationDescription?: string;
  /** Activities this item is wired into, e.g. ['MatchPlay', 'WordBuilder']. */
  activityTags?: string[];
}

export type SentenceMode = 'arrange' | 'fill';

export interface SentenceEntry extends CurriculumMeta {
  id: string;
  /** Tokens in order, without punctuation. */
  words: string[];
  punctuation: '.' | '!' | '?';
  mode: SentenceMode;
  /** 'fill' only: index in `words` that is hidden. */
  blankIndex?: number;
  /** 'fill' only: wrong options (the correct word is added automatically). */
  distractors?: string[];
  illustration: IllustrationId;
}

/** Everything language-specific. Add a pack to support a new language. */
export interface ContentPack {
  language: LanguageCode;
  label: string;
  /** BCP-47 tag handed to speech synthesis, e.g. 'en-US' */
  speechLang: string;
  letters: LetterEntry[];
  words: WordEntry[];
  sentences: SentenceEntry[];
  /** the read-along stories, played in order. Packs without any hide the story screen. */
  stories?: readonly StoryScene[];
}

/** A sentence the child reads along with: each target word is spelled in sentence order. */
export interface StoryScene extends CurriculumMeta {
  id: string;
  sentence: string;
  /** lowercase, in the order they appear in the sentence; each appears once in the sentence */
  targets: readonly string[];
  /** a gentle clue the child can ask for. It never spells the word out. */
  hint: string;
  /* ---- optional curriculum fields (see data/en/story.ts and data/en/units.ts). Absent on the original scenes. ---- */
  /** The story this scene belongs to, e.g. 'L1-U02-STR-01'. Several scenes share one storyId. */
  storyId?: string;
  /** The unit the story belongs to, e.g. 'L1-U02'. */
  unitId?: string;
  /** The story's title. */
  title?: string;
  /** 1-based position of this scene inside its story. */
  sceneNumber?: number;
  /**
   * 'decodable' = written only from graphemes already taught (see QA-1 in data/en/standards.ts);
   * 'read-aloud' = a richer adult-readable text.
   */
  storyType?: 'decodable' | 'read-aloud';
  /** Illustration asset id from the production art sheet, e.g. 'img_l1_u02_s1_sc1.png'. */
  sceneAsset?: string;
  /** What the scene illustration must show, so art can be commissioned 1-to-1 (see QA-5). */
  illustrationDescription?: string;
}

export interface ActivityDefinition {
  id: ActivityId;
  title: string;
  tagline: string;
  instruction: string;
  accent: AccentName;
  illustration: IllustrationId;
  /** short verb phrase for the card button */
  cta: string;
}

/* ------------------------------ answers & events ------------------------------ */

export interface AnswerResult {
  activityId: ActivityId;
  questionId: string;
  correct: boolean;
  /** 1 for the first attempt at this question, 2 for the second, ... */
  attempt: number;
  response: string;
  expected: string;
  /** The skill this answer is evidence for. Left out, it is worked out from the activity (see lib/adaptive.ts). */
  skill?: SkillId;
  timestamp: number;
}

export interface ActivityCompletion {
  activityId: ActivityId;
  /** The skill this round is evidence for. Left out, it is worked out from the activity and variant. */
  skill?: SkillId;
  /** Questions answered correctly on the first try. */
  score: number;
  total: number;
  /** 1-3, never 0: finishing always earns at least one star. */
  stars: 1 | 2 | 3;
  durationMs: number;
  level: DifficultyLevel;
  /** Matching only: 'letter-picture' | 'sound-letter' | 'word-completion' */
  variant?: string;
  timestamp: number;
}

export type ProgressEvent =
  | { type: 'activity_started'; activityId: ActivityId; timestamp: number }
  | { type: 'answer_submitted'; result: AnswerResult }
  | { type: 'activity_completed'; completion: ActivityCompletion }
  | { type: 'letter_explored'; letter: string; timestamp: number }
  /** A lesson smaller than a round was finished (a Story Words scene). Rounds of every other activity count themselves. */
  | { type: 'lesson_completed'; activityId: ActivityId; lessonId: string; timestamp: number };

export type BadgeId =
  | 'first-steps'
  | 'letter-explorer'
  | 'sound-detective'
  | 'word-builder'
  | 'sentence-star'
  | 'match-maker'
  | 'super-streak';

export interface BadgeDefinition {
  id: BadgeId;
  title: string;
  description: string;
  emoji: string;
}

export interface ActivityProgress {
  started: number;
  answered: number;
  correct: number;
  firstTryCorrect: number;
  completed: number;
  /**
   * Lessons finished, the unit the free trial counts. One finished round is one lesson, except in Story Words where each
   * finished scene is one (the whole story is a single round of many scenes). Added after v1: old saves are filled in on load.
   */
  lessonsCompleted: number;
  bestStars: number;
}

export interface RecentCompletion {
  activityId: ActivityId;
  stars: number;
  score: number;
  total: number;
  at: number;
  variant?: string;
}

/** What the learner has shown in one skill. The tier is moved by this, not by age (age only seeds a skill with no history). */
export interface SkillMastery {
  /** the tier this skill is at; only meaningful once `attempts` > 0 (before that the age seed applies) */
  level: DifficultyLevel;
  /** running accuracy (0-1) over the attempts made at the current tier */
  rollingAccuracy: number;
  /** consecutive first-try successes */
  streak: number;
  /** every sample ever recorded for this skill; 0 means "no recorded mastery" */
  attempts: number;
  /** samples since the tier last changed: promotion and step-down need evidence gathered at the current tier */
  tierAttempts: number;
}

/** Persisted (lifetime) progress. Contains no personal information. */
export interface ProgressSnapshot {
  version: 1;
  stars: number;
  activitiesStarted: number;
  questionsAnswered: number;
  correctAnswers: number;
  firstTryCorrect: number;
  activitiesCompleted: number;
  perActivity: Record<ActivityId, ActivityProgress>;
  exploredLetters: string[];
  /** Matching variants finished at least once. */
  matchingVariantsDone: string[];
  badges: BadgeId[];
  /** Newest first, capped. */
  recent: RecentCompletion[];
  /** Per-skill mastery that drives placement (see lib/adaptive.ts). Added after v1: old saves are filled in on load. */
  skillMastery: Record<SkillId, SkillMastery>;
}

/** In-memory stats for the current visit; reset every time PlayLab mounts. */
export interface SessionStats {
  startedAt: number;
  activitiesStarted: number;
  questionsAnswered: number;
  correctAnswers: number;
  firstTryCorrect: number;
  activitiesCompleted: number;
  stars: number;
  /** consecutive first-try-correct answers */
  streak: number;
  bestStreak: number;
}

export interface ProgressState {
  lifetime: ProgressSnapshot;
  session: SessionStats;
  hydrated: boolean;
}

/**
 * Replace this to persist progress somewhere else (e.g. the main Edurance backend).
 * All methods may be sync or async.
 */
export interface ProgressAdapter {
  /** Return saved progress, or null when there is none. */
  load(): ProgressSnapshot | null | Promise<ProgressSnapshot | null>;
  /** Called after every change with the full lifetime snapshot. */
  save(snapshot: ProgressSnapshot): void | Promise<void>;
  /** Optional raw event stream, e.g. to forward to analytics owned by the host. */
  track?(event: ProgressEvent): void;
  /** Optional: used by "Start over" on the progress screen. */
  clear?(): void | Promise<void>;
}
