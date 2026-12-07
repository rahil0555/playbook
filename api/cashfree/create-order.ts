/**
 * Creates a Cashfree order for one subscription plan and hands the browser what it needs to open Cashfree's checkout.
 *
 *   POST /api/cashfree/create-order   { planId, phone, email?, learnerId? }
 *   -> { mode: 'cashfree', env, orderId, paymentSessionId }
 *   -> { mode: 'demo' }                         (no Cashfree keys on this server: local and preview builds never crash)
 *
 * Environment (server-only): CASHFREE_APP_ID, CASHFREE_SECRET_KEY, CASHFREE_ENV = 'sandbox' | 'production' (default sandbox).
 * See api/cashfree/_shared.ts for the security notes.
 */

import {
  SERVER_PLANS,
  UPSTREAM_TIMEOUT_MS,
  allowedCallerOrigin,
  callerOf,
  cashfreeConfig,
  cashfreeHeaders,
  fail,
  guestCustomerId,
  isPlanId,
  makeLimiter,
  newOrderId,
  normalizeEmail,
  normalizePhone,
  readJson,
  safeId,
  send,
  type Req,
  type Res,
} from './_shared';

/** Orders are real money: a tight per-caller limit. */
export const CREATE_LIMIT = 10;
const allow = makeLimiter(CREATE_LIMIT);

export default async function handler(req: Req, res: Res): Promise<void> {
  if (req.method !== 'POST') return fail(res, 405, 'use POST');

  const origin = allowedCallerOrigin(req);
  if (!origin) return fail(res, 403, 'forbidden origin');

  const cfg = cashfreeConfig();
  // No keys (local, preview): the app falls back to its demo unlock instead of crashing.
  if (!cfg) return send(res, 200, { mode: 'demo' });

  if (!allow(callerOf(req))) return fail(res, 429, 'too many payment attempts; try again in a minute');

  const body = readJson(req);
  if (!body) return fail(res, 400, 'send a JSON body');
  if (!isPlanId(body.planId)) return fail(res, 400, 'unknown plan');
  const phone = normalizePhone(body.phone);
  if (!phone) return fail(res, 400, 'enter a valid 10-digit mobile number');
  const email = normalizeEmail(body.email);
  if (email === null) return fail(res, 400, 'enter a valid email address, or leave it empty');

  const plan = SERVER_PLANS[body.planId];
  const order = {
    order_id: newOrderId(),
    // the amount is OURS: nothing the browser sent can change what is charged
    order_amount: plan.amount,
    order_currency: 'INR',
    customer_details: {
      customer_id: safeId(body.learnerId, 40) ?? guestCustomerId(),
      customer_phone: phone,
      ...(email ? { customer_email: email } : {}),
    },
    order_meta: { return_url: `${origin}/?cf_order_id={order_id}` },
    order_note: `Edurance PlayLab ${plan.name}`,
    order_tags: { planId: body.planId, product: 'playlab' },
  };

  try {
    const upstream = await fetch(`${cfg.baseUrl}/orders`, {
      method: 'POST',
      headers: cashfreeHeaders(cfg),
      body: JSON.stringify(order),
      signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
    });
    if (!upstream.ok) return fail(res, 502, `the payment service answered ${upstream.status}`);
    const data = (await upstream.json()) as { order_id?: unknown; payment_session_id?: unknown };
    if (typeof data.order_id !== 'string' || typeof data.payment_session_id !== 'string') return fail(res, 502, 'the payment service sent an unexpected answer');
    send(res, 200, { mode: 'cashfree', env: cfg.env, orderId: data.order_id, paymentSessionId: data.payment_session_id });
  } catch {
    fail(res, 502, 'the payment service could not be reached');
  }
}
