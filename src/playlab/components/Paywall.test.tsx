import { screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createEmptySnapshot, createMemoryAdapter } from '../services/progressService';
import type { ActivityId, ProgressAdapter } from '../types/learning';
import type { PlayLabProps } from '../types/api';
import { renderPlayLab } from '../test/utils';

// The checkout itself is Cashfree's window: these tests are about what PlayLab does around it.
vi.mock('../services/paymentService', () => ({ startCheckout: vi.fn() }));
import { startCheckout } from '../services/paymentService';
const checkout = vi.mocked(startCheckout);

/** A child who has used the free trial: three finished lessons, one in each of three activities. */
function trialDone(): ProgressAdapter {
  const snap = createEmptySnapshot();
  for (const id of ['word-builder', 'sentences', 'matching'] as ActivityId[]) snap.perActivity[id] = { ...snap.perActivity[id], started: 1, completed: 1, lessonsCompleted: 1, bestStars: 3 };
  return createMemoryAdapter(snap);
}

const SETTLED = { timeout: 15_000 } as const;
/** The end-of-trial wall (a labelled modal dialog). */
const WALL_NAME = /free trial complete/i;
const PREVIEW_NAME = /look what.s next/i;

const render = (props: Partial<PlayLabProps> = {}) => renderPlayLab({ progressAdapter: trialDone(), ...props });
const entitlement = () => JSON.parse(window.localStorage.getItem('edurance.playlab.entitlement.v1') ?? '{}') as Record<string, unknown>;

/** The home-screen activity card is a button; its title is a span inside it. */
async function card(title: string) {
  return (await screen.findByText(title, { selector: 'span' }, SETTLED)).closest('button') as HTMLElement;
}

/** Click into a gated lesson, skip the countdown as a grown-up would, and return the wall. */
async function openWall(user: ReturnType<typeof renderPlayLab>['user'], open: () => Promise<HTMLElement> = () => card('Word Builder')) {
  await user.click(await open());
  await screen.findByRole('dialog', { name: PREVIEW_NAME }, SETTLED);
  await user.click(screen.getByRole('button', { name: 'Unlock now' }));
  return screen.findByRole('dialog', { name: WALL_NAME });
}

/** Read the grown-up sum out of the wall, so the test never guesses the numbers. */
function readSum(dialog: HTMLElement): number {
  const label = within(dialog).getByText(/What is \d+ \+ \d+\?/).textContent ?? '';
  const [, a, b] = label.match(/(\d+) \+ (\d+)/) ?? [];
  return Number(a) + Number(b);
}

async function passGate(user: ReturnType<typeof renderPlayLab>['user'], dialog: HTMLElement) {
  await user.type(within(dialog).getByLabelText(/What is \d+ \+ \d+\?/), String(readSum(dialog)));
  await user.click(within(dialog).getByRole('button', { name: 'Continue to payment' }));
  await within(dialog).findByLabelText(/mobile number/i);
}

async function fillAndPay(user: ReturnType<typeof renderPlayLab>['user'], dialog: HTMLElement, phone = '98765 43210', email = '') {
  await user.type(within(dialog).getByLabelText(/mobile number/i), phone);
  if (email) await user.type(within(dialog).getByLabelText(/email/i), email);
  await user.click(within(dialog).getByRole('button', { name: /^Pay .* securely$/ }));
}

beforeEach(() => {
  checkout.mockReset();
});

describe('the free trial', () => {
  it('lets a new child open every skill activity with no wall, three lessons ahead', async () => {
    const { user } = renderPlayLab({ progressAdapter: createMemoryAdapter() });
    await user.click(await card('Word Builder'));
    expect(await screen.findByRole('heading', { level: 1, name: 'Magic Letters' }, SETTLED)).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('after three lessons a gated card shows the teaser first, not the wall, and the child stays on Home', async () => {
    const onUpgradeRequest = vi.fn();
    const { user, container } = render({ onUpgradeRequest });
    await user.click(await card('Word Builder'));
    expect(await screen.findByRole('dialog', { name: PREVIEW_NAME }, SETTLED)).toBeInTheDocument();
    expect(screen.queryByRole('dialog', { name: WALL_NAME })).toBeNull();
    expect(container.querySelector('main h1')).toHaveTextContent(/Hello/);
    expect(onUpgradeRequest).toHaveBeenCalledTimes(1);
    expect(onUpgradeRequest.mock.calls[0]?.[0]).toMatchObject({ view: 'word-builder', used: 3, free: 3, unit: 'lesson' });
  });

  it('marks every gated card as locked, and leaves Letter Playground and Sound Discovery open', async () => {
    const { container } = render();
    await screen.findByRole('heading', { level: 1, name: /Hello/ });
    for (const id of ['word-builder', 'sentences', 'matching']) expect(container.querySelector(`[data-activity="${id}"][data-locked="true"]`), id).not.toBeNull();
    for (const id of ['alphabet', 'phonics']) expect(container.querySelector(`[data-activity="${id}"][data-locked="true"]`), id).toBeNull();
  });

  it('keeps Letter Playground and the Discover tab of Sound Discovery free, with no wall', async () => {
    const { user } = render();
    await user.click(await card('Letter Playground'));
    expect(await screen.findByRole('heading', { level: 1, name: /Letter Playground/ }, SETTLED)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Back to home' }));
    await user.click(await card('Sound Discovery'));
    expect(await screen.findByRole('heading', { level: 1, name: /Sound Discovery/ }, SETTLED)).toBeInTheDocument();
    expect(await screen.findByRole('tab', { name: 'Discover sounds', selected: true })).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).toBeNull();
    // answering in Discover is not a lesson: it never opens the wall
    await user.click(await screen.findByRole('button', { name: /^Letter B,/ }));
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('the Listen & choose quiz is a lesson: after the trial it opens the teaser, and a purchase resumes it', async () => {
    checkout.mockResolvedValue({ status: 'paid', orderId: 'pl_1', planId: 'yearly' });
    const { user } = render({ initialActivity: 'phonics' });
    await user.click(await screen.findByRole('tab', { name: 'Listen & choose' }, SETTLED));
    await screen.findByRole('dialog', { name: PREVIEW_NAME });
    await user.click(screen.getByRole('button', { name: 'Unlock now' }));
    const dialog = await screen.findByRole('dialog', { name: WALL_NAME });
    await passGate(user, dialog);
    await fillAndPay(user, dialog);
    await vi.waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(screen.getByRole('heading', { level: 1, name: /Sound Discovery/ })).toBeInTheDocument();
  });

  it('the host can skip the trial entirely', async () => {
    const { user } = render({ unlocked: true });
    await user.click(await card('Word Builder'));
    expect(await screen.findByRole('heading', { level: 1, name: 'Magic Letters' }, SETTLED)).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('a host can change the allowance', async () => {
    const { user } = render({ paywall: { freeLessons: 4 } });
    await user.click(await card('Word Builder'));
    expect(await screen.findByRole('heading', { level: 1, name: 'Magic Letters' }, SETTLED)).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('finishing the third lesson shows the stars, then the teaser, then the wall; a purchase starts the next lesson afresh', async () => {
    // two lessons are done already; the third is a Match & Play game
    const snap = createEmptySnapshot();
    for (const id of ['word-builder', 'sentences'] as ActivityId[]) snap.perActivity[id] = { ...snap.perActivity[id], completed: 1, lessonsCompleted: 1 };
    checkout.mockResolvedValue({ status: 'demo', planId: 'monthly' });
    const { user } = renderPlayLab({ initialActivity: 'matching', progressAdapter: createMemoryAdapter(snap) });
    await user.click(await screen.findByText('Letter ↔ Picture', {}, SETTLED));
    await screen.findByText('Pairs matched: 0 of 5');
    const cards = (side: string) => [...document.querySelectorAll<HTMLElement>(`[data-side="${side}"]`)];
    for (const left of cards('left')) {
      await user.click(left);
      await user.click(cards('right').find((r) => r.dataset.pairId === left.dataset.pairId)!);
    }
    expect(await screen.findByRole('region', { name: /Amazing|Great work|You did it/ }, { timeout: 4000 })).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).toBeNull(); // the child gets a moment with their stars first
    await screen.findByRole('dialog', { name: PREVIEW_NAME }, { timeout: 6000 });
    await user.click(screen.getByRole('button', { name: 'Unlock now' }));
    const dialog = await screen.findByRole('dialog', { name: WALL_NAME });
    await passGate(user, dialog);
    await fillAndPay(user, dialog);
    // the next lesson starts afresh: the games hub, not the summary of the round that was just played
    expect(await screen.findByText('Pick a game. Each one is a quick round of five.', {}, SETTLED)).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).toBeNull();
  }, 30_000);
});

describe('the end-of-trial wall', () => {
  it('is a labelled modal dialog over the blurred teaser, and moves focus into it', async () => {
    const { user, container } = render();
    const dialog = await openWall(user);
    expect(dialog).toHaveAttribute('aria-modal', 'true');
    expect(dialog).toHaveFocus();
    const teaser = container.ownerDocument.querySelector('[data-trial-preview]')!;
    expect(teaser).toHaveAttribute('data-phase', 'wall');
    expect(teaser).toHaveAttribute('aria-hidden', 'true');
    expect(teaser.className).toMatch(/blur/);
  });

  it('offers the three plans with their prices and savings, pre-selects the popular one, and lists how a parent can pay', async () => {
    const { user } = render();
    const dialog = await openWall(user);
    const plans = within(dialog).getByRole('group', { name: 'Plans' });
    const buttons = within(plans).getAllByRole('button');
    expect(buttons).toHaveLength(3);
    expect(buttons[0]).toHaveTextContent('Monthly Plan');
    expect(buttons[0]).toHaveTextContent('₹399');
    expect(buttons[0]).toHaveTextContent('per month');
    expect(buttons[0]).toHaveTextContent(/auto-pay/);
    expect(buttons[1]).toHaveTextContent('6-Month Plan');
    expect(buttons[1]).toHaveTextContent('₹1,799');
    expect(buttons[1]).toHaveTextContent('Most Popular');
    expect(buttons[1]).toHaveTextContent('Save 25%');
    expect(buttons[2]).toHaveTextContent('Yearly Plan');
    expect(buttons[2]).toHaveTextContent('₹2,999');
    expect(buttons[2]).toHaveTextContent('Best Value');
    expect(buttons[2]).toHaveTextContent('Save 37%');
    expect(buttons.map((b) => b.getAttribute('aria-pressed'))).toEqual(['false', 'true', 'false']);
    expect(within(dialog).getByText('UPI QR • GPay • PhonePe • Paytm • Cards • Net Banking • AutoPay')).toBeInTheDocument();
  });

  it('a wrong grown-up answer keeps the wall on the plans, explains itself, and asks for no phone number', async () => {
    const { user } = render();
    const dialog = await openWall(user);
    await user.type(within(dialog).getByLabelText(/What is \d+ \+ \d+\?/), '0');
    await user.click(within(dialog).getByRole('button', { name: 'Continue to payment' }));
    expect(await within(dialog).findByRole('alert')).toHaveTextContent(/not quite right/i);
    expect(within(dialog).queryByLabelText(/mobile number/i)).toBeNull();
    expect(checkout).not.toHaveBeenCalled();
  });

  it('after the sum it asks for the parent’s phone (required) and email (optional), and checks them before paying', async () => {
    const { user } = render();
    const dialog = await openWall(user);
    await passGate(user, dialog);
    expect(dialog).toHaveAttribute('data-step', 'contact');
    expect(within(dialog).getByLabelText(/email/i)).toBeInTheDocument();
    expect(within(dialog).getByText(/UPI QR/)).toBeInTheDocument();

    await fillAndPay(user, dialog, '12345');
    expect(await within(dialog).findByRole('alert')).toHaveTextContent(/10-digit mobile number/i);
    await user.clear(within(dialog).getByLabelText(/mobile number/i));
    await user.type(within(dialog).getByLabelText(/mobile number/i), '9876543210');
    await user.type(within(dialog).getByLabelText(/email/i), 'not-an-email');
    await user.click(within(dialog).getByRole('button', { name: /^Pay .* securely$/ }));
    expect(await within(dialog).findByRole('alert')).toHaveTextContent(/email/i);
    expect(checkout).not.toHaveBeenCalled();
  });

  it('pays for the chosen plan, remembers the plan and order on the device, closes the wall and lands in the lesson the child wanted', async () => {
    checkout.mockResolvedValue({ status: 'paid', orderId: 'pl_order_9', planId: 'yearly' });
    const { user } = render({ learner: { id: 'kid-9' } });
    const dialog = await openWall(user);
    await user.click(within(dialog).getByRole('button', { name: /Yearly Plan/ }));
    await passGate(user, dialog);
    await fillAndPay(user, dialog, '+91 98765 43210', ' parent@example.com ');

    expect(await screen.findByRole('heading', { level: 1, name: 'Magic Letters' }, SETTLED)).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(checkout).toHaveBeenCalledWith({ planId: 'yearly', phone: '9876543210', email: 'parent@example.com', learnerId: 'kid-9' });
    const saved = JSON.parse(window.localStorage.getItem('edurance.playlab.entitlement.v1:kid-9') ?? '{}');
    expect(saved).toMatchObject({ unlocked: true, planId: 'yearly', orderId: 'pl_order_9' });
  });

  it('the demo unlock (a server with no Cashfree keys) unlocks with no order', async () => {
    checkout.mockResolvedValue({ status: 'demo', planId: 'six-month' });
    const { user } = render();
    const dialog = await openWall(user);
    await passGate(user, dialog);
    await fillAndPay(user, dialog);
    expect(await screen.findByRole('heading', { level: 1, name: 'Magic Letters' }, SETTLED)).toBeInTheDocument();
    expect(entitlement()).toMatchObject({ unlocked: true, planId: 'six-month', orderId: null });
  });

  it('a cancelled payment keeps the wall open, says nothing was charged, and unlocks nothing', async () => {
    checkout.mockResolvedValue({ status: 'cancelled' });
    const { user } = render();
    const dialog = await openWall(user);
    await passGate(user, dialog);
    await fillAndPay(user, dialog);
    expect(await within(dialog).findByRole('alert')).toHaveTextContent(/not been charged/i);
    expect(screen.getByRole('dialog', { name: WALL_NAME })).toBeInTheDocument();
    expect(entitlement().unlocked).toBeUndefined();
  });

  it('a failed payment shows why and lets the parent try again', async () => {
    checkout.mockResolvedValueOnce({ status: 'failed', message: 'Card declined' }).mockResolvedValueOnce({ status: 'paid', orderId: 'pl_2', planId: 'six-month' });
    const { user } = render();
    const dialog = await openWall(user);
    await passGate(user, dialog);
    await fillAndPay(user, dialog);
    expect(await within(dialog).findByRole('alert')).toHaveTextContent('Card declined');
    await user.click(within(dialog).getByRole('button', { name: /^Pay .* securely$/ }));
    expect(await screen.findByRole('heading', { level: 1, name: 'Magic Letters' }, SETTLED)).toBeInTheDocument();
  });

  it('while the payment window is open the wall cannot be closed by accident', async () => {
    let finish: (r: Awaited<ReturnType<typeof startCheckout>>) => void = () => undefined;
    checkout.mockReturnValue(new Promise((resolve) => { finish = resolve; }));
    const { user } = render();
    const dialog = await openWall(user);
    await passGate(user, dialog);
    await fillAndPay(user, dialog);
    expect(await within(dialog).findByRole('status')).toHaveTextContent(/secure payment window/i);
    await user.keyboard('{Escape}');
    expect(screen.getByRole('dialog', { name: WALL_NAME })).toBeInTheDocument();
    expect(within(dialog).getByRole('button', { name: /^Pay .* securely$/ })).toBeDisabled();
    finish({ status: 'cancelled' });
    await within(dialog).findByRole('alert');
  });

  it('Escape closes the wall and returns the child to Home', async () => {
    const { user } = render();
    await openWall(user);
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(await screen.findByRole('heading', { level: 1, name: /Hello/ })).toBeInTheDocument();
  });

  it('"Not now" closes the wall and returns the child to Home', async () => {
    const { user } = render();
    const dialog = await openWall(user);
    await user.click(within(dialog).getByRole('button', { name: /Not now/ }));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(await screen.findByRole('heading', { level: 1, name: /Hello/ })).toBeInTheDocument();
  });

  it('remembers the purchase across a reload', async () => {
    checkout.mockResolvedValue({ status: 'paid', orderId: 'pl_3', planId: 'monthly' });
    const first = render();
    const dialog = await openWall(first.user);
    await passGate(first.user, dialog);
    await fillAndPay(first.user, dialog);
    await screen.findByRole('heading', { level: 1, name: 'Magic Letters' }, SETTLED);
    first.unmount();

    const second = render();
    await second.user.click(await card('Sentence Fun'));
    expect(await screen.findByRole('heading', { level: 1, name: /Build the Sentence|Finish the Sentence/ }, SETTLED)).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).toBeNull();
  });
});

describe('resuming the exact lesson the child was blocked on', () => {
  const routes: [string, () => Promise<HTMLElement>, string | RegExp][] = [
    ['word-builder', () => card('Word Builder'), 'Magic Letters'],
    ['sentences', () => card('Sentence Fun'), /Build the Sentence|Finish the Sentence/],
    ['matching', () => card('Match & Play'), /Match & Play/],
    ['story', () => screen.findByRole('button', { name: 'Spell the story' }, SETTLED), /Story words/],
  ];

  it.each(routes)('%s: the purchase lands the child there, and only there', async (_id, open, heading) => {
    checkout.mockResolvedValue({ status: 'paid', orderId: 'pl_r', planId: 'monthly' });
    const { user } = render();
    const dialog = await openWall(user, open);
    await passGate(user, dialog);
    await fillAndPay(user, dialog);
    expect(await screen.findByRole('heading', { level: 1, name: heading }, SETTLED)).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).toBeNull();
  });
});
