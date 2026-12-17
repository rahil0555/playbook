import { describe, expect, it } from 'vitest';
import { createEmptySnapshot } from '../services/progressService';
import { DEFAULT_PAYWALL_POLICY, evaluateGate, isActivityLocked, usedFreeRounds } from './entitlement';
import type { ActivityId, ProgressSnapshot } from '../types/learning';

/** Build usage state from a snapshot, with small helper for finished rounds per activity. */
function usage(completed: Partial<Record<ActivityId, number>>, roundsFinished = 0): ProgressSnapshot {
  const snap = createEmptySnapshot();
  snap.activitiesCompleted = roundsFinished;
  for (const [id, n] of Object.entries(completed) as [ActivityId, number][]) {
    snap.perActivity[id] = { started: n, completed: n, answered: n, correct: n, firstTryCorrect: n, bestStars: 0 };
  }
  return snap;
}

describe('paywall gate', () => {
  it('never gates home, My Stars or the story page', () => {
    const heavy = usage({ alphabet: 4, phonics: 9, 'word-builder': 9 }, 22);
    for (const view of ['home', 'progress', 'story'] as const) {
      expect(evaluateGate(view, heavy)).toMatchObject({ unlocked: true, reason: 'free' });
    }
  });

  it('keeps the free activity always open, however much has been played', () => {
    const heavy = usage({ alphabet: 12, matching: 12 }, 40);
    expect(evaluateGate('alphabet', heavy)).toMatchObject({ unlocked: true, reason: 'free' });
  });

  it('allows a premium activity while the free rounds remain', () => {
    const fresh = usage({});
    expect(evaluateGate('word-builder', fresh)).toMatchObject({ unlocked: true, reason: 'allowance', usedRounds: 0 });
  });

  it('locks a premium activity once the free rounds are used up', () => {
    const spent = usage({ 'word-builder': DEFAULT_PAYWALL_POLICY.freeRounds }, DEFAULT_PAYWALL_POLICY.freeRounds);
    expect(evaluateGate('sentences', spent)).toEqual({ unlocked: false, reason: 'locked', usedRounds: 3, freeRounds: 3 });
    expect(isActivityLocked('sentences', spent)).toBe(true);
  });

  it('does not count free-activity rounds against the allowance', () => {
    // 10 rounds finished, all in the free activity: premium play is still unused.
    const onlyFreePlay = usage({ alphabet: 10 }, 10);
    expect(usedFreeRounds(onlyFreePlay)).toBe(0);
    expect(evaluateGate('matching', onlyFreePlay)).toMatchObject({ unlocked: true, reason: 'allowance' });
  });

  it('treats missing or unhydrated usage as no usage (never locks before loading)', () => {
    expect(evaluateGate('phonics', null)).toMatchObject({ unlocked: true, reason: 'allowance' });
    expect(evaluateGate('phonics', undefined)).toMatchObject({ unlocked: true, reason: 'allowance' });
  });

  it('respects a host-supplied policy (different free set and allowance)', () => {
    const policy = { freeActivities: ['phonics' as ActivityId], freeRounds: 1 };
    const state = usage({ phonics: 5, alphabet: 1 }, 6);
    expect(evaluateGate('phonics', state, policy).unlocked).toBe(true);
    expect(evaluateGate('alphabet', state, policy).unlocked).toBe(false);
  });
});
