/** A field-map cell. Even columns sit half a row south of odd ones. */
export interface Hex {
  x: number;
  y: number;
  /** The field map it is on, 0 when left out. Cells on different maps never touch. */
  level?: number;
}

/**
 * Pixel layout from libDelta 0x4ae158, with the cell step stored at 0x4b08d0.
 * Coordinates are the client's design pixels (y grows south). Hex (1, 1) is the origin.
 *
 * Even columns, where (x - 1) is odd, are drawn half a row south, so every cell shares its edges with
 * its neighbours. That is how the client's tile pass draws them. The client's cell centre at 0x4ae158 writes the same shift as 53.32, because it
 * works in stage pixels: 62 x 0.86.
 */
export const HEX_STEP_X = 126;
export const HEX_STEP_Y = 124;
export const HEX_ORIGIN_X = 254;
export const HEX_ORIGIN_Y = 214;
export const HEX_EVEN_COLUMN_SHIFT = HEX_STEP_Y / 2;

/**
 * The client draws the painting as one quad of its 1136 by 640 stage times the field's disp_scale_x and
 * disp_scale_y (mst_field_disp), and the hex layer at 0.86 stage pixels to the design pixel. Both are read from
 * ReDroid's own draws of Chapter 1 at 1280 by 720, which is 1.125 screen pixels to the stage pixel: the painting
 * quad is 2556 by 2160 (1136 x 2 and 640 x 3, the row's scales), and neighbouring columns are 126 x 0.9675 apart.
 */
export const STAGE_WIDTH = 1136;
export const STAGE_HEIGHT = 640;
export const HEX_STAGE_SCALE = 0.86;

/**
 * The painting's top-left corner in hex design pixels, the same on every field. The client puts the painting's
 * corner at the map's origin and hex (1, 1) at 254 + 64 x 0.86, 214 + 64 x 0.86 stage pixels from it (0x4ae158
 * plus 64 x the cell scale at 0x4bb5ac). The cell step is one constant for all fields (0x4b0b5c: 108.36 by 106.64,
 * which is 126 by 124 at 0.86). Checked in ReDroid on paintings 1, 2, 11, 13 and 230, at scales 2x3, 3x3, 2x7 and 2x2.
 */
const HEX_CENTRE_STAGE = 64 * HEX_STAGE_SCALE;
export const FIELD_IMAGE_X = HEX_ORIGIN_X - (HEX_ORIGIN_X + HEX_CENTRE_STAGE) / HEX_STAGE_SCALE;
export const FIELD_IMAGE_Y = HEX_ORIGIN_Y - (HEX_ORIGIN_Y + HEX_CENTRE_STAGE) / HEX_STAGE_SCALE;

/** Where a field's painting lies in hex pixel space. The texture is stretched over the whole quad. */
export function fieldImageRect(scaleX: number, scaleY: number): { x: number; y: number; width: number; height: number } {
  return {
    x: FIELD_IMAGE_X,
    y: FIELD_IMAGE_Y,
    width: (STAGE_WIDTH * scaleX) / HEX_STAGE_SCALE,
    height: (STAGE_HEIGHT * scaleY) / HEX_STAGE_SCALE,
  };
}

export function hexPixel(x: number, y: number): { cx: number; cy: number } {
  const column = x - 1;
  const row = y - 1;
  return {
    cx: Math.fround(Math.fround(Math.fround(column) * HEX_STEP_X) + HEX_ORIGIN_X),
    cy: Math.fround(Math.fround(Math.fround(Math.fround(row) * HEX_STEP_Y) + HEX_ORIGIN_Y) + ((column & 1) !== 0 ? HEX_EVEN_COLUMN_SHIFT : 0)),
  };
}

/**
 * The game's cell is not a regular hexagon. Measured from the FieldMap_Hex frame texture:
 * the left and right corners sit 89.5 px from the centre, and the top and bottom edges
 * reach 36.5 px either side, which adds up to one column step so neighbours share corners.
 */
export const HEX_HALF_WIDTH = 89.5;
export const HEX_HALF_EDGE = HEX_STEP_X - HEX_HALF_WIDTH;
export const HEX_HALF_HEIGHT = HEX_STEP_Y / 2;

/** Cell outline whose corners are shared with the neighbouring cells. */
export function hexOutline(x: number, y: number): string {
  const { cx, cy } = hexPixel(x, y);
  return [
    [cx + HEX_HALF_WIDTH, cy],
    [cx + HEX_HALF_EDGE, cy + HEX_HALF_HEIGHT],
    [cx - HEX_HALF_EDGE, cy + HEX_HALF_HEIGHT],
    [cx - HEX_HALF_WIDTH, cy],
    [cx - HEX_HALF_EDGE, cy - HEX_HALF_HEIGHT],
    [cx + HEX_HALF_EDGE, cy - HEX_HALF_HEIGHT],
  ]
    .map(([px, py]) => `${px},${py}`)
    .join(' ');
}

export function adjacent(a: Hex, b: Hex): boolean {
  if ((a.level ?? 0) !== (b.level ?? 0)) return false;
  if (a.x === b.x) return Math.abs(a.y - b.y) === 1;
  if (Math.abs(a.x - b.x) !== 1) return false;
  return (
    b.y === a.y ||
    (b.y === a.y - 1 && b.x % 2 === 0) ||
    (b.y === a.y + 1 && b.x % 2 === 1)
  );
}

export const sameCell = (a: Hex, b: Hex): boolean => a.x === b.x && a.y === b.y && (a.level ?? 0) === (b.level ?? 0);

/** Quest ids in `sites` that cannot be reached from `startId` by walking adjacent hexes and taking stairs. */
export function stranded(
  sites: readonly (Hex & { id: number; to?: Hex })[],
  startId: number,
  canStep: (fromId: number, toId: number) => boolean = () => true,
): number[] {
  const reached = new Set<number>([startId]);
  for (let grew = true; grew; ) {
    grew = false;
    for (const site of sites) {
      if (reached.has(site.id)) continue;
      if (sites.some((other) => reached.has(other.id) && (adjacent(other, site) || (other.to && sameCell(other.to, site))) && canStep(other.id, site.id))) {
        reached.add(site.id);
        grew = true;
      }
    }
  }
  return sites.filter((site) => !reached.has(site.id)).map((site) => site.id);
}
