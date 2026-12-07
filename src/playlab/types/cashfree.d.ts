/** The slice of `@cashfreepayments/cashfree-js` (v1, no bundled types) that PlayLab uses. */
declare module '@cashfreepayments/cashfree-js' {
  export interface CashfreeCheckoutResult {
    error?: { message?: string; code?: string };
    redirect?: boolean;
    paymentDetails?: { paymentMessage?: string };
  }
  export interface Cashfree {
    checkout(options: { paymentSessionId: string; redirectTarget?: '_self' | '_blank' | '_top' | '_modal' | HTMLElement }): Promise<CashfreeCheckoutResult | undefined>;
  }
  export function load(options: { mode: 'sandbox' | 'production' }): Promise<Cashfree | null>;
}
