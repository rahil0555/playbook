import { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { usePlayLab } from '../app/PlayLabContext';
import { ACTIVITIES, getActivity } from '../data/activities';
import { springs } from '../motion/variants';
import type { ActivityId } from '../types/learning';
import { Button } from './Button';
import { Companion } from './Companion';
import { Icon } from './Icon';
import { Illustration } from '../illustrations/Illustration';

/**
 * The wall itself: a calm, child-readable panel with a parent check in front of the unlock.
 * It is deliberately NOT a nag screen: one short line for the child, one clear job for the
 * grown-up, and always a way back to the free activities.
 */
interface PaywallProps {
  /** the activity the child tried to open (null = opened from a general place, e.g. Home) */
  activityId: ActivityId | null;
  /** how many free rounds are used up / allowed, for the grown-up's line */
  usedRounds: number;
  /** the allowance that ran out, shown to the grown-up */
  freeRounds: number;
  /** the parent passed the check and the demo unlock should be remembered */
  onUnlock: () => void;
  onClose: () => void;
}

/** A small arithmetic question so a five-year-old cannot dismiss the wall, but a grown-up can in a second. */
function makeQuestion(): { text: string; answer: number } {
  const a = 3 + Math.floor(Math.random() * 6); // 3..8
  const b = 2 + Math.floor(Math.random() * 5); // 2..6
  return { text: `${a} + ${b}`, answer: a + b };
}

export function Paywall({ activityId, usedRounds, freeRounds, onUnlock, onClose }: PaywallProps) {
  const { navigate, reducedMotion, audio, paywall } = usePlayLab();
  const dialogRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [question] = useState(makeQuestion);
  const [typed, setTyped] = useState('');
  const [wrong, setWrong] = useState(false);

  const activity = activityId ? getActivity(activityId) : undefined;
  const freeNames = useMemo(() => ACTIVITIES.filter((a) => paywall.freeActivities.includes(a.id)).map((a) => a.title), [paywall.freeActivities]);

  // Focus moves into the wall so keyboard and screen-reader users are not left behind it.
  useEffect(() => {
    dialogRef.current?.focus({ preventScroll: true });
  }, []);
  // Escape always gets the child back to play, whichever control has focus.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const submit = () => {
    if (Number.parseInt(typed.trim(), 10) === question.answer) {
      audio.sfx('celebrate');
      onUnlock();
      return;
    }
    setWrong(true);
    setTyped('');
    inputRef.current?.focus();
  };

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center overflow-y-auto bg-ink/45 p-3 sm:p-6" role="presentation">
      <motion.div
        ref={dialogRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby="pl-paywall-title"
        aria-describedby="pl-paywall-child"
        data-paywall=""
        initial={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 24, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={springs.bouncy}
        className="pl-board w-full max-w-lg rounded-[2.2rem] p-5 text-center outline-none sm:p-7"
      >
        <div className="flex items-start justify-between gap-3">
          <span className="pl-gem grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-sun-500 text-white">
            <Icon name="star" size={28} filled />
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close and go back to playing"
            className="grid h-11 w-11 shrink-0 place-items-center rounded-full text-ink-soft hover:bg-black/5"
          >
            <Icon name="close" size={20} />
          </button>
        </div>

        <h2 id="pl-paywall-title" className="mt-2 font-display text-3xl font-bold leading-tight text-ink">
          That’s the end of your free play
        </h2>

        <p id="pl-paywall-child" className="mt-2 text-lg text-ink-soft">
          {activity ? <>You finished {usedRounds} free rounds, so <strong>{activity.title}</strong> is resting now.</> : <>You finished {usedRounds} free rounds.</>}
          {' '}You can keep playing {freeNames.join(' and ')} any time.
        </p>

        <ul className="mt-4 grid grid-cols-3 gap-3" aria-hidden="true">
          {(['phonics', 'word-builder', 'sentences'] as ActivityId[]).map((id) => {
            const a = getActivity(id);
            return (
              <li key={id} className="pl-paper flex flex-col items-center gap-1 rounded-[1.4rem] p-2">
                <Illustration name={a.illustration} className="h-12 w-12 opacity-60" />
                <span className="text-xs font-semibold text-ink-soft">{a.title}</span>
              </li>
            );
          })}
        </ul>

        <div className="mt-5 rounded-[1.6rem] bg-white/80 p-4 text-left shadow-soft">
          <p className="font-display text-lg font-semibold text-ink">Grown-ups: unlock everything</p>
          <p className="mt-1 text-sm text-ink-soft">
            All five activities, every word and story — after the {freeRounds} free round{freeRounds === 1 ? '' : 's'} your child
            has already enjoyed. To unlock, answer this to show you’re a grown-up.
          </p>
          <label htmlFor="pl-paywall-answer" className="mt-3 block font-display text-base font-semibold text-ink">
            What is {question.text}?
          </label>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <input
              id="pl-paywall-answer"
              ref={inputRef}
              value={typed}
              onChange={(e) => {
                setTyped(e.target.value);
                setWrong(false);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') submit();
              }}
              inputMode="numeric"
              autoComplete="off"
              aria-invalid={wrong}
              aria-describedby={wrong ? 'pl-paywall-error' : undefined}
              className="min-h-[3rem] w-24 rounded-2xl border-[3px] border-brand-200 bg-white px-3 text-center font-display text-lg text-ink outline-none focus:border-brand-500"
            />
            <Button variant="primary" accent="brand" onClick={submit} disabled={typed.trim() === ''}>
              Unlock everything
            </Button>
          </div>
          {wrong ? (
            <p id="pl-paywall-error" role="alert" className="mt-2 text-sm font-semibold text-coral-700">
              That’s not quite right. Try the sum again.
            </p>
          ) : null}
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
          <Button variant="secondary" accent="brand" icon="arrow-left" onClick={() => (navigate('home'), onClose())}>
            Not now, keep playing
          </Button>
        </div>

        <div className="mt-4 flex items-center justify-center gap-2">
          <Companion mood="think" className="h-16 w-16" />
          <p className="max-w-[18rem] text-sm text-ink-soft">Pip will keep your stars and stickers safe.</p>
        </div>
      </motion.div>
    </div>
  );
}
