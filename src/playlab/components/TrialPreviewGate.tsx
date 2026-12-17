import { useEffect, useRef, useState, type ReactNode } from 'react';
import { motion } from 'framer-motion';
import { usePlayLab } from '../app/PlayLabContext';
import { LOOK_WHATS_NEXT } from '../lib/lessonLines';
import { useSpeech } from '../hooks/useAudio';
import { Illustration } from '../illustrations/Illustration';
import type { TrialPreview } from '../lib/trialPreview';
import { springs } from '../motion/variants';
import { Button } from './Button';
import { Companion } from './Companion';
import { LetterTileFace } from './LetterTile';

/** How long the "Look what's next!" teaser plays before the wall: 9 seconds, inside the 8-10 second anticipation window. */
export const TRIAL_PREVIEW_MS = 9000;

export { LOOK_WHATS_NEXT };

interface TrialPreviewGateProps {
  /** the upcoming lesson to tease */
  preview: TrialPreview;
  /** how long the teaser plays before the wall; default TRIAL_PREVIEW_MS */
  durationMs?: number;
  /** the child (or anyone) leaves: Escape and the "Not now" button */
  onClose: () => void;
  /** the end-of-trial wall: it is shown over the blurred teaser once the timer ends, or as soon as a grown-up taps "Unlock now" */
  children: ReactNode;
}

/**
 * The tile colours cycle through the same toy palette as the lessons. Each is a token reference
 * because accents.toyStyle resolves a face, its lip and its label ink by EQUALITY against
 * lib/accents.ts TOY_COLORS: a face that does not match keeps the white fallback ink. The variable
 * resolves to the same colour, so the match holds in any browser. Asserted in lib/accents.test.ts.
 */
const CHIP_COLORS = [
  'var(--pl-coral-500)',
  'var(--pl-lime-600)',
  'var(--pl-sky-500)',
  'var(--pl-plum-500)',
  'var(--pl-sun-500)',
] as const;

/**
 * The end of the free trial, in two beats:
 *  1. a teaser of the NEXT lesson ("Look what's next!") with a 9-second countdown bar, so the child wants to carry on;
 *  2. the wall (`children`) fades in over the same teaser, now blurred, so what they were about to play stays in sight.
 * A grown-up can skip the countdown with "Unlock now". The wall itself keeps the grown-up question, so this never takes a payment.
 */
export function TrialPreviewGate({ preview, durationMs = TRIAL_PREVIEW_MS, onClose, children }: TrialPreviewGateProps) {
  const { reducedMotion } = usePlayLab();
  const { speak } = useSpeech();
  const totalSeconds = Math.round(durationMs / 1000);
  const [phase, setPhase] = useState<'preview' | 'wall'>('preview');
  const [seconds, setSeconds] = useState(0);
  const dialogRef = useRef<HTMLDivElement>(null);
  const showWall = phase === 'wall';

  useEffect(() => {
    dialogRef.current?.focus({ preventScroll: true });
    void speak(LOOK_WHATS_NEXT);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // the teaser plays once, from the moment it opens
  useEffect(() => {
    const tick = window.setInterval(() => setSeconds((s) => Math.min(totalSeconds, s + 1)), 1000);
    const done = window.setTimeout(() => setPhase('wall'), durationMs);
    return () => {
      window.clearInterval(tick);
      window.clearTimeout(done);
    };
  }, [durationMs, totalSeconds]);

  // leaving works during the teaser; once the wall is up it handles Escape itself
  useEffect(() => {
    if (showWall) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [showWall, onClose]);

  const remaining = Math.max(0, totalSeconds - seconds);

  return (
    <>
      <div
        data-trial-preview=""
        data-phase={phase}
        className={`fixed inset-0 z-[69] flex items-start justify-center overflow-y-auto bg-gradient-to-b from-sky-300 via-plum-300 to-coral-300 p-3 transition-[filter] duration-700 sm:p-6 ${showWall ? 'pointer-events-none blur-md' : ''}`}
        // behind the wall the teaser is only a picture: it leaves the accessibility tree and takes no focus
        aria-hidden={showWall ? true : undefined}
      >
        <motion.div
          ref={dialogRef}
          tabIndex={showWall ? undefined : -1}
          role={showWall ? undefined : 'dialog'}
          aria-modal={showWall ? undefined : true}
          aria-labelledby={showWall ? undefined : 'pl-preview-title'}
          initial={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 24, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={springs.bouncy}
          className="pl-board my-auto flex w-full max-w-xl flex-col items-center gap-3 rounded-[2.2rem] p-5 text-center outline-none sm:p-8"
        >
          <Companion mood="cheer" className="h-24 w-24" />
          <h2 id="pl-preview-title" className="font-display text-4xl font-bold text-ink">
            {LOOK_WHATS_NEXT}
          </h2>
          <p className="text-lg font-semibold text-ink-soft">Your next lesson: {preview.title}</p>

          <div className="pl-paper flex w-full flex-col items-center gap-3 rounded-[1.8rem] p-4" data-preview-card="">
            <span className="pl-frame grid h-28 w-28 place-items-center rounded-[1.8rem]">
              <Illustration name={preview.illustration} className="h-[78%] w-[78%]" />
            </span>
            <p className="max-w-sm text-lg text-ink">{preview.prompt}</p>
            {preview.sentence ? (
              <p className="font-display text-2xl font-bold leading-snug text-ink" data-preview-sentence="">
                {preview.sentence}
              </p>
            ) : null}
            {preview.slots > 0 ? (
              <span className="flex flex-wrap justify-center gap-2" data-preview-slots="" aria-hidden="true">
                {Array.from({ length: preview.slots }, (_, i) => (
                  <span key={i} className="h-12 w-12 rounded-2xl border-[3px] border-dashed border-plum-500 bg-white/80" />
                ))}
              </span>
            ) : null}
            {preview.chips.length > 0 ? (
              <span className="flex flex-wrap justify-center gap-2" data-preview-chips="" aria-hidden="true">
                {preview.chips.map((chip, i) => (
                  <span key={`${chip}-${i}`} className="h-14 min-w-[3.5rem]">
                    <LetterTileFace text={chip} color={CHIP_COLORS[i % CHIP_COLORS.length]} word={chip.length > 1} className="h-full" />
                  </span>
                ))}
              </span>
            ) : null}
          </div>

          <div className="w-full">
            <div
              role="progressbar"
              aria-label="Your next lesson is getting ready"
              aria-valuemin={0}
              aria-valuemax={totalSeconds}
              aria-valuenow={seconds}
              aria-valuetext={`${remaining} seconds to go`}
              className="h-4 w-full overflow-hidden rounded-full bg-white/80 shadow-[inset_0_2px_0_rgba(15,23,42,0.15)]"
            >
              <div className="h-full rounded-full bg-lime-600 transition-[width] duration-1000 ease-linear" style={{ width: `${(seconds / totalSeconds) * 100}%` }} data-countdown-fill="" />
            </div>
            <p className="mt-1 text-sm font-semibold text-ink-soft">Getting it ready… {remaining}s</p>
          </div>

          {showWall ? null : (
            <div className="flex flex-wrap justify-center gap-3">
              <Button variant="primary" accent="brand" iconRight="arrow-right" onClick={() => setPhase('wall')}>
                Unlock now
              </Button>
              <Button variant="secondary" accent="brand" onClick={onClose}>
                Not now
              </Button>
            </div>
          )}
        </motion.div>
      </div>
      {showWall ? children : null}
    </>
  );
}
