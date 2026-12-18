import { z } from 'zod';

export const itemSchema = z.object({
  item_type: z.number().int(),
  item_id: z.number().int(),
  num: z.number().int().positive(),
}).strict();

export const rewardSchema = z.union([
  z.object({ gems: z.number().int().positive() }).strict(),
  z.object({ gil: z.number().int().positive() }).strict(),
  itemSchema,
]);

/**
 * What a cutscene can give. An ally is one of its rewards: the chapter map works through them in order, and opens
 * NEW ALLY for one of item type 4, whose id is the character (libDelta 0x4D5920).
 */
export const cutsceneRewardSchema = z.union([rewardSchema, z.object({ ally: z.number().int().positive() }).strict()]);

const provenance = {
  notes: z.string().optional(),
  sources: z.array(z.string()).optional(),
};

const missionObject = {
  /** Null is no reward. Left out means 20 gems, as older maps were saved. */
  reward: rewardSchema.nullable().optional(),
  ...provenance,
};

export const missionSchema = z.union([
  z.literal('no_kos'),
  z.object({ no_kos: z.literal(true), ...missionObject }).strict(),
  z.object({ within_turns: z.number().int().positive(), ...missionObject }).strict(),
  z.object({ breaks: z.number().int().positive(), ...missionObject }).strict(),
  z.object({ no_breaks_taken: z.literal(true), ...missionObject }).strict(),
  z.object({ use_summon: z.literal(true), ...missionObject }).strict(),
  z.object({
    in_party: z.number().int().positive(),
    label: z.string().min(1),
    ...missionObject,
  }).strict(),
  z.object({
    use_ability: z.number().int().positive(),
    label: z.string().min(1),
    ...missionObject,
  }).strict(),
]);

const hexSchema = z.tuple([z.number().int(), z.number().int()]);

/**
 * Which of the field's maps a site is on, 0 when left out. Sent as field_quest hex_z: the client keeps each
 * level's quests apart (0x4b2f74) and draws the painting of the level the party is on (0x4b6b9c).
 */
const levelSchema = z.number().int().positive().optional();

/**
 * The quest id of what makes a site appear. Left out, it is not chosen yet: the map is unfinished, and the editor
 * lists it as a problem. A path is never named here, because a path reveals nothing.
 */
const revealSchema = z.number().int().optional();

const placed = {
  quest_id: z.number().int(),
  hex: hexSchema,
  level: levelSchema,
  /** Null is the start, which shows from the beginning. Only a cutscene or a battle can be it. */
  revealed_by: z.number().int().nullable().optional(),
  before_talk: z.number().int().nonnegative().optional(),
  grants_summon: z.number().int().positive().optional(),
  goal: z.literal(true).optional(),
  /**
   * A Torsion, the game's swirling vortex (_EffInterface effect 201), drawn one hex above this site and shown from
   * the chapter's start, through the mist. Sent as field_quest symbol_label 1 (0x4C1E80).
   */
  torsion: z.literal(true).optional(),
  ...provenance,
};

/**
 * The client shows a cutscene under its talk-event title, so a cutscene carries no name.
 */
export const cutsceneSchema = z
  .object({
    kind: z.literal('cutscene'),
    ...placed,
    /** What first watching it gives, in the order the game shows it: the original's Initial Clear Bonus and Ally. */
    clear_bonus: z.array(cutsceneRewardSchema).optional(),
  })
  .strict();

/**
 * What a battle's difficulty decides: its enemies, targets and rewards. Where it sits on the map, what
 * reveals it, its name and its stage are the same on Normal and Hard.
 */
const battleContent = {
  waves: z.array(z.array(z.object({ enemy: z.number().int().positive(), level: z.number().int().positive() }).strict()).min(1)).min(1),
  goal_score: z.number().int().nonnegative(),
  /** Null is no reward. */
  score_reward: rewardSchema.nullable(),
  missions: z.tuple([missionSchema, missionSchema, missionSchema]),
  clear_bonus: z.array(rewardSchema).optional(),
  break_bonus: z.number().int().nonnegative().optional(),
  /**
   * What every clear gives, as the game's Results screen lists it after a battle: Items, Gil, Enhancement and EXP.
   * Left out, a battle gives no items and no Enhancement, and the field's or the game server's own EXP and gil.
   */
  items: z.array(itemSchema).optional(),
  exp: z.number().int().nonnegative().optional(),
  gil: z.number().int().nonnegative().optional(),
  enhancement: z.number().int().nonnegative().optional(),
};

export const BATTLE_CONTENT_KEYS = ['waves', 'goal_score', 'score_reward', 'missions', 'clear_bonus', 'break_bonus', 'items', 'exp', 'gil', 'enhancement'] as const satisfies readonly (keyof typeof battleContent)[];

/** Hard's own values for a battle. Anything left out is the same as on Normal. */
export const hardBattleSchema = z.object(battleContent).partial().strict();

export const battleSchema = z
  .object({
    kind: z.literal('battle'),
    ...placed,
    name: z.string().min(1, 'a battle needs a name'),
    strong_enemy: z.literal(true).optional(),
    side_quest: z.literal(true).optional(),
    stage_id: z.number().int().nonnegative().optional(),
    quest_battle_id: z.number().int().optional(),
    ...battleContent,
    hard: hardBattleSchema.optional(),
  })
  .strict();

export const treasureSchema = z
  .object({
    kind: z.literal('treasure'),
    quest_id: z.number().int(),
    name: z.string().optional(),
    hex: hexSchema,
    level: levelSchema,
    revealed_by: revealSchema,
    treasure: z.array(rewardSchema).min(1),
    quest_type: z.number().int().optional(),
    ...provenance,
  })
  .strict();

export const pathSchema = z
  .object({
    kind: z.literal('path'),
    hexes: z.array(hexSchema).min(1),
    level: levelSchema,
    first_quest_id: z.number().int(),
    revealed_by: revealSchema,
    ...provenance,
  })
  .strict();

/** A hex that vanishes, and reveals what it was holding back, once every quest in `opens_when` is cleared. */
export const gateSchema = z
  .object({
    kind: z.literal('gate'),
    quest_id: z.number().int(),
    hex: hexSchema,
    level: levelSchema,
    revealed_by: revealSchema,
    opens_when: z.array(z.number().int()).min(1, 'choose what has to be cleared to open it'),
    ...provenance,
  })
  .strict();

/**
 * Stairs that take the party to another hex, usually on another of the field's maps. `to` is x, y and level: the
 * client's warp_point of warp_x, warp_y and warp_z (0x4b17f4). `direction` picks which of the game's two stairs is drawn.
 */
export const stairsSchema = z
  .object({
    kind: z.literal('stairs'),
    quest_id: z.number().int(),
    hex: hexSchema,
    level: levelSchema,
    revealed_by: revealSchema,
    direction: z.enum(['up', 'down']),
    to: z.tuple([z.number().int(), z.number().int(), z.number().int().nonnegative()]),
    ...provenance,
  })
  .strict();

export const siteSchema = z.discriminatedUnion('kind', [cutsceneSchema, battleSchema, treasureSchema, pathSchema, gateSchema, stairsSchema]);

export const worldSchema = z
  .object({
    param_x: z.number().int(),
    param_y: z.number().int(),
    cloud_x: z.number().int(),
    cloud_y: z.number().int(),
    name_x: z.number().int(),
    name_y: z.number().int(),
    touch_x: z.number().int(),
    touch_y: z.number().int(),
    touch_w: z.number().int().positive(),
    touch_h: z.number().int().positive(),
    cond_field_id: z.number().int().nonnegative(),
    continent_tex: z.number().int().nonnegative(),
    hide_cloud_tex: z.number().int().nonnegative(),
  })
  .strict();

export const defaultsSchema = z
  .object({
    break_bonus: z.number().int().nonnegative().optional(),
    exp: z.number().int().nonnegative().optional(),
    gil: z.number().int().nonnegative().optional(),
    quest_battle_id_offset: z.number().int().optional(),
  })
  .strict();

export const fieldFileSchema = z
  .object({
    $schema: z.string().optional(),
    field: z.number().int().positive(),
    world: worldSchema.optional(),
    defaults: defaultsSchema.optional(),
    sites: z.array(siteSchema),
  })
  .strict();

export type FieldFile = z.infer<typeof fieldFileSchema>;
export type FieldSiteFile = z.infer<typeof siteSchema>;
export type RewardFile = z.infer<typeof rewardSchema>;
export type ItemFile = z.infer<typeof itemSchema>;
export type CutsceneRewardFile = z.infer<typeof cutsceneRewardSchema>;
export type MissionFile = z.infer<typeof missionSchema>;

export function rewardKind(reward: CutsceneRewardFile): 'gems' | 'gil' | 'ally' | 'item' {
  return 'gems' in reward ? 'gems' : 'gil' in reward ? 'gil' : 'ally' in reward ? 'ally' : 'item';
}

/** The character a cutscene makes an ally, if it does. The map shows their head on its hex. */
export function allyOf(site: FieldSiteFile): number | undefined {
  if (site.kind !== 'cutscene') return undefined;
  for (const reward of site.clear_bonus ?? []) if ('ally' in reward) return reward.ally;
  return undefined;
}
