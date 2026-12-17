import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import sharp from 'sharp';
import { readTextures, repoRoot, unpack, type Texture } from './export-field-maps';

/** The game's window frame and buttons, for CSS to stretch. Both files are in the app itself, not its downloads. */
const ASSETS = resolve(process.env.DFFOO_GAME_DIR ?? resolve(repoRoot(), '..', 'dff-oo-game'), 'client', 'unpacked', 'assets');
const OUT = join(repoRoot(), 'public', 'images', 'ui');

/** A window, with a button, a hand and an ornament beside it on one sheet. */
const WINDOW = { folder: '60', file: 'common_win.g1t.dz', box: { left: 14, top: 140, width: 106, height: 106 } };

/** The yes and no buttons, each in three pieces: left end, middle, right end. */
const BUTTONS = { folder: '45', file: 'common_btn_yesno_72nd.g1t' };
const COLOURS = { 'button-blue': [20, 19, 18], 'button-red': [14, 13, 12] };

const image = (texture: Texture) =>
  sharp(texture.rgba, { raw: { width: texture.width, height: texture.height, channels: 4 } });

/** The picture without its clear edges. */
const trim = (picture: Buffer) =>
  sharp(picture)
    .trim({ background: { r: 0, g: 0, b: 0, alpha: 0 }, threshold: 0 })
    .png({ compressionLevel: 9 })
    .toBuffer({ resolveWithObject: true });

async function save(name: string, picture: Buffer): Promise<void> {
  const { data, info } = await trim(picture);
  writeFileSync(join(OUT, `${name}.png`), data);
  console.log(`${name} ${info.width}x${info.height}`);
}

async function exportUi(): Promise<void> {
  mkdirSync(OUT, { recursive: true });
  const [sheet] = readTextures(unpack(join(ASSETS, WINDOW.folder, WINDOW.file), WINDOW.file));
  await save('window', await image(sheet!).extract(WINDOW.box).png().toBuffer());

  const buttons = readTextures(readFileSync(join(ASSETS, BUTTONS.folder, BUTTONS.file)));
  for (const [name, pieces] of Object.entries(COLOURS)) {
    const parts = await Promise.all(pieces.map(async (index) => trim(await image(buttons[index]!).png().toBuffer())));
    const height = Math.max(...parts.map(({ info }) => info.height));
    let width = 0;
    const layers = parts.map(({ data, info }) => {
      const layer = { input: data, left: width, top: Math.round((height - info.height) / 2) };
      width += info.width;
      return layer;
    });
    const canvas = { width, height, channels: 4 as const, background: { r: 0, g: 0, b: 0, alpha: 0 } };
    await save(name, await sharp({ create: canvas }).composite(layers).png().toBuffer());
  }
}

void exportUi();
