/**
 * Public entry point of Edurance PlayLab.
 * Everything the main Edurance app should import comes from this file.
 */
export { PlayLab } from './app/PlayLab';
export { registerContentPack } from './data/registry';
export { PLAYLAB_VIEWS, isPlayLabView } from './data/activities';
export { createLocalStorageAdapter, createMemoryAdapter } from './services/progressService';
export { DEFAULT_PAYWALL_POLICY, evaluateGate, isActivityLocked, usedFreeRounds } from './lib/entitlement';
export { loadEntitlement, saveEntitlement, DEFAULT_ENTITLEMENT } from './services/entitlementsService';
export type { EntitlementState } from './services/entitlementsService';
export type { GateDecision, PaywallPolicy, UsageState } from './lib/entitlement';
export type { PlayLabProps, PlayLabTheme, PlayLabLearner, UpgradeRequest } from './types/api';
export type {
  ActivityCompletion,
  ActivityId,
  AnswerResult,
  BadgeId,
  ContentPack,
  DifficultyLevel,
  LanguageCode,
  LetterEntry,
  PlayLabView,
  ProgressAdapter,
  ProgressEvent,
  ProgressSnapshot,
  SentenceEntry,
  WordEntry,
} from './types/learning';
