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

/** Path strips with a hex next to this one, which a new path hex can extend. */
export function adjacentPaths(file: FieldFile, at: HexAt): number[] {
  return [...new Set(neighbours(file, at).map((row) => row.site))].filter((index) => file.sites[index].kind === 'path');
}

/** The newest neighbouring quest is the likeliest one to reveal a new site. */
export function defaultReveal(file: FieldFile, at: HexAt): number | null {
  const ids = neighbours(file, at).map((row) => row.questId);
  return ids.length ? Math.max(...ids) : null;
}

/** Highest quest id on the field apart from these, for a site with no neighbour. */
function newestOtherQuest(file: FieldFile, skip: readonly number[]): number | null {
  const own = new Set(skip);
  const ids = questHexes(file).map((row) => row.questId).filter((id) => !own.has(id));
  return ids.length ? Math.max(...ids) : null;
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
  const revealed = defaultReveal(file, at);
  // A path or treasure cannot be the start, so with no neighbour it follows the newest quest.
  const follows = revealed ?? newestOtherQuest(file, [questId]) ?? questId;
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

/** Swap a site's kind, keeping its quest id, hex, reveal, name and notes. */
export function changeKind(file: FieldFile, site: FieldSiteFile, kind: Kind, at: HexAt): FieldSiteFile {
  const fresh = newSite(file, kind, at);
  const questId = site.kind === 'path' ? site.first_quest_id + site.hexes.findIndex(([x, y]) => x === at[0] && y === at[1]) : site.quest_id;
  const own = site.kind === 'path' ? site.hexes.map((_, step) => site.first_quest_id + step) : [site.quest_id];
  const follows = site.revealed_by ?? newestOtherQuest(file, own) ?? questId;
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
      revealed_by: site.revealed_by ?? follows,
      opens_when: site.kind === 'gate' ? site.opens_when : [],
    };
  }
  if (fresh.kind === 'battle') return { ...fresh, ...keep, quest_id: questId, name: name ?? '', revealed_by: site.revealed_by };
  return { ...fresh, ...keep, quest_id: questId, revealed_by: site.revealed_by };
}

/**
 * Remove whatever is on a hex. A path strip loses only that hex, and the hexes
 * left keep their quest ids: a strip cut in the middle becomes two strips.
 */
export function clearHex(file: FieldFile, at: HexAt): FieldFile {
  const index = siteAt(file, at);
  if (index < 0) return file;
  const site = file.sites[index];
  const sites = file.sites.slice();
  if (site.kind !== 'path' || site.hexes.length === 1) {
    sites.splice(index, 1);
    return { ...file, sites };
  }
  const step = site.hexes.findIndex(([x, y]) => x === at[0] && y === at[1]);
  const before = site.hexes.slice(0, step);
  const after = site.hexes.slice(step + 1);
  const replacement: FieldSiteFile[] = [];
  if (before.length) replacement.push({ ...site, hexes: before });
  if (after.length) {
    replacement.push({
      ...site,
      hexes: after,
      first_quest_id: site.first_quest_id + step + 1,
      revealed_by: before.length ? site.first_quest_id + step - 1 : site.revealed_by,
    });
  }
  sites.splice(index, 1, ...replacement);
  return { ...file, sites };
}

/**
 * Put what is on one hex onto an empty one, on this map or another. Everything else about it stays, and stairs
 * that led to the old hex lead to the new one. A path's hexes share a map, so one hex of a longer path cannot
 * change map. Returns the same file when the move cannot be made.
 */
export function moveHex(file: FieldFile, from: HexAt, to: HexAt): FieldFile {
  const index = siteAt(file, from);
  if (index < 0 || siteAt(file, to) >= 0) return file;
  const site = file.sites[index];
  const level = levelOf(to) || undefined;
  const hex: [number, number] = [to[0], to[1]];
  let moved: FieldSiteFile;
  if (site.kind === 'path') {
    if (site.hexes.length > 1 && levelOf(to) !== levelOf(from)) return file;
    moved = { ...site, level, hexes: site.hexes.map((own) => (own[0] === from[0] && own[1] === from[1] ? hex : own)) };
  } else moved = { ...site, level, hex };
  const sites = file.sites.map((entry, i) => {
    const next = i === index ? moved : entry;
    return next.kind === 'stairs' && sameHex(next.to, from) ? { ...next, to: [to[0], to[1], levelOf(to)] as [number, number, number] } : next;
  });
  return { ...file, sites };
}

/** Add a hex to the end of a path strip. */
export function extendPath(file: FieldFile, index: number, at: HexAt): FieldFile {
  const site = file.sites[index];
  if (site.kind !== 'path') return file;
  const sites = file.sites.slice();
  sites[index] = { ...site, hexes: [...site.hexes, [at[0], at[1]]] };
  return { ...file, sites };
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
