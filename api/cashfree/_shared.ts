/**
 * Shared by the Cashfree endpoints (create-order, verify-order). Zero dependencies, the same Req/Res shape as api/voice.ts.
 * The leading underscore keeps Vercel from turning this file into a route of its own.
 *
 * SECURITY:
 * 1. CASHFREE_APP_ID and CASHFREE_SECRET_KEY are server-only (no VITE_ prefix) and never leave these functions.
 * 2. The browser says which PLAN it wants, never what it costs: the amount comes from SERVER_PLANS.
 * 3. A payment is "paid" only when Cashfree's own server API says so (verify-order), never because the browser says it was.
 * 4. Only Edurance, Vercel preview and local-dev origins may call these endpoints.
 */

import { randomBytes } from 'node:crypto';

export interface Req {
  method?: string;
  url?: string;
  headers: Record<string, string | string[] | undefined>;
  socket?: { remoteAddress?: string };
  /** Vercel parses a JSON body for us; a string is accepted too */
  body?: unknown;
}
export interface Res {
  statusCode: number;
  setHeader(name: string, value: string): void;
  end(body?: string | Uint8Array): void;
}

/**
 * What each plan costs, in whole rupees. MUST equal `amount` in src/playlab/lib/pricing.ts: a test checks it.
 * A plan id the browser sends that is not a key here is refused.
 */
export const SERVER_PLANS = {
  monthly: { amount: 399, name: 'Monthly Plan' },
  'six-month': { amount: 1799, name: '6-Month Plan' },
  yearly: { amount: 2999, name: 'Yearly Plan' },
} as const;
export type ServerPlanId = keyof typeof SERVER_PLANS;

export const isPlanId = (v: unknown): v is ServerPlanId => typeof v === 'string' && Object.prototype.hasOwnProperty.call(SERVER_PLANS, v);

export const CASHFREE_API_VERSION = '2023-08-01';
export const UPSTREAM_TIMEOUT_MS = 10_000;

export interface CashfreeConfig {
  appId: string;
  secret: string;
  env: 'sandbox' | 'production';
  baseUrl: string;
}

/** The Cashfree settings, or null when the keys are missing (the endpoints then answer `{ mode: 'demo' }`). */
export function cashfreeConfig(env: Record<string, string | undefined> = process.env): CashfreeConfig | null {
  const appId = env.CASHFREE_APP_ID?.trim();
  const secret = env.CASHFREE_SECRET_KEY?.trim();
  if (!appId || !secret) return null;
  const production = env.CASHFREE_ENV?.trim().toLowerCase() === 'production';
  return { appId, secret, env: production ? 'production' : 'sandbox', baseUrl: production ? 'https://api.cashfree.com/pg' : 'https://sandbox.cashfree.com/pg' };
}

export const cashfreeHeaders = (cfg: CashfreeConfig): Record<string, string> => ({
  'x-client-id': cfg.appId,
  'x-client-secret': cfg.secret,
  'x-api-version': CASHFREE_API_VERSION,
  'Content-Type': 'application/json',
  Accept: 'application/json',
});

/* ---------------------------------- who is asking ---------------------------------- */

function firstHeader(req: Req, name: string): string {
  const raw = req.headers[name];
  return (Array.isArray(raw) ? raw[0] : raw) ?? '';
}

/** Exactly Edurance, a subdomain of it (playlab.edurance.in), a Vercel preview, or local dev. "evil-edurance.in" is NOT edurance.in. */
export function isAllowedHostname(hostname: string): boolean {
  const h = hostname.toLowerCase();
  return h === 'edurance.in' || h.endsWith('.edurance.in') || h.endsWith('.vercel.app') || h === 'localhost' || h === '127.0.0.1';
}

/** The origin (scheme + host) of the page that called, if it is one of ours; otherwise null. */
export function allowedCallerOrigin(req: Req): string | null {
  if (firstHeader(req, 'sec-fetch-site').toLowerCase() === 'cross-site') return null;
  const source = firstHeader(req, 'origin') || firstHeader(req, 'referer');
  if (!source) return null;
  try {
    const url = new URL(source);
    if (url.protocol !== 'https:' && !(url.protocol === 'http:' && (url.hostname === 'localhost' || url.hostname === '127.0.0.1'))) return null;
    return isAllowedHostname(url.hostname) ? url.origin : null;
  } catch {
    return null;
  }
}

/** Prefer x-real-ip (set by Vercel's edge) so a caller cannot spoof x-forwarded-for. */
export function callerOf(req: Req): string {
  const realIp = firstHeader(req, 'x-real-ip').trim();
  if (realIp) return realIp;
  const parts = firstHeader(req, 'x-forwarded-for').split(',').map((s) => s.trim()).filter(Boolean);
  return parts[parts.length - 1] || req.socket?.remoteAddress || 'unknown';
}

/** A small per-caller limiter: `limit` calls per `windowMs`. */
export function makeLimiter(limit: number, windowMs = 60_000) {
  const hits = new Map<string, number[]>();
  return (caller: string, now = Date.now()): boolean => {
    const recent = (hits.get(caller) ?? []).filter((t) => now - t < windowMs);
    if (recent.length >= limit) {
      hits.set(caller, recent);
      return false;
    }
    recent.push(now);
    hits.set(caller, recent);
    if (hits.size > 5000) for (const key of [...hits.keys()].slice(0, 2500)) hits.delete(key);
    return true;
  };
}

/* ----------------------------------- request / response ----------------------------------- */

export function send(res: Res, status: number, body: unknown): void {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(body));
}

export const fail = (res: Res, status: number, why: string): void => send(res, status, { error: why });

/** The JSON body as an object, or null when it is missing or not a JSON object. */
export function readJson(req: Req): Record<string, unknown> | null {
  let body = req.body;
  if (typeof body === 'string') {
    if (body.length > 4096) return null;
    try {
      body = JSON.parse(body);
    } catch {
      return null;
    }
  }
  return body && typeof body === 'object' && !Array.isArray(body) ? (body as Record<string, unknown>) : null;
}

/* ------------------------------------ the parent's details ------------------------------------ */

/** A 10-digit Indian mobile number (the +91, 91 and 0 prefixes are accepted and dropped), or null. */
export function normalizePhone(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  let digits = raw.replace(/[\s\-()]/g, '');
  if (digits.startsWith('+91')) digits = digits.slice(3);
  else if (digits.length === 12 && digits.startsWith('91')) digits = digits.slice(2);
  else if (digits.length === 11 && digits.startsWith('0')) digits = digits.slice(1);
  return /^[6-9]\d{9}$/.test(digits) ? digits : null;
}

/** `undefined` = no email given (fine); `null` = given but not an email; otherwise the email. */
export function normalizeEmail(raw: unknown): string | undefined | null {
  if (raw === undefined || raw === null || raw === '') return undefined;
  if (typeof raw !== 'string') return null;
  const email = raw.trim();
  return email.length <= 100 && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) ? email : null;
}

/** An opaque id Cashfree accepts (letters, digits, _ and -), or null. */
export const safeId = (raw: unknown, max = 50): string | null => (typeof raw === 'string' && new RegExp(`^[A-Za-z0-9_-]{1,${max}}$`).test(raw) ? raw : null);

export const newOrderId = (): string => `pl_${Date.now().toString(36)}_${randomBytes(6).toString('hex')}`;
export const guestCustomerId = (): string => `guest_${randomBytes(6).toString('hex')}`;
