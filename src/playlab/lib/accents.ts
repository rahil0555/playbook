import type { AccentName } from '../types/learning';
import type { CSSProperties } from 'react';

/**
 * Static class strings per accent (Tailwind only generates classes it can see
 * literally, so these cannot be built dynamically).
 * `solid` pairs each toy face with its bottom lip.
 */
export interface AccentStyle {
  /** The toy FACE: saturated mid-tone for large glyphs, frames and scenery. */
  hex: string;
  /** Dark accent for text or decorative elements on light surfaces. */
  deep: string;
  soft: string;
  softer: string;
  solid: string;
  solidText: string;
  text: string;
  border: string;
  ring: string;
}

export const ACCENTS: Record<AccentName, AccentStyle> = {
  // Lime Burst
  brand: { hex: '#10B981', deep: '#047857', soft: 'bg-[#D1FAE5]', softer: 'bg-[#ECFDF5]', solid: 'bg-lime-600 border-lime-700', solidText: 'text-ink', text: 'text-[#065F46]', border: 'border-[#6EE7B7]', ring: 'ring-brand-500' },
  // Cherry Pop
  coral: { hex: '#FF3B5C', deep: '#BE123C', soft: 'bg-coral-100', softer: 'bg-[#FFF1F2]', solid: 'bg-coral-500 border-coral-700', solidText: 'text-ink', text: 'text-coral-700', border: 'border-coral-300', ring: 'ring-coral-500' },
  // Superstar Gold: the face is light, so its label stays navy ink; `deep` is dark
  // enough to carry a white label when gold is used as a pill fill.
  sun: { hex: '#FACC15', deep: '#854D0E', soft: 'bg-sun-100', softer: 'bg-[#FFFBEB]', solid: 'bg-sun-500 border-sun-600', solidText: 'text-ink', text: 'text-sun-700', border: 'border-sun-300', ring: 'ring-sun-500' },
  // Cobalt Splash: the one face dark enough to carry a white label.
  sky: { hex: '#2563EB', deep: '#1D4ED8', soft: 'bg-sky-100', softer: 'bg-[#EFF6FF]', solid: 'bg-sky-600 border-sky-700', solidText: 'text-white', text: 'text-sky-700', border: 'border-sky-300', ring: 'ring-sky-500' },
  // Grape Fizz. The spec's #8B5CF6 is luminance-capped at 4.23:1 — white gives 4.23:1 and navy
  // 4.22:1, so NO ink reaches AA 4.5:1 for normal-size text on it. Lightened one step to #9461F7
  // (navy 4.52:1) at the user's direction; the hue is unchanged, so it still reads as grape.
  plum: { hex: '#9461F7', deep: '#6D28D9', soft: 'bg-plum-100', softer: 'bg-[#F5F3FF]', solid: 'bg-plum-500 border-plum-700', solidText: 'text-ink', text: 'text-plum-700', border: 'border-plum-300', ring: 'ring-plum-500' },
};

/** Colours used for large glyphs on white. */
export const LETTER_COLORS = ['#FF3B5C', '#10B981', '#2563EB', '#9461F7', '#F59E0B'] as const;
export const letterColor = (index: number): string => LETTER_COLORS[index % LETTER_COLORS.length] as string;

/**
 * The five toy faces. Each is named once here as a literal (the palette's own definition) next to
 * the CSS token that carries the same colour, so a caller can refer to the face either way.
 *
 * `ink` is measured against `hex` for WCAG AA at normal text size (see lib/contrast.test.ts). Only
 * cobalt (#2563EB, 5.17:1 with white) is dark enough for a white label; every brighter face fails
 * with white — lime #10B981 is 2.54:1, coral #FF3B5C 3.48:1, grape #9461F7 3.95:1, gold #FACC15
 * 2.07:1 — so those take navy ink (#0F172A).
 */
interface ToyFace {
  /** the face's value: the identity callers pass and toyStyle matches on */
  hex: string;
  /** the same colour as a CSS custom property, for callers that want the token form */
  token: string;
  /** the bottom lip under the face */
  lip: string;
  /** the label ink measured against the face (lib/contrast.test.ts asserts it clears AA) */
  ink: string;
  /**
   * The CSS token that declares the very same ink. lib/contrast.test.ts resolves it and asserts it
   * equals `ink`, so the stylesheet and this table cannot drift apart.
   */
  inkToken: string;
}

/**
 * The one face whose surface is dark enough to need a white label. Exported because it is the
 * palette's own definition of "white ink": tests compare a face's ink against THIS value rather
 * than repeating the hex, so a change here propagates instead of leaving a stale literal behind.
 */
export const WHITE_INK = '#FFFFFF';

/**
 * The label ink for any face, including faces this table does not name (the locked slate, or a
 * host-supplied colour). Those are always dark in this app, so white is the safe answer — the same
 * fallback `toyStyle` uses, defined once here.
 */
export function toyInk(color: string): string {
  return findFace(color)?.ink ?? WHITE_INK;
}

export const TOY_FACES: readonly ToyFace[] = [
  { hex: '#FF3B5C', token: 'var(--pl-coral-500)', lip: 'var(--pl-coral-700)', ink: '#0F172A', inkToken: 'var(--pl-ink)' },
  { hex: '#10B981', token: 'var(--pl-lime-600)', lip: 'var(--pl-lime-700)', ink: '#0F172A', inkToken: 'var(--pl-ink)' },
  { hex: '#2563EB', token: 'var(--pl-sky-600)', lip: 'var(--pl-sky-700)', ink: WHITE_INK, inkToken: 'var(--pl-cream)' },
  { hex: '#9461F7', token: 'var(--pl-plum-500)', lip: 'var(--pl-plum-700)', ink: '#0F172A', inkToken: 'var(--pl-ink)' },
  { hex: '#FACC15', token: 'var(--pl-sun-500)', lip: 'var(--pl-sun-600)', ink: '#0F172A', inkToken: 'var(--pl-ink)' },
];

/** The faces as hex literals, in TOY_FACES order. */
export const TOY_COLORS: readonly string[] = TOY_FACES.map((face) => face.hex);

/** The faces as CSS token references, in TOY_FACES order. */
export const TOY_FACE_TOKENS: readonly string[] = TOY_FACES.map((face) => face.token);

/**
 * Resolve a face by EITHER its hex literal or its CSS token. Accepting both matters: components
 * name a face so that a palette change propagates, while the token still resolves to the very same
 * colour, so a token given here behaves exactly like the literal in every browser.
 *
 * A colour that is neither (the locked slate, or any host-supplied face) keeps the white label,
 * because every such face in this app is dark.
 */
function findFace(color: string): ToyFace | undefined {
  return TOY_FACES.find((face) => face.hex === color || face.token === color);
}

/**
 * CSS variables for a toy face and its matching lip and label.
 *
 * These are `--pl-` prefixed on purpose. The names are part of the design system: every reader is
 * `var()` in src/playlab/styles/playlab.css, and this file is their only writer. Earlier they were
 * bare (`--gem`, `--toy-lip`, `--toy-ink`), which read as references to tokens that do not exist,
 * so a `pl-gem` element that missed its inline style painted nothing instead of failing loudly.
 * Defining them on `.pl-root.pl-root` in the stylesheet gives such an element a safe fallback.
 */
export function toyStyle(color: string): CSSProperties {
  const face = findFace(color);
  return {
    '--pl-gem-face': color,
    '--pl-gem-lip': face ? face.lip : color,
    '--pl-gem-ink': face ? face.inkToken : 'var(--pl-cream)',
  } as CSSProperties;
}
