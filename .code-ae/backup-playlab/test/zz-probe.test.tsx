import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { renderPlayLab } from './utils';

describe('probe', () => {
  it('alphabet renders a letter tile named "Letter A,"', async () => {
    renderPlayLab({ initialActivity: 'alphabet' });
    const labels = Array.from(document.querySelectorAll('button'))
      .map((b) => b.getAttribute('aria-label'))
      .filter((l): l is string => !!l);
    // eslint-disable-next-line no-console
    console.log('PROBE_LABELS', JSON.stringify(labels.slice(0, 30)));
    // eslint-disable-next-line no-console
    console.log('PROBE_HEAD', document.body.textContent?.slice(0, 300));
    expect(await screen.findByRole('button', { name: /^Letter A,/ })).toBeInTheDocument();
  });
});
