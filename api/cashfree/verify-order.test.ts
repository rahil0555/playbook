import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import handler, { VERIFY_LIMIT } from './verify-order';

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
const req = (body: unknown = { orderId: 'pl_order_1' }, extra: Record<string, string> = {}, method = 'POST') => ({
  method,
  url: '/api/cashfree/verify-order',
  headers: { origin: 'https://playlab.edurance.in', 'sec-fetch-site': 'same-origin', 'x-real-ip': `10.2.0.${++ip}`, ...extra },
  body,
});

const SECRET = 'cf-secret-do-not-leak';
const order = (over: Record<string, unknown> = {}) => ({
  order_id: 'pl_order_1',
  order_status: 'PAID',
  order_amount: 1799,
  order_tags: { planId: 'six-month' },
  customer_details: { customer_id: 'kid-7' },
  ...over,
});
const upstream = (body: unknown, status = 200) => ({ ok: status >= 200 && status < 300, status, json: async () => body });

let fetchMock: ReturnType<typeof vi.fn>;
beforeEach(() => {
  fetchMock = vi.fn(async () => upstream(order()));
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

describe('verify-order', () => {
  it('asks Cashfree itself, with the secret, and says verified only for a PAID order', async () => {
    const res = await call();
    expect(res.statusCode).toBe(200);
    expect(json(res)).toEqual({ verified: true, planId: 'six-month', orderId: 'pl_order_1' });
    const [url, init] = fetchMock.mock.calls[0] as [string, { headers: Record<string, string> }];
    expect(url).toBe('https://sandbox.cashfree.com/pg/orders/pl_order_1');
    expect(init.headers).toMatchObject({ 'x-client-id': 'app-id-123', 'x-client-secret': SECRET });
    expect(String(res.body)).not.toContain(SECRET);
  });

  it('uses the production API when CASHFREE_ENV is production', async () => {
    vi.stubEnv('CASHFREE_ENV', 'production');
    await call();
    expect(fetchMock.mock.calls[0]?.[0]).toBe('https://api.cashfree.com/pg/orders/pl_order_1');
  });

  it.each(['ACTIVE', 'EXPIRED', 'TERMINATED', 'PARTIALLY_PAID'])('does not verify an order that is %s', async (status) => {
    fetchMock.mockResolvedValueOnce(upstream(order({ order_status: status })));
    expect(json(await call())).toEqual({ verified: false, status });
  });

  it('does not verify a paid order of the wrong amount, an unknown plan, or another order', async () => {
    fetchMock.mockResolvedValueOnce(upstream(order({ order_amount: 1 })));
    expect(json(await call())).toEqual({ verified: false, status: 'MISMATCH' });
    fetchMock.mockResolvedValueOnce(upstream(order({ order_tags: { planId: 'platinum' } })));
    expect(json(await call())).toEqual({ verified: false, status: 'MISMATCH' });
    fetchMock.mockResolvedValueOnce(upstream(order({ order_tags: null })));
    expect(json(await call())).toEqual({ verified: false, status: 'MISMATCH' });
    fetchMock.mockResolvedValueOnce(upstream(order({ order_id: 'someone_elses' })));
    expect(json(await call()).verified).toBe(false);
  });

  it('when the app says whose order it is, only that learner’s paid order is verified', async () => {
    expect(json(await call(req({ orderId: 'pl_order_1', learnerId: 'kid-7' }))).verified).toBe(true);
    expect(json(await call(req({ orderId: 'pl_order_1', learnerId: 'kid-8' })))).toEqual({ verified: false, status: 'MISMATCH' });
  });

  it('says not verified for an order Cashfree does not know', async () => {
    fetchMock.mockResolvedValueOnce(upstream({ message: 'order not found' }, 404));
    expect(json(await call())).toEqual({ verified: false, status: 'NOT_FOUND' });
  });

  it('refuses an order id that could change the path it asks Cashfree for', async () => {
    for (const orderId of ['../payouts', 'a/b', 'a?b=c', '', 'x'.repeat(51), 7, undefined]) {
      expect((await call(req({ orderId }))).statusCode, String(orderId)).toBe(400);
    }
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('answers { mode: "demo", verified: false } with no keys, and never calls Cashfree', async () => {
    vi.stubEnv('CASHFREE_SECRET_KEY', '');
    expect(json(await call())).toEqual({ mode: 'demo', verified: false });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('refuses a forbidden origin and any method but POST', async () => {
    expect((await call(req(undefined, { origin: 'https://evil-edurance.in' }))).statusCode).toBe(403);
    expect((await call(req(undefined, {}, 'GET'))).statusCode).toBe(405);
  });

  it('fails without leaking the secret when Cashfree is down', async () => {
    fetchMock.mockRejectedValueOnce(new Error(SECRET));
    const res = await call();
    expect(res.statusCode).toBe(502);
    expect(String(res.body)).not.toContain(SECRET);
    fetchMock.mockResolvedValueOnce(upstream({}, 500));
    expect((await call()).statusCode).toBe(502);
  });

  it('limits how often one caller can ask', async () => {
    const caller = { 'x-real-ip': '10.8.8.8' };
    for (let i = 0; i < VERIFY_LIMIT; i++) expect((await call(req(undefined, caller))).statusCode).toBe(200);
    expect((await call(req(undefined, caller))).statusCode).toBe(429);
  });
});
