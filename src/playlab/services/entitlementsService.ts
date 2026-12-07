/** What the device remembers about a subscription. No personal information, no payment data. */
export interface EntitlementState {
  /** true once a grown-up has subscribed (or used the demo unlock) */
  unlocked: boolean;
  /** when the unlock happened, for the parents' own reference */
  unlockedAt: number | null;
  /** the moment the wall was first shown */
  wallSeenAt: number | null;
  /** the plan that was bought ('monthly' | 'six-month' | 'yearly'), or null for the demo unlock */
  planId: string | null;
  /** the Cashfree order that paid for it (an opaque id), or null for the demo unlock */
  orderId: string | null;
}

export const DEFAULT_ENTITLEMENT: EntitlementState = { unlocked: false, unlockedAt: null, wallSeenAt: null, planId: null, orderId: null };

const KEY = 'edurance.playlab.entitlement.v1';

const id = (v: unknown): string | null => (typeof v === 'string' && /^[A-Za-z0-9_-]{1,64}$/.test(v) ? v : null);

/**
 * Local, per-learner entitlement. A real host app replaces the decision with its own billing state (the `unlocked` prop);
 * this is what makes a purchase survive a reload on the device that made it.
 * Every access is guarded, like settingsService: blocked storage simply means "not unlocked".
 */
export function loadEntitlement(learnerId?: string): EntitlementState {
  try {
    const raw = window.localStorage.getItem(learnerId ? `${KEY}:${learnerId}` : KEY);
    if (!raw) return DEFAULT_ENTITLEMENT;
    const parsed = JSON.parse(raw) as Partial<EntitlementState>;
    return {
      unlocked: parsed.unlocked === true,
      unlockedAt: typeof parsed.unlockedAt === 'number' && Number.isFinite(parsed.unlockedAt) ? parsed.unlockedAt : null,
      wallSeenAt: typeof parsed.wallSeenAt === 'number' && Number.isFinite(parsed.wallSeenAt) ? parsed.wallSeenAt : null,
      planId: id(parsed.planId),
      orderId: id(parsed.orderId),
    };
  } catch {
    return DEFAULT_ENTITLEMENT;
  }
}

export function saveEntitlement(state: EntitlementState, learnerId?: string): void {
  try {
    window.localStorage.setItem(learnerId ? `${KEY}:${learnerId}` : KEY, JSON.stringify(state));
  } catch {
    /* storage unavailable - the unlock just won't persist */
  }
}
