export type FieldSiteKind = 'cutscene' | 'battle' | 'path' | 'treasure' | 'gate' | 'stairs';

export interface FieldReward {
  item_type: number;
  item_id: number;
  item_num: number;
}

export interface FieldMission {
  /** Index into MessageData_QuestMissionText. */
  type: number;
  arg: number;
  description: string;
  reward: FieldReward | null;
}

export interface FieldEnemy {
  /** battle_enemy_id. Stats come from mst_enemy_level at enemy_id * 1000 + level. */
  enemy: number;
  level: number;
}

export interface FieldBattle {
  /** A co-op quest: the client offers Host or Guest before it starts (battle_info can_online). */
  online?: boolean;
  /** Enemies in each wave. The wave count is the quest's "Battles" figure. */
  waves: readonly (readonly FieldEnemy[])[];
  breakBonus: number;
  goalScore: number;
  scoreReward: FieldReward | null;
  missions: readonly [FieldMission, FieldMission, FieldMission];
  clearBonus: readonly FieldReward[];
  /** Paid once, on the clear that first has every mission (bar the score one) achieved. */
  completeBonus?: readonly FieldReward[];
  /** What every clear gives: the Items of the game's Results screen. */
  items: readonly FieldReward[];
  exp: number;
  gil: number;
  /** The Enhancement of the game's Results screen, 0 when unset. Which value the client reads it from is not known. */
  enhancement: number;
  /**
   * battle_stage.quest_battle_id, 1 when unset. While it is 301 and UI tutorial
   * 18 is unseen, the solo spawn (0x5401c0) leaves party slots 1 and 2 empty
   * until 351 is cleared; 1-1's wave-3 script then spawns Vivi and Rem there.
   */
  questBattleId?: number;
  /** battle_info.difficulty, 1 when unset. Thought to be the quest list's "Quest LV"; not verified on device. */
  difficulty?: number;
  /** battle_info.is_strong_enemy: the map draws the gold helmet hex instead of the silver one. */
  strongEnemy?: boolean;
  /** Battle background: loads client model S<stageId>Model; 1 when unset. See docs/stages.md. */
  stageId?: number;
  /** Side quests (quest_type 5) draw a green helmet on the map instead of silver. */
  sideQuest?: boolean;
}

export interface FieldSite {
  questId: number;
  name: string;
  kind: FieldSiteKind;
  beforeTalk: number;
  /**
   * Hex grid: y grows southward and even columns sit half a cell south of odd
   * ones (the client's adjacency test at 0x49bd20).
   */
  hexX: number;
  hexY: number;
  /** Which of the field's maps the hex is on. */
  hexZ: number;
  /** The site appears once this quest is cleared; null means from the start. Undefined is not chosen yet, in an unfinished map. */
  revealedBy: number | null | undefined;
  /** Character id from MessageData_Character drawn on the hex, or -1. On stairs it is the FieldMap_Hex sprite instead. */
  charaIcon: number;
  /** field_quest symbol_label: 1 draws a Torsion (the game's vortex) one hex above (a site's `torsion`), -1 nothing. */
  symbolLabel: number;
  battle?: FieldBattle;
  /** What first watching a cutscene gives: the original's Initial Clear Bonus. */
  clearBonus?: readonly FieldReward[];
  /** A treasure chest's contents, granted on its first clear. */
  treasure?: readonly FieldReward[];
  /** The character who joins the account when this cutscene is first watched (the `ally` in its `clear_bonus`). */
  joins?: number;
  /** Map quest_type, when it is not the kind's usual one. */
  questType?: number;
  /** Quest ids that must all be cleared before a gate opens. The gate is not among them. */
  opensWhen?: readonly number[];
  /** Where stairs take the party: the client's warp_x, warp_y and warp_z. */
  warpTo?: { x: number; y: number; level: number };
}
