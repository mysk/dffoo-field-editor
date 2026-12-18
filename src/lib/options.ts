import type { Option } from '../ui';

/** For each list of options, the entry that stands for every id sharing its name. */
const STANDS_FOR = new WeakMap<Option[], Map<string, string>>();

/**
 * Options labelled by name alone, one for each name. An id means nothing to someone building a map, so
 * where the game has several rows with one name the list offers the first, which is the lowest id. For
 * summons that is the one a player can hold: the client's summon table marks only it `creatable`.
 * A row with no name is listed by its id, there being nothing else to call it.
 */
export function labelledOptions<Row>(rows: readonly Row[], name: (row: Row) => string, id: (row: Row) => string): Option[] {
  const first = new Map<string, string>();
  const standsFor = new Map<string, string>();
  const options: Option[] = [];
  for (const row of rows) {
    const label = name(row);
    const value = id(row);
    if (!label) {
      options.push({ value, label: `Unnamed (${value})` });
    } else if (first.has(label)) {
      standsFor.set(value, first.get(label)!);
    } else {
      first.set(label, value);
      options.push({ value, label });
    }
  }
  STANDS_FOR.set(options, standsFor);
  return options;
}

/**
 * The option to show as chosen for a saved id. A file that names a later row of a shared name still shows
 * that name, and keeps its own id until another is chosen.
 */
export function shownValue(options: Option[], value: string): string {
  return STANDS_FOR.get(options)?.get(value) ?? value;
}

/** Options for an id/name resource list. */
export function namedOptions(rows: readonly { id: number; name: string }[]): Option[] {
  return labelledOptions(rows, (row) => row.name, (row) => String(row.id));
}

/** Stages by name, and by id where there is none. Our own names read the same as those checked in the game. */
export function stageOptions(rows: readonly { id: number; name: string }[]): Option[] {
  return rows.map((row) => ({
    value: String(row.id),
    label: row.name ? `${row.name} (${row.id})` : `Stage ${row.id}`,
  }));
}
