import data from '../data/game-battles.json';
import { MISSION_TYPES } from './field/compile';
import { battleFor, withHard } from './field/difficulty';
import type { FieldSiteFile, MissionFile } from './field/schema';

type Battle = Extract<FieldSiteFile, { kind: 'battle' }>;
type Named = { id: number; name: string };

/** One difficulty of a battle as the client's own files hold it. Enemies are `[enemy, level]`, missions `[type, argument]`. */
export interface GameBattleSide {
  id: number;
  level: number;
  score: number;
  waves: [enemy: number, level: number][][];
  missions: [type: number, argument: number][];
}

export interface GameBattle extends GameBattleSide {
  stage: number;
  hard?: GameBattleSide;
}

/**
 * The battles of one `config_bq_<kind>_<number>_data.bin`, a table that ships inside the app, with the enemies
 * its `config_ep_` twin gives each wave. See docs/game-battles.md for the columns.
 */
export interface GameBattleFile {
  file: string;
  kind: string;
  number: number;
  battles: GameBattle[];
}

export const GAME_BATTLE_FILES = data as unknown as GameBattleFile[];

export interface BattleNames {
  characters: readonly Named[];
  abilities: readonly Named[];
}

/** A client mission as the field file writes it, or null for a kind the file has no word for. */
export function missionFromGame([type, argument]: [number, number], names: BattleNames): MissionFile | null {
  switch (type) {
    case MISSION_TYPES.no_kos: return { no_kos: true };
    case MISSION_TYPES.within_turns: return argument > 0 ? { within_turns: argument } : null;
    case MISSION_TYPES.breaks: return argument > 0 ? { breaks: argument } : null;
    case MISSION_TYPES.no_breaks_taken: return { no_breaks_taken: true };
    case MISSION_TYPES.use_summon: return { use_summon: true };
    case MISSION_TYPES.in_party: {
      const character = names.characters.find((row) => row.id === argument);
      return character ? { in_party: character.id, label: character.name } : null;
    }
    case MISSION_TYPES.use_ability: {
      const ability = names.abilities.find((row) => row.id === argument);
      return ability ? { use_ability: ability.id, label: ability.name } : null;
    }
    default: return null;
  }
}

/** The side's missions, each keeping the reward already written in its slot. A kind that cannot be written leaves the slot as it was. */
function missionsFrom(side: GameBattleSide, old: Battle['missions'], names: BattleNames): Battle['missions'] {
  return old.map((before, slot) => {
    const mission = side.missions[slot] && missionFromGame(side.missions[slot], names);
    if (!mission || mission === 'no_kos') return before;
    const reward = before === 'no_kos' ? undefined : before.reward;
    return reward === undefined ? mission : { ...mission, reward };
  }) as Battle['missions'];
}

const wavesFrom = (side: GameBattleSide): Battle['waves'] => side.waves.map((wave) => wave.map(([enemy, level]) => ({ enemy, level })));

/**
 * Give a battle the stage, enemies, goal score and missions of one of the client's battles, on Normal and,
 * where the client has it, Hard. Its name, rewards and everything else stay as they are.
 */
export function fillBattle(site: Battle, battle: GameBattle, names: BattleNames): Battle {
  const normal = battleFor(site, 'normal');
  const next: Battle = {
    ...site,
    stage_id: battle.stage,
    waves: wavesFrom(battle),
    goal_score: battle.score,
    missions: missionsFrom(battle, normal.missions, names),
  };
  if (!battle.hard) return next;
  const hard = battleFor(next, 'hard');
  return withHard(next, {
    ...hard,
    waves: wavesFrom(battle.hard),
    goal_score: battle.hard.score,
    missions: missionsFrom(battle.hard, battleFor(site, 'hard').missions, names),
  });
}
