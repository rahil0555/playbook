import { useEffect, useMemo, useRef } from 'react';
import { usePlayLab } from '../../app/PlayLabContext';
import { ActivityHeader } from '../../components/ActivityHeader';
import { ComingSoon } from '../../components/ComingSoon';
import { ProgressIndicator } from '../../components/ProgressIndicator';
import { RoundSummary } from '../../components/RoundSummary';
import { useSpeech } from '../../hooks/useAudio';
import { useRound } from '../../hooks/useRound';
import { itemSkill, selectContent } from '../../lib/adaptive';
import type { WordEntry } from '../../types/learning';
import { MagicQuestion } from '../word-builder/magic/MagicQuestion';
import { storyOf, storyRounds } from './storyRounds';

/** After a sentence is finished, how long before the end-of-trial wall may take over (the child sees the next sentence first). */
const SCENE_BEAT_MS = 1200;

/**
 * The read-along stories, one sentence after another. Each sentence's target words are built one at a time with Magic Letters, and
 * the next sentence starts when the last word of the one before is spelled. It reports as its own 'story' activity (never as
 * 'word-builder'), so its stars, progress, free-trial lessons and paywall are its own. Each finished sentence is one trial lesson.
 */
export function StoryActivity() {
  const { content, levelFor, recordLesson, requestEndOfTrial } = usePlayLab();
  const { speakLater } = useSpeech();
  // each story is judged by its own skill (fluency or comprehension); a harder story is never offered, only fewer stories
  const stories = useMemo(() => selectContent(content.stories ?? [], levelFor, 'fluency'), [content.stories, levelFor]);
  const round = useRound<WordEntry>('story', () => storyRounds(stories), undefined, (word) => itemSkill(word, 'fluency'));
  const scene = round.current ? storyOf(stories, round.current) : undefined;

  // the sentences that are done: the child has moved past their last word (or the whole story is finished)
  const finishedIds = stories
    .filter((story) => {
      const lastRound = round.items.reduce((at, item, i) => (storyOf(stories, item) === story ? i : at), -1);
      return lastRound >= 0 && (lastRound < round.index || round.summary !== null);
    })
    .map((story) => story.id);
  const finishedKey = finishedIds.join('|');

  // Each finished sentence is one lesson of the free trial, counted once. If that was the last free one, the end-of-trial wall opens
  // a beat later, over a teaser of the sentence that comes next (the child is already looking at it).
  const counted = useRef(new Set<string>());
  const wallTimer = useRef<number>();
  useEffect(() => {
    let fresh = false;
    for (const id of finishedKey ? finishedKey.split('|') : []) {
      if (counted.current.has(id)) continue;
      counted.current.add(id);
      recordLesson('story', id);
      fresh = true;
    }
    if (fresh) {
      window.clearTimeout(wallTimer.current);
      wallTimer.current = window.setTimeout(() => requestEndOfTrial('story'), SCENE_BEAT_MS);
    }
  }, [finishedKey, recordLesson, requestEndOfTrial]);
  useEffect(() => () => window.clearTimeout(wallTimer.current), []);

  // a sentence is read aloud when it starts (once per sentence, not once per word); leaving before it is read cancels it
  useEffect(() => {
    if (!scene) return;
    const cancel = speakLater(scene.sentence, 700);
    return () => cancel();
  }, [scene, speakLater]);

  if (stories.length === 0) {
    return (
      <div data-mode="story">
        <ActivityHeader
          activityId="story"
          title="Story words"
          instruction={(content.stories ?? []).length === 0 ? 'This language does not have a story yet.' : 'More stories are coming soon.'}
          compact
        />
        {(content.stories ?? []).length > 0 ? <ComingSoon what="Story words" /> : null}
      </div>
    );
  }

  // the rounds of one sentence are next to each other, so the sentence's first round and the words spelled in it come from the list
  const firstRound = scene ? round.items.findIndex((item) => storyOf(stories, item) === scene) : 0;
  const sentenceNo = scene ? stories.indexOf(scene) + 1 : stories.length;
  const sentencesFinished = finishedIds.length;
  const spelled = scene ? round.items.slice(firstRound, round.index).map((item) => item.text) : [];
  const wordNo = scene ? round.index - firstRound + 1 : 0;

  return (
    <div data-mode="story">
      <ActivityHeader activityId="story" title="Story words" instruction="Spell each underlined word in the sentence. Tap any word to hear it." compact>
        {!round.summary && scene ? (
          <ProgressIndicator
            done={sentencesFinished}
            total={stories.length}
            currentIndex={sentenceNo - 1}
            accent="brand"
            noun="Sentence"
            text={`Sentence ${sentenceNo} of ${stories.length}, word ${wordNo} of ${scene.targets.length}`}
          />
        ) : null}
      </ActivityHeader>
      {round.summary ? (
        <div className="space-y-4">
          <p className="text-center font-display text-xl font-bold text-ink">You spelled every word in all {stories.length} sentences!</p>
          <RoundSummary completion={round.summary} onPlayAgain={round.restart} />
        </div>
      ) : round.current && scene ? (
        <MagicQuestion
          key={round.current.id}
          round={round}
          word={round.current}
          storyStage={{ sentence: scene.sentence, targets: scene.targets, spelled, hint: scene.hint }}
        />
      ) : null}
    </div>
  );
}

export default StoryActivity;
