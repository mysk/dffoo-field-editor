import { adjacent, sameCell, stranded, type Hex } from './hex';
import { leaksPastGate, visibleWhenGateOpens } from './gates';
import { compileFieldFile, type CompiledFile } from './compile';
import { readDraft } from './draft';
import { fieldFor } from './difficulty';
import { rewardKind, type CutsceneRewardFile, fieldFileSchema, type MissionFile, type RewardFile, type FieldFile } from './schema';
import { upgradeField } from './upgrade';

export interface NameTables {
  characters: ReadonlyMap<number, string>;
  enemies: ReadonlyMap<number, string>;
  abilities: ReadonlyMap<number, string>;
  summons: ReadonlyMap<number, string>;
  talks: ReadonlyMap<number, string>;
  stages: ReadonlySet<number>;
  items: ReadonlyMap<string, string>;
}

export interface FieldProblem {
  file: string;
  /** Names sites by kind and hex. The editor gives out quest ids itself and never shows them. */
  message: string;
  /** x, y and level of the hex to show for it. */
  hex?: [number, number, number];
  /** Every hex it is about, when there are several. The editor selects them together. */
  hexes?: [number, number, number][];
}

type Site = CompiledFile['sites'][number];

const at = (site: Site): [number, number, number] => [site.hexX, site.hexY, site.hexZ ?? 0];

/** A site as messages name it: "Battle at 4, 5", or "Battle at 4, 5 on Map 2". */
function placeName(kind: string, [x, y, level]: readonly [number, number, number]): string {
  return `${kind[0].toUpperCase()}${kind.slice(1)} at ${x}, ${y}${level ? ` on Map ${level + 1}` : ''}`;
}

const place = (site: Site): string => placeName(site.kind, at(site));

/** Inside a sentence: "battle at 4, 5". */
const inText = (name: string): string => name[0].toLowerCase() + name.slice(1);

const list = (names: string[]): string => names.map(inText).join('; ');

interface Expanded {
  file: string;
  fieldId: number;
  compiled: CompiledFile;
}

function itemKey(type: number, id: number): string {
  return `${type}:${id}`;
}

function rewardIds(reward: RewardFile): { type: number; id: number } {
  if ('gems' in reward) return { type: 99, id: 2 };
  if ('gil' in reward) return { type: 99, id: 1 };
  return { type: reward.item_type, id: reward.item_id };
}

/** The kinds a list gives more than once, other than items. The game never gives gems, gil or an ally twice. */
function repeatedRewards(rewards: readonly CutsceneRewardFile[] = []): string[] {
  const kinds = rewards.map(rewardKind);
  return (['gems', 'gil', 'ally'] as const)
    .filter((kind) => kinds.indexOf(kind) !== kinds.lastIndexOf(kind))
    .map((kind) => (kind === 'ally' ? 'an ally' : kind));
}

function missionRewards(mission: MissionFile): RewardFile[] {
  if (mission !== 'no_kos' && 'reward' in mission && mission.reward) return [mission.reward];
  return [];
}

export function checkFields(
  files: readonly { name: string; data: unknown }[],
  names: NameTables | null,
): FieldProblem[] {
  const problems: FieldProblem[] = [];
  const expanded: Expanded[] = [];
  const questFiles = new Map<number, { file: string; place: string }>();

  for (const file of files) {
    const parsed = fieldFileSchema.safeParse(upgradeField(file.data));
    const draft = readDraft(file.data, '(file)');
    if (!parsed.success) {
      for (const issue of parsed.error.issues) {
        const site = 'file' in draft && issue.path[0] === 'sites' ? draft.file.sites[Number(issue.path[1])] : undefined;
        if (!site) {
          problems.push({ file: file.name, message: `${issue.path.join('.') || '(file)'}: ${issue.message}` });
          continue;
        }
        const hex: [number, number, number] = [...(site.kind === 'path' ? site.hexes[0] : site.hex), site.level ?? 0];
        const key = issue.path.slice(2).join('.').replaceAll('_', ' ');
        const where = key === 'name' || key === 'opens when' ? '' : `${key}: `;
        problems.push({ file: file.name, hex, message: `${placeName(site.kind, hex)}: ${where}${issue.message}` });
      }
    }
    // A file with only blanks left to fill in still gets every other check, so the list is complete.
    if ('errors' in draft) continue;
    const data = draft.file;
    const compiled = compileFieldFile(data);
    expanded.push({ file: file.name, fieldId: data.field, compiled });
    for (const site of compiled.sites) {
      const { questId } = site;
      const previous = questFiles.get(questId);
      if (previous) {
        problems.push({ file: file.name, hex: at(site), message: `${place(site)} has the same quest id as the ${inText(previous.place)}${previous.file === file.name ? '' : ` in ${previous.file}`}. Delete one and place it again.` });
      } else {
        questFiles.set(questId, { file: file.name, place: place(site) });
      }
      if (questId === fieldClearMarker(data.field)) {
        problems.push({
          file: file.name,
          hex: at(site),
          message: `${place(site)} has the quest id the game keeps for clearing the chapter. Delete it and place it again.`,
        });
      }
    }
    for (const site of data.sites) {
      if (site.kind !== 'cutscene' && site.kind !== 'battle' && site.kind !== 'treasure') continue;
      const hex: [number, number, number] = [...site.hex, site.level ?? 0];
      const name = placeName(site.kind, hex);
      for (const kind of repeatedRewards(site.kind === 'treasure' ? site.treasure : site.clear_bonus)) {
        problems.push({ file: file.name, hex, message: `${name} gives ${kind} twice; only items can repeat` });
      }
      if (site.kind === 'treasure') continue;
      for (const kind of repeatedRewards(site.kind === 'battle' ? site.hard?.clear_bonus : undefined)) {
        problems.push({ file: file.name, hex, message: `Hard: ${name} gives ${kind} twice; only items can repeat` });
      }
      if (site.kind === 'cutscene' && !site.before_talk) {
        problems.push({ file: file.name, hex, message: `${name}: choose which cutscene plays` });
      }
      if (site.revealed_by === null && site.goal) {
        problems.push({ file: file.name, hex, message: `${name} is both the start and the goal; a site can only be one` });
      }
      if (site.kind === 'battle' && site.strong_enemy && site.side_quest) {
        problems.push({ file: file.name, hex, message: `${name} is both a strong enemy and a side quest; a battle can only be one` });
      }
    }
    if (names) {
      const normal = referenceProblems(file.name, data, names);
      const shared = new Set(normal.map((problem) => problem.message));
      problems.push(...normal);
      // Hard shares the map, so only what its own battle values add is reported again.
      for (const problem of referenceProblems(file.name, fieldFor(data, 'hard'), names)) {
        if (!shared.has(problem.message)) problems.push({ file: problem.file, message: `Hard: ${problem.message}` });
      }
    }
  }

  const byField = new Map<number, Expanded[]>();
  for (const entry of expanded) {
    const group = byField.get(entry.fieldId) ?? [];
    group.push(entry);
    byField.set(entry.fieldId, group);
  }
  for (const group of byField.values()) {
    problems.push(...fieldProblems(group));
  }
  return problems;
}

/** A compiled site as a map cell, with where it leads when it is stairs. */
function cellOf(site: Site): Hex & { id: number; to?: Hex } {
  return { id: site.questId, x: site.hexX, y: site.hexY, level: site.hexZ, to: site.warpTo };
}

function fieldProblems(group: Expanded[]): FieldProblem[] {
  const problems: FieldProblem[] = [];
  const file = group.map((entry) => entry.file).join(', ');
  const sites = group.flatMap((entry) => entry.compiled.sites);
  if (sites.length === 0) return problems;
  const starts = sites.filter((site) => site.revealedBy === null);
  if (starts.length !== 1) {
    problems.push({ file, message: starts.length ? `The map has ${starts.length} starts; it needs one` : 'The map has no start. Tick Start on its first cutscene or battle.' });
  }
  const goals = group.map((entry) => entry.compiled.goalQuestId).filter((id) => id !== null);
  if (goals.length !== 1) {
    problems.push({ file, message: goals.length ? `The map has ${goals.length} goals; it needs one` : 'The map has no goal. Tick Goal on its last cutscene or battle.' });
  }
  const byId = new Map(sites.map((site) => [site.questId, site]));
  const name = (id: number): string => {
    const site = byId.get(id);
    return site ? place(site) : 'A deleted site';
  };
  const hexes = new Map<string, Site[]>();
  for (const site of sites) {
    const key = `${site.hexX},${site.hexY}${site.hexZ ? ` on map ${site.hexZ + 1}` : ''}`;
    const group = hexes.get(key) ?? [];
    group.push(site);
    hexes.set(key, group);
  }
  for (const occupants of hexes.values()) {
    if (occupants.length < 2) continue;
    problems.push({ file, hex: at(occupants[1]), message: `${place(occupants[1])} shares its hex with a ${occupants[0].kind}` });
  }
  const known = new Set(sites.map((site) => site.questId));
  // Hexes with no reveal chosen are one problem a map, however many there are: they are set together.
  const open = new Map<number, Site[]>();
  for (const site of sites) {
    if (site.revealedBy !== undefined) continue;
    open.set(site.hexZ, [...(open.get(site.hexZ) ?? []), site]);
  }
  for (const [level, waiting] of [...open].sort((a, b) => a[0] - b[0])) {
    const where = level ? ` on Map ${level + 1}` : '';
    problems.push({
      file,
      hex: at(waiting[0]),
      hexes: waiting.map(at),
      message: waiting.length === 1
        ? `${place(waiting[0])} has no Revealed By yet`
        : `${waiting.length} hexes${where} have no Revealed By yet`,
    });
  }
  // The same goes for hexes left behind when what revealed them was deleted.
  const orphaned = new Map<string, Site[]>();
  for (const site of sites) {
    if (site.revealedBy == null || known.has(site.revealedBy)) continue;
    const key = `${site.revealedBy} ${site.hexZ}`;
    orphaned.set(key, [...(orphaned.get(key) ?? []), site]);
  }
  for (const left of orphaned.values()) {
    const where = left[0].hexZ ? ` on Map ${left[0].hexZ + 1}` : '';
    problems.push({
      file,
      hex: at(left[0]),
      hexes: left.map(at),
      message: left.length === 1
        ? `${place(left[0])}: what revealed it was deleted. Choose another under Revealed By.`
        : `${left.length} hexes${where}, the first at ${left[0].hexX}, ${left[0].hexY}: what revealed them was deleted. Choose another under Revealed By.`,
    });
  }
  for (const site of sites) {
    if (site.revealedBy != null && byId.get(site.revealedBy)?.kind === 'path') {
      problems.push({ file, hex: at(site), message: `${place(site)} is revealed by a path, and a path reveals nothing. Choose another under Revealed By.` });
    }
    if (site.warpTo) {
      const to = site.warpTo;
      if (sameCell(to, cellOf(site))) problems.push({ file, hex: at(site), message: `${place(site)} lead nowhere. Pick a hex for them.` });
      else if (!sites.some((other) => sameCell(to, cellOf(other)))) {
        problems.push({ file, hex: at(site), message: `${place(site)} lead to ${to.x}, ${to.y} on Map ${to.level + 1}, which is empty` });
      }
    }
    if (site.kind !== 'gate') continue;
    const listed = new Set<number>();
    for (const cond of site.opensWhen ?? []) {
      if (cond === site.questId) {
        problems.push({ file, hex: at(site), message: `${place(site)} waits on itself` });
      } else if (listed.has(cond)) {
        problems.push({ file, hex: at(site), message: `${place(site)} lists the ${inText(name(cond))} twice` });
      } else if (!known.has(cond)) {
        problems.push({ file, hex: at(site), message: `${place(site)} waits on something that was deleted. Remove it under Opens when cleared.` });
      }
      listed.add(cond);
    }
  }
  const seen = new Set<number>();
  const visit = (questId: number, stack: number[]): void => {
    if (stack.includes(questId)) {
      problems.push({ file, hex: byId.has(questId) ? at(byId.get(questId)!) : undefined, message: `These wait on each other, so none can appear: ${list([...stack, questId].map(name))}` });
      return;
    }
    if (seen.has(questId)) return;
    seen.add(questId);
    const site = sites.find((entry) => entry.questId === questId);
    if (site?.revealedBy != null) visit(site.revealedBy, [...stack, questId]);
    for (const cond of site?.opensWhen ?? []) visit(cond, [...stack, questId]);
  };
  for (const site of sites) visit(site.questId, []);
  if (starts.length === 1) {
    const lost = stranded(sites.map(cellOf), starts[0].questId);
    if (lost.length) {
      problems.push({ file, hex: at(byId.get(lost[0])!), message: `Not connected to the start: ${list(lost.map(name))}` });
    }
    for (const revealer of sites) {
      if (!sites.some((site) => site.revealedBy === revealer.questId)) continue;
      if (revealer.kind === 'gate') {
        for (const [site, neighbour] of leaksPastGate(sites, revealer, adjacent)) {
          problems.push({
            file,
            hex: at(byId.get(site)!),
            message: `${name(site)} is behind the ${inText(place(revealer))} but touches the ${inText(name(neighbour))}, so it shows before the gate opens`,
          });
        }
      }
      // An open gate stays as a hex, so its sites may touch it, its chain or any condition's chain.
      // Otherwise only hexes on the revealer's own chain are sure to be showing; other branches depend on play order.
      let visible = sites;
      if (revealer.kind === 'gate') visible = visibleWhenGateOpens(sites, revealer);
      else {
        const chain = new Set<number>();
        for (let id: number | null = revealer.questId; id !== null && !chain.has(id); id = byId.get(id)?.revealedBy ?? null) chain.add(id);
        visible = sites.filter((site) => site.revealedBy === null || (site.revealedBy !== undefined && chain.has(site.revealedBy)));
      }
      const lost = stranded(visible.map(cellOf), starts[0].questId)
        .filter((id) => byId.get(id)?.revealedBy === revealer.questId);
      if (lost.length) {
        problems.push({
          file,
          hex: at(byId.get(lost[0])!),
          message: `Clearing the ${inText(place(revealer))} reveals hexes that touch nothing already showing: ${list(lost.map(name))}`,
        });
      }
    }
  }
  return problems;
}

function referenceProblems(file: string, field: FieldFile, names: NameTables): FieldProblem[] {
  const problems: FieldProblem[] = [];
  const expect = (kind: string, id: number, table: ReadonlyMap<number, string>, label?: string) => {
    if (table.size === 0) return;
    const found = table.get(id);
    if (!found) problems.push({ file, message: `${kind} ${id} is not in the resources` });
    else if (label !== undefined && found !== label) {
      problems.push({ file, message: `${kind} ${id} is ${found}, not ${label}` });
    }
  };
  for (const site of field.sites) {
    if (site.kind === 'path' || site.kind === 'gate' || site.kind === 'stairs') continue;
    if (site.kind !== 'treasure' && site.grants_summon) expect('summon', site.grants_summon, names.summons);
    if (site.kind === 'cutscene' && site.before_talk) expect('talk', site.before_talk, names.talks);
    if (site.kind === 'cutscene') {
      for (const reward of site.clear_bonus ?? []) {
        if ('ally' in reward) expect('character', reward.ally, names.characters);
        else checkReward(file, reward, names, problems);
      }
    }
    if (site.kind !== 'battle') continue;
    if (site.stage_id !== undefined && names.stages.size > 0 && !names.stages.has(site.stage_id)) {
      problems.push({ file, message: `stage ${site.stage_id} is not in the resources` });
    }
    for (const wave of site.waves) {
      for (const enemy of wave) expect('enemy', enemy.enemy, names.enemies);
    }
    for (const mission of site.missions) {
      if (mission !== 'no_kos' && 'in_party' in mission) expect('character', mission.in_party, names.characters, mission.label);
      if (mission !== 'no_kos' && 'use_ability' in mission) expect('ability', mission.use_ability, names.abilities, mission.label);
      for (const reward of missionRewards(mission)) checkReward(file, reward, names, problems);
    }
    if (site.score_reward) checkReward(file, site.score_reward, names, problems);
    for (const reward of site.clear_bonus ?? []) checkReward(file, reward, names, problems);
    for (const reward of site.items ?? []) checkReward(file, reward, names, problems);
  }
  for (const site of field.sites) {
    if (site.kind !== 'treasure') continue;
    for (const reward of site.treasure) checkReward(file, reward, names, problems);
  }
  return problems;
}

function checkReward(file: string, reward: RewardFile, names: NameTables, problems: FieldProblem[]): void {
  if (names.items.size === 0) return;
  const { type, id } = rewardIds(reward);
  if (!names.items.has(itemKey(type, id))) {
    problems.push({ file, message: `item type ${type} id ${id} is not in the resources` });
  }
}

/** Field-clear marker. Must match questIdForField in catalog.ts, and content must not use it. */
export function fieldClearMarker(fieldId: number): number {
  return fieldId * 100 + 99;
}

export function itemKeyOf(type: number, id: number): string {
  return itemKey(type, id);
}
