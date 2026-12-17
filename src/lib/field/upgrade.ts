type Loose = Record<string, unknown>;

const isObject = (value: unknown): value is Loose => typeof value === 'object' && value !== null && !Array.isArray(value);

/**
 * A saved field as the schema has it now. A cutscene used to name a character in `chara_icon`, and say
 * `joins` when they became an ally. That is now a reward, put last because the old files did not say where it came. An
 * icon with no `joins` is dropped: the editor only ever drew the heads of those who joined.
 */
export function upgradeField(data: unknown): unknown {
  if (!isObject(data) || !Array.isArray(data.sites)) return data;
  return {
    ...data,
    sites: data.sites.map((site: unknown) => {
      if (!isObject(site) || site.kind !== 'cutscene' || !('joins' in site || 'chara_icon' in site)) return site;
      const { joins, chara_icon: character, ...rest } = site;
      if (joins !== true || !character) return rest;
      return { ...rest, clear_bonus: [...(Array.isArray(rest.clear_bonus) ? rest.clear_bonus : []), { ally: character }] };
    }),
  };
}
