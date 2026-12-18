import { fieldClearMarker } from './field/check';
import { formatField } from './field/format';
import { adjacent } from './field/hex';
import { allyOf, type FieldFile, type FieldSiteFile } from './field/schema';

export type Kind = FieldSiteFile['kind'];
/** x, y and the map it is on, 0 when left out. */
export type HexAt = [x: number, y: number, level?: number];

export const levelOf = (at: HexAt): number => at[2] ?? 0;

export const sameHex = (a: HexAt, b: HexAt): boolean => a[0] === b[0] && a[1] === b[1] && levelOf(a) === levelOf(b);

export const KINDS: { kind: Kind; label: string }[] = [
  { kind: 'cutscene', label: 'Cutscene' },
  { kind: 'battle', label: 'Battle' },
  { kind: 'treasure', label: 'Treasure' },
  { kind: 'path', label: 'Path' },
  { kind: 'gate', label: 'Gate' },
  { kind: 'stairs', label: 'Stairs' },
];

export function emptyField(field: number): FieldFile {
  return { $schema: 'https://mysk.github.io/field-editor/field.schema.json', field, sites: [] };
}

export function fieldFileName(field: number): string {
  return `field-${String(field).padStart(4, '0')}.json`;
}

/** Every quest id the file uses, with the hex it sits on. */
export function questHexes(file: FieldFile): { questId: number; hex: HexAt; site: number }[] {
  const rows: { questId: number; hex: HexAt; site: number }[] = [];
  file.sites.forEach((site, index) => {
    const on = ([x, y]: [number, number]): HexAt => [x, y, site.level ?? 0];
    if (site.kind === 'path') {
      site.hexes.forEach((hex, step) => rows.push({ questId: site.first_quest_id + step, hex: on(hex), site: index }));
    } else rows.push({ questId: site.quest_id, hex: on(site.hex), site: index });
  });
  return rows;
}

export function suggestId(file: FieldFile, taken: readonly number[] = []): number {
  // An id a deleted site left behind is not used again, or what followed that site would follow the new one.
  const named = file.sites.flatMap((site) => [site.revealed_by ?? 0, ...(site.kind === 'gate' ? site.opens_when : [])]);
  const ids = [...questHexes(file).map((row) => row.questId), ...named, ...taken];
  let next = (file.sites.length || taken.length ? Math.max(...ids) : file.field * 1000) + 1;
  if (next === fieldClearMarker(file.field)) next += 1;
  return next;
}

/** Index of the site on this hex, or -1. */
export function siteAt(file: FieldFile, at: HexAt): number {
  const [x, y] = at;
  return file.sites.findIndex((site) =>
    (site.level ?? 0) === levelOf(at)
    && (site.kind === 'path' ? site.hexes.some(([hexX, hexY]) => hexX === x && hexY === y) : site.hex[0] === x && site.hex[1] === y),
  );
}

/** Quests on the hexes next to this one, and any stairs that lead to it. */
function neighbours(file: FieldFile, at: HexAt) {
  const cell = ([x, y, level]: HexAt) => ({ x, y, level });
  return questHexes(file).filter((row) => {
    const site = file.sites[row.site];
    return adjacent(cell(at), cell(row.hex)) || (site.kind === 'stairs' && !sameHex(row.hex, at) && sameHex(site.to, at));
  });
}

/**
 * What a new site on this hex is taken to be revealed by: the newest thing next to it. A path reveals nothing, so
 * next to a path the new site is revealed with it. With nothing next to it, nothing is chosen.
 */
export function defaultReveal(file: FieldFile, at: HexAt): number | undefined {
  const near = neighbours(file, at);
  if (near.length === 0) return undefined;
  const newest = near.reduce((a, b) => (b.questId > a.questId ? b : a));
  const site = file.sites[newest.site];
  return site.kind === 'path' ? site.revealed_by : newest.questId;
}

/** The hexes on this map that appear together with this one: everything with the same reveal, chosen or not. */
export function revealedWith(file: FieldFile, at: HexAt): HexAt[] {
  const index = siteAt(file, at);
  if (index < 0) return [];
  const by = file.sites[index].revealed_by;
  return questHexes(file)
    .filter((row) => levelOf(row.hex) === levelOf(at) && file.sites[row.site].revealed_by === by)
    .map((row) => row.hex);
}

/** Kind and title, such as "Battle: Dark Forest Pt. 2" or "Path". */
export function siteLabel(file: FieldFile, siteIndex: number, talks: readonly { id: number; name: string }[]): string {
  const site = file.sites[siteIndex];
  if (!site) return '';
  switch (site.kind) {
    case 'cutscene': {
      const title = talks.find((talk) => talk.id === site.before_talk)?.name;
      return title ? `Cutscene: ${title}` : 'Cutscene';
    }
    case 'battle':
      return site.name.trim() ? `Battle: ${site.name}` : 'Battle (no name)';
    case 'treasure':
      return site.name ? `Treasure: ${site.name}` : 'Treasure';
    case 'gate':
      return 'Gate';
    case 'stairs':
      return site.direction === 'up' ? 'Stairs Up' : 'Stairs Down';
    default:
      return 'Path';
  }
}

/**
 * A gate condition as the game prints it under Requirements. Must match conditionKind in the
 * server's gameplay.ts: a cutscene that gives an ally reads "Make Cloud an ally".
 */
export function gateRequirement(
  file: FieldFile,
  questId: number,
  names: { talks: readonly { id: number; name: string }[]; characters: readonly { id: number; name: string }[] },
): string {
  const row = questHexes(file).find((entry) => entry.questId === questId);
  const site = row ? file.sites[row.site] : undefined;
  const ally = site && allyOf(site);
  if (ally !== undefined) {
    const name = names.characters.find((character) => character.id === ally)?.name;
    if (name) return `Make ${name} an ally`;
  }
  if (!row || !site) return 'Deleted';
  const where = `at ${row.hex[0]}, ${row.hex[1]}`;
  if (site.kind === 'cutscene') return `Clear ${names.talks.find((talk) => talk.id === site.before_talk)?.name ?? `cutscene ${where}`}`;
  if (site.kind === 'battle' || site.kind === 'treasure') return `Clear ${site.name || `${site.kind} ${where}`}`;
  return `Clear ${site.kind} ${where}`;
}

export function newSite(file: FieldFile, kind: Kind, at: HexAt): FieldSiteFile {
  const on: { hex: [number, number]; level?: number } = { hex: [at[0], at[1]], level: levelOf(at) || undefined };
  const questId = suggestId(file);
  const follows = defaultReveal(file, at);
  // A cutscene or battle set down away from everything is the start, while the map has none.
  const revealed = follows ?? (file.sites.some((site) => site.revealed_by === null) ? undefined : null);
  switch (kind) {
    case 'path':
      return { kind, hexes: [on.hex], level: on.level, first_quest_id: questId, revealed_by: follows };
    case 'treasure':
      return { kind, quest_id: questId, ...on, revealed_by: follows, treasure: [{ gil: 1000 }] };
    case 'gate':
      return { kind, quest_id: questId, ...on, revealed_by: follows, opens_when: [] };
    case 'stairs':
      // They lead to themselves until a destination is picked, which the checker reports.
      return { kind, quest_id: questId, ...on, revealed_by: follows, direction: 'down', to: [at[0], at[1], levelOf(at)] };
    case 'battle':
      return {
        kind, quest_id: questId, name: '', ...on, revealed_by: revealed,
        waves: [[{ enemy: 1, level: 1 }]], goal_score: 1000, score_reward: null,
        missions: [{ no_kos: true, reward: null }, { within_turns: 20, reward: null }, { breaks: 1, reward: null }],
      };
    default:
      return { kind: 'cutscene', quest_id: questId, ...on, revealed_by: revealed, before_talk: 0 };
  }
}

/**
 * Swap what is on a hex for another kind, keeping its quest id, reveal, name and notes. What reveals a hex does not
 * change with what is on it, except that the start becomes not chosen when the new kind cannot be the start.
 */
export function changeKind(file: FieldFile, at: HexAt, kind: Kind): FieldFile {
  const split = alone(file, at);
  const index = siteAt(split, at);
  if (index < 0 || split.sites[index].kind === kind) return file;
  const sites = split.sites.slice();
  sites[index] = retyped(split, sites[index], kind, at);
  return tidyPaths({ ...split, sites });
}

function retyped(file: FieldFile, site: FieldSiteFile, kind: Kind, at: HexAt): FieldSiteFile {
  const fresh = newSite(file, kind, at);
  const questId = site.kind === 'path' ? site.first_quest_id : site.quest_id;
  const follows = site.revealed_by ?? undefined;
  const name = site.kind === 'battle' || site.kind === 'treasure' ? site.name : undefined;
  const keep = { notes: site.notes, sources: site.sources };
  if (fresh.kind === 'path') return { ...fresh, ...keep, first_quest_id: questId, revealed_by: follows };
  if (fresh.kind === 'treasure') return { ...fresh, ...keep, quest_id: questId, name, revealed_by: follows };
  if (fresh.kind === 'stairs') {
    return { ...fresh, ...keep, quest_id: questId, revealed_by: follows };
  }
  if (fresh.kind === 'gate') {
    return {
      ...fresh,
      ...keep,
      quest_id: questId,
      revealed_by: follows,
      opens_when: site.kind === 'gate' ? site.opens_when : [],
    };
  }
  if (fresh.kind === 'battle') return { ...fresh, ...keep, quest_id: questId, name: name ?? '', revealed_by: site.revealed_by };
  return { ...fresh, ...keep, quest_id: questId, revealed_by: site.revealed_by };
}

/**
 * The file with this hex as a site of its own. The file keeps path hexes in runs, as one site with several hexes
 * whose quest ids count up; a run is cut around the hex, and every hex keeps its quest id.
 */
function alone(file: FieldFile, at: HexAt): FieldFile {
  const index = siteAt(file, at);
  const site = file.sites[index];
  if (!site || site.kind !== 'path' || site.hexes.length === 1) return file;
  const step = site.hexes.findIndex(([x, y]) => x === at[0] && y === at[1]);
  const run = (from: number, to: number): FieldSiteFile[] =>
    (to > from ? [{ ...site, hexes: site.hexes.slice(from, to), first_quest_id: site.first_quest_id + from }] : []);
  const sites = file.sites.slice();
  sites.splice(index, 1, ...run(0, step), ...run(step, step + 1), ...run(step + 1, site.hexes.length));
  return { ...file, sites };
}

/**
 * Path hexes joined back into runs: two path sites become one when they are on the same map, have the same reveal
 * and notes, and their quest ids follow on. Nothing about the map changes; the file is only shorter.
 */
export function tidyPaths(file: FieldFile): FieldFile {
  type Path = Extract<FieldSiteFile, { kind: 'path' }>;
  const alike = (a: Path, b: Path) =>
    (a.level ?? 0) === (b.level ?? 0) && a.revealed_by === b.revealed_by && a.notes === b.notes
    && JSON.stringify(a.sources) === JSON.stringify(b.sources);
  const sites = file.sites.slice();
  let changed = false;
  for (let i = 0; i < sites.length; i += 1) {
    for (let j = 0; j < sites.length; j += 1) {
      const a = sites[i];
      const b = sites[j];
      if (i === j || a.kind !== 'path' || b.kind !== 'path' || !alike(a, b) || a.first_quest_id + a.hexes.length !== b.first_quest_id) continue;
      sites[i] = { ...a, hexes: [...a.hexes, ...b.hexes] };
      sites.splice(j, 1);
      if (j < i) i -= 1;
      changed = true;
      j = -1;
    }
  }
  return changed ? { ...file, sites } : file;
}

/** Remove whatever is on a hex. A path loses only that hex, and the hexes left keep their quest ids. */
export function clearHex(file: FieldFile, at: HexAt): FieldFile {
  const split = alone(file, at);
  const index = siteAt(split, at);
  if (index < 0) return file;
  return { ...split, sites: split.sites.filter((_, i) => i !== index) };
}

/** Remove what is on each of these hexes. */
export function clearHexes(file: FieldFile, hexes: readonly HexAt[]): FieldFile {
  return hexes.reduce(clearHex, file);
}

/**
 * Say what reveals each of these hexes, or with `undefined` that it is not chosen yet. This is the one thing that
 * moves a hex from being revealed with some hexes to being revealed with others. A hex is never revealed by itself.
 */
export function setReveal(file: FieldFile, hexes: readonly HexAt[], revealedBy: number | undefined): FieldFile {
  let next = file;
  for (const at of hexes) {
    const split = alone(next, at);
    const index = siteAt(split, at);
    const site = split.sites[index];
    if (!site || site.revealed_by === revealedBy) continue;
    if ((site.kind === 'path' ? site.first_quest_id : site.quest_id) === revealedBy) continue;
    const sites = split.sites.slice();
    sites[index] = { ...site, revealed_by: revealedBy };
    next = { ...split, sites };
  }
  return next === file ? file : tidyPaths(next);
}

/**
 * Put what is on one hex onto an empty one, on this map or another. Everything else about it stays, and stairs
 * that led to the old hex lead to the new one. Returns the same file when the move cannot be made.
 */
export function moveHex(file: FieldFile, from: HexAt, to: HexAt): FieldFile {
  if (siteAt(file, from) < 0 || siteAt(file, to) >= 0) return file;
  const split = alone(file, from);
  const index = siteAt(split, from);
  const site = split.sites[index];
  const level = levelOf(to) || undefined;
  const hex: [number, number] = [to[0], to[1]];
  const moved: FieldSiteFile = site.kind === 'path' ? { ...site, level, hexes: [hex] } : { ...site, level, hex };
  const sites = split.sites.map((entry, i) => {
    const next = i === index ? moved : entry;
    return next.kind === 'stairs' && sameHex(next.to, from) ? { ...next, to: [to[0], to[1], levelOf(to)] as [number, number, number] } : next;
  });
  return tidyPaths({ ...split, sites });
}

/** Put a new site of this kind on an empty hex. */
export function addSite(file: FieldFile, kind: Kind, at: HexAt): FieldFile {
  if (siteAt(file, at) >= 0) return file;
  return tidyPaths({ ...file, sites: [...file.sites, newSite(file, kind, at)] });
}

/**
 * Downloads the field as a JSON file. The File System Access save picker is not used: some browsers
 * show it and then refuse to write, which leaves an empty file behind.
 */
export function downloadField(name: string, file: FieldFile): void {
  const blob = new Blob([formatField(file)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  URL.revokeObjectURL(url);
}
