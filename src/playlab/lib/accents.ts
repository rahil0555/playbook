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
  brand: { hex: '#10B981', deep: '#047857', soft: 'bg-[#D1FAE5]', softer: 'bg-[#ECFDF5]', solid: 'bg-[#10B981] border-[#047857]', solidText: 'text-white', text: 'text-[#065F46]', border: 'border-[#6EE7B7]', ring: 'ring-brand-500' },
  // Cherry Pop
  coral: { hex: '#FF3B5C', deep: '#BE123C', soft: 'bg-coral-100', softer: 'bg-[#FFF1F2]', solid: 'bg-coral-500 border-coral-700', solidText: 'text-white', text: 'text-coral-700', border: 'border-coral-300', ring: 'ring-coral-500' },
  // Superstar Gold: the face is light, so its label stays navy ink; `deep` is dark
  // enough to carry a white label when gold is used as a pill fill.
  sun: { hex: '#FACC15', deep: '#854D0E', soft: 'bg-sun-100', softer: 'bg-[#FFFBEB]', solid: 'bg-sun-500 border-[#CA8A04]', solidText: 'text-ink', text: 'text-sun-700', border: 'border-sun-300', ring: 'ring-sun-500' },
  // Cobalt Splash
  sky: { hex: '#2563EB', deep: '#1D4ED8', soft: 'bg-sky-100', softer: 'bg-[#EFF6FF]', solid: 'bg-[#2563EB] border-sky-700', solidText: 'text-white', text: 'text-sky-700', border: 'border-sky-300', ring: 'ring-sky-500' },
  // Grape Fizz
  plum: { hex: '#8B5CF6', deep: '#6D28D9', soft: 'bg-plum-100', softer: 'bg-[#F5F3FF]', solid: 'bg-plum-500 border-plum-700', solidText: 'text-white', text: 'text-plum-700', border: 'border-plum-300', ring: 'ring-plum-500' },
};

/** Colours used for large glyphs on white. */
export const LETTER_COLORS = ['#FF3B5C', '#10B981', '#2563EB', '#8B5CF6', '#F59E0B'] as const;
export const letterColor = (index: number): string => LETTER_COLORS[index % LETTER_COLORS.length] as string;

export const TOY_COLORS = ['#FF3B5C', '#10B981', '#2563EB', '#8B5CF6', '#FACC15'] as const;
const TOY_LIPS = ['#BE123C', '#047857', '#1D4ED8', '#6D28D9', '#CA8A04'] as const;

/** CSS variables for a toy face and its matching lip and label. */
export function toyStyle(color: string): CSSProperties {
  const index = TOY_COLORS.findIndex((face) => face === color);
  return {
    '--gem': color,
    '--toy-lip': index < 0 ? color : TOY_LIPS[index],
    '--toy-ink': index === 4 ? '#0F172A' : '#FFFFFF',
  } as CSSProperties;
}
