type Loose = Record<string, unknown>;

const isObject = (value: unknown): value is Loose => typeof value === 'object' && value !== null && !Array.isArray(value);

/**
 * A saved field as the schema has it now. A cutscene used to say `joins` when the character on its icon became an
 * ally. That is now a reward, put last because the old files did not say where it came.
 */
export function upgradeField(data: unknown): unknown {
  if (!isObject(data) || !Array.isArray(data.sites)) return data;
  return {
    ...data,
    sites: data.sites.map((site: unknown) => {
      if (!isObject(site) || site.kind !== 'cutscene' || !('joins' in site)) return site;
      const { joins, ...rest } = site;
      if (joins !== true || !rest.chara_icon) return rest;
      return { ...rest, clear_bonus: [...(Array.isArray(rest.clear_bonus) ? rest.clear_bonus : []), { ally: rest.chara_icon }] };
    }),
  };
}
