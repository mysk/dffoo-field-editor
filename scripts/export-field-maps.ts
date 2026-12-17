import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import sharp from 'sharp';
import { HEX_EVEN_COLUMN_SHIFT, HEX_ORIGIN_X, HEX_ORIGIN_Y, HEX_STAGE_SCALE, HEX_STEP_X, HEX_STEP_Y, FIELD_IMAGE_X, FIELD_IMAGE_Y, STAGE_HEIGHT, STAGE_WIDTH } from '../src/lib/field/hex';

const PACKAGE_NAME = 'com.square_enix.android_googleplay.DFFOperaOmnian';

const MODIFIERS = [
  [2, 8, -2, -8],
  [5, 17, -5, -17],
  [9, 29, -9, -29],
  [13, 42, -13, -42],
  [18, 60, -18, -60],
  [24, 80, -24, -80],
  [33, 106, -33, -106],
  [47, 183, -47, -183],
];

function clampByte(value: number): number {
  if (value < 0) return 0;
  if (value > 255) return 255;
  return value;
}

/** ETC1 RGB, the format most FieldMap textures use (g1t formats 0x56 and 0x6F). */
export function decodeEtc1(src: Buffer, width: number, height: number): Buffer {
  const out = Buffer.alloc(width * height * 4);
  const columns = width >> 2;
  const rows = height >> 2;
  let offset = 0;
  for (let row = 0; row < rows; row += 1) {
    for (let column = 0; column < columns; column += 1) {
      const word0 = src.readUInt32BE(offset);
      const word1 = src.readUInt32BE(offset + 4);
      offset += 8;
      const differential = (word0 >> 1) & 1;
      const flip = word0 & 1;
      const table0 = (word0 >> 5) & 7;
      const table1 = (word0 >> 2) & 7;
      let r0: number;
      let g0: number;
      let b0: number;
      let r1: number;
      let g1: number;
      let b1: number;
      if (differential) {
        const extend = (value: number) => (value << 3) | (value >> 2);
        const delta = (value: number) => (value >= 4 ? value - 8 : value);
        const red = (word0 >> 27) & 31;
        const green = (word0 >> 19) & 31;
        const blue = (word0 >> 11) & 31;
        r0 = extend(red);
        g0 = extend(green);
        b0 = extend(blue);
        r1 = extend((red + delta((word0 >> 24) & 7)) & 31);
        g1 = extend((green + delta((word0 >> 16) & 7)) & 31);
        b1 = extend((blue + delta((word0 >> 8) & 7)) & 31);
      } else {
        const nibble = (value: number) => (value << 4) | value;
        r0 = nibble((word0 >> 28) & 15);
        g0 = nibble((word0 >> 20) & 15);
        b0 = nibble((word0 >> 12) & 15);
        r1 = nibble((word0 >> 24) & 15);
        g1 = nibble((word0 >> 16) & 15);
        b1 = nibble((word0 >> 8) & 15);
      }
      for (let py = 0; py < 4; py += 1) {
        for (let px = 0; px < 4; px += 1) {
          const index = px * 4 + py;
          const modifier = (((word1 >> (index + 16)) & 1) << 1) | ((word1 >> index) & 1);
          const second = flip ? py >= 2 : px >= 2;
          const adjust = MODIFIERS[second ? table1 : table0][modifier];
          const at = ((row * 4 + py) * width + (column * 4 + px)) * 4;
          out[at] = clampByte((second ? r1 : r0) + adjust);
          out[at + 1] = clampByte((second ? g1 : g0) + adjust);
          out[at + 2] = clampByte((second ? b1 : b0) + adjust);
          out[at + 3] = 255;
        }
      }
    }
  }
  return out;
}

export interface Texture {
  width: number;
  height: number;
  rgba: Buffer;
}

/** Texture bytes by g1t format: 0x56 is ETC1, 0x6F is ETC1 with the alpha as a second image below, 0x34 is RGB565, 0x36 is RGBA4444, 0x00 is RGBA8888. */
function payloadBytes(format: number, width: number, height: number): number {
  if (format === 0x56) return (width * height) / 2;
  if (format === 0x6f) return width * height;
  if (format === 0x34 || format === 0x36) return width * height * 2;
  if (format === 0x00) return width * height * 4;
  throw new Error(`unsupported field map format 0x${format.toString(16)}`);
}

function decodeTexture(format: number, data: Buffer, width: number, height: number): Buffer {
  if (format === 0x56) return decodeEtc1(data, width, height);
  if (format === 0x00) return Buffer.from(data);
  if (format === 0x6f) {
    const both = decodeEtc1(data, width, height * 2);
    const size = width * height * 4;
    const rgba = both.subarray(0, size);
    for (let at = 0; at < size; at += 4) rgba[at + 3] = both[size + at];
    return rgba;
  }
  const rgba = Buffer.alloc(width * height * 4);
  for (let pixel = 0; pixel < width * height; pixel += 1) {
    const word = data.readUInt16LE(pixel * 2);
    if (format === 0x34) {
      rgba[pixel * 4] = Math.round(((word >> 11) * 255) / 31);
      rgba[pixel * 4 + 1] = Math.round((((word >> 5) & 63) * 255) / 63);
      rgba[pixel * 4 + 2] = Math.round(((word & 31) * 255) / 31);
      rgba[pixel * 4 + 3] = 255;
      continue;
    }
    rgba[pixel * 4] = (word >> 12) * 17;
    rgba[pixel * 4 + 1] = ((word >> 8) & 15) * 17;
    rgba[pixel * 4 + 2] = ((word >> 4) & 15) * 17;
    rgba[pixel * 4 + 3] = (word & 15) * 17;
  }
  return rgba;
}

/**
 * Every texture of a FieldMap g1t (GT1G version 0600), in file order. A 4x4 texture is an empty slot, returned as null.
 * The textures are walked by their own sizes: the offset table counts a 0x6F texture as half its length, so in
 * a file with several of them (007, 009-012, 014 and 015) every offset after the first is wrong.
 */
export function readTextures(g1t: Buffer): (Texture | null)[] {
  if (g1t.subarray(0, 4).toString('latin1') !== 'GT1G') throw new Error('not a g1t');
  const table = g1t.readUInt32LE(0x0c);
  const count = g1t.readUInt32LE(0x10);
  let at = table + g1t.readUInt32LE(table);
  const textures = Array.from({ length: count }, () => {
    const format = g1t[at + 1];
    const width = 1 << (g1t[at + 2] & 0x0f);
    const height = 1 << (g1t[at + 2] >> 4);
    // A set high half of the last header byte means more header follows, its length first.
    const start = at + 8 + (g1t[at + 7] >> 4 ? g1t.readUInt32LE(at + 8) : 0);
    at = start + payloadBytes(format, width, height);
    if (width <= 4) return null;
    return { width, height, rgba: decodeTexture(format, g1t.subarray(start, at), width, height) };
  });
  if (at !== g1t.length) throw new Error(`textures end at ${at} of ${g1t.length}`);
  return textures;
}

interface DispRow {
  field_map_id: number;
  name: string;
  field_type: number;
  story_part: number;
  background_file_name?: string;
  disp_scale_x: number;
  disp_scale_y: number;
}

interface SizeRow {
  field_id: number;
  level: number;
  disp_scale_x: number;
  disp_scale_y: number;
}

interface BgmRow {
  field_map_id: number;
  level: number;
}

export function repoRoot(): string {
  return resolve(fileURLToPath(new URL('..', import.meta.url)));
}

/** The device archive in the dff-oo-game checkout next to this repo. DFFOO_GAME_DIR overrides it. */
function archiveRoot(): string {
  return resolve(process.env.DFFOO_GAME_DIR ?? resolve(repoRoot(), '..', 'dff-oo-game'), 'archive');
}

/** The oo_tool package: DFFOO_UNPACKER, otherwise the devDependency in node_modules. */
function unpackerRoot(): string {
  return process.env.DFFOO_UNPACKER ?? resolve(repoRoot(), 'node_modules', 'oo_tool');
}

function loadMaster<Row>(name: string): Row[] {
  const directory = resolve(archiveRoot(), 'data', 'data', PACKAGE_NAME, 'files');
  const file = join(directory, `N1${createHash('md5').update(name).digest('hex')}`);
  if (!existsSync(file)) throw new Error(`${name} is not in ${directory}`);
  const decoded = Buffer.from(readFileSync(file).map((byte) => byte ^ 0xff)).toString('utf8');
  return Object.values(JSON.parse(decoded) as Record<string, Row>);
}

/** One walk of the downloaded files, keyed by lower-case file name. */
export function indexAssets(): Map<string, string> {
  const directory = resolve(archiveRoot(), 'sdcard', 'Android', 'data', PACKAGE_NAME, 'files');
  if (!existsSync(directory)) throw new Error(`downloaded files are not in ${directory}`);
  const found = new Map<string, string>();
  const stack = [directory];
  while (stack.length) {
    const current = stack.pop()!;
    for (const entry of readdirSync(current, { withFileTypes: true })) {
      const path = join(current, entry.name);
      if (entry.isDirectory()) stack.push(path);
      else found.set(entry.name.toLowerCase(), path);
    }
  }
  return found;
}

export function unpack(source: string, name: string): Buffer {
  const cache = join(tmpdir(), 'dffoo-fieldmap');
  mkdirSync(cache, { recursive: true });
  const unpacked = join(cache, name.replace(/\.dz$/i, ''));
  if (!existsSync(unpacked)) {
    const copy = join(cache, name);
    writeFileSync(copy, readFileSync(source));
    const unpacker = unpackerRoot();
    const tool = join(unpacker, 'build', 'lib', 'app.cjs');
    const dist = join(unpacker, 'dist');
    const result = spawnSync(process.execPath, [tool, '-u', copy], { cwd: dist, encoding: 'utf8' });
    if (result.status !== 0 || !existsSync(unpacked)) {
      throw new Error(result.stderr || result.stdout || `could not unpack ${name}`);
    }
  }
  return readFileSync(unpacked);
}

/** The FieldMap file of a field, as the client's loader at 0xdc3540 names it: the row's own file, else one by field id. */
function fieldSources(row: DispRow, assets: Map<string, string>): string[] {
  const names = row.background_file_name
    ? [row.background_file_name]
    : ['', '_1', '_2', '_3'].map((part) => `FieldMap_number_${String(row.field_map_id).padStart(4, '0')}${part}.g1t.dz`);
  return names.filter((name) => assets.has(name.toLowerCase()));
}

const GROUPS: Record<number, string> = { 1: 'Story', 4: 'Lost Chapters', 12: 'Abyss', 14: 'Intersecting Wills' };

/** Field types 2, 3, 6 and 17 mix several kinds of event, which the name tells apart. */
function groupOf(row: DispRow): string {
  if (GROUPS[row.field_type]) return GROUPS[row.field_type];
  return row.name.startsWith('World of Illusions') ? 'World of Illusions' : row.name.split(':')[0];
}

export interface MapImage {
  file: string;
  thumb: string;
}

/** One map of a field. `width` and `height` are the size the client draws it, in stage pixels at 1136 by 640. */
export interface FieldMap extends MapImage {
  level: number;
  scale_x: number;
  scale_y: number;
  width: number;
  height: number;
}

export interface FieldMaps {
  field: number;
  name: string;
  group: string;
  act?: number;
  maps: FieldMap[];
  /** Pictures the client lays over a map once a hex is cleared (0xdc3dc4). The server said which hex, so that is unknown. */
  overlays?: MapImage[];
}

const THUMB_WIDTH = 320;

/** Writes a texture and its thumbnail once, however many fields use it. The thumbnail has the proportions the client draws. */
function imageWriter(outDir: string) {
  const written = new Map<string, MapImage>();
  rmSync(outDir, { recursive: true, force: true, maxRetries: 10 });
  mkdirSync(join(outDir, 'thumbs'), { recursive: true });
  return async (texture: Texture, name: string, scaleX: number, scaleY: number): Promise<MapImage> => {
    const pixels = createHash('md5').update(texture.rgba).digest('hex');
    const key = `${pixels} ${scaleX}x${scaleY}`;
    const known = written.get(key);
    if (known) return known;
    const earlier = written.get(pixels);
    const image = {
      file: earlier?.file ?? `${name}.webp`,
      thumb: `thumbs/${name}${earlier ? `-${scaleX}x${scaleY}` : ''}.webp`,
    };
    const source = () => sharp(texture.rgba, { raw: { width: texture.width, height: texture.height, channels: 4 } });
    if (!earlier) await source().webp({ quality: 90 }).toFile(join(outDir, image.file));
    const height = Math.round((THUMB_WIDTH * STAGE_HEIGHT * scaleY) / (STAGE_WIDTH * scaleX));
    await source().resize(THUMB_WIDTH, height, { fit: 'fill' }).webp({ quality: 80 }).toFile(join(outDir, image.thumb));
    if (!earlier) written.set(pixels, image);
    written.set(key, image);
    return image;
  };
}

async function exportFieldMaps(): Promise<void> {
  const rows = loadMaster<DispRow>('mst_field_disp.json').sort((a, b) => a.field_map_id - b.field_map_id);
  const sizes = loadMaster<SizeRow>('mst_special_field_map_size.json');
  const music = loadMaster<BgmRow>('mst_field_bgm_change_data.json');
  const assets = indexAssets();
  const outDir = join(repoRoot(), 'public', 'images', 'maps');
  const write = imageWriter(outDir);
  const fields: FieldMaps[] = [];
  const unpacked = new Map<string, (Texture | null)[]>();

  for (const row of rows) {
    const field = row.field_map_id;
    const sources = fieldSources(row, assets);
    if (!sources.length) continue;
    // A later part's file repeats the earlier part's images and adds its own, so the last one has them all.
    const source = sources[sources.length - 1];
    const cached = unpacked.get(source);
    const textures = cached ?? readTextures(unpack(assets.get(source.toLowerCase())!, source));
    if (row.background_file_name) unpacked.set(source, textures);
    const stem = sources[0].replace(/^FieldMap_/i, '').replace(/\.g1t\.dz$/i, '').toLowerCase();

    // 0xdc3d10: an Act 4 chapter keeps a grey copy after each map's image.
    const stride = row.field_type === 1 && row.story_part === 4 ? 2 : 1;
    const levels = new Set([0]);
    for (const size of sizes) if (size.field_id === field) levels.add(size.level);
    for (const track of music) if (track.field_map_id === field) levels.add(track.level);

    const entry: FieldMaps = {
      field,
      name: row.name,
      group: groupOf(row),
      ...(row.field_type === 1 ? { act: row.story_part } : {}),
      maps: [],
    };
    const overlays: MapImage[] = [];
    for (let index = 0; index < textures.length; index += stride) {
      const texture = textures[index];
      if (!texture) continue;
      const level = index / stride;
      const name = level ? `${stem}-${level}` : stem;
      if (!levels.has(level)) {
        overlays.push(await write(texture, name, row.disp_scale_x, row.disp_scale_y));
        continue;
      }
      // 0x4bb3d4: the level's own size, else the field's.
      const size = sizes.find((candidate) => candidate.field_id === field && candidate.level === level) ?? row;
      entry.maps.push({
        level,
        ...(await write(texture, name, size.disp_scale_x, size.disp_scale_y)),
        scale_x: size.disp_scale_x,
        scale_y: size.disp_scale_y,
        width: STAGE_WIDTH * size.disp_scale_x,
        height: STAGE_HEIGHT * size.disp_scale_y,
      });
    }
    if (overlays.length) entry.overlays = overlays;
    fields.push(entry);
    console.log(`${field} ${entry.maps.length}${overlays.length ? ` + ${overlays.length}` : ''} ${row.name}`);
  }

  const stage = (value: number) => Number((value * HEX_STAGE_SCALE).toFixed(2));
  const grid = {
    first_hex: [stage(HEX_ORIGIN_X - FIELD_IMAGE_X), stage(HEX_ORIGIN_Y - FIELD_IMAGE_Y)],
    step: [stage(HEX_STEP_X), stage(HEX_STEP_Y)],
    even_column_shift: stage(HEX_EVEN_COLUMN_SHIFT),
  };
  const lines = fields.map((field) => `    ${JSON.stringify(field)}`).join(',\n');
  writeFileSync(join(repoRoot(), 'src', 'lib', 'field-maps.json'), `{\n  "grid": ${JSON.stringify(grid)},\n  "fields": [\n${lines}\n  ]\n}\n`);
  console.log(`${fields.length} fields, ${fields.reduce((sum, field) => sum + field.maps.length, 0)} maps`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  void exportFieldMaps();
}
