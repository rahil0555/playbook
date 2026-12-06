import { usePlayLab } from '../app/PlayLabContext';
import { Button } from './Button';
import { Companion } from './Companion';

/**
 * Shown when there is nothing at (or below) the learner's level yet. It is deliberately a dead end rather than a reach upward:
 * a child is never handed work from a harder tier to fill a gap.
 */
export function ComingSoon({ what = 'This game' }: { what?: string }) {
  const { navigate } = usePlayLab();
  return (
    <section aria-label="Coming soon" data-testid="coming-soon" className="pl-board mx-auto flex max-w-xl flex-col items-center gap-3 rounded-[2.4rem] px-5 py-8 text-center sm:px-10">
      <Companion mood="happy" className="h-32 w-32" />
      <h2 className="font-display text-3xl font-bold text-ink">More to play soon!</h2>
      <p className="text-lg text-ink-soft">{what} is getting new things ready for you. Try another place to play for now.</p>
      <Button variant="primary" accent="sky" icon="arrow-left" onClick={() => navigate('home')}>
        Back to home
      </Button>
    </section>
  );
}
