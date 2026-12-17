import type { DifficultyLevel } from '../../types/learning';

/**
 * The Edurance Edu Master Curriculum: the programme architecture, the 36-unit registry and the production roadmap.
 *
 * This file is DATA ONLY. It adds no behaviour: the adaptive engine (lib/adaptive.ts), the 8-skill metadata
 * (SkillId) and the 3-lesson trial gate all keep working from the content items themselves. A unit here describes
 * what a unit teaches and how far it has got through production; the words, sentences and scenes that deliver it
 * live in words.ts / sentences.ts / story.ts, each optionally tagged with `unitId`.
 *
 * Totals (targets): 36 units, 507 vocab, 255 sentences, 72 stories (432 scenes), 36 poems + 36 science + 36 math.
 */

/** The three programme levels, in order. */
export type CurriculumLevel = DifficultyLevel;

/** How far a unit has got through production. */
export type RolloutWave = 'Pilot Package' | 'Wave 1' | 'Wave 2' | 'Wave 3';

export interface CurriculumLevelInfo {
  level: CurriculumLevel;
  /** Stable programme code, e.g. 'L1'. */
  code: 'L1' | 'L2' | 'L3';
  name: string;
  subtitle: string;
  /** The ages this level is built for. */
  targetAge: string;
  units: number;
  targetVocab: number;
  targetSentences: number;
  /** Stories, and the scenes that make them up. */
  targetStories: number;
  targetScenes: number;
  targetPoems: number;
  targetScience: number;
  targetMath: number;
}

export interface CurriculumUnit {
  /** e.g. 'L1-U02' */
  unitId: string;
  level: CurriculumLevel;
  /** Programme order 1-36. */
  order: number;
  title: string;
  wave: RolloutWave;
  phonicsFocus: string;
  grammarFocus: string;
  scienceWorldLink: string;
  mathLink: string;
  /** Vocabulary items this unit ships. */
  vocabTarget: number;
  /** Sentences this unit ships. */
  sentencesTarget: number;
}

export interface RolloutWaveInfo {
  wave: RolloutWave;
  /** The units in the wave, in programme order. */
  units: readonly string[];
  vocab: number;
  sentences: number;
  stories: number;
  scenes: number;
  status: 'Launch-Ready Draft' | 'Queued Next' | 'Planned';
}

/** The three levels: 12 units each, so a child climbs one unit at a time. */
export const LEVELS: readonly CurriculumLevelInfo[] = [
  { level: 'starter', code: 'L1', name: 'Starter', subtitle: 'Foundation & Early Literacy', targetAge: '5–6 yrs', units: 12, targetVocab: 168, targetSentences: 84, targetStories: 24, targetScenes: 144, targetPoems: 12, targetScience: 12, targetMath: 12 },
  { level: 'explorer', code: 'L2', name: 'Explorer', subtitle: 'Developing Decoding & Sentences', targetAge: '6–7 yrs', units: 12, targetVocab: 169, targetSentences: 85, targetStories: 24, targetScenes: 144, targetPoems: 12, targetScience: 12, targetMath: 12 },
  { level: 'adventurer', code: 'L3', name: 'Adventure', subtitle: 'Confident & Fluent Readers', targetAge: '7–8 yrs', units: 12, targetVocab: 169, targetSentences: 85, targetStories: 24, targetScenes: 144, targetPoems: 12, targetScience: 12, targetMath: 12 },
];

/** The whole programme, added up. */
export const PROGRAMME_TOTALS = {
  units: 36,
  vocab: 506,
  sentences: 254,
  stories: 72,
  scenes: 432,
  poems: 36,
  science: 36,
  math: 36,
} as const;

/**
 * The 36 units. Order is the order a child meets them: all of Level 1, then Level 2, then Level 3.
 */
export const UNITS: readonly CurriculumUnit[] = [
  /* ---------------------------- Level 1 — Starter (L1) ---------------------------- */
  {
    unitId: 'L1-U01', level: 'starter', order: 1, title: 'Sound Detectives', wave: 'Wave 1',
    phonicsFocus: 'Environmental vs. speech sounds; rhymes; syllable clapping',
    grammarFocus: 'Listening & 2-3 word responses',
    scienceWorldLink: 'Sound & Listening: loud/soft/near/far',
    mathLink: 'Counting toy sounds/beats (1–5)',
    vocabTarget: 11, sentencesTarget: 5,
  },
  {
    unitId: 'L1-U02', level: 'starter', order: 2, title: 'My Home', wave: 'Pilot Package',
    phonicsFocus: 'Initial/final sounds (/m,s,t,p,b,c,r,l/); CVC words (mat, pan, tap, cup, bed)',
    grammarFocus: "Naming nouns; 'This is my ___.' / 'I see a ___.'",
    scienceWorldLink: 'Materials & Objects: wood, metal, cloth, plastic',
    mathLink: 'Sorting toys by room/type; counting to 10',
    vocabTarget: 14, sentencesTarget: 7,
  },
  {
    unitId: 'L1-U03', level: 'starter', order: 3, title: 'Animal Friends', wave: 'Wave 2',
    phonicsFocus: 'Initial & ending sounds (/d,g,c,o,u/); animal sound words',
    grammarFocus: "Animal nouns + action verbs ('The dog can run.')",
    scienceWorldLink: 'Living vs. Non-Living & Animal Needs',
    mathLink: 'Comparing quantities (more/fewer toy animals)',
    vocabTarget: 14, sentencesTarget: 7,
  },
  {
    unitId: 'L1-U04', level: 'starter', order: 4, title: 'Alphabet Safari', wave: 'Wave 1',
    phonicsFocus: 'Uppercase/lowercase matching (A–Z); letter names vs. pure sounds',
    grammarFocus: "Asking 'What is this?' & answering 'It is a ___.'",
    scienceWorldLink: 'Body Parts & 5 Senses exploration',
    mathLink: 'Number recognition 1–10; matching numerals',
    vocabTarget: 16, sentencesTarget: 7,
  },
  {
    unitId: 'L1-U05', level: 'starter', order: 5, title: 'Word Families', wave: 'Wave 1',
    phonicsFocus: 'Short-vowel CVC blending & segmenting (-at, -an, -in, -ot, -ug)',
    grammarFocus: "Simple SVO sentences ('The cat sat on a mat.')",
    scienceWorldLink: 'Animal Habitats: forest, farm, pond',
    mathLink: 'Simple AB/ABB patterns with toy blocks',
    vocabTarget: 15, sentencesTarget: 8,
  },
  {
    unitId: 'L1-U06', level: 'starter', order: 6, title: 'Sound Teams', wave: 'Wave 2',
    phonicsFocus: 'Intro to consonant digraphs (sh, ch, th, ng)',
    grammarFocus: 'Prepositions of place (in, on, under)',
    scienceWorldLink: 'Pushes & Pulls: moving toys on ramps',
    mathLink: 'Basic 2D shapes (circle, square, triangle)',
    vocabTarget: 14, sentencesTarget: 7,
  },
  {
    unitId: 'L1-U07', level: 'starter', order: 7, title: 'Moving Words', wave: 'Wave 2',
    phonicsFocus: 'Short-vowel CVC + -ing verbs (hop, run, jump, clap, swim)',
    grammarFocus: "Action verbs; 'I can ___.' / 'She is ___ing.'",
    scienceWorldLink: 'Healthy Habits: exercise, sleep, handwashing',
    mathLink: 'Counting forward & backward 1–15',
    vocabTarget: 14, sentencesTarget: 7,
  },
  {
    unitId: 'L1-U08', level: 'starter', order: 8, title: 'My Little Day', wave: 'Wave 2',
    phonicsFocus: 'High-frequency sight words (the, is, my, we, go, to); time words',
    grammarFocus: 'Sequencing words (First, Next, Then)',
    scienceWorldLink: 'Day & Night Routines: morning to sleep',
    mathLink: 'Ordering daily events; numbers up to 20',
    vocabTarget: 14, sentencesTarget: 7,
  },
  {
    unitId: 'L1-U09', level: 'starter', order: 9, title: 'People and Actions', wave: 'Wave 3',
    phonicsFocus: 'Phoneme substitution (man -> pan -> pen)',
    grammarFocus: 'Describing people with adjectives (kind, tall, fast)',
    scienceWorldLink: 'Community Helpers: doctors, teachers, farmers',
    mathLink: 'Addition within 5 using Toy Shop shelves',
    vocabTarget: 14, sentencesTarget: 7,
  },
  {
    unitId: 'L1-U10', level: 'starter', order: 10, title: 'Little Garden', wave: 'Wave 3',
    phonicsFocus: 'Decoding 4-sound words (CVCC/CCVC: seed, leaf, root, stem, soil)',
    grammarFocus: 'Plural -s (seeds, roots, leaves intro)',
    scienceWorldLink: 'Plants & Basic Needs: sun, water, air, soil',
    mathLink: 'Addition within 10 (counting seeds & pots)',
    vocabTarget: 14, sentencesTarget: 7,
  },
  {
    unitId: 'L1-U11', level: 'starter', order: 11, title: 'Weather Watchers', wave: 'Wave 3',
    phonicsFocus: 'Consonant blends (st, sp, cl, dr, tr, sw) in weather words',
    grammarFocus: "Describing states ('It is windy.' / 'The sky is grey.')",
    scienceWorldLink: 'Weather Observations: sun, rain, wind, clouds',
    mathLink: 'Subtraction within 10 (clouds/raindrops)',
    vocabTarget: 14, sentencesTarget: 7,
  },
  {
    unitId: 'L1-U12', level: 'starter', order: 12, title: 'Water Explorers', wave: 'Wave 3',
    phonicsFocus: 'Cumulative short vowels, digraphs & blends; 2-syllable words',
    grammarFocus: 'Question words (Who, What, Where) + spoken answers',
    scienceWorldLink: 'Water & Floating/Sinking: heavy vs. light',
    mathLink: 'Measuring capacity (full, half-full, empty)',
    vocabTarget: 14, sentencesTarget: 8,
  },

  /* ---------------------------- Level 2 — Explorer (L2) ---------------------------- */
  {
    unitId: 'L2-U13', level: 'explorer', order: 13, title: 'Word Power', wave: 'Wave 1',
    phonicsFocus: 'Initial & final consonant blends (bl, br, cr, fl, gr, pl, nd, nk, mp)',
    grammarFocus: 'Capitalisation, full stops, question & exclamation marks',
    scienceWorldLink: 'Materials & Properties: hard, flexible, waterproof',
    mathLink: 'Numbers to 50; grouping by tens and ones',
    vocabTarget: 14, sentencesTarget: 7,
  },
  {
    unitId: 'L2-U14', level: 'explorer', order: 14, title: 'Special Sound Teams', wave: 'Wave 2',
    phonicsFocus: 'Advanced digraphs & trigraphs (wh, ph, ck, tch, dge, qu)',
    grammarFocus: 'Common vs. proper nouns; articles (a, an, the)',
    scienceWorldLink: 'Sound & Vibration: plucking, hitting, blowing',
    mathLink: 'Skip counting by 2s, 5s, and 10s to 100',
    vocabTarget: 14, sentencesTarget: 7,
  },
  {
    unitId: 'L2-U15', level: 'explorer', order: 15, title: 'Magic E', wave: 'Pilot Package',
    phonicsFocus: 'Split digraphs / Silent-e (a_e, i_e, o_e, u_e) vs. short vowels',
    grammarFocus: 'Descriptive adjectives (size, colour, shape, texture)',
    scienceWorldLink: 'Light & Shadows: light sources & opaque objects',
    mathLink: 'Toy Shop currency (coins/notes) & totals',
    vocabTarget: 15, sentencesTarget: 8,
  },
  {
    unitId: 'L2-U16', level: 'explorer', order: 16, title: 'Vowel Teams', wave: 'Wave 1',
    phonicsFocus: 'Long vowel teams (ai/ay, ee/ea, oa/ow, ie/igh, ue/ew)',
    grammarFocus: 'Present simple vs. present continuous verbs',
    scienceWorldLink: 'Plant & Animal Life Cycles: seed to tree',
    mathLink: 'Two-digit addition without regrouping',
    vocabTarget: 14, sentencesTarget: 7,
  },
  {
    unitId: 'L2-U17', level: 'explorer', order: 17, title: 'R-Controlled Words', wave: 'Wave 1',
    phonicsFocus: 'Bossy-R vowels (ar, or, er, ir, ur)',
    grammarFocus: 'Subject pronouns (I, you, he, she, it, we, they)',
    scienceWorldLink: 'Animal Adaptations: beaks, claws, fur, camouflage',
    mathLink: 'Two-digit subtraction without regrouping',
    vocabTarget: 14, sentencesTarget: 7,
  },
  {
    unitId: 'L2-U18', level: 'explorer', order: 18, title: 'Tricky Vowel Sounds', wave: 'Wave 2',
    phonicsFocus: 'Diphthongs & variant vowels (oi/oy, ou/ow, oo, au/aw)',
    grammarFocus: 'Comparative & superlative adjectives (-er, -est)',
    scienceWorldLink: 'Forces & Movement: friction, gravity, rolling',
    mathLink: 'Measuring length in cm and metres',
    vocabTarget: 14, sentencesTarget: 7,
  },
  {
    unitId: 'L2-U19', level: 'explorer', order: 19, title: 'Word Changes', wave: 'Wave 2',
    phonicsFocus: 'Inflectional endings (-s, -es, -ed, -ing), doubling & silent-e drop',
    grammarFocus: 'Past tense regular verbs (-ed) & common irregulars',
    scienceWorldLink: 'Weather & Seasons: monsoon, summer, winter',
    mathLink: 'Telling time to the hour and half-hour',
    vocabTarget: 14, sentencesTarget: 7,
  },
  {
    unitId: 'L2-U20', level: 'explorer', order: 20, title: 'Word Combinations', wave: 'Wave 2',
    phonicsFocus: 'Compound words (sunlight, raincoat, bedroom, playground)',
    grammarFocus: 'Coordinating conjunctions (and, but, or)',
    scienceWorldLink: 'Sun, Moon & Daylight: sunrise, sunset, Moon shapes',
    mathLink: 'Equal groups (2s, 5s, 10s) — intro multiplication',
    vocabTarget: 14, sentencesTarget: 7,
  },
  {
    unitId: 'L2-U21', level: 'explorer', order: 21, title: 'Long Word Adventure', wave: 'Wave 3',
    phonicsFocus: 'Two- and three-syllable division (VC/CV, V/CV: rab-bit, ti-ger)',
    grammarFocus: 'Cause & effect with because and so',
    scienceWorldLink: 'The Water Cycle: evaporation, clouds, rain',
    mathLink: 'Pictographs & tally charts of Toy Shop sales',
    vocabTarget: 14, sentencesTarget: 7,
  },
  {
    unitId: 'L2-U22', level: 'explorer', order: 22, title: 'Grammar Garden', wave: 'Wave 3',
    phonicsFocus: 'Homophones & commonly confused words (see/sea, two/too/to)',
    grammarFocus: "Possessive nouns ('s) and possessive pronouns",
    scienceWorldLink: 'Nutrition & Healthy Choices: food groups & energy',
    mathLink: '3D shapes (cube, sphere, cylinder, cone)',
    vocabTarget: 14, sentencesTarget: 7,
  },
  {
    unitId: 'L2-U23', level: 'explorer', order: 23, title: 'Sentence Builders', wave: 'Wave 3',
    phonicsFocus: "Contractions (don't, can't, I'm, it's, we're) & apostrophes",
    grammarFocus: 'Expanding simple sentences with when, where, how',
    scienceWorldLink: 'Land, Water & Habitats: mountains, rivers, deserts',
    mathLink: 'Sharing equally (intro division) with toys',
    vocabTarget: 14, sentencesTarget: 7,
  },
  {
    unitId: 'L2-U24', level: 'explorer', order: 24, title: 'Story Masters', wave: 'Wave 3',
    phonicsFocus: 'Review of vowel teams, r-controlled vowels & multisyllabic words',
    grammarFocus: 'Sequencing & retelling (First, Next, After that, Finally)',
    scienceWorldLink: 'Simple Engineering & Design: building a paper bridge',
    mathLink: 'Multi-step Toy Shop word problems',
    vocabTarget: 14, sentencesTarget: 7,
  },

  /* --------------------------- Level 3 — Adventure (L3) --------------------------- */
  {
    unitId: 'L3-U25', level: 'adventurer', order: 25, title: 'Advanced Vowel Patterns', wave: 'Wave 2',
    phonicsFocus: 'Alternative long-vowel spellings (eigh, ey, ea, ear, air, are)',
    grammarFocus: 'Complex verb tenses (past, present, future with will)',
    scienceWorldLink: 'Matter & States: solids, liquids, gases, melting',
    mathLink: 'Place value to 1,000 (hundreds, tens, ones)',
    vocabTarget: 14, sentencesTarget: 7,
  },
  {
    unitId: 'L3-U26', level: 'adventurer', order: 26, title: 'Sound Explorers Plus', wave: 'Wave 2',
    phonicsFocus: 'Silent letters (kn, wr, gn, mb, gh) and soft c / soft g',
    grammarFocus: 'Irregular plurals (children, mice, teeth, leaves, feet)',
    scienceWorldLink: 'Light & Sound Waves: reflection, mirrors, pitch',
    mathLink: '3-digit addition & subtraction with regrouping',
    vocabTarget: 14, sentencesTarget: 7,
  },
  {
    unitId: 'L3-U27', level: 'adventurer', order: 27, title: 'Big Word Adventures', wave: 'Wave 1',
    phonicsFocus: 'Consonant-le syllables (-ble, -tle, -ple) & unstressed schwa',
    grammarFocus: 'Prepositional phrases of time and place',
    scienceWorldLink: 'Earth Materials & Soil: rocks, minerals, clay, humus',
    mathLink: 'Multiplication tables (2, 3, 4, 5, 10) in arrays',
    vocabTarget: 14, sentencesTarget: 7,
  },
  {
    unitId: 'L3-U28', level: 'adventurer', order: 28, title: 'Prefix Power', wave: 'Wave 1',
    phonicsFocus: 'Prefixes (un-, re-, pre-, dis-, mis-, non-) & meaning shifts',
    grammarFocus: 'Using prefixes to form antonyms & precise verbs',
    scienceWorldLink: 'Forces, Magnets & Motion: attraction & repulsion',
    mathLink: 'Division facts & inverse relationship',
    vocabTarget: 14, sentencesTarget: 7,
  },
  {
    unitId: 'L3-U29', level: 'adventurer', order: 29, title: 'Suffix Magic', wave: 'Wave 1',
    phonicsFocus: 'Suffixes (-ful, -less, -ly, -er, -or, -ness, -ment) & y-to-i rule',
    grammarFocus: 'Turning adjectives into adverbs (-ly) & abstract nouns',
    scienceWorldLink: 'Plant Pollination & Seed Dispersal',
    mathLink: 'Fractions of shapes & sets (1/2, 1/3, 1/4, 3/4)',
    vocabTarget: 14, sentencesTarget: 7,
  },
  {
    unitId: 'L3-U30', level: 'adventurer', order: 30, title: 'Pronoun Power', wave: 'Wave 2',
    phonicsFocus: 'Subject, object, possessive, and reflexive pronouns',
    grammarFocus: 'Pronoun-antecedent agreement across paragraphs',
    scienceWorldLink: 'Ecosystems & Food Chains: producers & consumers',
    mathLink: 'Measuring mass (g/kg) and volume (ml/L)',
    vocabTarget: 14, sentencesTarget: 7,
  },
  {
    unitId: 'L3-U31', level: 'adventurer', order: 31, title: 'Describing the World', wave: 'Wave 2',
    phonicsFocus: 'Greek/Latin roots intro (tele, micro, bio, aqua, geo)',
    grammarFocus: 'Sensory adjectives, manner adverbs & similes',
    scienceWorldLink: 'Weather Patterns & Climate: wind speed, rain gauges',
    mathLink: 'Telling time to 5 minutes & elapsed time',
    vocabTarget: 14, sentencesTarget: 7,
  },
  {
    unitId: 'L3-U32', level: 'adventurer', order: 32, title: 'Sentence Creators', wave: 'Wave 3',
    phonicsFocus: 'Subordinating conjunctions (because, although, if, while, since)',
    grammarFocus: 'Compound & complex sentences; fixing run-ons',
    scienceWorldLink: 'Sun, Moon & Earth Patterns: rotation, Moon phases',
    mathLink: 'Money transactions: change from ₹500/₹1,000',
    vocabTarget: 14, sentencesTarget: 7,
  },
  {
    unitId: 'L3-U33', level: 'adventurer', order: 33, title: 'Story Architects', wave: 'Wave 3',
    phonicsFocus: 'Dialogue punctuation (speech marks, commas, said-synonyms)',
    grammarFocus: 'Narrative arc (opening, problem, climax, resolution)',
    scienceWorldLink: 'Animal Life Cycles & Metamorphosis',
    mathLink: 'Bar graphs, line plots & data comparison',
    vocabTarget: 14, sentencesTarget: 7,
  },
  {
    unitId: 'L3-U34', level: 'adventurer', order: 34, title: 'Information Detectives', wave: 'Pilot Package',
    phonicsFocus: 'Multisyllabic academic words & -tion / -sion suffixes',
    grammarFocus: "Evidence-based frames ('According to...', 'The evidence shows...')",
    scienceWorldLink: 'Conservation & Environment: solar energy, erosion, recycling',
    mathLink: 'Perimeter & area of rectangular Toy Shop displays',
    vocabTarget: 15, sentencesTarget: 8,
  },
  {
    unitId: 'L3-U35', level: 'adventurer', order: 35, title: 'Poetry Playground', wave: 'Wave 3',
    phonicsFocus: 'Figurative language: alliteration, onomatopoeia, rhythm, stanzas',
    grammarFocus: 'Expressive reading aloud (pacing, pausing, tone)',
    scienceWorldLink: 'Sound & Music Engineering: string length & resonance',
    mathLink: 'Number patterns, odd/even rules & logic puzzles',
    vocabTarget: 14, sentencesTarget: 7,
  },
  {
    unitId: 'L3-U36', level: 'adventurer', order: 36, title: 'Young Scientists', wave: 'Wave 3',
    phonicsFocus: 'Cumulative mastery of multisyllabic decoding & affixes',
    grammarFocus: 'Formal explanation & opinion (Claim -> Evidence -> Reasoning)',
    scienceWorldLink: 'Engineering Investigation: water filter / wind catcher',
    mathLink: 'Capstone Toy Shop budget & inventory challenge',
    vocabTarget: 14, sentencesTarget: 7,
  },
];

/** The production roadmap: what is launch-ready now, and what is queued behind it. */
export const WAVES: readonly RolloutWaveInfo[] = [
  {
    wave: 'Pilot Package',
    units: ['L1-U02', 'L2-U15', 'L3-U34'],
    vocab: 44, sentences: 23, stories: 6, scenes: 36,
    status: 'Launch-Ready Draft',
  },
  {
    wave: 'Wave 1',
    units: ['L1-U01', 'L1-U04', 'L1-U05', 'L2-U13', 'L2-U16', 'L2-U17', 'L3-U27', 'L3-U28', 'L3-U29'],
    vocab: 127, sentences: 62, stories: 18, scenes: 108,
    status: 'Queued Next',
  },
  {
    wave: 'Wave 2',
    units: [
      'L1-U03', 'L1-U06', 'L1-U07', 'L1-U08',
      'L2-U14', 'L2-U18', 'L2-U19', 'L2-U20',
      'L3-U25', 'L3-U26', 'L3-U30', 'L3-U31',
    ],
    vocab: 168, sentences: 84, stories: 24, scenes: 144,
    status: 'Planned',
  },
  {
    wave: 'Wave 3',
    units: [
      'L1-U09', 'L1-U10', 'L1-U11', 'L1-U12',
      'L2-U21', 'L2-U22', 'L2-U23', 'L2-U24',
      'L3-U32', 'L3-U33', 'L3-U35', 'L3-U36',
    ],
    vocab: 167, sentences: 84, stories: 24, scenes: 144,
    status: 'Planned',
  },
];

/** Look up one unit. */
export function unitById(unitId: string): CurriculumUnit | undefined {
  return UNITS.find((u) => u.unitId === unitId);
}

/** Every unit of one level, in programme order. */
export function unitsForLevel(level: CurriculumLevel): CurriculumUnit[] {
  return UNITS.filter((u) => u.level === level);
}

/** Every unit in one production wave, in programme order. */
export function unitsInWave(wave: RolloutWave): CurriculumUnit[] {
  return UNITS.filter((u) => u.wave === wave);
}

/** The level a unit belongs to, or undefined. */
export function levelOfUnit(unitId: string): CurriculumLevel | undefined {
  return unitById(unitId)?.level;
}
