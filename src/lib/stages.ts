import stageTalks from '../data/stage-talks.json';
import { imageSrc } from './images';

/**
 * Stages with no picture in public/images/stages. Their models use a kind of surface the renderer that made
 * the pictures does not draw, so what they look like is not known here.
 */
export const STAGES_WITHOUT_PICTURE: readonly number[] = [18, 72, 109];

/** A stage's picture, if it has one. */
export function stagePicture(id: number): string | null {
  return STAGES_WITHOUT_PICTURE.includes(id) ? null : imageSrc(`stages/${String(id).padStart(3, '0')}.webp`);
}

/**
 * The cutscenes set on a stage, by talk id in order. Read from the client's cutscene scripts
 * (`talk_event_<id>.bin.dz`): a row with opcode 2 changes the stage to the one its first operand names.
 */
export function stageCutscenes(id: number): readonly number[] {
  return (stageTalks as Record<string, number[]>)[id] ?? [];
}
