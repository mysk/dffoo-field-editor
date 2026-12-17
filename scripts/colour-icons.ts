import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import sharp from 'sharp';
import { indexAssets, readTextures, repoRoot, unpack } from './export-field-maps';

/** The textures colour-icons.py takes its colours from, by file and number. */
const TEXTURES: Record<string, number[]> = {
  WorldMapContinent: [0, 1, 5, 10],
  WorldMapContinent_2: [3, 4],
  WorldMapContinent_3: [1, 9, 21],
  WorldMapContinent_4_Color: [2],
  WorldMapCloud_2: [10],
};

async function colourIcons(): Promise<void> {
  const game = process.env.DFFOO_GAME_DIR ?? resolve(repoRoot(), '..', 'dff-oo-game');
  const title = 'TitleImage0001.g1t.dz';
  const assets = indexAssets();
  const folder = mkdtempSync(join(tmpdir(), 'dffoo-icons-'));
  const write = async (file: string, source: string, indexes: number[]) => {
    const textures = readTextures(unpack(source, file));
    for (const index of indexes) {
      const texture = textures[index];
      if (!texture) throw new Error(`${file} texture ${index} is empty`);
      const name = `${file.replace('.g1t.dz', '')}-${String(index).padStart(2, '0')}.png`;
      const raw = { width: texture.width, height: texture.height, channels: 4 as const };
      await sharp(texture.rgba, { raw }).png().toFile(join(folder, name));
    }
  };
  try {
    for (const [name, indexes] of Object.entries(TEXTURES)) {
      const file = `${name}.g1t.dz`;
      const source = assets.get(file.toLowerCase());
      if (!source) throw new Error(`missing ${file}`);
      await write(file, source, indexes);
    }
    await write(title, join(game, 'client', 'unpacked', 'assets', '72', title), [0]);
    const result = spawnSync('python', [join(repoRoot(), 'scripts', 'colour-icons.py'), folder], { cwd: repoRoot(), stdio: 'inherit' });
    if (result.error) throw result.error;
    if (result.status !== 0) throw new Error(`colour-icons.py stopped with ${result.status}`);
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
}

void colourIcons();
