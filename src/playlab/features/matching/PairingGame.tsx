import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence } from 'framer-motion';
import { usePlayLab } from '../../app/PlayLabContext';
import { CelebrationEffect, useBurst } from '../../components/CelebrationEffect';
import { FeedbackMessage } from '../../components/FeedbackMessage';
import { Icon } from '../../components/Icon';
import { PairingBoard, type PairItem } from '../../components/PairingBoard';
import { ProgressIndicator } from '../../components/ProgressIndicator';
import { RoundSummary } from '../../components/RoundSummary';
import { useSpeech } from '../../hooks/useAudio';
import { useProgression } from '../../hooks/useProgression';
import { SPEECH_AFTER_SOUND_MS, useMoments } from '../../moments/useMoments';
import { Illustration } from '../../illustrations/Illustration';
import { TOY_COLORS } from '../../lib/accents';
import { selectContent } from '../../lib/adaptive';
import { ComingSoon } from '../../components/ComingSoon';
import { pairCount } from '../../lib/level';
import { PRAISE, pickLine, TRY_AGAIN } from '../../lib/messages';
import { shuffle } from '../../lib/random';
import { starsForScore } from '../../services/progressService';
import type { ActivityCompletion, LetterEntry, SkillId } from '../../types/learning';

type Variant = 'letter-picture' | 'sound-letter';

/** Pick `n` letters, never two with the same sound (c and k), so every sound has exactly one right letter. */
function pickLetters(all: readonly LetterEntry[], n: number): LetterEntry[] {
  const out: LetterEntry[] = [];
  const symbols = new Set<string>();
  for (const l of shuffle(all)) {
    if (symbols.has(l.sound.symbol)) continue;
    symbols.add(l.sound.symbol);
    out.push(l);
    if (out.length === n) break;
  }
  return out;
}

const letterTone = (l: LetterEntry, i: number) => TOY_COLORS[(i + l.id.charCodeAt(0)) % TOY_COLORS.length]!;
const letterCard = (l: LetterEntry) => (
  <span aria-hidden="true" className="flex items-baseline gap-1">
    <span className="text-5xl">{l.upper}</span>
    <span className="text-4xl">{l.lower}</span>
  </span>
);

/** Letter-to-picture and sound-to-letter matching. A round is finished when every pair is matched. */
export function PairingGame({ variant, onPickGame }: { variant: Variant; onPickGame: () => void }) {
  const { content, levelFor, recordStart, recordAnswer, recordCompletion } = usePlayLab();
  const { sayLetterSound, sayWord, sfx } = useSpeech();
  const { burst, fire, clear } = useBurst();
  const moments = useMoments();
  // Seeing a letter is 'letter-recognition'; hearing its sound is 'phonics'. The letters offered come from that skill's tier.
  const skill: SkillId = variant === 'letter-picture' ? 'letter-recognition' : 'phonics';
  /** the letters of a round, from the tier this skill is at now (the count of pairs grows with the tier, but never past the letters there are) */
  const pickRound = () => pickLetters(selectContent(content.letters, levelFor, skill, skill), pairCount(levelFor(skill)));

  const [letters, setLetters] = useState(pickRound);
  // fixed for the round: a promotion earned part-way through must not change the size of the board under the child's hands
  const total = letters.length;
  const [matched, setMatched] = useState<ReadonlySet<string>>(new Set());
  const [wrong, setWrong] = useState<{ left: string; right: string } | null>(null);
  const [message, setMessage] = useState<'none' | 'wrong'>('none');
  const [summary, setSummary] = useState<ActivityCompletion | null>(null);
  const attempts = useRef<Record<string, number>>({});
  const firstTry = useRef(0);
  const startedAt = useRef(Date.now());
  const started = useRef(false);
  const wrongTimer = useRef<ReturnType<typeof setTimeout>>();
  const progression = useProgression();
  /** the pairs matched so far, read the moment a pair is matched: a double tap on one pair is one match, never two */
  const matchedRef = useRef<ReadonlySet<string>>(new Set());
  /** the round's completion, recorded at its last pair; its summary follows the celebration */
  const completion = useRef<ActivityCompletion | null>(null);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    recordStart('matching');
  }, [recordStart]);
  useEffect(() => () => clearTimeout(wrongTimer.current), []);

  const { left, right } = useMemo(() => {
    const leftItems: PairItem[] =
      variant === 'letter-picture'
        ? letters.map((l, i) => ({ id: `L-${l.id}`, pairId: l.id, label: `Letter ${l.upper}`, content: letterCard(l), tone: letterTone(l, i), onActivate: () => moments.pop() }))
        : letters.map((l, i) => ({
            id: `S-${l.id}`,
            pairId: l.id,
            label: `Sound ${i + 1}. Tap to hear it`,
            content: (
              <span className="flex items-center gap-2" aria-hidden="true">
                <Icon name="speaker" size={32} /> <span className="text-2xl">Sound {i + 1}</span>
              </span>
            ),
            tone: '#2563EB',
            onActivate: () => {
              moments.pop();
              moments.after(() => void sayLetterSound(l), SPEECH_AFTER_SOUND_MS); // the pop first, then the sound
            },
          }));
    const rightItems: PairItem[] =
      variant === 'letter-picture'
        ? letters.map((l) => ({
            id: `P-${l.id}`,
            pairId: l.id,
            label: `Picture of a ${l.word.text}`,
            tone: '#2563EB',
            content: (
              <span className="flex items-center gap-3" aria-hidden="true">
                <Illustration name={l.word.illustration} className="h-12 w-12 sm:h-14 sm:w-14" />
                <span className="text-lg sm:text-xl">{l.word.text}</span>
              </span>
            ),
            onActivate: () => {
              moments.pop();
              moments.after(() => void sayWord(l.word.text, l.audio?.word), SPEECH_AFTER_SOUND_MS);
            },
          }))
        : letters.map((l, i) => ({ id: `T-${l.id}`, pairId: l.id, label: `Letter ${l.upper}`, content: letterCard(l), tone: letterTone(l, i), onActivate: () => moments.pop() }));
    // shuffle each column independently so rows never line up with the answer
    return { left: shuffle(leftItems), right: shuffle(rightItems) };
  }, [letters, variant, sayLetterSound, sayWord, moments]);

  /** the round is finished at its last pair: it is recorded at once, and its summary follows the celebration (useProgression) */
  const finishRound = () => {
    if (completion.current) return;
    const score = firstTry.current;
    completion.current = recordCompletion({
      activityId: 'matching',
      score,
      total,
      stars: starsForScore(score, total),
      durationMs: Date.now() - startedAt.current,
      variant,
    });
    progression.arm('finish', () => setSummary(completion.current), null);
  };

  const attempt = (leftId: string, rightId: string) => {
    const l = left.find((i) => i.id === leftId);
    const r = right.find((i) => i.id === rightId);
    if (!l || !r || matchedRef.current.has(l.pairId)) return;
    const n = (attempts.current[l.pairId] = (attempts.current[l.pairId] ?? 0) + 1);
    const ok = l.pairId === r.pairId;
    recordAnswer({ activityId: 'matching', questionId: `${variant}:${l.pairId}`, correct: ok, attempt: n, response: r.pairId, expected: l.pairId, skill });
    if (ok) {
      if (n === 1) firstTry.current += 1;
      moments.chime();
      fire('burst', { x: 50, y: 40 });
      setMessage('none');
      const next = new Set(matchedRef.current).add(l.pairId);
      matchedRef.current = next;
      setMatched(next);
      if (next.size === total) finishRound();
    } else {
      sfx('oops');
      setWrong({ left: leftId, right: rightId });
      setMessage('wrong');
      clearTimeout(wrongTimer.current);
      wrongTimer.current = setTimeout(() => setWrong(null), 600);
    }
  };

  const restart = () => {
    progression.cancel(); // a summary still counting down belongs to the round that is being left
    setLetters(pickRound());
    matchedRef.current = new Set();
    setMatched(new Set());
    setWrong(null);
    setMessage('none');
    setSummary(null);
    completion.current = null;
    attempts.current = {};
    firstTry.current = 0;
    startedAt.current = Date.now();
    recordStart('matching');
  };

  if (summary) return <RoundSummary completion={summary} onPlayAgain={restart} extra={{ label: 'Pick another game', onClick: onPickGame }} />;
  if (total === 0) return <ComingSoon what="This matching game" />;

  return (
    <div className="relative mx-auto max-w-3xl space-y-4">
      <CelebrationEffect burst={burst} onDone={clear} />
      <div className="flex justify-center">
        <ProgressIndicator done={matched.size} total={total} accent="plum" text={`Pairs matched: ${matched.size} of ${total}`} />
      </div>
      <div className="pl-board rounded-[2.4rem] p-4 sm:p-7">
        <PairingBoard
          left={left}
          right={right}
          matched={matched}
          wrong={wrong}
          onAttempt={attempt}
          leftTitle={variant === 'letter-picture' ? 'Letters' : 'Sounds'}
          rightTitle={variant === 'letter-picture' ? 'Pictures' : 'Letters'}
        />
      </div>
      <div className="min-h-[6rem]" aria-live="polite">
        <AnimatePresence mode="wait">
          {message === 'wrong' ? (
            <FeedbackMessage key="wrong" tone="retry" nudge={Object.keys(attempts.current).length} title={pickLine(TRY_AGAIN, matched.size + Object.keys(attempts.current).length)} action={{ label: 'Got it', onClick: () => setMessage('none') }}>
              That is not a pair. Try another!
            </FeedbackMessage>
          ) : matched.size > 0 ? (
            <FeedbackMessage key={`ok-${matched.size}`} tone="success" title={pickLine(PRAISE, matched.size)}>
              {matched.size} of {total} matched.
            </FeedbackMessage>
          ) : (
            <FeedbackMessage key="idle" tone="info" title="Let’s explore!">
              {variant === 'letter-picture' ? 'Tap a letter, then tap the picture that starts with it.' : 'Tap a speaker to listen, then tap the letter that makes that sound.'}
            </FeedbackMessage>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
