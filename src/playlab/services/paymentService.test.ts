import { describe, expect, it, vi } from 'vitest';
import { startCheckout, type PaymentDeps } from './paymentService';

const request = { planId: 'six-month', phone: '9876543210', email: 'p@example.com', learnerId: 'kid-1' };

/** Answers each endpoint in turn. */
function server(answers: Record<string, { ok?: boolean; body: unknown }>) {
  return vi.fn(async (url: RequestInfo | URL) => {
    const key = String(url).split('/').pop() ?? '';
    const a = answers[key] ?? { ok: false, body: {} };
    return { ok: a.ok ?? true, json: async () => a.body } as Response;
  });
}
const checkoutResult = (result: unknown) => vi.fn(async () => ({ checkout: vi.fn(async () => result) }) as never);
const deps = (fetchFn: ReturnType<typeof server>, loadCashfree: PaymentDeps['loadCashfree']): PaymentDeps => ({ fetchFn: fetchFn as unknown as typeof fetch, loadCashfree });

const created = { ok: true, body: { mode: 'cashfree', env: 'sandbox', orderId: 'pl_1', paymentSessionId: 'sess_1' } };

describe('starting a payment', () => {
  it('creates the order, opens Cashfree in a modal, then asks the server whether it was paid', async () => {
    const fetchFn = server({ 'create-order': created, 'verify-order': { body: { verified: true, planId: 'six-month', orderId: 'pl_1' } } });
    const checkout = vi.fn(async () => ({ paymentDetails: { paymentMessage: 'ok' } }));
    const load = vi.fn(async () => ({ checkout }) as never);

    const result = await startCheckout(request, deps(fetchFn, load));
    expect(result).toEqual({ status: 'paid', orderId: 'pl_1', planId: 'six-month' });
    expect(load).toHaveBeenCalledWith('sandbox');
    expect(checkout).toHaveBeenCalledWith({ paymentSessionId: 'sess_1', redirectTarget: '_modal' });

    const calls = fetchFn.mock.calls as unknown as [string, { method: string; body: string }][];
    expect(calls.map((c) => c[0])).toEqual(['/api/cashfree/create-order', '/api/cashfree/verify-order']);
    expect(JSON.parse(calls[0]![1].body)).toEqual(request);
    expect(JSON.parse(calls[1]![1].body)).toEqual({ orderId: 'pl_1', learnerId: 'kid-1' });
  });

  it('opens the production checkout when the server says production', async () => {
    const fetchFn = server({ 'create-order': { body: { ...created.body, env: 'production' } }, 'verify-order': { body: { verified: true, planId: 'yearly' } } });
    const load = checkoutResult({});
    await startCheckout({ ...request, planId: 'yearly' }, deps(fetchFn, load));
    expect(load).toHaveBeenCalledWith('production');
  });

  it('the server, not the checkout window, decides: a window that says nothing wrong is still not "paid"', async () => {
    const fetchFn = server({ 'create-order': created, 'verify-order': { body: { verified: false, status: 'ACTIVE' } } });
    const result = await startCheckout(request, deps(fetchFn, checkoutResult({ paymentDetails: { paymentMessage: 'done' } })));
    expect(result.status).toBe('failed');
    expect(result).toMatchObject({ message: expect.stringMatching(/not received the payment/) });
  });

  it('unlocks from the server’s answer even when the window reports an error', async () => {
    const fetchFn = server({ 'create-order': created, 'verify-order': { body: { verified: true, planId: 'six-month' } } });
    expect((await startCheckout(request, deps(fetchFn, checkoutResult({ error: { message: 'window closed' } })))).status).toBe('paid');
  });

  it('closing the window is a cancellation, not a failure', async () => {
    const fetchFn = server({ 'create-order': created, 'verify-order': { body: { verified: false } } });
    expect(await startCheckout(request, deps(fetchFn, checkoutResult({ error: { message: 'Payment cancelled by user' } })))).toEqual({ status: 'cancelled' });
  });

  it('a payment error is reported with its own message', async () => {
    const fetchFn = server({ 'create-order': created, 'verify-order': { body: { verified: false } } });
    expect(await startCheckout(request, deps(fetchFn, checkoutResult({ error: { message: 'Card declined' } })))).toEqual({ status: 'failed', message: 'Card declined' });
  });

  it('only an explicit demo answer from the server unlocks without paying', async () => {
    const load = vi.fn();
    const demo = await startCheckout(request, deps(server({ 'create-order': { body: { mode: 'demo' } } }), load));
    expect(demo).toEqual({ status: 'demo', planId: 'six-month' });
    expect(load).not.toHaveBeenCalled();

    // a missing endpoint (a dev server answering with a web page), an error, or garbage is a failure, never a free unlock
    const notJson = vi.fn(async () => ({ ok: true, json: async () => { throw new Error('not json'); } }) as unknown as Response);
    expect((await startCheckout(request, { fetchFn: notJson as unknown as typeof fetch, loadCashfree: load })).status).toBe('failed');
    expect((await startCheckout(request, deps(server({ 'create-order': { ok: false, body: { error: 'too many payment attempts' } } }), load)))).toEqual({ status: 'failed', message: 'too many payment attempts' });
    expect((await startCheckout(request, deps(server({ 'create-order': { body: { mode: 'cashfree' } } }), load))).status).toBe('failed');
    const down = vi.fn(async () => { throw new Error('offline'); });
    expect((await startCheckout(request, { fetchFn: down as unknown as typeof fetch, loadCashfree: load })).status).toBe('failed');
    expect(load).not.toHaveBeenCalled();
  });

  it('fails when the Cashfree script cannot be loaded, and for a plan that does not exist', async () => {
    const fetchFn = server({ 'create-order': created });
    expect((await startCheckout(request, deps(fetchFn, vi.fn(async () => null)))).status).toBe('failed');
    expect((await startCheckout(request, deps(fetchFn, vi.fn(async () => { throw new Error('blocked'); })))).status).toBe('failed');
    const none = server({});
    expect((await startCheckout({ ...request, planId: 'platinum' }, deps(none, checkoutResult({})))).status).toBe('failed');
    expect(none).not.toHaveBeenCalled();
  });
});
