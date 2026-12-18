import type { FieldBattle, FieldMission, FieldReward, FieldSite } from './field-content';
import { fieldFor, type Difficulty } from './difficulty';
import { allyOf, fieldFileSchema, type CutsceneRewardFile, type MissionFile, type RewardFile, type FieldFile, type FieldSiteFile } from './schema';
import { upgradeField } from './upgrade';

export interface WorldLayout {
  param_x: number;
  param_y: number;
  cloud_x: number;
  cloud_y: number;
  name_x: number;
  name_y: number;
  touch_x: number;
  touch_y: number;
  touch_w: number;
  touch_h: number;
  cond_field_id: number;
  continent_tex: number;
  hide_cloud_tex: number;
}

export interface CompiledField {
  fieldId: number;
  world: WorldLayout | null;
  sites: FieldSite[];
  goalQuestId: number | null;
}

export interface FieldCatalog {
  fields: Map<number, CompiledField>;
  joins: ReadonlyMap<number, number>;
  summons: ReadonlyMap<number, number>;
}

/** What a battle gives when its file does not say. 4 EXP and 28 gil are what the game's first battle shows on its Results screen. */
export const FALLBACK = { breakBonus: 450, exp: 4, gil: 28, questBattleOffset: 50 };

/** The item type a reward names a character by. The client opens NEW ALLY for it (libDelta 0x4D5920). */
const ALLY_ITEM_TYPE = 4;

export function rewardFromFile(file: CutsceneRewardFile): FieldReward {
  if ('gems' in file) return { item_type: 99, item_id: 2, item_num: file.gems };
  if ('gil' in file) return { item_type: 99, item_id: 1, item_num: file.gil };
  if ('ally' in file) return { item_type: ALLY_ITEM_TYPE, item_id: file.ally, item_num: 1 };
  return { item_type: file.item_type, item_id: file.item_id, item_num: file.num };
}

/** The mission kinds a field file can name, and the mission_type the client expects for each. */
export const MISSION_TYPES = { no_kos: 2, within_turns: 3, breaks: 4, no_breaks_taken: 5, in_party: 8, use_summon: 10, use_ability: 28 } as const;

/** What a mission pays when its file does not mention a reward. Null in the file is no reward. */
const UNWRITTEN_MISSION_REWARD: RewardFile = { gems: 20 };

/** A mission's reward as written, or null when it has none. */
export function missionReward(file: MissionFile): RewardFile | null {
  return file === 'no_kos' || file.reward === undefined ? UNWRITTEN_MISSION_REWARD : file.reward;
}

export function missionFromFile(file: MissionFile): FieldMission {
  const written = missionReward(file);
  const reward = written && rewardFromFile(written);
  if (file === 'no_kos' || 'no_kos' in file) {
    return {
      type: MISSION_TYPES.no_kos,
      arg: 0,
      description: 'Clear without any KOs',
      reward,
    };
  }
  if ('within_turns' in file) {
    return {
      type: MISSION_TYPES.within_turns,
      arg: file.within_turns,
      description: `Clear within ${file.within_turns} turns`,
      reward,
    };
  }
  if ('breaks' in file) {
    return {
      type: MISSION_TYPES.breaks,
      arg: file.breaks,
      description: `Inflict ${file.breaks} or more Breaks`,
      reward,
    };
  }
  if ('no_breaks_taken' in file) {
    return { type: MISSION_TYPES.no_breaks_taken, arg: 0, description: 'Clear without taking any Breaks', reward };
  }
  if ('use_summon' in file) {
    return { type: MISSION_TYPES.use_summon, arg: 0, description: 'Use a summon', reward };
  }
  if ('in_party' in file) {
    return {
      type: MISSION_TYPES.in_party,
      arg: file.in_party,
      description: `Have ${file.label} in your party`,
      reward,
    };
  }
  return {
    type: MISSION_TYPES.use_ability,
    arg: file.use_ability,
    description: `Use ${file.label}`,
    reward,
  };
}

function battleFromSite(site: Extract<FieldSiteFile, { kind: 'battle' }>, offset: number): FieldBattle {
  const battle: FieldBattle = {
    waves: site.waves.map((wave) => wave.map((enemy) => ({ enemy: enemy.enemy, level: enemy.level }))),
    breakBonus: site.break_bonus ?? FALLBACK.breakBonus,
    goalScore: site.goal_score,
    scoreReward: site.score_reward && rewardFromFile(site.score_reward),
    missions: [missionFromFile(site.missions[0]), missionFromFile(site.missions[1]), missionFromFile(site.missions[2])],
    clearBonus: (site.clear_bonus ?? []).map((entry) => rewardFromFile(entry)),
    items: (site.items ?? []).map((entry) => rewardFromFile(entry)),
    exp: site.exp ?? FALLBACK.exp,
    gil: site.gil ?? FALLBACK.gil,
    enhancement: site.enhancement ?? 0,
    questBattleId: site.quest_battle_id ?? site.quest_id - offset,
  };
  if (site.stage_id !== undefined) battle.stageId = site.stage_id;
  if (site.strong_enemy) battle.strongEnemy = true;
  if (site.side_quest) battle.sideQuest = true;
  return battle;
}

/** The API quest_type of stairs, native type 9: a tap takes the party to the quest on its warp_point hex (0x492ea8). */
const STAIRS_QUEST_TYPE = 8;

/** FieldMap_Hex sprites. Stairs draw the one their chara_icon_id names, or 24 without one (0xde0164). */
const STAIRS_SPRITE = { down: 24, up: 25 } as const;

export interface CompiledFile {
  fieldId: number;
  world: WorldLayout | null;
  sites: FieldSite[];
  goalQuestId: number | null;
  joins: Map<number, number>;
  summons: Map<number, number>;
}

/** The field as one difficulty plays it. Hard is Normal's map with each battle's `hard` values laid over it. */
export function compileFieldFile(authored: FieldFile, difficulty: Difficulty = 'normal'): CompiledFile {
  const file = fieldFor(authored, difficulty);
  const offset = file.defaults?.quest_battle_id_offset ?? FALLBACK.questBattleOffset;
  const sites: FieldSite[] = [];
  const joins = new Map<number, number>();
  const summons = new Map<number, number>();
  let goalQuestId: number | null = null;
  for (const site of file.sites) {
    if (site.kind === 'path') {
      site.hexes.forEach(([hexX, hexY], index) => {
        sites.push({
          questId: site.first_quest_id + index,
          name: '',
          kind: 'path',
          beforeTalk: 0,
          hexX,
          hexY,
          hexZ: site.level ?? 0,
          revealedBy: site.revealed_by,
          charaIcon: -1,
          symbolLabel: -1,
        });
      });
      continue;
    }
    if (site.kind === 'gate') {
      sites.push({
        questId: site.quest_id,
        name: '',
        kind: 'gate',
        beforeTalk: 0,
        hexX: site.hex[0],
        hexY: site.hex[1],
        hexZ: site.level ?? 0,
        revealedBy: site.revealed_by,
        charaIcon: -1,
        symbolLabel: -1,
        opensWhen: site.opens_when,
      });
      continue;
    }
    if (site.kind === 'stairs') {
      sites.push({
        questId: site.quest_id,
        name: '',
        kind: 'stairs',
        beforeTalk: 0,
        hexX: site.hex[0],
        hexY: site.hex[1],
        hexZ: site.level ?? 0,
        revealedBy: site.revealed_by,
        charaIcon: STAIRS_SPRITE[site.direction],
        symbolLabel: -1,
        questType: STAIRS_QUEST_TYPE,
        warpTo: { x: site.to[0], y: site.to[1], level: site.to[2] },
      });
      continue;
    }
    if (site.kind === 'treasure') {
      const row: FieldSite = {
        questId: site.quest_id,
        name: site.name ?? '',
        kind: 'treasure',
        beforeTalk: 0,
        hexX: site.hex[0],
        hexY: site.hex[1],
        hexZ: site.level ?? 0,
        revealedBy: site.revealed_by,
        charaIcon: -1,
        symbolLabel: -1,
        treasure: site.treasure.map((entry) => rewardFromFile(entry)),
      };
      if (site.quest_type !== undefined) row.questType = site.quest_type;
      sites.push(row);
      continue;
    }
    const ally = allyOf(site);
    const row: FieldSite = {
      questId: site.quest_id,
      name: site.kind === 'battle' ? site.name : '',
      kind: site.kind,
      beforeTalk: site.before_talk ?? 0,
      hexX: site.hex[0],
      hexY: site.hex[1],
      hexZ: site.level ?? 0,
      revealedBy: site.revealed_by,
      charaIcon: ally ?? -1,
      symbolLabel: site.torsion ? 1 : -1,
    };
    if (site.kind === 'battle') row.battle = battleFromSite(site, offset);
    if (site.kind === 'cutscene' && site.clear_bonus) row.clearBonus = site.clear_bonus.map((entry) => rewardFromFile(entry));
    if (ally !== undefined) {
      row.joins = ally;
      joins.set(site.quest_id, ally);
    }
    if (site.grants_summon) summons.set(site.quest_id, site.grants_summon);
    if (site.goal) goalQuestId = site.quest_id;
    sites.push(row);
  }
  return {
    fieldId: file.field,
    world: file.world ?? null,
    sites,
    goalQuestId,
    joins,
    summons,
  };
}

export function parseFieldFile(data: unknown, filename: string): FieldFile {
  const parsed = fieldFileSchema.safeParse(upgradeField(data));
  if (!parsed.success) {
    const detail = parsed.error.issues
      .slice(0, 8)
      .map((issue) => `${issue.path.join('.') || '(file)'}: ${issue.message}`)
      .join('; ');
    throw new Error(`${filename} does not match the field schema: ${detail}`);
  }
  const open = parsed.data.sites.filter((site) => site.revealed_by === undefined).length;
  if (open) throw new Error(`${filename} is unfinished: ${open} of its sites have no revealed_by`);
  return parsed.data;
}
