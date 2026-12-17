import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import sharp from 'sharp';
import { indexAssets, readTextures, repoRoot, unpack } from './export-field-maps';

const FILE = 'FieldMap_Hex.g1t.dz';

/** Every texture of FieldMap_Hex, in file order. The names describe the picture; only some have a known use. */
const ICONS = [
  'cloud', 'glow', 'helmet-gold', 'helmet-bronze', 'helmet-silver', 'helmet-green', 'treasure', 'hex-outline',
  'cutscene', 'arch-purple', 'star', 'arch-stone', 'emblem', 'hex-grid', 'hex-event', 'cleared',
  'clear-question', 'complete', 'new', 'cloud-2', 'cloud-3', 'cloud-4', 'battle', 'label-plate',
  'stairs-down', 'stairs-up', 'cards-silver', 'perfect-mission', 'knight-gold', 'knight-bronze', 'compass', 'knight-gold-winged',
  'knight-bronze-winged', 'start', 'goal', 'star-large', 'cards-gold', 'cards-bronze', 'knight-gold-red', 'knight-red',
  'knight-gold-placeholder', 'knight-bronze-placeholder', 'knight-fire', 'chest-fire', 'chest-fire-locked', 'skip', 'hex-selected',
];

/** The world map's own set of icons for its places, textures 2 to 9. What the client uses each for is not known. */
const WORLD_FILE = 'WorldMap_icon_replace.g1t.dz';
const WORLD_ICONS = ['world-rift', 'world-palace', 'world-crystal', 'world-towers', 'world-island', 'world-party', 'world-spires', 'world-pages'];

/** The speech bubbles characters show in cutscenes. */
const BUBBLE_FILE = 'talk_icon.g1t.dz';
const BUBBLES = [
  'bubble-question', 'bubble-scribble', 'bubble-heart', 'bubble-exclamation', 'bubble-music', 'bubble-sweat',
  'bubble-sparkle', 'bubble-blush', 'bubble-tears', 'bubble-dots', 'bubble-huff', 'bubble-sleep',
];

/** The chat stickers the editor uses, by number, out of the client's 393. Texture 0 is the still; the rest animate it. */
const STICKERS: Record<string, string> = {
  '0000': 'sticker-point',
  '0002': 'sticker-sorry',
  '0008': 'sticker-awesome',
  '0013': 'sticker-lets-go',
  '0014': 'sticker-huh',
  '0016': 'sticker-dont-give-up',
};

/** Hex frames are lined up by the texture's own geometry, so they keep their empty edges. */
const WHOLE = new Set(['hex-grid', 'hex-event', 'hex-selected', 'hex-outline']);
const MARGIN = 2;

interface Pixels {
  rgba: Buffer;
  width: number;
  height: number;
}

/** The box around every pixel that is not fully clear, with a small margin. */
function visibleBox({ rgba, width, height }: Pixels) {
  let [left, top, right, bottom] = [width, height, -1, -1];
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      if (rgba[(y * width + x) * 4 + 3] === 0) continue;
      left = Math.min(left, x);
      right = Math.max(right, x);
      top = Math.min(top, y);
      bottom = Math.max(bottom, y);
    }
  }
  left = Math.max(0, left - MARGIN);
  top = Math.max(0, top - MARGIN);
  return { left, top, width: Math.min(width, right + MARGIN + 1) - left, height: Math.min(height, bottom + MARGIN + 1) - top };
}

async function exportMapIcons(): Promise<void> {
  const assets = indexAssets();
  const load = (file: string) => {
    const source = assets.get(file.toLowerCase());
    if (!source) throw new Error(`missing ${file}`);
    return readTextures(unpack(source, file));
  };
  const textures = load(FILE);
  if (textures.length !== ICONS.length) throw new Error(`${FILE} has ${textures.length} textures, expected ${ICONS.length}`);
  const outDir = join(repoRoot(), 'public', 'images', 'icons');
  mkdirSync(outDir, { recursive: true });
  const manifest: object[] = [];

  async function write(name: string, pixels: Pixels | null, from: { index: number; over?: number }, file = FILE) {
    if (!pixels) throw new Error(`${file} texture ${from.index} is empty`);
    const raw = { raw: { width: pixels.width, height: pixels.height, channels: 4 as const } };
    const box = WHOLE.has(name) ? { left: 0, top: 0, width: pixels.width, height: pixels.height } : visibleBox(pixels);
    writeFileSync(join(outDir, `${name}.png`), await sharp(pixels.rgba, raw).extract(box).png({ compressionLevel: 9 }).toBuffer());
    manifest.push({ name, file, ...from, width: box.width, height: box.height });
  }

  const at = (index: number): Pixels => {
    const texture = textures[index];
    if (!texture) throw new Error(`texture ${index} is empty`);
    return texture;
  };
  for (const [index, name] of ICONS.entries()) await write(name, at(index), { index });

  // The gate's emblem is the star, drawn over the arch on the same canvas.
  const [arch, star] = [at(9), at(10)];
  const layer = (pixels: Pixels) => ({ raw: { width: pixels.width, height: pixels.height, channels: 4 as const } });
  const gate = await sharp(arch.rgba, layer(arch)).composite([{ input: star.rgba, ...layer(star) }]).raw().toBuffer();
  await write('gate', { rgba: gate, width: arch.width, height: arch.height }, { index: 9, over: 10 });

  const world = load(WORLD_FILE);
  for (const [at, name] of WORLD_ICONS.entries()) await write(name, world[at + 2], { index: at + 2 }, WORLD_FILE);
  await write('name-plate', world[0], { index: 0 }, WORLD_FILE);
  const bubbles = load(BUBBLE_FILE);
  for (const [index, name] of BUBBLES.entries()) await write(name, bubbles[index], { index }, BUBBLE_FILE);
  for (const [number, name] of Object.entries(STICKERS)) {
    const file = `stl_stamp_${number}.g1t.dz`;
    await write(name, load(file)[0], { index: 0 }, file);
  }

  writeFileSync(join(outDir, 'manifest.json'), `${JSON.stringify(manifest, null, 2)}\n`);
  console.log(`${manifest.length} icons`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) void exportMapIcons();
