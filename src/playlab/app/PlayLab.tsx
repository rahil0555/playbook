import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { MotionConfig, useReducedMotion } from 'framer-motion';
import { getContentPack } from '../data/registry';
import { AppShell } from '../components/AppShell';
import { Paywall } from '../components/Paywall';
import { TrialPreviewGate } from '../components/TrialPreviewGate';
import { evaluateCredits, resolvePolicy } from '../lib/credits';
import { buildTrialPreview } from '../lib/trialPreview';
import { normalizeAge, seedLevelFromAge, skillForActivity, skillLevel } from '../lib/adaptive';
import { brandCssVars } from '../lib/theme';
import { createAudioService } from '../services/audioService';
import { loadEntitlement, saveEntitlement } from '../services/entitlementsService';
import { createLocalStorageAdapter } from '../services/progressService';
import { ProgressStore } from '../services/progressStore';
import { loadSettings, saveSettings } from '../services/settingsService';
import type { PlayLabProps } from '../types/api';
import type { ActivityCompletion, ActivityId, AnswerResult, BadgeId, DifficultyLevel, PlayLabView, SkillId } from '../types/learning';
import { PlayLabContext, PlayLabPausedContext, type PlayLabContextValue } from './PlayLabContext';
import { ViewRouter } from './routes';
import '../styles/playlab.css';

/**
 * <PlayLab /> - the public entry point of the feature.
 * Self-contained: own state, own audio, own progress store, no router, no global CSS.
 * See docs/INTEGRATION.md for the full contract.
 */
export function PlayLab({
  initialActivity = 'home',
  view: viewProp,
  onViewChange,
  language = 'en',
  level: levelProp,
  learnerAge: learnerAgeProp,
  theme,
  learner,
  progressAdapter,
  onAnswerSubmit,
  onActivityComplete,
  onExit,
  paywall: paywallProp,
  unlocked: unlockedProp,
  onUpgradeRequest,
  className = '',
}: PlayLabProps) {
  const content = useMemo(() => getContentPack(language), [language]);
  const learnerId = learner?.id;
  const paywall = useMemo(() => resolvePolicy(paywallProp), [paywallProp]);
  // Host-supplied free/paid flag, or the unlock this device remembers (a purchase, or the demo unlock).
  const [demoUnlocked, setDemoUnlocked] = useState(false);
  /**
   * The end-of-trial wall: which activity the child was heading into, and whether to start that screen afresh on resume (true when
   * it was a finished round's summary that was on screen, so "resume" means the NEXT lesson rather than the one just played).
   */
  const [gate, setGate] = useState<{ activityId: ActivityId; remount: boolean } | null>(null);
  const blockedActivity = gate?.activityId ?? null;
  /** bumped on a fresh-start resume so the screen remounts with a new round */
  const [resumeNonce, setResumeNonce] = useState(0);
  useEffect(() => {
    setDemoUnlocked(loadEntitlement(learnerId).unlocked);
    setGate(null);
  }, [learnerId]);
  const unlocked = unlockedProp || demoUnlocked;

  /* ---- services (created once per mount / per learner) ---- */
  const audio = useMemo(() => createAudioService(), []);
  const [badgeQueue, setBadgeQueue] = useState<BadgeId[]>([]);
  const adapter = useMemo(() => progressAdapter ?? createLocalStorageAdapter(learnerId), [progressAdapter, learnerId]);
  const store = useMemo(
    () => new ProgressStore(adapter, { alphabetSize: content.letters.length, onBadges: (ids) => setBadgeQueue((q) => [...q, ...ids]) }),
    [adapter, content.letters.length],
  );
  useEffect(() => () => audio.stop(), [audio]);
  // Nothing the previous screen was saying may carry on into the next one, however the view changed
  // (a button, the browser's Back button in the standalone host, or the host app), and not while the page is hidden
  // (switching apps or tabs, locking the screen).
  useEffect(() => {
    const hide = () => {
      if (document.visibilityState === 'hidden') audio.stop();
    };
    document.addEventListener('visibilitychange', hide);
    window.addEventListener('pagehide', hide);
    return () => {
      document.removeEventListener('visibilitychange', hide);
      window.removeEventListener('pagehide', hide);
    };
  }, [audio]);

  /* ---- settings ---- */
  const [settings, setSettings] = useState(() => loadSettings(learnerId));
  useEffect(() => {
    setSettings(loadSettings(learnerId));
  }, [learnerId]);
  // The host's age wins and is remembered (per learner), so a later visit without the prop still starts from it.
  const ageFromHost = normalizeAge(learnerAgeProp);
  useEffect(() => {
    if (ageFromHost === undefined) return;
    setSettings((s) => (s.learnerAge === ageFromHost ? s : { ...s, learnerAge: ageFromHost }));
  }, [ageFromHost, learnerId]);
  useEffect(() => saveSettings(settings, learnerId), [settings, learnerId]);
  useEffect(() => audio.setMuted(!settings.sound), [audio, settings.sound]);
  useEffect(() => {
    if (blockedActivity) audio.stop();
  }, [blockedActivity, audio]);
  const learnerAge = ageFromHost ?? settings.learnerAge;
  useEffect(() => store.setLearnerAge(learnerAge), [store, learnerAge]);
  // No level is pinned. A level the host passes is an override; otherwise each skill's tier comes from what the child has shown,
  // and age only seeds a skill with no history (Starter when no age is known). A saved `level` from an older version is not used.
  const level: DifficultyLevel = levelProp ?? seedLevelFromAge(learnerAge);
  const levelFor = useCallback(
    (skill: SkillId): DifficultyLevel => skillLevel(store.getState().lifetime.skillMastery, skill, { learnerAge, override: levelProp }),
    [store, learnerAge, levelProp],
  );
  const setSoundEnabled = useCallback((on: boolean) => setSettings((s) => ({ ...s, sound: on })), []);

  /* ---- motion preference: OS setting OR host override ---- */
  const systemReduced = useReducedMotion();
  const reducedMotion = theme?.motion === 'reduce' || !!systemReduced;

  /* ---- navigation (uncontrolled unless `view` is passed) ---- */
  const [innerView, setInnerView] = useState<PlayLabView>(initialActivity);
  const view = viewProp ?? innerView;
  const onViewChangeRef = useRef(onViewChange);
  onViewChangeRef.current = onViewChange;
  const controlled = viewProp !== undefined;
  const navigate = useCallback(
    (next: PlayLabView) => {
      if (!controlled) setInnerView(next);
      onViewChangeRef.current?.(next);
    },
    [controlled],
  );
  const lastView = useRef(view);
  useEffect(() => {
    if (lastView.current === view) return;
    lastView.current = view;
    audio.stop();
  }, [view, audio]);

  /* ---- host callbacks (latest versions, stable identities) ---- */
  const cb = useRef({ onAnswerSubmit, onActivityComplete, onExit, onUpgradeRequest });
  cb.current = { onAnswerSubmit, onActivityComplete, onExit, onUpgradeRequest };
  const levelForRef = useRef(levelFor);
  levelForRef.current = levelFor;

  /** Open the end-of-trial wall (once: a second request while it is open does nothing). */
  const openGate = useCallback(
    (activityId: ActivityId, remount: boolean) => {
      if (gate) return;
      const decision = evaluateCredits(activityId, store.getState().lifetime, paywall, false);
      setGate({ activityId, remount });
      audio.stop();
      safely(() => cb.current.onUpgradeRequest?.({ view: activityId, used: decision.used, free: decision.free, unit: decision.noun, timestamp: Date.now() }));
    },
    [gate, store, paywall, audio],
  );

  /** A lesson is about to start: if the trial has ended it cannot, and the wall opens instead. */
  const checkCredits = useCallback(
    (activityId: ActivityId) => {
      if (unlocked) return;
      if (!evaluateCredits(activityId, store.getState().lifetime, paywall, false).lessonAllowed) openGate(activityId, false);
    },
    [unlocked, store, paywall, openGate],
  );
  /** A lesson has just been finished: if that was the last free one, the wall opens (see TrialPreviewGate). */
  const requestEndOfTrial = useCallback<PlayLabContextValue['requestEndOfTrial']>(
    (activityId, opts) => {
      if (unlocked) return false;
      const decision = evaluateCredits(activityId, store.getState().lifetime, paywall, false);
      if (!decision.ended || decision.alwaysFree) return false;
      openGate(activityId, opts?.remount ?? false);
      return true;
    },
    [unlocked, store, paywall, openGate],
  );
  const recordStart = useCallback<PlayLabContextValue['recordStart']>(
    (activityId) => {
      store.record({ type: 'activity_started', activityId, timestamp: Date.now() });
      checkCredits(activityId);
    },
    [store, checkCredits],
  );
  // Answers never open the wall: only starting a lesson (or finishing the last free one) does, so the always-free Discover tab and
  // the Letter Playground keep working after the trial.
  const recordAnswer = useCallback<PlayLabContextValue['recordAnswer']>(
    (answer) => {
      const result: AnswerResult = { ...answer, timestamp: Date.now() };
      store.record({ type: 'answer_submitted', result });
      safely(() => cb.current.onAnswerSubmit?.(result));
      return result;
    },
    [store],
  );
  const recordCompletion = useCallback<PlayLabContextValue['recordCompletion']>(
    (partial) => {
      const skill = partial.skill ?? skillForActivity(partial.activityId, partial.variant);
      const completion: ActivityCompletion = { ...partial, skill, level: levelForRef.current(skill), timestamp: Date.now() };
      store.record({ type: 'activity_completed', completion });
      safely(() => cb.current.onActivityComplete?.(completion));
      return completion;
    },
    [store],
  );
  const recordLesson = useCallback<PlayLabContextValue['recordLesson']>(
    (activityId, lessonId) => store.record({ type: 'lesson_completed', activityId, lessonId, timestamp: Date.now() }),
    [store],
  );
  const exploreLetter = useCallback((letter: string) => {
    store.record({ type: 'letter_explored', letter, timestamp: Date.now() });
  }, [store]);
  const exit = useCallback(() => cb.current.onExit?.(), []);
  const dismissBadgeToast = useCallback(() => setBadgeQueue((q) => q.slice(1)), []);

  /**
   * The single boundary where a screen is allowed to open. Every activity entry point (home cards,
   * the featured button, the story page) goes through here, so the gate can never be bypassed by a
   * screen that forgets to check. Usage comes from the existing progress snapshot - no new counters.
   */
  const openActivity = useCallback(
    (next: PlayLabView): boolean => {
      if (next === 'home' || next === 'progress' || unlocked || evaluateCredits(next, store.getState().lifetime, paywall, false).allowed) {
        navigate(next);
        return true;
      }
      audio.sfx('pop');
      openGate(next, false);
      return false;
    },
    [unlocked, store, paywall, navigate, audio, openGate],
  );
  const closeWall = useCallback(() => {
    setGate(null);
    navigate('home');
  }, [navigate]);
  const unlock = useCallback<PlayLabContextValue['unlock']>(
    (grant) => {
      setDemoUnlocked(true);
      const now = Date.now();
      saveEntitlement({ unlocked: true, unlockedAt: now, wallSeenAt: now, planId: grant?.planId ?? null, orderId: grant?.orderId ?? null }, learnerId);
      // The pending destination is resumed by Paywall right after the unlock is remembered.
    },
    [learnerId],
  );
  /** Back to the EXACT route the child was blocked on (story, word-builder, sentences, matching or phonics). */
  const resumeBlockedActivity = useCallback(() => {
    if (!gate) return;
    setGate(null);
    navigate(gate.activityId);
    if (gate.remount) setResumeNonce((n) => n + 1);
  }, [gate, navigate]);

  // the teaser of the lesson that would have come next, worked out once when the wall opens
  const preview = useMemo(
    () => (gate ? buildTrialPreview(gate.activityId, content, store.getState().lifetime, levelFor) : null),
    [gate, content, store, levelFor],
  );

  const value = useMemo<PlayLabContextValue>(
    () => ({
      content,
      level,
      levelFor,
      learnerAge,
      paywall,
      unlocked,
      openActivity,
      requestEndOfTrial,
      resumeBlockedActivity,
      resumeNonce,
      blockedActivity,
      paused: blockedActivity !== null,
      closeWall,
      unlock,
      levelLocked: levelProp !== undefined,
      soundEnabled: settings.sound,
      setSoundEnabled,
      reducedMotion,
      audio,
      store,
      view,
      navigate,
      learner,
      canExit: !!onExit,
      exit,
      recordStart,
      recordAnswer,
      recordCompletion,
      recordLesson,
      exploreLetter,
      badgeToast: badgeQueue[0] ?? null,
      dismissBadgeToast,
    }),
    [content, level, levelFor, learnerAge, levelProp, paywall, unlocked, openActivity, requestEndOfTrial, resumeBlockedActivity, resumeNonce, blockedActivity, closeWall, unlock, settings.sound, setSoundEnabled, reducedMotion, audio, store, view, navigate, learner, onExit, exit, recordStart, recordAnswer, recordCompletion, recordLesson, exploreLetter, badgeQueue, dismissBadgeToast],
  );

  const style = brandCssVars(theme?.brandColor) as CSSProperties;

  return (
    <div className={`pl-root pl-backdrop ${className}`} style={style} data-motion={reducedMotion ? 'reduce' : undefined} lang={content.language} data-playlab="">
      <MotionConfig reducedMotion={theme?.motion === 'reduce' ? 'always' : 'user'}>
        <PlayLabContext.Provider value={value}>
          <PlayLabPausedContext.Provider value={blockedActivity !== null}>
            <AppShell>
              <ViewRouter />
            </AppShell>
            {gate && preview && !unlocked ? (
              <TrialPreviewGate key={gate.activityId} preview={preview} onClose={closeWall}>
                <Paywall
                  activityId={gate.activityId}
                  decision={evaluateCredits(gate.activityId, store.getState().lifetime, paywall)}
                  onUnlock={unlock}
                  onResume={resumeBlockedActivity}
                  onClose={closeWall}
                />
              </TrialPreviewGate>
            ) : null}
          </PlayLabPausedContext.Provider>
        </PlayLabContext.Provider>
      </MotionConfig>
    </div>
  );
}

function safely(fn: () => void) {
  try {
    fn();
  } catch (error) {
    // a host callback must never break the learning flow
    console.error('[PlayLab] host callback threw', error);
  }
}
