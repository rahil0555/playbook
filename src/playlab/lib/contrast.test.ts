import { readFileSync } from 'node:fs';
import { resolve as resolvePath } from 'node:path';
import { describe, expect, it } from 'vitest';
import { ACCENTS, TOY_FACES, toyInk, toyStyle } from './accents';

/** The shell stylesheet, the single place every palette literal is declared. */
const CSS = readFileSync(resolvePath(process.cwd(), 'src/playlab/styles/playlab.css'), 'utf8');

/** Resolve a `var(--pl-x)` reference (or a plain hex) to the colour the browser would paint. */
function resolve(value: string): string {
  const token = /var\((--pl-[a-z0-9-]+)\)/.exec(value);
  if (!token) return value;
  const name = token[1];
  const declared = new RegExp(`${name}\\s*:\\s*([^;]+);`).exec(CSS);
  if (!declared) throw new Error(`${name} is referenced but not declared in playlab.css`);
  return resolve((declared[1] ?? '').trim());
}

/** WCAG 2.x relative luminance. */
function luminance(hex: string): number {
  const digits = hex.replace('#', '');
  const full = digits.length === 3 ? digits.replace(/./g, (c) => c + c) : digits;
  let total = 0;
  for (const [i, weight] of [
    [0, 0.2126],
    [2, 0.7152],
    [4, 0.0722],
  ] as const) {
    const value = parseInt(full.slice(i, i + 2), 16) / 255;
    total += weight * (value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4);
  }
  return total;
}

/** Hex comparison is case-insensitive: the stylesheet declares lowercase, this table uppercase. */
const same = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();

function contrast(a: string, b: string): number {
  const first = luminance(resolve(a));
  const second = luminance(resolve(b));
  return (Math.max(first, second) + 0.05) / (Math.min(first, second) + 0.05);
}

const INK = '#0F172A';
const WHITE = '#FFFFFF';
/** The toolbar/banner gradient's lightest stop — the worst case for its label. */
const TANGERINE_LIGHTEST = '#FF9E00';
/**
 * Labels on these faces are set at 16–20px, i.e. NORMAL text under WCAG, so the full 4.5:1 floor
 * applies — not the 3:1 large-text one. The browser check caught two 4.22:1 grape CTAs that a 3:1
 * floor had let through, which is why this is 4.5 and not 3.
 */
const AA_NORMAL_TEXT = 4.5;

describe('every labelled surface clears AA for normal text', () => {
  it.each(TOY_FACES.map((face) => [`toy ${face.hex}`, face.hex, face.ink] as const))(
    '%s label meets AA',
    (_name, face, ink) => {
      const ratio = contrast(face, ink);
      expect(ratio, `${face} label ${ink} = ${ratio.toFixed(2)}:1 (needs ${AA_NORMAL_TEXT})`).toBeGreaterThanOrEqual(
        AA_NORMAL_TEXT,
      );
    },
  );

  it('gives the tangerine banner a legible label', () => {
    const ratio = contrast(TANGERINE_LIGHTEST, INK);
    expect(ratio, `banner label navy on ${TANGERINE_LIGHTEST} = ${ratio.toFixed(2)}:1`).toBeGreaterThanOrEqual(
      AA_NORMAL_TEXT,
    );
  });

  it('keeps every toy face legible above its own lip', () => {
    for (const face of TOY_FACES) {
      const ratio = contrast(face.lip, face.hex);
      expect(ratio, `${face.lip} must read as a distinct darker lip under ${face.hex}`).toBeGreaterThan(1.2);
    }
  });

  it('only allows white ink on cobalt, the one face dark enough for it', () => {
    const resolvedWhite = TOY_FACES.filter((face) => resolve(face.ink).toLowerCase() === WHITE.toLowerCase());
    expect(resolvedWhite.map((face) => face.hex)).toEqual([ACCENTS.sky.hex]);
    for (const face of resolvedWhite) {
      expect(contrast(face.hex, face.ink)).toBeGreaterThanOrEqual(AA_NORMAL_TEXT);
      expect(contrast(face.hex, INK), `${face.hex} has no AA-legible navy, so white is forced`).toBeLessThan(
        AA_NORMAL_TEXT,
      );
    }
  });

  it('records why the spec tangerine cannot carry white, so navy is not an arbitrary choice', () => {
    expect(contrast(TANGERINE_LIGHTEST, WHITE)).toBeLessThan(AA_NORMAL_TEXT);
  });

  it('records why grape no longer uses the spec value #8B5CF6', () => {
    // Neither ink reaches 4.5:1 on the spec's grape, so it could not label anything.
    expect(contrast('#8B5CF6', WHITE)).toBeLessThan(AA_NORMAL_TEXT);
    expect(contrast('#8B5CF6', INK)).toBeLessThan(AA_NORMAL_TEXT);
    // The shipped value keeps the hue and clears the floor with navy.
    expect(contrast(ACCENTS.plum.hex, INK)).toBeGreaterThanOrEqual(AA_NORMAL_TEXT);
  });

  it('resolves every token the palette names', () => {
    // Throws if a face names a --pl-* token the stylesheet never declares.
    for (const face of TOY_FACES) {
      for (const value of [face.token, face.lip, face.inkToken]) {
        expect(resolve(value), `${value} must resolve to a hex colour`).toMatch(/^#[0-9a-f]{6}$/i);
      }
    }
  });

  it('keeps each face ink and its CSS token declaring the same colour', () => {
    // The table states the ink twice (a literal and a token). If they drift, one consumer paints a
    // different colour from another — so their agreement is asserted, not assumed.
    for (const face of TOY_FACES) {
      const declared = resolve(face.inkToken);
      expect(same(declared, face.ink), `${face.hex} ink ${face.inkToken} resolves to ${declared}, not ${face.ink}`).toBe(
        true,
      );
    }
  });
});

describe('toyInk agrees with toyStyle', () => {
  it('returns the same ink for every face, matched or not', () => {
    for (const face of [...TOY_FACES.map((f) => f.hex), '#334155', '#000000']) {
      const fromStyle = { ...toyStyle(face) } as Record<string, string>;
      const expected = resolve(fromStyle['--pl-gem-ink']!);
      const actual = toyInk(face);
      expect(same(actual, expected), `toyInk(${face}) = ${actual}, toyStyle's --pl-gem-ink = ${expected}`).toBe(true);
    }
  });

  it('paints an unmatched face in white, the safe label on a dark unknown', () => {
    expect(toyInk('#334155')).toBe('#FFFFFF');
  });
});

describe('accent label inks', () => {
  it('pairs each accent with a legible ink on its solid face', () => {
    for (const [name, accent] of Object.entries(ACCENTS)) {
      const ink = accent.solidText === 'text-white' ? WHITE : INK;
      const ratio = contrast(accent.hex, ink);
      expect(ratio, `${name} (${accent.hex}) label ${ink} = ${ratio.toFixed(2)}:1`).toBeGreaterThanOrEqual(
        AA_NORMAL_TEXT,
      );
    }
  });
});
