/**
 * Checks the parent's contact details before they are sent to the payment server. The server checks them again (api/cashfree/_shared.ts):
 * this only lets the form say what is wrong before a round trip.
 */

/** A 10-digit Indian mobile number as typed (+91, 91 and 0 prefixes and spaces are fine), or null. Returns the 10 digits. */
export function parsePhone(raw: string): string | null {
  let digits = raw.replace(/[\s\-()]/g, '');
  if (digits.startsWith('+91')) digits = digits.slice(3);
  else if (digits.length === 12 && digits.startsWith('91')) digits = digits.slice(2);
  else if (digits.length === 11 && digits.startsWith('0')) digits = digits.slice(1);
  return /^[6-9]\d{9}$/.test(digits) ? digits : null;
}

/** An empty email is fine (it is optional); otherwise it must look like one. */
export function isValidOptionalEmail(raw: string): boolean {
  const email = raw.trim();
  return email === '' || (email.length <= 100 && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email));
}
