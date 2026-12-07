/**
 * The subscription the wall offers, in ONE place.
 *
 * Three recurring plans for the Indian market, paid through Cashfree (see api/cashfree/ and services/paymentService.ts).
 * The server keeps its own copy of the AMOUNTS (api/cashfree/_shared.ts) and never trusts a price from the browser; a test
 * (api/cashfree/create-order.test.ts) fails if the two drift apart. Change a price in both places.
 */
export type PlanId = 'monthly' | 'six-month' | 'yearly';

export interface Plan {
  id: PlanId;
  name: string;
  /** the price as it is shown, already formatted (the currency lives here and nowhere else) */
  price: string;
  /** the amount in whole rupees: what Cashfree is asked to charge (the server checks it against its own table) */
  amount: number;
  /** what the price buys, e.g. "per month" */
  period: string;
  /** how it is billed, in one line */
  billing: string;
  /** one short line a parent can read at a glance */
  blurb: string;
  /** shown as a ribbon on a plan */
  badge?: string;
  /** the plan the wall suggests, and pre-selects */
  recommended?: boolean;
}

/** The currency every price is written in, so switching market is one line. */
export const CURRENCY = '₹';

export const PLANS: Plan[] = [
  {
    id: 'monthly',
    name: 'Monthly Plan',
    price: `${CURRENCY}399`,
    amount: 399,
    period: 'per month',
    billing: 'Billed monthly, auto-pay',
    blurb: 'Every activity for one child. Cancel any time.',
  },
  {
    id: 'six-month',
    name: '6-Month Plan',
    price: `${CURRENCY}1,799`,
    amount: 1799,
    period: 'per 6 months',
    billing: 'Billed every 6 months, auto-pay',
    blurb: 'The same as monthly for about 25% less.',
    badge: 'Most Popular · Save 25%',
    recommended: true,
  },
  {
    id: 'yearly',
    name: 'Yearly Plan',
    price: `${CURRENCY}2,999`,
    amount: 2999,
    period: 'per year',
    billing: 'Billed yearly, auto-pay',
    blurb: 'The lowest price a month: about four months are free.',
    badge: 'Best Value · Save 37%',
  },
];

/** What a parent can pay with, shown under the plans. */
export const PAYMENT_METHODS = ['UPI QR', 'GPay', 'PhonePe', 'Paytm', 'Cards', 'Net Banking', 'AutoPay'] as const;
export const PAYMENT_METHODS_LABEL = PAYMENT_METHODS.join(' • ');

/** Kept for hosts that imported the old name. */
export const DEMO_PLANS = PLANS;

/** The plan the wall pre-selects (the recommended one, or the first). */
export const DEFAULT_PLAN_ID: PlanId = (PLANS.find((p) => p.recommended) ?? PLANS[0])?.id ?? 'monthly';

export const findPlan = (id: string | null | undefined): Plan | undefined => PLANS.find((p) => p.id === id);
