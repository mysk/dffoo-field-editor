import { mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import abilities from '../src/data/abilities.json';
import characters from '../src/data/characters.json';
import { emptyField, fieldFileName, newSite } from '../src/lib/edit';
import { formatField } from '../src/lib/field/format';
import { fieldFileSchema, type FieldSiteFile } from '../src/lib/field/schema';
import { GAME_BATTLE_FILES, fillBattle } from '../src/lib/game-battles';

/**
 * Writes fields/field-000N.json: a chapter's battles as the app's own tables have them, set down in a block at the
 * top left of the map for someone to move into place. The other tables are left out: nothing says which field they belong to.
 * Nothing says what reveals each battle either, or which one is the start, so every `revealed_by` is left out.
 */
const PER_ROW = 8;
const out = resolve(fileURLToPath(new URL('..', import.meta.url)), 'fields');

async function main() {
  await mkdir(out, { recursive: true });
  for (const source of GAME_BATTLE_FILES.filter((file) => file.kind === 'main')) {
    const field = emptyField(source.number);
    source.battles.forEach((battle, index) => {
      const at: [number, number] = [1 + (index % PER_ROW), 1 + Math.floor(index / PER_ROW)];
      const { revealed_by: _, ...site } = newSite(field, 'battle', at) as Extract<FieldSiteFile, { kind: 'battle' }>;
      field.sites.push({
        ...fillBattle(site, battle, { characters, abilities }),
        name: `Battle ${battle.id} (Lv ${battle.level})`,
        sources: [`${source.file}: battle ${battle.id}${battle.hard ? `, Hard from battle ${battle.hard.id}` : ''}`],
      });
    });
    const file = fieldFileSchema.parse(field);
    await writeFile(resolve(out, fieldFileName(source.number)), formatField(file));
    console.log(`${fieldFileName(source.number)}: ${file.sites.length} battles`);
  }
}

void main();
