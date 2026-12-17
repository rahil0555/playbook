import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { TOY_FACES, WHITE_INK, toyInk, toyStyle } from '../lib/accents';
import { LETTER_TILE_PALETTE, LetterTileFace, letterTileColor } from './LetterTile';

describe('the BOOK-style letter tile', () => {
  it('uses the matching toy lip and the ink that stays legible on each face', () => {
    // Read from the palette itself, never repeated here: the lips and inks are defined once in
    // lib/accents.ts (their contrast ratios are asserted in lib/contrast.test.ts).
    expect(LETTER_TILE_PALETTE).toEqual(TOY_FACES.map((face) => face.hex));
    LETTER_TILE_PALETTE.forEach((colour, i) => {
      const face = TOY_FACES[i] as (typeof TOY_FACES)[number];
      const { container } = render(<LetterTileFace text="a" color={colour} />);
      const tile = container.querySelector('.pl-tile') as HTMLElement;
      expect(tile.style.getPropertyValue('--pl-gem-face')).toBe(colour);
      expect(tile.style.getPropertyValue('--pl-gem-lip')).toBe(face.lip);
      expect(tile.style.getPropertyValue('--pl-gem-ink')).toBe(face.inkToken);
    });
  });

  it('resolves a token-named face to the same lip and ink as its hex', () => {
    // Components may name a face by token; both forms must behave identically or a token face
    // would silently fall back to the white label ink.
    TOY_FACES.forEach((face) => {
      const byToken = { ...toyStyle(face.token) } as Record<string, string>;
      const byHex = { ...toyStyle(face.hex) } as Record<string, string>;
      expect(byToken['--pl-gem-lip']).toBe(face.lip);
      expect(byToken['--pl-gem-lip']).toBe(byHex['--pl-gem-lip']);
      expect(byToken['--pl-gem-ink']).toBe(face.inkToken);
      expect(byToken['--pl-gem-ink']).toBe(byHex['--pl-gem-ink']);
      // A glyph drawn straight onto the face must use the same ink (lib/contrast.test.ts proves the
      // two agree), and only cobalt may be white. The literal is not repeated here: it is read from
      // lib/accents.ts, so a token change propagates instead of leaving a stale hex behind.
      expect(toyInk(face.hex)).toBe(face.ink);
      expect(face.ink === WHITE_INK).toBe(face.inkToken === 'var(--pl-cream)');
    });
  });

  it('a letter always has the same tile colour, whichever case it is typed in', () => {
    expect(letterTileColor('b')).toBe(letterTileColor('b'));
    expect(letterTileColor('B')).toBe(letterTileColor('b'));
    for (const letter of 'abcdefghijklmnopqrstuvwxyz') expect(LETTER_TILE_PALETTE).toContain(letterTileColor(letter));
  });

  it('shows the letter in capitals, as a single text, with no face, eyes, mouth or feet', () => {
    const { container } = render(<LetterTileFace text="b" />);
    expect(container.querySelector('.pl-tile__letter')?.textContent).toBe('B');
    expect(container.querySelector('svg')).toBeNull();
    expect(container.querySelector('[class*="monster"], [class*="eye"], [class*="mouth"]')).toBeNull();
    expect(container.querySelector('.pl-tile')).not.toBeNull();
  });

  it('a word tile keeps the word and is marked as the wider word variant', () => {
    const { container } = render(<LetterTileFace text="two" word />);
    expect(container.querySelector('.pl-tile--word .pl-tile__letter')?.textContent).toBe('two');
  });

  it('is decorative for assistive technology: the button or slot around it carries the name', () => {
    const { container } = render(<LetterTileFace text="c" />);
    expect(container.firstElementChild).toHaveAttribute('aria-hidden', 'true');
  });
});
