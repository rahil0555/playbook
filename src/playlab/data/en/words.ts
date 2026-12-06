import type { DifficultyLevel, DifficultyRung, PhonemeId, SkillId, WordEntry } from '../../types/learning';
import { tag } from './curriculum';

/**
 * A word and, for each of its letters in order, the sound that letter makes in THIS word (null = no sound of its own).
 * `skill` is what building the word practises: 'blending' for sounding a word out, 'spelling' for knowing which letters it takes.
 * Each skill has Starter words, so every skill can be practised (and promoted) from the first round.
 */
type Row = [text: string, level: DifficultyLevel, skill: SkillId, difficulty: DifficultyRung, clue: string, sounds: (PhonemeId | null)[]];

const rows: Row[] = [
  // starter - three letters
  ['cat', 'starter', 'blending', 1, 'It purrs and says meow.', ['k', 'a-short', 't']],
  ['sun', 'starter', 'blending', 1, 'It shines in the sky and keeps us warm.', ['s', 'u-short', 'n']],
  ['dog', 'starter', 'blending', 2, 'A friendly pet that barks and wags its tail.', ['d', 'o-short', 'g']],
  ['bat', 'starter', 'blending', 1, 'A flying animal that sleeps upside down.', ['b', 'a-short', 't']],
  ['pen', 'starter', 'spelling', 2, 'You write and draw with it.', ['p', 'e-short', 'n']],
  ['cup', 'starter', 'spelling', 2, 'You drink milk or water from it.', ['k', 'u-short', 'p']],
  ['hat', 'starter', 'spelling', 1, 'You wear it on your head.', ['h', 'a-short', 't']],
  ['pig', 'starter', 'spelling', 1, 'A pink farm animal that says oink.', ['p', 'i-short', 'g']],
  // explorer - four letters
  ['fish', 'explorer', 'spelling', 2, 'It lives in water and swims.', ['f', 'i-short', 'sh', null]],
  ['book', 'explorer', 'spelling', 2, 'You open it and read the story inside.', ['b', 'oo-short', null, 'k']],
  ['kite', 'explorer', 'spelling', 3, 'It flies high on a string in the wind.', ['k', 'i-long', 't', null]],
  ['moon', 'explorer', 'blending', 2, 'It glows in the night sky.', ['m', 'oo-long', null, 'n']],
  ['nest', 'explorer', 'blending', 3, 'A bird makes this home for its eggs.', ['n', 'e-short', 's', 't']],
  ['lion', 'explorer', 'spelling', 3, 'A big cat with a fluffy mane. Roar!', ['l', 'i-long', 'schwa', 'n']],
  // adventurer - five letters
  ['apple', 'adventurer', 'spelling', 3, 'A crunchy red fruit that grows on trees.', ['a-short', 'p', null, 'l', null]],
  ['mango', 'adventurer', 'blending', 3, 'A sweet, juicy orange-yellow fruit.', ['m', 'a-short', 'ng', null, 'o-long']],
  ['zebra', 'adventurer', 'blending', 3, 'A striped animal that looks like a horse.', ['z', 'e-short', 'b', 'r', 'schwa']],
  ['whale', 'adventurer', 'spelling', 3, 'The biggest animal in the sea.', ['w', null, 'a-long', 'l', null]],
];

export const englishWords: WordEntry[] = rows.map(([text, level, skill, difficulty, clue, sounds]) => ({
  id: text,
  text,
  clue,
  illustration: text as WordEntry['illustration'],
  sounds,
  ...tag(level, skill, difficulty),
}));
