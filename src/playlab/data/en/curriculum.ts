import { SKILL_PREREQUISITES } from '../../lib/adaptive';
import type { DifficultyLevel, DifficultyRung, SkillId } from '../../types/learning';

/** The metadata every shipped item carries, all four fields filled in. */
export interface ItemMeta {
  level: DifficultyLevel;
  skill: SkillId;
  difficulty: DifficultyRung;
  prerequisites: SkillId[];
}

/** Tag an item. Its prerequisites are the skill's own (see SKILL_PREREQUISITES), so the data and the engine cannot disagree. */
export function tag(level: DifficultyLevel, skill: SkillId, difficulty: DifficultyRung): ItemMeta {
  return { level, skill, difficulty, prerequisites: [...SKILL_PREREQUISITES[skill]] };
}
