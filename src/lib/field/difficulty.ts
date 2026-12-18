import { BATTLE_CONTENT_KEYS, type FieldFile, type FieldSiteFile } from './schema';

export type Difficulty = 'normal' | 'hard';

export const DIFFICULTIES: readonly { value: Difficulty; label: string }[] = [
  { value: 'normal', label: 'Normal' },
  { value: 'hard', label: 'Hard' },
];

type Battle = Extract<FieldSiteFile, { kind: 'battle' }>;
type ContentKey = (typeof BATTLE_CONTENT_KEYS)[number];

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

/** A battle as one difficulty plays it: Hard's own values laid over Normal's, with `hard` gone. */
export function battleFor(site: Battle, difficulty: Difficulty): Battle {
  const { hard, ...normal } = site;
  if (difficulty === 'normal' || !hard) return normal;
  const battle: Battle = { ...normal, ...hard };
  // An empty Hard list means "none written", as an absent one does on Normal.
  if (hard.clear_bonus?.length === 0) delete battle.clear_bonus;
  if (hard.items?.length === 0) delete battle.items;
  return battle;
}

/** The field as one difficulty plays it. The map is shared, so only battles change. */
export function fieldFor(file: FieldFile, difficulty: Difficulty): FieldFile {
  return { ...file, sites: file.sites.map((site) => (site.kind === 'battle' ? battleFor(site, difficulty) : site)) };
}

/** The values Hard sets for itself on this battle, in file order. */
export function hardKeys(site: Battle): ContentKey[] {
  return BATTLE_CONTENT_KEYS.filter((key) => site.hard?.[key] !== undefined);
}

/**
 * Store an edited Hard battle on its site. Only what differs from Normal is kept, so Hard
 * follows Normal everywhere else, and a battle with no difference has no `hard`.
 */
export function withHard(site: Battle, edited: Battle): Battle {
  const { hard: _, ...normal } = site;
  const hard: Record<string, unknown> = {};
  for (const key of BATTLE_CONTENT_KEYS) {
    if (same(edited[key], normal[key])) continue;
    if (edited[key] !== undefined) hard[key] = edited[key];
    else if (key === 'clear_bonus' || key === 'items') hard[key] = [];
  }
  return Object.keys(hard).length ? { ...normal, hard: hard as Battle['hard'] } : normal;
}
