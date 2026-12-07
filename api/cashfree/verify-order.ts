/**
 * Asks Cashfree, server to server, whether an order was paid. The browser's word is never enough.
 *
 *   POST /api/cashfree/verify-order   { orderId, learnerId? }
 *   -> { verified: true, planId, orderId }    the order is PAID, for the right amount and plan
 *   -> { verified: false, status }            anything else (pending, failed, wrong amount, someone else's order)
 *   -> { mode: 'demo', verified: false }      (no Cashfree keys on this server)
 *
 * See api/cashfree/_shared.ts for the environment and the security notes.
 */

import {
  SERVER_PLANS,
  UPSTREAM_TIMEOUT_MS,
  allowedCallerOrigin,
  callerOf,
  cashfreeConfig,
  cashfreeHeaders,
  fail,
  isPlanId,
  makeLimiter,
  readJson,
  safeId,
  send,
  type Req,
  type Res,
} from './_shared';

export const VERIFY_LIMIT = 30;
const allow = makeLimiter(VERIFY_LIMIT);

interface CashfreeOrder {
  order_id?: unknown;
  order_status?: unknown;
  order_amount?: unknown;
  order_tags?: { planId?: unknown } | null;
  customer_details?: { customer_id?: unknown } | null;
}

export default async function handler(req: Req, res: Res): Promise<void> {
  if (req.method !== 'POST') return fail(res, 405, 'use POST');
  if (!allowedCallerOrigin(req)) return fail(res, 403, 'forbidden origin');

  const cfg = cashfreeConfig();
  if (!cfg) return send(res, 200, { mode: 'demo', verified: false });

  if (!allow(callerOf(req))) return fail(res, 429, 'too many requests; try again in a minute');

  const body = readJson(req);
  const orderId = safeId(body?.orderId);
  if (!orderId) return fail(res, 400, 'unknown order');
  const learnerId = body?.learnerId === undefined ? null : safeId(body.learnerId, 40);

  try {
    const upstream = await fetch(`${cfg.baseUrl}/orders/${encodeURIComponent(orderId)}`, {
      headers: cashfreeHeaders(cfg),
      signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
    });
    if (upstream.status === 404) return send(res, 200, { verified: false, status: 'NOT_FOUND' });
    if (!upstream.ok) return fail(res, 502, `the payment service answered ${upstream.status}`);
    const order = (await upstream.json()) as CashfreeOrder;

    const status = typeof order.order_status === 'string' ? order.order_status : 'UNKNOWN';
    if (status !== 'PAID' || order.order_id !== orderId) return send(res, 200, { verified: false, status });

    // PAID is not enough: it must be the plan and the price this server asked for, and (when the app says whose it is) that learner's
    const planId = order.order_tags?.planId;
    if (!isPlanId(planId) || Number(order.order_amount) !== SERVER_PLANS[planId].amount) return send(res, 200, { verified: false, status: 'MISMATCH' });
    if (learnerId !== null && order.customer_details?.customer_id !== learnerId) return send(res, 200, { verified: false, status: 'MISMATCH' });

    send(res, 200, { verified: true, planId, orderId });
  } catch {
    fail(res, 502, 'the payment service could not be reached');
  }
}
