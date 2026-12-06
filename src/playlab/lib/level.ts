import type { CurriculumMeta, DifficultyLevel } from '../types/learning';

export const LEVELS: { id: DifficultyLevel; label: string; hint: string }[] = [
  { id: 'starter', label: 'Starter', hint: 'Short words and extra help' },
  { id: 'explorer', label: 'Explorer', hint: 'A few longer words' },
  { id: 'adventurer', label: 'Adventurer', hint: 'All the words' },
];

export function levelNumber(level: DifficultyLevel): 1 | 2 | 3 {
  return level === 'starter' ? 1 : level === 'explorer' ? 2 : 3;
}

const BY_NUMBER: Record<1 | 2 | 3, DifficultyLevel> = { 1: 'starter', 2: 'explorer', 3: 'adventurer' };

/** The tier of an item. Old packs use 1 | 2 | 3; an item with no level at all is 'starter', never 'adventurer'. */
export function itemTier(item: { level?: CurriculumMeta['level'] }): DifficultyLevel {
  const level = item.level;
  if (level === 'starter' || level === 'explorer' || level === 'adventurer') return level;
  return (typeof level === 'number' && BY_NUMBER[level]) || 'starter';
}

/** Items up to and including the chosen level. Never an item from a higher tier. */
export function filterByLevel<T extends { level?: CurriculumMeta['level'] }>(items: readonly T[], level: DifficultyLevel): T[] {
  const max = levelNumber(level);
  return items.filter((i) => levelNumber(itemTier(i)) <= max);
}

/** Starter shows a faint guide in the answer slots (as in the reference reel). */
export const showGuideLetters = (level: DifficultyLevel): boolean => level === 'starter';

/** Number of answer choices in listen-and-choose style questions. */
export const choiceCount = (level: DifficultyLevel): number => (level === 'starter' ? 3 : 4);

/** Number of pairs on a matching board. */
export const pairCount = (level: DifficultyLevel): number => 2 + levelNumber(level);

export const ROUND_LENGTH = 5;
