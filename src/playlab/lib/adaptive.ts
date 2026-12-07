import type { ActivityId, CurriculumMeta, DifficultyLevel, SkillId, SkillMastery } from '../types/learning';
import { itemTier, levelNumber } from './level';

/**
 * The adaptive difficulty engine. Pure and deterministic: no React, no storage, no clock.
 *
 * - Age only SEEDS a skill that has no history. Once a skill has recorded attempts, what the learner showed decides the tier.
 * - Every skill has its own tier, so a child who struggles with sounds gets foundational sound work without losing the tiers
 *   they have earned in other skills.
 * - Nothing here ever raises a tier without evidence, and content selection never reaches above the tier it was asked for.
 */

export const SKILL_IDS: readonly SkillId[] = ['letter-recognition', 'phonics', 'blending', 'spelling', 'vocabulary', 'grammar', 'fluency', 'comprehension'];

export const LEVEL_ORDER: readonly DifficultyLevel[] = ['starter', 'explorer', 'adventurer'];

/**
 * What a skill builds on. A skill is only promoted into a tier while each of these is no more than one tier behind the tier being
 * entered, so a child is not pushed to Adventurer spelling while their sounds are still at Starter.
 */
export const SKILL_PREREQUISITES: Readonly<Record<SkillId, readonly SkillId[]>> = {
  'letter-recognition': [],
  phonics: ['letter-recognition'],
  blending: ['phonics'],
  spelling: ['phonics'],
  vocabulary: [],
  grammar: ['vocabulary'],
  fluency: ['blending'],
  comprehension: ['vocabulary', 'fluency'],
};

/** Promote a skill at or above this accuracy, after at least PROMOTE_MIN_ATTEMPTS at the current tier. */
export const PROMOTE_ACCURACY = 0.8;
export const PROMOTE_MIN_ATTEMPTS = 5;
/** Step a skill down below this accuracy, after at least DEMOTE_MIN_ATTEMPTS at the current tier. */
export const DEMOTE_ACCURACY = 0.5;
export const DEMOTE_MIN_ATTEMPTS = 4;
/** Accuracy is a plain average for the first attempts at a tier, then a moving average over about this many. */
export const ACCURACY_WINDOW = 8;

/* ------------------------------------ age ------------------------------------ */

/** A usable age in whole years, or undefined. Hosts and old saves can hand over anything. */
export function normalizeAge(value: unknown): number | undefined {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0 || value > 18) return undefined;
  return Math.floor(value);
}

/** Where a skill with no history starts: 5 and under Starter, 6 Explorer, 7 and over Adventurer. No age means Starter. */
export function seedLevelFromAge(age?: number): DifficultyLevel {
  const years = normalizeAge(age);
  if (years === undefined || years <= 5) return 'starter';
  return years === 6 ? 'explorer' : 'adventurer';
}

/* --------------------------------- mastery ---------------------------------- */

export function createEmptySkillMastery(): Record<SkillId, SkillMastery> {
  return Object.fromEntries(
    SKILL_IDS.map((id) => [id, { level: 'starter', rollingAccuracy: 0, streak: 0, attempts: 0, tierAttempts: 0 } satisfies SkillMastery]),
  ) as Record<SkillId, SkillMastery>;
}

export type SkillMasteryMap = Readonly<Record<SkillId, SkillMastery>>;

export interface PlacementContext {
  /** only used for a skill with no recorded attempts */
  learnerAge?: number;
  /** a level the learner or host chose: it wins for what is shown, while mastery is still recorded underneath */
  override?: DifficultyLevel;
}

/** The tier a skill is at, from what has been recorded (or from age when nothing has). Ignores any override. */
export function recordedLevel(mastery: SkillMasteryMap, skill: SkillId, learnerAge?: number): DifficultyLevel {
  const m = mastery[skill];
  return m && m.attempts > 0 ? m.level : seedLevelFromAge(learnerAge);
}

/** The tier to show content at for a skill. */
export function skillLevel(mastery: SkillMasteryMap, skill: SkillId, ctx: PlacementContext = {}): DifficultyLevel {
  return ctx.override ?? recordedLevel(mastery, skill, ctx.learnerAge);
}

/** A function that answers "what tier is this skill at?" for the current learner. */
export function levelResolver(mastery: SkillMasteryMap, ctx: PlacementContext = {}): (skill: SkillId) => DifficultyLevel {
  return (skill) => skillLevel(mastery, skill, ctx);
}

/** Can `skill` move into `target`? Each prerequisite must be at least one tier below it, so nothing is pushed past its foundations. */
export function prerequisitesMet(mastery: SkillMasteryMap, skill: SkillId, target: DifficultyLevel, learnerAge?: number): boolean {
  const needed = levelNumber(target) - 1;
  return SKILL_PREREQUISITES[skill].every((p) => levelNumber(recordedLevel(mastery, p, learnerAge)) >= needed);
}

export interface SkillSample {
  /** 0-1: 1 for a first-try success, 0 for a miss, a fraction for a finished round (score / total) */
  success: number;
  /** a first-try answer moves the streak; a finished round does not */
  affectsStreak: boolean;
}

/**
 * Record one sample of evidence for a skill and apply promotion or step-down. Returns a new map; never mutates.
 * The tier a skill starts at is read the first time it is recorded, so a later change of age cannot rewrite history.
 */
export function recordSkillSample(mastery: SkillMasteryMap, skill: SkillId, sample: SkillSample, learnerAge?: number): Record<SkillId, SkillMastery> {
  const before = mastery[skill];
  const fresh = !before || before.attempts === 0;
  let level: DifficultyLevel = fresh ? seedLevelFromAge(learnerAge) : before.level;
  const success = Math.min(1, Math.max(0, sample.success));

  let tierAttempts = (fresh ? 0 : before.tierAttempts) + 1;
  const previous = fresh || before.tierAttempts === 0 ? success : before.rollingAccuracy;
  let rollingAccuracy = previous + (success - previous) / Math.min(tierAttempts, ACCURACY_WINDOW);
  const streak = sample.affectsStreak ? (success >= 1 ? (fresh ? 0 : before.streak) + 1 : 0) : fresh ? 0 : before.streak;

  const rank = levelNumber(level);
  const next = { ...mastery };
  const target = LEVEL_ORDER[rank] as DifficultyLevel | undefined; // one tier up
  if (tierAttempts >= PROMOTE_MIN_ATTEMPTS && rollingAccuracy >= PROMOTE_ACCURACY && target && prerequisitesMet(mastery, skill, target, learnerAge)) {
    level = target;
    tierAttempts = 0;
    rollingAccuracy = 0;
  } else if (tierAttempts >= DEMOTE_MIN_ATTEMPTS && rollingAccuracy < DEMOTE_ACCURACY && rank > 1) {
    level = LEVEL_ORDER[rank - 2] as DifficultyLevel;
    tierAttempts = 0;
    rollingAccuracy = 0;
  }

  next[skill] = { level, rollingAccuracy, streak, attempts: (fresh ? 0 : before.attempts) + 1, tierAttempts };
  return next;
}

/* --------------------------- which skill is this evidence for --------------------------- */

const ACTIVITY_SKILL: Record<ActivityId, SkillId> = {
  alphabet: 'letter-recognition',
  phonics: 'phonics',
  'word-builder': 'spelling',
  sentences: 'grammar',
  matching: 'spelling',
  story: 'fluency',
};

const VARIANT_SKILL: Record<string, SkillId> = {
  'letter-picture': 'letter-recognition',
  'sound-letter': 'phonics',
  'word-completion': 'spelling',
  story: 'fluency',
};

/** The skill a round of an activity (and, for Match & Play, one of its games) is evidence for. */
export function skillForActivity(activityId: ActivityId, variant?: string): SkillId {
  return (variant && VARIANT_SKILL[variant]) || ACTIVITY_SKILL[activityId];
}

/** The skill of one answer: its own tag, else the game its question id names, else the activity's. */
export function skillForAnswer(answer: { activityId: ActivityId; questionId: string; skill?: SkillId }): SkillId {
  if (answer.skill) return answer.skill;
  const game = answer.questionId.split(':')[0] ?? '';
  return skillForActivity(answer.activityId, answer.activityId === 'matching' ? game : undefined);
}

/* ----------------------------------- content ----------------------------------- */

/** The skill an item practises: its own tag, or the one of the activity that shows it. */
export const itemSkill = (item: CurriculumMeta, fallback: SkillId): SkillId => item.skill ?? fallback;

/**
 * The items a learner may be given: each item must be at or below the tier its skill is at. This only ever looks DOWN: an item
 * of a higher tier is never returned, however few items there are, so a sparse Starter pool stays Starter (or easier). An empty
 * result means "nothing at or below this level yet": show a coming-soon screen, never reach upward.
 */
export function selectContent<T extends CurriculumMeta>(
  items: readonly T[],
  levelOf: (skill: SkillId) => DifficultyLevel,
  fallbackSkill: SkillId,
  /** judge every item by this skill instead of its own tag (e.g. letters used for a sound game) */
  skill?: SkillId,
): T[] {
  return items.filter((item) => levelNumber(itemTier(item)) <= levelNumber(levelOf(skill ?? itemSkill(item, fallbackSkill))));
}

export interface SelectionSummary {
  /** how many items were found at each tier among the selected ones */
  byTier: Record<DifficultyLevel, number>;
  /** true when fewer than `wanted` items are available: the round is short, or built from easier tiers */
  sparse: boolean;
  empty: boolean;
}

export function summarizeSelection(selected: readonly CurriculumMeta[], wanted: number): SelectionSummary {
  const byTier: Record<DifficultyLevel, number> = { starter: 0, explorer: 0, adventurer: 0 };
  for (const item of selected) byTier[itemTier(item)] += 1;
  return { byTier, sparse: selected.length < wanted, empty: selected.length === 0 };
}
