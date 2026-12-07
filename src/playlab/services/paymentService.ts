import type { Cashfree } from '@cashfreepayments/cashfree-js';
import { findPlan } from '../lib/pricing';

/**
 * Starts and finishes a Cashfree payment from the browser. The browser never decides that a payment worked: after the checkout
 * closes it asks the server (api/cashfree/verify-order), which asks Cashfree. Only an explicit `{ mode: 'demo' }` from the server
 * (it has no Cashfree keys) unlocks without paying, so a failing or missing endpoint can never hand out a free subscription.
 *
 * The parent's phone and email go to the server once, to create the order, and are not stored by PlayLab.
 */
export const API_BASE = '/api/cashfree';

export interface CheckoutRequest {
  planId: string;
  /** the parent's mobile number as typed; the server validates it */
  phone: string;
  email?: string;
  /** the opaque learner id from the host, so the order can be traced to a learner without a name */
  learnerId?: string;
}

export type CheckoutResult =
  | { status: 'paid'; orderId: string; planId: string }
  | { status: 'demo'; planId: string }
  | { status: 'cancelled' }
  | { status: 'failed'; message: string };

export interface PaymentDeps {
  fetchFn?: typeof fetch;
  /** loads the Cashfree SDK; replaced in tests */
  loadCashfree?: (mode: 'sandbox' | 'production') => Promise<Cashfree | null>;
}

const defaultLoad = async (mode: 'sandbox' | 'production') => {
  const { load } = await import('@cashfreepayments/cashfree-js');
  return load({ mode });
};

const FAILED = 'We could not start the payment. Please try again in a moment.';

async function post(fetchFn: typeof fetch, path: string, body: unknown): Promise<{ ok: boolean; data: Record<string, unknown> }> {
  const res = await fetchFn(`${API_BASE}/${path}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  let data: Record<string, unknown> = {};
  try {
    const parsed: unknown = await res.json();
    if (parsed && typeof parsed === 'object') data = parsed as Record<string, unknown>;
  } catch {
    /* not JSON (e.g. a dev server with no /api): treated as a failure by the caller */
  }
  return { ok: res.ok, data };
}

const text = (v: unknown): string | undefined => (typeof v === 'string' && v ? v : undefined);

/** Create the order, open Cashfree's checkout in a modal, and confirm the result with the server. */
export async function startCheckout(request: CheckoutRequest, deps: PaymentDeps = {}): Promise<CheckoutResult> {
  const fetchFn = deps.fetchFn ?? fetch.bind(globalThis);
  const load = deps.loadCashfree ?? defaultLoad;
  if (!findPlan(request.planId)) return { status: 'failed', message: 'Please choose a plan.' };

  try {
    const created = await post(fetchFn, 'create-order', request);
    if (created.ok && created.data.mode === 'demo') return { status: 'demo', planId: request.planId };
    const orderId = text(created.data.orderId);
    const sessionId = text(created.data.paymentSessionId);
    if (!created.ok || !orderId || !sessionId) return { status: 'failed', message: text(created.data.error) ?? FAILED };

    const cashfree = await load(created.data.env === 'production' ? 'production' : 'sandbox');
    if (!cashfree) return { status: 'failed', message: FAILED };
    const outcome = await cashfree.checkout({ paymentSessionId: sessionId, redirectTarget: '_modal' });

    // the server, not the checkout window, says whether it was paid
    const verified = await post(fetchFn, 'verify-order', { orderId, learnerId: request.learnerId });
    if (verified.ok && verified.data.verified === true) {
      return { status: 'paid', orderId, planId: text(verified.data.planId) ?? request.planId };
    }
    if (outcome?.error) {
      // closing the window is not a failure: nothing was charged
      return /cancel|clos|dismiss|abort/i.test(outcome.error.message ?? '') ? { status: 'cancelled' } : { status: 'failed', message: outcome.error.message || FAILED };
    }
    return { status: 'failed', message: 'We have not received the payment yet. If money left your account it will be confirmed shortly; you will not be charged twice.' };
  } catch {
    return { status: 'failed', message: FAILED };
  }
}
