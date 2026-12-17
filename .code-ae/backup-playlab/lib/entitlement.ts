import type { ActivityId, PlayLabView } from '../types/learning';

/**
 * Which screens are free and how much free play is allowed before the wall appears.
 *
 * The gate is intentionally *data*: a host (or an experiment) can change the free set
 * and the free allowance without touching any component.
 */
export interface PaywallPolicy {
  /** Screens that are always free, whatever the usage. */
  freeActivities: ActivityId[];
  /** Finished rounds the child may play for free *in total*, across every activity. */
  freeRounds: number;
}

/**
 * The demo policy: Letter Playground always free; the child gets three finished rounds
 * anywhere before the other activities lock. Chosen so the wall appears "after some using"
 * but long enough to feel like a fair taste of the product.
 */
export const DEFAULT_PAYWALL_POLICY: PaywallPolicy = {
  freeActivities: ['alphabet'],
  freeRounds: 3,
};

/** The minimum of progress state the gate needs (a subset of ProgressSnapshot, so it stays easy to test). */
export interface UsageState {
  /** finished rounds, all time */
  activitiesCompleted: number;
  /** rounds finished per activity */
  perActivity: Record<ActivityId, { completed: number }>;
}

export interface GateDecision {
  /** true = the screen may be opened */
  unlocked: boolean;
  /** 'free' = always allowed, 'allowance' = still inside the free rounds, 'locked' = the wall */
  reason: 'free' | 'allowance' | 'locked';
  /** finished rounds counted against the allowance (never more than the allowance) */
  usedRounds: number;
  /** the allowance this decision was made with */
  freeRounds: number;
}

/**
 * Screens that are never gated: the hub, the child's own sticker book and the story page.
 * (Home and My Stars must always be reachable - the wall always offers a way back.)
 */
const UNGATED_VIEWS: readonly PlayLabView[] = ['home', 'progress', 'story'];

/** Free rounds used: finished rounds in gated activities only, so free play never counts against the allowance. */
export function usedFreeRounds(state: UsageState, policy: PaywallPolicy = DEFAULT_PAYWALL_POLICY): number {
  const free = new Set<ActivityId>(policy.freeActivities);
  let gated = 0;
  for (const [id, progress] of Object.entries(state.perActivity) as [ActivityId, { completed: number }][]) {
    if (free.has(id)) continue;
    gated += Math.max(0, progress.completed);
  }
  return gated;
}

/**
 * Pure decision: may this screen be opened, given how much the child has already played?
 * No timers, no storage, no side effects - the same inputs always give the same answer.
 */
export function evaluateGate(view: PlayLabView, state: UsageState | null | undefined, policy: PaywallPolicy = DEFAULT_PAYWALL_POLICY): GateDecision {
  const freeRounds = Math.max(0, policy.freeRounds);
  if (UNGATED_VIEWS.includes(view)) return { unlocked: true, reason: 'free', usedRounds: 0, freeRounds };
  if (policy.freeActivities.includes(view as ActivityId)) return { unlocked: true, reason: 'free', usedRounds: 0, freeRounds };
  const used = state ? usedFreeRounds(state, policy) : 0;
  if (used < freeRounds) return { unlocked: true, reason: 'allowance', usedRounds: used, freeRounds };
  return { unlocked: false, reason: 'locked', usedRounds: freeRounds, freeRounds };
}

/** Convenience for the UI: is this activity locked right now? */
export function isActivityLocked(activityId: ActivityId, state: UsageState | null | undefined, policy: PaywallPolicy = DEFAULT_PAYWALL_POLICY): boolean {
  return !evaluateGate(activityId, state, policy).unlocked;
}
