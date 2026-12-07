import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { PLANS } from '../../src/playlab/lib/pricing';
import handler, { CREATE_LIMIT } from './create-order';
import { SERVER_PLANS, allowedCallerOrigin, isAllowedHostname, normalizeEmail, normalizePhone } from './_shared';

/** A response the test can read back. */
function fakeRes() {
  const headers: Record<string, string> = {};
  const res = {
    statusCode: 0,
    headers,
    body: undefined as string | Uint8Array | undefined,
    setHeader: (k: string, v: string) => {
      headers[k.toLowerCase()] = v;
    },
    end: (b?: string | Uint8Array) => {
      res.body = b;
    },
  };
  return res;
}
const json = (res: ReturnType<typeof fakeRes>) => JSON.parse(String(res.body)) as Record<string, unknown>;

let ip = 0;
/** A request from a page of ours; every call gets its own address so the rate limit never leaks between tests. */
const req = (body: unknown = { planId: 'six-month', phone: '9876543210' }, extra: Record<string, string> = {}, method = 'POST') => ({
  method,
  url: '/api/cashfree/create-order',
  headers: { origin: 'https://playlab.edurance.in', 'sec-fetch-site': 'same-origin', 'x-real-ip': `10.1.0.${++ip}`, ...extra },
  body,
});

const SECRET = 'cf-secret-do-not-leak';
const upstreamOk = (over: Record<string, unknown> = {}) => ({
  ok: true,
  status: 200,
  json: async () => ({ order_id: 'pl_order_1', payment_session_id: 'session_abc', order_status: 'ACTIVE', ...over }),
});

let fetchMock: ReturnType<typeof vi.fn>;
beforeEach(() => {
  fetchMock = vi.fn(async () => upstreamOk());
  vi.stubGlobal('fetch', fetchMock);
  vi.stubEnv('CASHFREE_APP_ID', 'app-id-123');
  vi.stubEnv('CASHFREE_SECRET_KEY', SECRET);
  vi.stubEnv('CASHFREE_ENV', 'sandbox');
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

async function call(r = req()) {
  const res = fakeRes();
  await handler(r, res);
  return res;
}

describe('who may create an order', () => {
  it('allows Edurance, its subdomains, Vercel previews and local dev', () => {
    for (const origin of ['https://edurance.in', 'https://playlab.edurance.in', 'https://playlab-git-pay-edurance.vercel.app', 'http://localhost:5173', 'http://127.0.0.1:4173']) {
      expect(allowedCallerOrigin({ headers: { origin } }), origin).toBe(new URL(origin).origin);
    }
  });

  it('refuses look-alike hosts, cross-site calls, plain http on a real host, and callers with no origin', () => {
    for (const origin of ['https://evil-edurance.in', 'https://edurance.in.evil.com', 'https://notvercel.app', 'http://playlab.edurance.in', 'https://localhost.evil.com', 'not a url']) {
      expect(allowedCallerOrigin({ headers: { origin } }), origin).toBeNull();
    }
    expect(allowedCallerOrigin({ headers: { origin: 'https://playlab.edurance.in', 'sec-fetch-site': 'cross-site' } })).toBeNull();
    expect(allowedCallerOrigin({ headers: {} })).toBeNull();
    expect(isAllowedHostname('evil-edurance.in')).toBe(false);
  });

  it('answers 403 to a forbidden origin, before it even looks at the keys', async () => {
    const res = await call(req(undefined, { origin: 'https://evil-edurance.in' }));
    expect(res.statusCode).toBe(403);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('answers 405 to anything but POST', async () => {
    expect((await call(req(undefined, {}, 'GET'))).statusCode).toBe(405);
  });
});

describe('without Cashfree keys (local and preview builds)', () => {
  it('answers { mode: "demo" } and never calls Cashfree', async () => {
    vi.stubEnv('CASHFREE_APP_ID', '');
    const res = await call();
    expect(res.statusCode).toBe(200);
    expect(json(res)).toEqual({ mode: 'demo' });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('treats a key that is only spaces as missing', async () => {
    vi.stubEnv('CASHFREE_SECRET_KEY', '   ');
    expect(json(await call())).toEqual({ mode: 'demo' });
  });
});

describe('creating an order', () => {
  it('asks the sandbox API for the plan’s own price, and hands back what the checkout needs', async () => {
    const res = await call(req({ planId: 'six-month', phone: '98765 43210', email: ' parent@example.com ', learnerId: 'kid-7', amount: 1 }));
    expect(res.statusCode).toBe(200);
    expect(json(res)).toEqual({ mode: 'cashfree', env: 'sandbox', orderId: 'pl_order_1', paymentSessionId: 'session_abc' });

    const [url, init] = fetchMock.mock.calls[0] as [string, { method: string; headers: Record<string, string>; body: string }];
    expect(url).toBe('https://sandbox.cashfree.com/pg/orders');
    expect(init.method).toBe('POST');
    expect(init.headers).toMatchObject({ 'x-client-id': 'app-id-123', 'x-client-secret': SECRET, 'x-api-version': '2023-08-01' });
    const sent = JSON.parse(init.body);
    expect(sent.order_amount, 'the browser cannot set the price').toBe(1799);
    expect(sent).toMatchObject({
      order_currency: 'INR',
      order_tags: { planId: 'six-month' },
      customer_details: { customer_id: 'kid-7', customer_phone: '9876543210', customer_email: 'parent@example.com' },
      order_meta: { return_url: 'https://playlab.edurance.in/?cf_order_id={order_id}' },
    });
    expect(sent.order_id).toMatch(/^pl_[a-z0-9]+_[a-f0-9]{12}$/);
  });

  it('uses the production API when CASHFREE_ENV is production', async () => {
    vi.stubEnv('CASHFREE_ENV', 'production');
    const res = await call();
    expect(fetchMock.mock.calls[0]?.[0]).toBe('https://api.cashfree.com/pg/orders');
    expect(json(res).env).toBe('production');
  });

  it('any other CASHFREE_ENV is the sandbox, never production by accident', async () => {
    vi.stubEnv('CASHFREE_ENV', 'prod');
    await call();
    expect(fetchMock.mock.calls[0]?.[0]).toBe('https://sandbox.cashfree.com/pg/orders');
  });

  it('gives a guest id when no learner id comes, and leaves out an email that was not given', async () => {
    await call(req({ planId: 'monthly', phone: '+91 98765 43210' }));
    const sent = JSON.parse((fetchMock.mock.calls[0] as [string, { body: string }])[1].body);
    expect(sent.order_amount).toBe(399);
    expect(sent.customer_details.customer_id).toMatch(/^guest_[a-f0-9]{12}$/);
    expect(sent.customer_details.customer_phone).toBe('9876543210');
    expect(sent.customer_details).not.toHaveProperty('customer_email');
  });

  it('refuses an unknown plan, a bad phone, a bad email, and a body that is not JSON', async () => {
    for (const body of [{ planId: 'free', phone: '9876543210' }, { planId: 'constructor', phone: '9876543210' }, { phone: '9876543210' }]) {
      expect((await call(req(body))).statusCode, JSON.stringify(body)).toBe(400);
    }
    expect(json(await call(req({ planId: 'yearly', phone: '12345' }))).error).toMatch(/mobile/);
    expect(json(await call(req({ planId: 'yearly', phone: '9876543210', email: 'nope' }))).error).toMatch(/email/);
    expect((await call(req('not json'))).statusCode).toBe(400);
    expect((await call({ ...req(), body: undefined })).statusCode).toBe(400);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('fails kindly, and never leaks the secret, when Cashfree is down, refuses or answers oddly', async () => {
    fetchMock.mockResolvedValueOnce({ ok: false, status: 401, json: async () => ({ message: SECRET }) });
    let res = await call();
    expect(res.statusCode).toBe(502);
    expect(String(res.body)).not.toContain(SECRET);

    fetchMock.mockRejectedValueOnce(new Error(`network down ${SECRET}`));
    res = await call();
    expect(res.statusCode).toBe(502);
    expect(String(res.body)).not.toContain(SECRET);

    fetchMock.mockResolvedValueOnce(upstreamOk({ payment_session_id: undefined }));
    expect((await call()).statusCode).toBe(502);
  });

  it('never caches an order', async () => {
    expect((await call()).headers['cache-control']).toBe('no-store');
  });

  it('limits how many orders one caller can create in a minute', async () => {
    const caller = { 'x-real-ip': '10.9.9.9' };
    for (let i = 0; i < CREATE_LIMIT; i++) expect((await call(req(undefined, caller))).statusCode).toBe(200);
    expect((await call(req(undefined, caller))).statusCode).toBe(429);
  });
});

describe('the details the parent types', () => {
  it('accepts Indian mobile numbers however they are written, and nothing else', () => {
    for (const ok of ['9876543210', '98765 43210', '+919876543210', '919876543210', '09876543210', '(98765) 43210']) expect(normalizePhone(ok), ok).toBe('9876543210');
    for (const bad of ['1234567890', '987654321', '98765432100', '', 'abcdefghij', 42, null]) expect(normalizePhone(bad), String(bad)).toBeNull();
  });

  it('treats an empty email as fine and a wrong one as wrong', () => {
    expect(normalizeEmail(undefined)).toBeUndefined();
    expect(normalizeEmail('')).toBeUndefined();
    expect(normalizeEmail('a@b.co')).toBe('a@b.co');
    expect(normalizeEmail('a b@c.com')).toBeNull();
    expect(normalizeEmail(5)).toBeNull();
  });
});

describe('the price list', () => {
  it('matches the plans the app shows, so what a parent sees is what is charged', () => {
    expect(PLANS.map((p) => p.id).sort()).toEqual(Object.keys(SERVER_PLANS).sort());
    for (const plan of PLANS) expect(SERVER_PLANS[plan.id].amount, plan.id).toBe(plan.amount);
    expect(PLANS.map((p) => p.amount)).toEqual([399, 1799, 2999]);
  });
});
