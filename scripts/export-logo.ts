import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import sharp from 'sharp';
import { indexAssets, readTextures, repoRoot, unpack } from './export-field-maps';

/**
 * The whole DISSIDIA FINAL FANTASY OPERA OMNIA logo, for a dark background. DISSIDIA comes from the client; the two
 * lines under it come from the official art in logo-on-black.png, because the client only has them drawn for a pale sky.
 *
 * DISSIDIA is cut out of a title screen. No copy with a clear background was found in the client: every
 * TitleImage has it flattened onto its painting. This one has plain sky behind it, and a white line right round it.
 */
const FILE = 'TitleImage0003.g1t.dz';
const SIZE = 2048;
const CROP = { left: 715, top: 495, width: 465, height: 170 };

/** Sky is grey-blue: no channel far from another, darker than the white line, lighter than the letters' shadows. */
const SKY = { darkest: 95, lightest: 215, spread: 47 };
/** Smaller patches of grey belong to the letters. */
const SMALLEST_SKY = 60;

/** The official logo on black, cropped so that DISSIDIA fills its width. The two lines are below these rows. */
const ON_BLACK = fileURLToPath(new URL('logo-on-black.png', import.meta.url));
const FINAL_FANTASY = { left: 84, top: 72, width: 144, height: 28 };
const OPERA_OMNIA = { left: 0, top: 100, width: 313, height: 32 };

/** Over a map it shows at 70px: a copy at twice that, since browsers shrink it roughly from much more. */
const SMALL_HEIGHT = 140;

/** The painting behind the start page: the last world map, in colour, without the sky and sea at its edges. */
const WORLD_FILE = 'WorldMap_4_Color.g1t.dz';
const WORLD = { left: 0, top: 600, width: 4096, height: 1900 };

type Test = (at: number) => boolean;

/** Every joined-up group of pixels that passes the test. */
function regions(test: Test): number[][] {
  const { width, height } = CROP;
  const seen = new Uint8Array(width * height);
  const found: number[][] = [];
  for (let start = 0; start < seen.length; start += 1) {
    if (seen[start] || !test(start)) continue;
    seen[start] = 1;
    const region = [start];
    for (const at of region) {
      for (const next of neighbours(at)) {
        if (seen[next] || !test(next)) continue;
        seen[next] = 1;
        region.push(next);
      }
    }
    found.push(region);
  }
  return found;
}

function neighbours(at: number): number[] {
  const { width, height } = CROP;
  const x = at % width;
  return [x > 0 ? at - 1 : -1, x < width - 1 ? at + 1 : -1, at - width, at + width].filter((next) => next >= 0 && next < width * height);
}

/** Art drawn on black, made see-through: a pixel is as solid as it is bright. */
async function liftOffBlack(area: { left: number; top: number; width: number; height: number }, scale: number): Promise<Buffer> {
  const { data, info } = await sharp(ON_BLACK)
    .extract(area)
    .resize(Math.round(area.width * scale), Math.round(area.height * scale), { kernel: 'lanczos3' })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  for (let at = 0; at < data.length; at += 4) {
    const light = Math.max(data[at]!, data[at + 1]!, data[at + 2]!);
    const solid = Math.min(1, Math.max(0, (light - 16) / 180));
    for (let channel = 0; channel < 3; channel += 1) data[at + channel] = solid ? Math.min(255, data[at + channel]! / solid) : 0;
    data[at + 3] = Math.round(solid * 255);
  }
  return sharp(data, { raw: { width: info.width, height: info.height, channels: 4 } }).png().toBuffer();
}

async function exportLogo(): Promise<void> {
  const game = process.env.DFFOO_GAME_DIR;
  if (!game) throw new Error('set DFFOO_GAME_DIR to the dff-oo-game folder');
  const g1t = unpack(join(game, 'client', 'unpacked', 'assets', '74', FILE), FILE);
  const pixels = g1t.subarray(g1t.length - SIZE * SIZE * 2); // one RGB565 texture (type 0x34), at the end of the file

  const { left, top, width, height } = CROP;
  const rgba = Buffer.alloc(width * height * 4, 255);
  for (let at = 0; at < width * height; at += 1) {
    const value = pixels.readUInt16LE(((top + Math.floor(at / width)) * SIZE + left + (at % width)) * 2);
    rgba[at * 4] = Math.round(((value >> 11) * 255) / 31);
    rgba[at * 4 + 1] = Math.round((((value >> 5) & 63) * 255) / 63);
    rgba[at * 4 + 2] = Math.round(((value & 31) * 255) / 31);
  }
  const darkest = (at: number) => Math.min(rgba[at * 4]!, rgba[at * 4 + 1]!, rgba[at * 4 + 2]!);
  const lightest = (at: number) => Math.max(rgba[at * 4]!, rgba[at * 4 + 1]!, rgba[at * 4 + 2]!);

  const sky = new Set(
    regions((at) => darkest(at) > SKY.darkest && darkest(at) < SKY.lightest && lightest(at) - darkest(at) < SKY.spread)
      .filter((region) => region.length >= SMALLEST_SKY)
      .flat(),
  );
  // What is left is the lettering, and scraps of the painting around it.
  const logo = new Set(regions((at) => !sky.has(at)).sort((a, b) => b.length - a.length)[0]);

  let [x0, y0, x1, y1] = [width, height, 0, 0];
  const shade = Array.from({ length: width * height }, (_, at) => darkest(at));
  for (let at = 0; at < width * height; at += 1) {
    if (!logo.has(at)) {
      // The white line fades into the sky over one pixel: keep that as part-clear white.
      const edge = neighbours(at).some((next) => logo.has(next)) && sky.has(at);
      rgba.fill(255, at * 4, at * 4 + 3);
      rgba[at * 4 + 3] = edge ? Math.max(0, Math.round(((shade[at]! - 170) / 85) * 255)) : 0;
      continue;
    }
    x0 = Math.min(x0, at % width);
    x1 = Math.max(x1, at % width);
    y0 = Math.min(y0, Math.floor(at / width));
    y1 = Math.max(y1, Math.floor(at / width));
  }
  const box = { left: x0 - 1, top: y0 - 1, width: x1 - x0 + 3, height: y1 - y0 + 3 };
  const dissidia = await sharp(rgba, { raw: { width, height, channels: 4 } }).extract(box).png().toBuffer();

  const scale = box.width / OPERA_OMNIA.width;
  const lines = await Promise.all([FINAL_FANTASY, OPERA_OMNIA].map(async (line) => ({
    input: await liftOffBlack(line, scale),
    left: Math.round(line.left * scale),
    top: Math.round(line.top * scale),
  })));
  const size = { width: box.width, height: Math.round((OPERA_OMNIA.top + OPERA_OMNIA.height) * scale) };
  const whole = await sharp({ create: { ...size, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
    .composite([...lines, { input: dissidia, left: 0, top: 0 }])
    .png()
    .toBuffer();
  const images = join(repoRoot(), 'public', 'images', 'title');
  mkdirSync(images, { recursive: true });
  const trimmed = await sharp(whole).trim().png({ compressionLevel: 9 }).toFile(join(images, 'logo.png'));
  console.log(`logo.png ${trimmed.width}x${trimmed.height}`);
  const small = await sharp(join(images, 'logo.png'))
    .resize({ height: SMALL_HEIGHT, kernel: 'lanczos3' })
    .png({ compressionLevel: 9 })
    .toFile(join(images, 'logo-small.png'));
  console.log(`logo-small.png ${small.width}x${small.height}`);

  const source = indexAssets().get(WORLD_FILE.toLowerCase());
  const world = source && readTextures(unpack(source, WORLD_FILE))[0];
  if (!world) throw new Error(`missing ${WORLD_FILE}`);
  await sharp(world.rgba, { raw: { width: world.width, height: world.height, channels: 4 } })
    .extract(WORLD)
    .resize({ width: 2400 })
    .removeAlpha()
    .webp({ quality: 80 })
    .toFile(join(images, 'world.webp'));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) void exportLogo();
