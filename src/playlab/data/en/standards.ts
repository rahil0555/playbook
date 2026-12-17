/**
 * Standards alignment crosswalk and the teacher co-design QA checklist.
 *
 * DATA ONLY. These tables let a teacher or partner see which external standard a strand covers, and what a unit
 * must pass before it ships. Nothing here changes how the app plays.
 */

/** The five strands the programme is organised around. */
export type StandardsStrand =
  | 'Oral Language, Listening & Speaking'
  | 'Phonological Awareness & Phonics'
  | 'Reading Fluency & Comprehension'
  | 'Grammar, Vocabulary & Writing'
  | 'Science & World Awareness';

export interface StandardsRow {
  strand: StandardsStrand;
  /** India: NCERT NCF-FS 2022 goal codes. */
  ncert: string;
  /** England: National Curriculum KS1. */
  ks1: string;
  /** US: Common Core ELA K-2. */
  ccss: string;
  /** US: Next Generation Science Standards K-2. */
  ngss: string;
}

/** One row per strand: the same learning, named by four different frameworks. */
export const STANDARDS_CROSSWALK: readonly StandardsRow[] = [
  {
    strand: 'Oral Language, Listening & Speaking',
    ncert: 'CG-9',
    ks1: 'Spoken Language (Y1–2)',
    ccss: 'SL.K–2.1 to SL.K–2.6',
    ngss: 'SEP-8',
  },
  {
    strand: 'Phonological Awareness & Phonics',
    ncert: 'CG-10',
    ks1: 'Word Reading (Y1–2)',
    ccss: 'RF.K–2.2 & RF.K–2.3',
    ngss: '—',
  },
  {
    strand: 'Reading Fluency & Comprehension',
    ncert: 'CG-11',
    ks1: 'Reading Comprehension (Y1–2)',
    ccss: 'RL.K–2.1 to RL.K–2.7 & RI.K–2.1 to RI.K–2.8',
    ngss: 'SEP-4 & SEP-6',
  },
  {
    strand: 'Grammar, Vocabulary & Writing',
    ncert: 'CG-10 & CG-12',
    ks1: 'Writing – Vocabulary, Grammar & Punctuation',
    ccss: 'L.K–2.1 to L.K–2.6 & W.K–2.1 to W.K–2.3',
    ngss: 'CCC-1 & CCC-2',
  },
  {
    strand: 'Science & World Awareness',
    ncert: 'CG-4, CG-5 & CG-6',
    ks1: 'KS1 Science Alignment',
    ccss: 'RI.K–2.3',
    ngss: 'K-PS2, K-LS1, K-ESS2, 1-PS4, 1-ESS1, 2-PS1, 2-LS2, 2-ESS2, K–2-ETS1',
  },
];

/** A rule a unit must pass before it is signed off for children. */
export interface QaRule {
  id: 'QA-1' | 'QA-2' | 'QA-3' | 'QA-4' | 'QA-5';
  name: string;
  rule: string;
}

/** The five teacher co-design verification rules. */
export const QA_RULES: readonly QaRule[] = [
  {
    id: 'QA-1',
    name: 'Decodability Audit',
    rule: 'Story Type 1 (Decodable) uses 100% taught graphemes or flagged tricky words.',
  },
  {
    id: 'QA-2',
    name: 'Cultural & Everyday Fit',
    rule: 'Familiar Indian & everyday context (mat, tap, pan, roti, dal, banyan, monsoon, bansuri, Hyderabad).',
  },
  {
    id: 'QA-3',
    name: 'Edu Spoken Prompts',
    rule: "Child understands and responds to Edu's voice prompts in <5 seconds without adult translation.",
  },
  {
    id: 'QA-4',
    name: 'Engagement & Joy',
    rule: 'High active participation with zero repetitive boredom within 15 minutes.',
  },
  {
    id: 'QA-5',
    name: '1-to-1 Visual Integrity',
    rule: 'Every vocabulary and story scene asset ID maps to a distinct, unambiguous illustration — zero generic placeholder icons reused across unrelated items.',
  },
];

/** Look up one QA rule. */
export function qaRule(id: QaRule['id']): QaRule | undefined {
  return QA_RULES.find((r) => r.id === id);
}
