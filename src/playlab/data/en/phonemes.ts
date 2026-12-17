import type { DifficultyLevel, DifficultyRung, Phoneme, PhonemeId } from '../../types/learning';
import { tag } from './curriculum';

/**
 * The sounds Magic Letters teaches: one entry per sound, shared by the words that use it. Each sound is recorded as a
 * short audio clip (see audio/phonics/); this file only names them. Browser speech cannot make isolated sounds, so no sound
 * is ever spoken in its place.
 */
const SOUNDS: Record<PhonemeId, Pick<Phoneme, 'id' | 'symbol' | 'example'>> = {
  b: { id: 'b', symbol: '/b/', example: 'bat' },
  d: { id: 'd', symbol: '/d/', example: 'dog' },
  f: { id: 'f', symbol: '/f/', example: 'fish' },
  g: { id: 'g', symbol: '/g/', example: 'goat' },
  h: { id: 'h', symbol: '/h/', example: 'hat' },
  k: { id: 'k', symbol: '/k/', example: 'cat' },
  l: { id: 'l', symbol: '/l/', example: 'lion' },
  m: { id: 'm', symbol: '/m/', example: 'moon' },
  n: { id: 'n', symbol: '/n/', example: 'nest' },
  ng: { id: 'ng', symbol: '/ŋ/', example: 'mango' },
  p: { id: 'p', symbol: '/p/', example: 'pig' },
  r: { id: 'r', symbol: '/r/', example: 'zebra' },
  s: { id: 's', symbol: '/s/', example: 'sun' },
  sh: { id: 'sh', symbol: '/ʃ/', example: 'fish' },
  t: { id: 't', symbol: '/t/', example: 'tree' },
  w: { id: 'w', symbol: '/w/', example: 'whale' },
  z: { id: 'z', symbol: '/z/', example: 'zebra' },
  'a-short': { id: 'a-short', symbol: '/æ/', example: 'cat' },
  'e-short': { id: 'e-short', symbol: '/ɛ/', example: 'pen' },
  'i-short': { id: 'i-short', symbol: '/ɪ/', example: 'pig' },
  'o-short': { id: 'o-short', symbol: '/ɔ/', example: 'dog' },
  'u-short': { id: 'u-short', symbol: '/ʌ/', example: 'sun' },
  'oo-short': { id: 'oo-short', symbol: '/ʊ/', example: 'book' },
  'a-long': { id: 'a-long', symbol: '/eɪ/', example: 'whale' },
  'i-long': { id: 'i-long', symbol: '/aɪ/', example: 'kite' },
  'o-long': { id: 'o-long', symbol: '/oʊ/', example: 'mango' },
  'oo-long': { id: 'oo-long', symbol: '/uː/', example: 'moon' },
  schwa: { id: 'schwa', symbol: '/ə/', example: 'zebra' },
  /* ---- added by the pilot curriculum (L1-U02 / L2-U15 / L3-U34). Banked sounds: no recording has been made. ---- */
  v: { id: 'v', symbol: '/v/', example: 'van' },
  ch: { id: 'ch', symbol: '/tʃ/', example: 'chair' },
  air: { id: 'air', symbol: '/eə/', example: 'chair' },
  ow: { id: 'ow', symbol: '/aʊ/', example: 'towel' },
  'u-long': { id: 'u-long', symbol: '/juː/', example: 'cube' },
  zh: { id: 'zh', symbol: '/ʒ/', example: 'decision' },
};

/**
 * Where each sound is met. Starter: the clear consonants and the short vowels of three-letter words. Explorer: the trickier
 * consonants, the two-letter sh, and the vowels of four-letter words. Adventurer: ng and the long vowels of five-letter words.
 */
const TIERS: Record<PhonemeId, [level: DifficultyLevel, difficulty: DifficultyRung]> = {
  b: ['starter', 1], d: ['starter', 1], f: ['starter', 1], g: ['starter', 1], h: ['starter', 1], k: ['starter', 1],
  m: ['starter', 1], n: ['starter', 1], p: ['starter', 1], s: ['starter', 1], t: ['starter', 1],
  'a-short': ['starter', 2], 'e-short': ['starter', 2], 'i-short': ['starter', 2], 'o-short': ['starter', 2], 'u-short': ['starter', 2],
  l: ['explorer', 1], r: ['explorer', 2], w: ['explorer', 1], z: ['explorer', 2], sh: ['explorer', 2],
  'oo-short': ['explorer', 2], 'i-long': ['explorer', 3], 'oo-long': ['explorer', 3], schwa: ['explorer', 3],
  ng: ['adventurer', 2], 'a-long': ['adventurer', 3], 'o-long': ['adventurer', 3],
  /* pilot additions: v and ch are met in Explorer words, air/ow/u-long/zh in Adventurer words */
  v: ['explorer', 1], ch: ['explorer', 2], ow: ['explorer', 3],
  'u-long': ['adventurer', 2], air: ['adventurer', 3], zh: ['adventurer', 3],
};

export const PHONEMES = Object.fromEntries(
  (Object.keys(SOUNDS) as PhonemeId[]).map((id) => [id, { ...SOUNDS[id], ...tag(TIERS[id][0], 'phonics', TIERS[id][1]) }]),
) as Record<PhonemeId, Phoneme>;