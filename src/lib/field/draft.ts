import type { ZodIssue } from 'zod';
import { fieldFileSchema, type FieldFile } from './schema';
import { upgradeField } from './upgrade';

/** Site keys that say where things are. The map cannot be drawn from a bad one. */
const PLACING = new Set<unknown>(['hex', 'hexes', 'level', 'to']);

/** Whether an issue is only a value still to be filled in, such as a battle with no name or a gate with no quests. */
function unfinished(issue: ZodIssue): boolean {
  const [top, , key] = issue.path;
  if (top === 'field' || (top === 'sites' && PLACING.has(key))) return false;
  if (issue.code === 'too_small') return issue.type !== 'array' || key === 'opens_when';
  return issue.code === 'invalid_type' && issue.expected === 'integer' && issue.received === 'float';
}

/**
 * A field to open in the editor, finished or not. A saved map may still have blanks, which the problem list shows;
 * anything else the schema rejects is returned as errors. A finished field is read with parseFieldFile, which takes no blanks.
 */
export function readDraft(saved: unknown, where: string): { file: FieldFile } | { errors: string[] } {
  const data = upgradeField(saved);
  const parsed = fieldFileSchema.safeParse(data);
  if (parsed.success) return { file: parsed.data };
  const errors = parsed.error.issues.filter((issue) => !unfinished(issue));
  // The schema only checks, so data with nothing but blanks is already a field.
  if (errors.length === 0) return { file: data as FieldFile };
  return { errors: errors.slice(0, 12).map((issue) => `${issue.path.join('.') || where}: ${issue.message}`) };
}
