import { readFileSync } from 'node:fs';
import { resolve as resolvePath } from 'node:path';
import { describe, expect, it } from 'vitest';
import config from '../../../tailwind.config';

/** The shell stylesheet, which declares the `--pl-*` tokens the Tailwind scales mirror. */
const CSS = readFileSync(resolvePath(process.cwd(), 'src/playlab/styles/playlab.css'), 'utf8');

const cssTokens = new Map<string, string>();
for (const match of CSS.matchAll(/(--pl-[a-z0-9-]+)\s*:\s*(#[0-9a-fA-F]{6})\s*;/g)) {
  cssTokens.set(match[1]!, match[2]!.toLowerCase());
}

const scales = (config.theme?.extend?.colors ?? {}) as Record<string, unknown>;

/**
 * A colour name reachable BOTH ways — `bg-sky-100` from tailwind.config.ts and `var(--pl-sky-100)`
 * from playlab.css — must be the same colour in both, or one name paints two different blues. That
 * actually shipped once: `sky-100` was #DBEAFE in the config and #eff6ff in the CSS.
 *
 * A name present in only ONE of the two places is fine and not asserted here: utilities that no
 * token declares (border-coral-300) and tokens no utility declares (`--pl-tang-500`, used through
 * `var()` in gradients) are both legitimate.
 */
describe('a colour named in both Tailwind and CSS is the same colour', () => {
  it('keeps every shared --pl-<scale>-<step> token in step with its Tailwind entry', () => {
    const disagreements: string[] = [];
    let shared = 0;
    for (const [scale, value] of Object.entries(scales)) {
      if (!value || typeof value !== 'object') continue;
      for (const [step, hex] of Object.entries(value as Record<string, unknown>)) {
        if (typeof hex !== 'string' || !/^#[0-9a-fA-F]{6}$/.test(hex)) continue; // brand uses rgb(var(--…))
        const token = `--pl-${scale}-${step}`;
        const declared = cssTokens.get(token);
        if (declared === undefined) continue; // utility-only name
        shared += 1;
        if (declared !== hex.toLowerCase()) {
          disagreements.push(`${token}: tailwind ${hex} vs css ${declared}`);
        }
      }
    }
    expect(disagreements, disagreements.join('; ')).toEqual([]);
    // Guard the guard: if the scales stopped being read, the loop above would assert nothing.
    expect(shared).toBeGreaterThanOrEqual(12);
  });

  it('keeps the base surface colours shared too', () => {
    expect(scales.cream).toBe(cssTokens.get('--pl-cream'));
    const ink = scales.ink as { DEFAULT: string; soft: string };
    expect(ink.DEFAULT.toLowerCase()).toBe(cssTokens.get('--pl-ink'));
    expect(ink.soft.toLowerCase()).toBe(cssTokens.get('--pl-ink-soft'));
  });

  it('declares the sky pair as an actual two-step ramp, not the same colour twice', () => {
    // The duplicate that hid the drift also collapsed `soft` and `softer` onto one value.
    expect(cssTokens.get('--pl-sky-100')).not.toBe('#eff6ff');
    expect(cssTokens.get('--pl-sky-100')).toBe('#dbeafe');
  });
});
