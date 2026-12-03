import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { LETTER_TILE_PALETTE, LetterTileFace, letterTileColor } from './LetterTile';

describe('the BOOK-style letter tile', () => {
  it('uses the matching toy lip and navy ink on gold', () => {
    const lips = ['#BE123C', '#047857', '#1D4ED8', '#6D28D9', '#CA8A04'];
    LETTER_TILE_PALETTE.forEach((colour, i) => {
      const { container } = render(<LetterTileFace text="a" color={colour} />);
      const tile = container.querySelector('.pl-tile') as HTMLElement;
      expect(tile.style.getPropertyValue('--gem')).toBe(colour);
      expect(tile.style.getPropertyValue('--toy-lip')).toBe(lips[i]);
      expect(tile.style.getPropertyValue('--toy-ink')).toBe(i === 4 ? '#0F172A' : '#FFFFFF');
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
