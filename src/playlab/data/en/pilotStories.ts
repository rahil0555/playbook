import type { DifficultyLevel, DifficultyRung, SkillId, StoryScene } from '../../types/learning';
import { tag } from './curriculum';

/**
 * The 6 pilot stories (36 scenes): one decodable and one read-aloud story for each level
 * (L1-U02 My Home, L2-U15 Magic E, L3-U34 Information Detectives).
 *
 * WHY A SEPARATE EXPORT FROM `englishStories`
 * The story screen plays `englishStories` as one reel (and its tests assert that reel), so the pilot stories ship as a
 * curriculum catalogue: full scripts, scene art ids, per-scene illustration briefs and a per-scene interactive target,
 * ready to be promoted into the reel story-by-story as gating allows.
 *
 * TARGETS
 * The engine spells a target with Magic Letters, so a target must appear in its sentence exactly once and start lowercase.
 * The scripts below are the pilot scripts verbatim. In a few scenes the script's own suggested target repeats inside that
 * scene ("This door and our chairs ... this door", "a blue cape ... the cape", "a red cube! Inside the cube"), the scene's word
 * is not the script's word ("shone" for shine, "energy" for solar), or the suggested target is capitalised mid-sentence
 * ("Raindrops"): those scenes carry another word that appears exactly once in the same script as their target. The
 * vocabulary item itself is still taught in the word catalogue and questioned in Match & Play.
 *
 * Hints never spell the word out: they describe it, so asking for help still leaves the child the decoding work.
 */

type SceneRow = {
  storyId: string;
  unitId: string;
  title: string;
  storyType: 'decodable' | 'read-aloud';
  level: DifficultyLevel;
  sceneNumber: number;
  skill: SkillId;
  difficulty: DifficultyRung;
  sentence: string;
  target: string;
  hint: string;
  asset: string;
  visual: string;
};

const scenes: SceneRow[] = [
  /* -------- Story 1 · L1-U02-STR-01 · Starter · Decodable · Sam and the Red Mat -------- */
  { storyId: 'L1-U02-STR-01', unitId: 'L1-U02', title: 'Sam and the Red Mat', storyType: 'decodable', level: 'starter', sceneNumber: 1, skill: 'fluency', difficulty: 1, sentence: 'Sam has a red mat.', target: 'mat', hint: 'It is spread on the floor and you walk on it.', asset: 'img_l1_u02_s1_sc1.png', visual: 'Small boy Sam unrolling a bright red woven mat on a sunny living room floor.' },
  { storyId: 'L1-U02-STR-01', unitId: 'L1-U02', title: 'Sam and the Red Mat', storyType: 'decodable', level: 'starter', sceneNumber: 2, skill: 'comprehension', difficulty: 1, sentence: 'Tim the cat sits on the mat.', target: 'cat', hint: 'A soft pet that says meow.', asset: 'img_l1_u02_s1_sc2.png', visual: 'Ginger cat Tim trotting onto the red mat and curling up.' },
  { storyId: 'L1-U02-STR-01', unitId: 'L1-U02', title: 'Sam and the Red Mat', storyType: 'decodable', level: 'starter', sceneNumber: 3, skill: 'fluency', difficulty: 2, sentence: 'Sam is at the tap. Drip, drip in the pot!', target: 'pot', hint: 'Water boils inside this deep round vessel.', asset: 'img_l1_u02_s1_sc3.png', visual: 'Sam walking into the kitchen where a silver tap drips into a steel pot.' },
  { storyId: 'L1-U02-STR-01', unitId: 'L1-U02', title: 'Sam and the Red Mat', storyType: 'decodable', level: 'starter', sceneNumber: 4, skill: 'comprehension', difficulty: 2, sentence: 'Sam shuts the tap. No drip!', target: 'shuts', hint: 'Sam turns the handle until the water stops.', asset: 'img_l1_u02_s1_sc4.png', visual: 'Sam turning the tap handle tightly shut with both hands.' },
  { storyId: 'L1-U02-STR-01', unitId: 'L1-U02', title: 'Sam and the Red Mat', storyType: 'decodable', level: 'starter', sceneNumber: 5, skill: 'fluency', difficulty: 2, sentence: 'Sam gets a cup. Dad has a pan.', target: 'cup', hint: 'You drink warm milk from it.', asset: 'img_l1_u02_s1_sc5.png', visual: 'Sam holding a yellow cup of milk beside a cooking pan on the counter.' },
  { storyId: 'L1-U02-STR-01', unitId: 'L1-U02', title: 'Sam and the Red Mat', storyType: 'decodable', level: 'starter', sceneNumber: 6, skill: 'comprehension', difficulty: 3, sentence: 'Sam and Tim nap on the red mat.', target: 'nap', hint: 'What you do with your eyes closed at rest time.', asset: 'img_l1_u02_s1_sc6.png', visual: 'Sam sitting beside Tim the cat on the red mat, smiling.' },

  /* ----- Story 2 · L1-U02-STR-02 · Starter · Read-Aloud · Who Built Our Cosy Home? ----- */
  { storyId: 'L1-U02-STR-02', unitId: 'L1-U02', title: 'Who Built Our Cosy Home?', storyType: 'read-aloud', level: 'starter', sceneNumber: 1, skill: 'comprehension', difficulty: 2, sentence: "Raindrops tap-tap-tap on the window! 'Grandma,' asks Anya, 'why does the rain get inside our home?'", target: 'window', hint: 'The glass you look through to see outside.', asset: 'img_l1_u02_s2_sc1.png', visual: 'Anya and her grandmother looking around their warm home during light rain outside.' },
  { storyId: 'L1-U02-STR-02', unitId: 'L1-U02', title: 'Who Built Our Cosy Home?', storyType: 'read-aloud', level: 'starter', sceneNumber: 2, skill: 'fluency', difficulty: 2, sentence: "Grandma points up. 'Our roof is made of baked clay tiles, and our walls are strong brick. They keep wind and rain outside!'", target: 'roof', hint: 'The top cover of a house that keeps the sun out.', asset: 'img_l1_u02_s2_sc2.png', visual: 'Cutaway view showing clay roof tiles and sturdy brick walls keeping rain out.' },
  { storyId: 'L1-U02-STR-02', unitId: 'L1-U02', title: 'Who Built Our Cosy Home?', storyType: 'read-aloud', level: 'starter', sceneNumber: 3, skill: 'comprehension', difficulty: 2, sentence: "Anya knocks on the front door. Knock, knock! 'This door and our chairs are made of hard wood from trees,' says Grandma.", target: 'front', hint: 'The side of the house that faces the street.', asset: 'img_l1_u02_s2_sc3.png', visual: 'Anya touching a smooth wooden table and wooden front door.' },
  { storyId: 'L1-U02-STR-02', unitId: 'L1-U02', title: 'Who Built Our Cosy Home?', storyType: 'read-aloud', level: 'starter', sceneNumber: 4, skill: 'fluency', difficulty: 3, sentence: 'In the kitchen, pots and spoons shine brightly. They are made of metal so they do not melt when Dad cooks hot food.', target: 'metal', hint: 'Shiny material that does not burn in a hot kitchen.', asset: 'img_l1_u02_s2_sc4.png', visual: 'Kitchen shelf showing shiny steel pots, spoons, and brass vessels.' },
  { storyId: 'L1-U02-STR-02', unitId: 'L1-U02', title: 'Who Built Our Cosy Home?', storyType: 'read-aloud', level: 'starter', sceneNumber: 5, skill: 'comprehension', difficulty: 3, sentence: 'In the bedroom, the rug, towel, and pillow are woven from soft cotton cloth. Imagine sleeping on a brick pillow—ouch!', target: 'cotton', hint: 'The soft plant cloth your clothes are made of.', asset: 'img_l1_u02_s2_sc5.png', visual: 'Anya hugging a fluffy cotton pillow and soft woven rug in her bedroom.' },
  { storyId: 'L1-U02-STR-02', unitId: 'L1-U02', title: 'Who Built Our Cosy Home?', storyType: 'read-aloud', level: 'starter', sceneNumber: 6, skill: 'fluency', difficulty: 3, sentence: 'Every part of a home has a smart job—hard brick to protect us, shiny metal to cook, and soft cloth to keep us cosy.', target: 'brick', hint: 'The hard block that walls are built from.', asset: 'img_l1_u02_s2_sc6.png', visual: 'Anya drawing a picture of her house with labels for roof, door, and rug.' },

  /* -------- Story 3 · L2-U15-STR-01 · Explorer · Decodable · Jake's Magic Cape -------- */
  { storyId: 'L2-U15-STR-01', unitId: 'L2-U15', title: "Jake's Magic Cape", storyType: 'decodable', level: 'explorer', sceneNumber: 1, skill: 'fluency', difficulty: 2, sentence: 'Jake woke up and saw a blue cape on his desk. Beside the cape was a small white note.', target: 'note', hint: 'A short written message someone left for you.', asset: 'img_l2_u15_s1_sc1.png', visual: 'Jake finding a folded note next to a shiny blue cape on his bedroom desk.' },
  { storyId: 'L2-U15-STR-01', unitId: 'L2-U15', title: "Jake's Magic Cape", storyType: 'decodable', level: 'explorer', sceneNumber: 2, skill: 'comprehension', difficulty: 3, sentence: "Jake read the note: 'Ride your bike to the lake. Find a flat stone and a red cube in the shade!'", target: 'bike', hint: 'A two-wheeled thing you pedal to go fast.', asset: 'img_l2_u15_s1_sc2.png', visual: 'Close-up of the note reading: Find the cube by the lake!' },
  { storyId: 'L2-U15-STR-01', unitId: 'L2-U15', title: "Jake's Magic Cape", storyType: 'decodable', level: 'explorer', sceneNumber: 3, skill: 'fluency', difficulty: 2, sentence: 'Jake tied on his cape and rode his bike fast. The wind made his blue cape wave like a kite!', target: 'kite', hint: 'It flies on a string in the wind.', asset: 'img_l2_u15_s1_sc3.png', visual: 'Jake pedalling his bicycle along a park path with his blue cape fluttering.' },
  { storyId: 'L2-U15-STR-01', unitId: 'L2-U15', title: "Jake's Magic Cape", storyType: 'decodable', level: 'explorer', sceneNumber: 4, skill: 'comprehension', difficulty: 3, sentence: 'At the lake, Jake stood in the cool shade of a huge tree. He lifted a flat grey stone.', target: 'tree', hint: 'It has a trunk, branches and leaves.', asset: 'img_l2_u15_s1_sc4.png', visual: 'Jake kneeling under a wide shady tree beside a calm blue lake, lifting a flat grey stone.' },
  { storyId: 'L2-U15-STR-01', unitId: 'L2-U15', title: "Jake's Magic Cape", storyType: 'decodable', level: 'explorer', sceneNumber: 5, skill: 'fluency', difficulty: 2, sentence: 'Under the stone sat a shiny red cube! Inside the cube was a sweet lime cake.', target: 'cake', hint: 'You cut it on a birthday and share it.', asset: 'img_l2_u15_s1_sc5.png', visual: 'Jake holding up a small red wooden cube with a smiley face drawn on it.' },
  { storyId: 'L2-U15-STR-01', unitId: 'L2-U15', title: "Jake's Magic Cape", storyType: 'decodable', level: 'explorer', sceneNumber: 6, skill: 'comprehension', difficulty: 3, sentence: "'Happy birthday, Jake!' smiled Maya from behind the tree. It was a treasure hunt game!", target: 'hunt', hint: 'A search for something hidden.', asset: 'img_l2_u15_s1_sc6.png', visual: 'Jake sharing the lime cake with his sister Maya by the lake.' },

  /* ----- Story 4 · L2-U15-STR-02 · Explorer · Read-Aloud · Why Does My Shadow Chase Me? ----- */
  { storyId: 'L2-U15-STR-02', unitId: 'L2-U15', title: 'Why Does My Shadow Chase Me?', storyType: 'read-aloud', level: 'explorer', sceneNumber: 1, skill: 'comprehension', difficulty: 2, sentence: 'At eight in the morning, Aarav looked down and gasped. His shadow was twice as tall as he was!', target: 'eight', hint: 'The number after seven.', asset: 'img_l2_u15_s2_sc1.png', visual: 'Aarav walking to school at 8:00 AM with a giant long shadow stretching ahead.' },
  { storyId: 'L2-U15-STR-02', unitId: 'L2-U15', title: 'Why Does My Shadow Chase Me?', storyType: 'read-aloud', level: 'explorer', sceneNumber: 2, skill: 'fluency', difficulty: 3, sentence: "Light from the Sun travels in straight lines. Because Aarav's body is opaque, light cannot pass through him—leaving a dark patch behind him.", target: 'opaque', hint: 'A word meaning light cannot pass through it.', asset: 'img_l2_u15_s2_sc2.png', visual: "Diagram showing sunlight rays traveling in straight lines and hitting Aarav's body." },
  { storyId: 'L2-U15-STR-02', unitId: 'L2-U15', title: 'Why Does My Shadow Chase Me?', storyType: 'read-aloud', level: 'explorer', sceneNumber: 3, skill: 'comprehension', difficulty: 3, sentence: 'At noon, the Sun shone high overhead. Aarav looked down—his giant shadow had shrunk into a tiny puddle under his shoes!', target: 'puddle', hint: 'A small pool of water on the ground.', asset: 'img_l2_u15_s2_sc3.png', visual: 'Aarav standing in the playground at 12:30 PM noon with a tiny shadow under his shoes.' },
  { storyId: 'L2-U15-STR-02', unitId: 'L2-U15', title: 'Why Does My Shadow Chase Me?', storyType: 'read-aloud', level: 'explorer', sceneNumber: 4, skill: 'fluency', difficulty: 3, sentence: 'In science class, Aarav tested objects with a torch. Clear glass let light pass straight through, while a wooden bat blocked the light completely.', target: 'glass', hint: 'You can see through it, and it breaks easily.', asset: 'img_l2_u15_s2_sc4.png', visual: 'Aarav holding up a clear glass bottle (no shadow) next to a wooden cricket bat (dark shadow).' },
  { storyId: 'L2-U15-STR-02', unitId: 'L2-U15', title: 'Why Does My Shadow Chase Me?', storyType: 'read-aloud', level: 'explorer', sceneNumber: 5, skill: 'comprehension', difficulty: 3, sentence: "At five in the evening, the Sun sat low in the west. Aarav's long shadow stretched out again—this time on his other side!", target: 'stretched', hint: 'What a shadow does when it gets longer and longer.', asset: 'img_l2_u15_s2_sc5.png', visual: 'Aarav walking home at 5:00 PM with a long shadow stretching behind him.' },
  { storyId: 'L2-U15-STR-02', unitId: 'L2-U15', title: 'Why Does My Shadow Chase Me?', storyType: 'read-aloud', level: 'explorer', sceneNumber: 6, skill: 'fluency', difficulty: 3, sentence: 'Before bed, Aarav used his lamp to make flying bird shadows on the wall. Wherever there is light and something to block it, shadows come out to play!', target: 'wall', hint: 'The flat side of a room you hang a picture on.', asset: 'img_l2_u15_s2_sc6.png', visual: 'Aarav making a bird shadow puppet on his bedroom wall using a bedside lamp.' },

  /* ---- Story 5 · L3-U34-STR-01 · Adventure · Decodable · The Lake Station Investigation ---- */
  { storyId: 'L3-U34-STR-01', unitId: 'L3-U34', title: 'The Lake Station Investigation', storyType: 'decodable', level: 'adventurer', sceneNumber: 1, skill: 'fluency', difficulty: 3, sentence: 'Diya and Rohan arrived at the Lake Nature Station. Their mission was to find why the shore water had turned muddy.', target: 'muddy', hint: 'What water looks like after soil is mixed in.', asset: 'img_l3_u34_s1_sc1.png', visual: 'Twin detectives Diya and Rohan standing beside a lakeside nature station with clipboards.' },
  { storyId: 'L3-U34-STR-01', unitId: 'L3-U34', title: 'The Lake Station Investigation', storyType: 'decodable', level: 'adventurer', sceneNumber: 2, skill: 'comprehension', difficulty: 3, sentence: 'First, they inspected the northern bank. Without tree roots to anchor the ground, rain caused severe soil erosion.', target: 'erosion', hint: 'The slow wearing away of soil by wind and water.', asset: 'img_l3_u34_s1_sc2.png', visual: 'Close-up of a bare, treeless bank where rainwater has carved gullies into loose soil.' },
  { storyId: 'L3-U34-STR-01', unitId: 'L3-U34', title: 'The Lake Station Investigation', storyType: 'decodable', level: 'adventurer', sceneNumber: 3, skill: 'fluency', difficulty: 3, sentence: 'Next, they spotted plastic wrappers near a drain. Litter and pollution were harming the reed habitat where frogs lived.', target: 'habitat', hint: 'The natural home of an animal or a plant.', asset: 'img_l3_u34_s1_sc3.png', visual: 'Storm drain pipe spilling crisp wrappers and plastic cups onto reeds near the water.' },
  { storyId: 'L3-U34-STR-01', unitId: 'L3-U34', title: 'The Lake Station Investigation', storyType: 'decodable', level: 'adventurer', sceneNumber: 4, skill: 'comprehension', difficulty: 3, sentence: 'The twins collected two water jars as evidence. Jar A was murky with mud, while Jar B from the grassy bank was crystal clear.', target: 'evidence', hint: 'Facts or clues that show something is true.', asset: 'img_l3_u34_s1_sc4.png', visual: 'Diya and Rohan comparing water samples in clear jars—one muddy, one crystal clear.' },
  { storyId: 'L3-U34-STR-01', unitId: 'L3-U34', title: 'The Lake Station Investigation', storyType: 'decodable', level: 'adventurer', sceneNumber: 5, skill: 'fluency', difficulty: 3, sentence: 'They shared a two-part solution with Ranger Rao: plant deep-rooted grasses to stop erosion, and fit mesh traps to catch litter.', target: 'solution', hint: 'A smart answer or way to fix a problem.', asset: 'img_l3_u34_s1_sc5.png', visual: 'Twins presenting a two-step poster (Plant Vetiver Grass, Install Drain Traps) to Ranger Rao.' },
  { storyId: 'L3-U34-STR-01', unitId: 'L3-U34', title: 'The Lake Station Investigation', storyType: 'decodable', level: 'adventurer', sceneNumber: 6, skill: 'comprehension', difficulty: 3, sentence: 'One month later, their smart decision worked. Clear water returned, and white egrets waded happily along the protected shore.', target: 'decision', hint: 'A choice you make after thinking carefully.', asset: 'img_l3_u34_s1_sc6.png', visual: 'One month later: lush green grass lining the bank, clear water, and egrets wading safely.' },

  /* -------- Story 6 · L3-U34-STR-02 · Adventure · Read-Aloud · Power from the Sun -------- */
  { storyId: 'L3-U34-STR-02', unitId: 'L3-U34', title: 'Power from the Sun', storyType: 'read-aloud', level: 'adventurer', sceneNumber: 1, skill: 'comprehension', difficulty: 3, sentence: 'Every morning, bright sunlight pours onto the roof of Vidya Bhavan School. For years, all that heat just warmed the concrete—until the school made an exciting decision.', target: 'concrete', hint: 'The hard grey stone-like material in a roof and a floor.', asset: 'img_l3_u34_s2_sc1.png', visual: 'Bright morning over a school in Hyderabad where technicians mount blue solar panels on the roof.' },
  { storyId: 'L3-U34-STR-02', unitId: 'L3-U34', title: 'Power from the Sun', storyType: 'read-aloud', level: 'adventurer', sceneNumber: 2, skill: 'fluency', difficulty: 3, sentence: 'Engineers installed thirty solar panels on the roof. Inside each panel are special silicon cells that catch sunlight and turn it directly into electrical energy!', target: 'panels', hint: 'The flat plates that catch sunlight on a roof.', asset: 'img_l3_u34_s2_sc2.png', visual: 'Cutaway diagram showing sunlight hitting silicon solar cells and flowing to classroom fans.' },
  { storyId: 'L3-U34-STR-02', unitId: 'L3-U34', title: 'Power from the Sun', storyType: 'read-aloud', level: 'adventurer', sceneNumber: 3, skill: 'comprehension', difficulty: 3, sentence: 'Unlike burning coal, which releases smoke and air pollution, solar energy makes electricity silently without dirtying the air we breathe.', target: 'pollution', hint: 'Smoke or waste that makes air and water dirty.', asset: 'img_l3_u34_s2_sc3.png', visual: 'Split comparison: smoky coal power plant on the left vs. silent rooftop solar panels on the right.' },
  { storyId: 'L3-U34-STR-02', unitId: 'L3-U34', title: 'Power from the Sun', storyType: 'read-aloud', level: 'adventurer', sceneNumber: 4, skill: 'fluency', difficulty: 3, sentence: 'On sunny afternoons, the panels generate more electricity than the classrooms need. Extra energy is stored in batteries so lights stay on even when clouds roll in.', target: 'batteries', hint: 'The boxes that store electricity for later.', asset: 'img_l3_u34_s2_sc4.png', visual: 'Classroom wall display showing a green digital meter counting kilowatt-hours saved.' },
  { storyId: 'L3-U34-STR-02', unitId: 'L3-U34', title: 'Power from the Sun', storyType: 'read-aloud', level: 'adventurer', sceneNumber: 5, skill: 'comprehension', difficulty: 3, sentence: 'Students became Energy Detectives too. Even with solar power, switching off fans in empty rooms helps conserve energy for the whole neighbourhood.', target: 'conserve', hint: 'To use something carefully so none of it is wasted.', asset: 'img_l3_u34_s2_sc5.png', visual: 'Students turning off classroom fans and lights during lunch break as Energy Monitors.' },
  { storyId: 'L3-U34-STR-02', unitId: 'L3-U34', title: 'Power from the Sun', storyType: 'read-aloud', level: 'adventurer', sceneNumber: 6, skill: 'fluency', difficulty: 3, sentence: 'By using a free, renewable resource from the sky, the school saved money, cleaned the air, and taught every student how science solves real-world problems.', target: 'resource', hint: 'Something from nature that people use, like water or sun.', asset: 'img_l3_u34_s2_sc6.png', visual: 'Evening view of school courtyard lamps glowing softly using stored solar energy.' },
];

/** The pilot scenes with the per-scene skill and rung attached. */
export const pilotStories: readonly StoryScene[] = scenes.map((scene) => ({
  id: `${scene.storyId}-S${scene.sceneNumber}`,
  sentence: scene.sentence,
  targets: [scene.target],
  hint: scene.hint,
  storyId: scene.storyId,
  unitId: scene.unitId,
  title: scene.title,
  sceneNumber: scene.sceneNumber,
  storyType: scene.storyType,
  sceneAsset: scene.asset,
  illustrationDescription: scene.visual,
  ...tag(scene.level, scene.skill, scene.difficulty),
}));

/** One entry per story: its title, type, scene count and the level it belongs to. */
export interface PilotStoryInfo {
  storyId: string;
  unitId: string;
  level: DifficultyLevel;
  title: string;
  storyType: 'decodable' | 'read-aloud';
  sceneCount: number;
}

/** Scene levels may be a numeric rung; pilot stories only ever use named levels. */
function isLevel(value: StoryScene['level']): value is DifficultyLevel {
  return value === 'starter' || value === 'explorer' || value === 'adventurer';
}

export const PILOT_STORY_LIST: readonly PilotStoryInfo[] = (() => {
  const byStory = new Map<string, PilotStoryInfo>();
  for (const scene of pilotStories) {
    const storyId = scene.storyId!;
    if (!isLevel(scene.level)) continue;
    const existing = byStory.get(storyId);
    if (existing) {
      byStory.set(storyId, { ...existing, sceneCount: existing.sceneCount + 1 });
      continue;
    }
    byStory.set(storyId, {
      storyId,
      unitId: scene.unitId!,
      level: scene.level,
      title: scene.title!,
      storyType: scene.storyType!,
      sceneCount: 1,
    });
  }
  return [...byStory.values()];
})();

/** The 6 pilot scenes of one story, in scene order. */
export function pilotScenesOf(storyId: string): StoryScene[] {
  return pilotStories
    .filter((scene) => scene.storyId === storyId)
    .sort((a, b) => (a.sceneNumber ?? 0) - (b.sceneNumber ?? 0));
}

/** The pilot stories of one level, in scene order within each story. */
export function pilotStoriesForLevel(level: DifficultyLevel): PilotStoryInfo[] {
  return PILOT_STORY_LIST.filter((story) => story.level === level);
}
