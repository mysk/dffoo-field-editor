type Loose = Record<string, unknown>;

const isObject = (value: unknown): value is Loose => typeof value === 'object' && value !== null && !Array.isArray(value);

/**
 * A saved field as the schema has it now. A cutscene used to name a character in `chara_icon`, and say
 * `joins` when they became an ally. That is now a reward, put last because the old files did not say where it came. An
 * icon with no `joins` is dropped: the editor only ever drew the heads of those who joined.
 *
 * A path reveals nothing, but the editor used to name the path hex next door as what revealed a new site. Such a site
 * showed when that path did, so it now names what reveals the path. The map plays the same.
 */
export function upgradeField(data: unknown): unknown {
  if (!isObject(data) || !Array.isArray(data.sites)) return data;
  const sites = data.sites.map((site: unknown) => {
    if (!isObject(site) || site.kind !== 'cutscene' || !('joins' in site || 'chara_icon' in site)) return site;
    const { joins, chara_icon: character, ...rest } = site;
    if (joins !== true || !character) return rest;
    return { ...rest, clear_bonus: [...(Array.isArray(rest.clear_bonus) ? rest.clear_bonus : []), { ally: character }] };
  });
  return { ...data, sites: pastPaths(sites) };
}

/** Sites a path was said to reveal, moved to what reveals that path. One caught in a loop of paths is left for the problem list. */
function pastPaths(sites: unknown[]): unknown[] {
  const paths = new Map<number, unknown>();
  for (const site of sites) {
    if (!isObject(site) || site.kind !== 'path' || !Array.isArray(site.hexes) || typeof site.first_quest_id !== 'number') continue;
    site.hexes.forEach((_, step) => paths.set((site.first_quest_id as number) + step, site.revealed_by));
  }
  if (paths.size === 0) return sites;
  return sites.map((site) => {
    if (!isObject(site) || typeof site.revealed_by !== 'number' || !paths.has(site.revealed_by)) return site;
    const seen = new Set<number>();
    let by: unknown = site.revealed_by;
    while (typeof by === 'number' && paths.has(by) && !seen.has(by)) {
      seen.add(by);
      by = paths.get(by);
    }
    if (typeof by === 'number' && paths.has(by)) return site;
    // Only a cutscene or a battle can be the start, so anything else is left with no reveal chosen.
    if (by === null && site.kind !== 'cutscene' && site.kind !== 'battle') by = undefined;
    const { revealed_by: _, ...rest } = site;
    return by === undefined ? rest : { ...rest, revealed_by: by };
  });
}
