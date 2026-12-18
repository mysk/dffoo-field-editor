import type { Option } from '../ui';

/** Options for an id/name resource list, labelled "Name (id)" so typing either finds it. */
export function namedOptions(rows: readonly { id: number; name: string }[]): Option[] {
  return rows.map((row) => ({ value: String(row.id), label: `${row.name || 'unnamed'} (${row.id})` }));
}

/** Stages by name, and by id where there is none. Our own names read the same as those checked in the game. */
export function stageOptions(rows: readonly { id: number; name: string }[]): Option[] {
  return rows.map((row) => ({
    value: String(row.id),
    label: row.name ? `${row.name} (${row.id})` : `Stage ${row.id}`,
  }));
}
