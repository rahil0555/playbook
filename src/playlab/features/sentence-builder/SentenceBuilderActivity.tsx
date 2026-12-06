import { useRef } from 'react';
import { usePlayLab } from '../../app/PlayLabContext';
import { ActivityHeader } from '../../components/ActivityHeader';
import { ComingSoon } from '../../components/ComingSoon';
import { ProgressIndicator } from '../../components/ProgressIndicator';
import { RoundSummary } from '../../components/RoundSummary';
import { useRound } from '../../hooks/useRound';
import { itemSkill, selectContent } from '../../lib/adaptive';
import { ROUND_LENGTH } from '../../lib/level';
import { pickFresh } from '../../lib/random';
import type { SentenceEntry } from '../../types/learning';
import { SentenceQuestion } from './SentenceQuestion';

export default function SentenceBuilderActivity() {
  const { content, levelFor } = usePlayLab();
  const seen = useRef(new Set<string>());
  const round = useRound<SentenceEntry>(
    'sentences',
    () => {
      // arranging words is 'grammar' and finishing a sentence is 'vocabulary': each sentence is judged by its own skill's tier
      const picks = pickFresh(selectContent(content.sentences, levelFor, 'grammar'), ROUND_LENGTH, seen.current);
      picks.forEach((p) => seen.current.add(p.id));
      return picks;
    },
    undefined,
    (sentence) => itemSkill(sentence, 'grammar'),
  );
  const mode = round.current?.mode;

  return (
    <div>
      <ActivityHeader
        activityId="sentences"
        title={round.summary || !round.current ? undefined : mode === 'fill' ? 'Finish the Sentence' : 'Build the Sentence'}
        compact
        instruction={
          round.summary
            ? 'Great reading! Play again or try the next activity.'
            : mode === 'fill'
              ? 'Which word finishes the sentence? Tap it (or drag it) into the gap.'
              : 'Put the words in order to make a sentence. It starts with a capital letter.'
        }
      >
        {!round.summary && round.total > 0 ? <ProgressIndicator done={round.solvedCount} total={round.total} currentIndex={round.index} accent="sun" noun="Sentence" /> : null}
      </ActivityHeader>
      {round.total === 0 ? (
        <ComingSoon what="Sentence Fun" />
      ) : round.summary ? (
        <RoundSummary completion={round.summary} onPlayAgain={round.restart} />
      ) : round.current ? (
        <SentenceQuestion key={round.current.id} round={round} sentence={round.current} />
      ) : null}
    </div>
  );
}
