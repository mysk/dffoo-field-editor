import type { GameIconName } from '@dff-oo/omnia-ui';
import { imageSrc } from './images';
import type { Kind } from './edit';
import type { FieldSiteFile } from './field/schema';

/**
 * A sprite in public/images/icons, by file name. Omnia only names the few it uses itself; its GameIcon draws any of them.
 */
export const mapIcon = (name: string) => name as GameIconName;

const GATE_ICON = mapIcon('gate');

/** The game's two stairs, FieldMap_Hex 24 and 25. */
export function stairsIcon(direction: 'up' | 'down'): GameIconName {
  return mapIcon(`stairs-${direction}`);
}

/** The map marker for a site kind; battles show the plain silver helmet. */
export function kindIcon(kind: Exclude<Kind, 'path'>): GameIconName {
  if (kind === 'gate') return GATE_ICON;
  if (kind === 'stairs') return stairsIcon('down');
  return kind === 'battle' ? 'helmet-silver' : kind;
}

/** The helmet the game draws for a battle. The two flags are exclusive; the checker reports a battle with both. */
export function battleHelmet(site: { strong_enemy?: boolean; side_quest?: boolean }): GameIconName {
  if (site.strong_enemy) return 'helmet-gold';
  if (site.side_quest) return 'helmet-green';
  return 'helmet-silver';
}

/**
 * A Torsion, the vortex the game draws one hex above a site marked for it: one frame of _EffInterface effect 201,
 * rendered with the game's own particle data and matted off black and white backgrounds, in public/images/icons.
 */
export function torsionSrc(): string {
  return imageSrc('icons/torsion.png');
}

/**
 * The game's NORMAL or HARD plate: the large one of the chapter map's difficulty switch (fmap_btn_diff_ani in
 * 10_00_tgt_70th.swf, frame N_NORMAL or H_NORMAL), in public/images/icons.
 */
export function difficultySrc(difficulty: 'normal' | 'hard'): string {
  return imageSrc(`icons/difficulty-${difficulty}.png`);
}

/** The Torsion image's width on the map, in map pixels: about one hex, smaller than the client draws it so the hex shows round it. */
export const TORSION_WIDTH = 190;

/** The Torsion image's height over its width. */
export const TORSION_ASPECT = 437 / 458;

/** URL of a character's head. `imageId` is the character's `image_id` in @dff-oo/resources. */
export function characterImageSrc(imageId: number): string {
  return imageSrc(`characters/${imageId}.png`);
}

/** The sprite drawn on a site's hex. Path strips span several hexes and keep their step numbers instead. */
export function siteIcon(site: FieldSiteFile): GameIconName | null {
  if (site.kind === 'battle') return battleHelmet(site);
  if (site.kind === 'gate') return GATE_ICON;
  if (site.kind === 'cutscene' || site.kind === 'treasure') return site.kind;
  if (site.kind === 'stairs') return stairsIcon(site.direction);
  return null;
}
