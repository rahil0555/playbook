import type { ActivityId, ProgressSnapshot } from '../types/learning';

/**
 * The free trial and its tiers, in ONE place.
 *
 * An unpaid learner gets TRIAL_LESSONS completed lessons across the skill activities (Word Builder, Sentence Fun, Match & Play,
 * the Sound Discovery quiz and Story Words). The Letter Playground and the Sound Discovery "Discover" tab are always free.
 * When the third lesson is done the trial has ended: the wall appears (see components/TrialPreviewGate), and every skill
 * activity stays behind it until a grown-up subscribes.
 *
 * The decision is *data* and a pure function of the saved progress (services/progressService): no screen keeps a counter of its
 * own, so nothing can drift out of step with what was played. A host can change any of it through the `paywall` prop.
 */

/** How many lessons an unpaid learner may finish before the trial ends. */
export const TRIAL_LESSONS = 3;

export interface TrialPolicy {
  /** completed lessons an unpaid learner gets */
  freeLessons: number;
  /** activities that are never gated, whatever has been played */
  alwaysFree: readonly ActivityId[];
  /** activities whose finished lessons use up the trial, and that sit behind the wall once it has ended */
  trialActivities: readonly ActivityId[];
  /**
   * Trial activities whose SCREEN still opens after the trial (Sound Discovery: the Discover tab is free, only its quiz is a
   * lesson). Their lessons are gated where they start, not where the screen opens.
   */
  openScreens: readonly ActivityId[];
}

/** A host override: any part of the policy it leaves out keeps the default. */
export type CreditsPolicy = Partial<TrialPolicy>;

export const DEFAULT_CREDITS_POLICY: TrialPolicy = {
  freeLessons: TRIAL_LESSONS,
  alwaysFree: ['alphabet'],
  trialActivities: ['word-builder', 'sentences', 'matching', 'phonics', 'story'],
  openScreens: ['phonics'],
};

/** The policy a host override resolves to. */
export function resolvePolicy(override?: CreditsPolicy): TrialPolicy {
  return { ...DEFAULT_CREDITS_POLICY, ...override };
}

/** Lessons finished across the trial activities, read from the saved progress. Missing state is no lessons. */
export function trialLessonsCompleted(state: ProgressSnapshot | null | undefined, policy: CreditsPolicy = DEFAULT_CREDITS_POLICY): number {
  if (!state?.perActivity) return 0;
  const { trialActivities } = resolvePolicy(policy);
  return trialActivities.reduce((sum, id) => sum + Math.max(0, state.perActivity[id]?.lessonsCompleted ?? 0), 0);
}

/** Has the trial run out? (Ignores whether the learner has subscribed: see `evaluateCredits`.) */
export function isTrialEnded(state: ProgressSnapshot | null | undefined, policy: CreditsPolicy = DEFAULT_CREDITS_POLICY): boolean {
  return trialLessonsCompleted(state, policy) >= Math.max(0, resolvePolicy(policy).freeLessons);
}

export interface CreditDecision {
  /** true = the screen may open */
  allowed: boolean;
  /** true = a lesson may start in this activity (differs from `allowed` only where the screen is free but its lessons are not) */
  lessonAllowed: boolean;
  /** trial lessons used so far, never more than the allowance */
  used: number;
  /** the allowance this decision was made with */
  free: number;
  /** how many trial lessons are left (0 once the trial has ended) */
  remaining: number;
  /** the word for one unit */
  noun: string;
  /** the trial has ended (always false for a subscriber) */
  ended: boolean;
  /** this activity is never gated */
  alwaysFree: boolean;
}

/**
 * Pure decision: may the child open this activity, and may a lesson start in it?
 * `unlocked` (a subscription) wins outright. No timers, no storage, no side effects.
 */
export function evaluateCredits(
  activityId: ActivityId,
  state: ProgressSnapshot | null | undefined,
  policy: CreditsPolicy = DEFAULT_CREDITS_POLICY,
  unlocked = false,
): CreditDecision {
  const p = resolvePolicy(policy);
  const free = Math.max(0, p.freeLessons);
  const usedRaw = trialLessonsCompleted(state, p);
  const alwaysFree = p.alwaysFree.includes(activityId) || !p.trialActivities.includes(activityId);
  const ended = !unlocked && usedRaw >= free;
  const base = { used: Math.min(usedRaw, free), free, remaining: unlocked ? free : Math.max(0, free - usedRaw), noun: 'lesson', ended, alwaysFree };
  if (unlocked || alwaysFree) return { ...base, allowed: true, lessonAllowed: true };
  return { ...base, allowed: !ended || p.openScreens.includes(activityId), lessonAllowed: !ended };
}

/** Convenience for the UI: may no lesson start in this activity right now? */
export function isExhausted(activityId: ActivityId, state: ProgressSnapshot | null | undefined, policy: CreditsPolicy = DEFAULT_CREDITS_POLICY): boolean {
  return !evaluateCredits(activityId, state, policy).lessonAllowed;
}

/** True when the trial is over: every skill activity is behind the wall. */
export function allExhausted(state: ProgressSnapshot | null | undefined, policy: CreditsPolicy = DEFAULT_CREDITS_POLICY): boolean {
  return isTrialEnded(state, policy);
}

/** How a unit is said in a sentence: "1 lesson" / "3 lessons". */
export function unitsLabel(count: number, noun: string): string {
  return `${count} ${noun}${count === 1 ? '' : 's'}`;
}
