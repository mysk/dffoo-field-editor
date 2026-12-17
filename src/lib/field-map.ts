import data from './field-maps.json';
import { imageSrc } from './images';

export interface FieldMap {
  /** The map's level: its hexes' `level` in a field file. */
  level: number;
  url: string;
  thumb: string;
  scale: number;
  scaleY: number;
}

export interface MappedField {
  field: number;
  name: string;
  /** An act for a story chapter, otherwise the kind of event. */
  group: string;
  maps: FieldMap[];
}

/** Every field whose painting is in the client, in field order. Written by scripts/export-field-maps.ts. */
export const MAPPED_FIELDS: readonly MappedField[] = data.fields.map((entry) => ({
  field: entry.field,
  name: entry.name.replaceAll('\\n', ' ').replaceAll('、', ','),
  group: entry.act ? `Act ${entry.act}` : entry.group,
  maps: entry.maps.map((map) => ({
    level: map.level,
    url: imageSrc(`maps/${map.file}`),
    thumb: imageSrc(`maps/${map.thumb}`),
    scale: map.scale_x,
    scaleY: map.scale_y,
  })),
}));

const byField = new Map(MAPPED_FIELDS.map((entry) => [entry.field, entry]));

export function mapsOf(field: number): readonly FieldMap[] {
  return byField.get(field)?.maps ?? [];
}

/** The painting for one of a field's maps, or null when the client has none. */
export function fieldMapFor(field: number, level = 0): FieldMap | null {
  return mapsOf(field).find((map) => map.level === level) ?? null;
}

/** Levels count from 0 in the file and from 1 on screen. */
export const mapName = (level: number): string => `Map ${level + 1}`;
