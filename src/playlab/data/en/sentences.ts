import type { DifficultyLevel, DifficultyRung, IllustrationId, SentenceEntry } from '../../types/learning';
import { tag } from './curriculum';

/** Arranging the words in order practises grammar; choosing the word that finishes the sentence practises vocabulary. */
type Row = {
  text: string;
  level: DifficultyLevel;
  difficulty: DifficultyRung;
  illustration: IllustrationId;
  /** 'fill' sentences: index of the hidden word and wrong options */
  blank?: number;
  distractors?: string[];
};

const rows: Row[] = [
  { text: 'The cat is sleeping.', level: 'starter', difficulty: 1, illustration: 'cat' },
  { text: 'I like apples.', level: 'starter', difficulty: 1, illustration: 'apple', blank: 2, distractors: ['run', 'blue'] },
  { text: 'The sun is bright.', level: 'starter', difficulty: 1, illustration: 'sun' },
  { text: 'A dog can run.', level: 'starter', difficulty: 2, illustration: 'dog', blank: 3, distractors: ['red', 'cup'] },
  { text: 'The pig is big.', level: 'starter', difficulty: 2, illustration: 'pig' },
  { text: 'The bird can fly.', level: 'explorer', difficulty: 2, illustration: 'bird' },
  { text: 'The fish can swim.', level: 'explorer', difficulty: 2, illustration: 'fish', blank: 3, distractors: ['book', 'moon'] },
  { text: 'I read a book.', level: 'explorer', difficulty: 3, illustration: 'book' },
  { text: 'I eat a mango.', level: 'explorer', difficulty: 3, illustration: 'mango', blank: 3, distractors: ['sing', 'hat'] },
  { text: 'The moon is round.', level: 'adventurer', difficulty: 3, illustration: 'moon' },
  { text: 'The zebra has stripes.', level: 'adventurer', difficulty: 3, illustration: 'zebra', blank: 2, distractors: ['wheels', 'wings'] },
];

export const englishSentences: SentenceEntry[] = rows.map((row, i) => {
  const punctuation = row.text.slice(-1) as SentenceEntry['punctuation'];
  const words = row.text.slice(0, -1).split(' ');
  const base = {
    id: `s${i + 1}`,
    words,
    punctuation,
    illustration: row.illustration,
    ...tag(row.level, row.blank === undefined ? 'grammar' : 'vocabulary', row.difficulty),
  };
  return row.blank === undefined
    ? { ...base, mode: 'arrange' as const }
    : { ...base, mode: 'fill' as const, blankIndex: row.blank, distractors: row.distractors ?? [] };
});
