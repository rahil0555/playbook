import { createContext, useContext, useSyncExternalStore } from 'react';
import type { CreditsPolicy } from '../lib/credits';
import type { AudioService } from '../services/audioService';
import type { ProgressStore } from '../services/progressStore';
import type {
  ActivityCompletion,
  ActivityId,
  AnswerResult,
  BadgeId,
  ContentPack,
  DifficultyLevel,
  PlayLabView,
  ProgressState,
  SkillId,
} from '../types/learning';
import type { PlayLabLearner } from '../types/api';

export interface PlayLabContextValue {
  content: ContentPack;
  /**
   * Where this learner starts and what is shown when no skill has history: the host's `level`, else the tier their age seeds
   * (Starter when no age is known). Individual skills move from here as the child shows what they know: use `levelFor`.
   */
  level: DifficultyLevel;
  /** the tier to show content at for one skill, read from the learner's recorded mastery at the moment it is called */
  levelFor: (skill: SkillId) => DifficultyLevel;
  /** the learner's age in years when known (from the host, or remembered): it only seeds skills with no history */
  learnerAge?: number;
  /** true when the host passed `level` */
  levelLocked: boolean;
  soundEnabled: boolean;
  setSoundEnabled: (on: boolean) => void;
  /** OS preference OR host-forced */
  reducedMotion: boolean;
  audio: AudioService;
  store: ProgressStore;
  view: PlayLabView;
  navigate: (view: PlayLabView) => void;
  learner?: PlayLabLearner;
  canExit: boolean;
  exit: () => void;
  /** Per-activity free credit limits. */
  paywall: CreditsPolicy;
  /** true once everything is unlocked (host `unlocked` prop, or the demo unlock) */
  unlocked: boolean;
  /**
   * Tries to open a screen. When the screen is gated and the free allowance is spent, the wall is
   * shown instead and this returns false. Use it for every activity entry point.
   */
  openActivity: (view: PlayLabView) => boolean;
  /**
   * A lesson has just been finished: when that was the last free one (and nobody has subscribed), opens the end-of-trial wall over a
   * teaser of the next lesson. `remount` starts the screen afresh when the wall is resumed (use it when a round's summary is showing).
   * Returns true when the wall opened.
   */
  requestEndOfTrial: (activityId: ActivityId, opts?: { remount?: boolean }) => boolean;
  /** Resumes the exact route the child was blocked on (story, word-builder, sentences, matching or phonics). */
  resumeBlockedActivity: () => void;
  /** bumped when a resume must start the screen afresh (part of the screen's key) */
  resumeNonce: number;
  /** the wall's state: which activity was blocked, or null when the wall is closed */
  blockedActivity: ActivityId | null;
  paused: boolean;
  closeWall: () => void;
  /** remembers the unlock on this device: a purchase (with its plan and order), or the demo unlock when there are none */
  unlock: (grant?: { planId?: string; orderId?: string }) => void;
  recordStart: (activityId: ActivityId) => void;
  recordAnswer: (answer: Omit<AnswerResult, 'timestamp'>) => AnswerResult;
  recordCompletion: (completion: Omit<ActivityCompletion, 'timestamp' | 'level'>) => ActivityCompletion;
  /** a lesson smaller than a round was finished (a Story Words scene): it counts towards the free trial */
  recordLesson: (activityId: ActivityId, lessonId: string) => void;
  exploreLetter: (letterId: string) => void;
  /** First unseen badge, shown as a toast by the shell */
  badgeToast: BadgeId | null;
  dismissBadgeToast: () => void;
}

export const PlayLabContext = createContext<PlayLabContextValue | null>(null);
export const PlayLabPausedContext = createContext(false);

export function usePlayLab(): PlayLabContextValue {
  const ctx = useContext(PlayLabContext);
  if (!ctx) throw new Error('usePlayLab must be used inside <PlayLab>');
  return ctx;
}

/** Subscribes to lifetime + session progress. */
export function useProgressState(): ProgressState {
  const { store } = usePlayLab();
  return useSyncExternalStore(store.subscribe, store.getState, store.getState);
}
