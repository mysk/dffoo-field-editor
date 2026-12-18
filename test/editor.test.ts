import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import characters from '../src/data/characters.json';
import enemies from '../src/data/enemies.json';
import abilities from '../src/data/abilities.json';
import items from '../src/data/items.json';
import summons from '../src/data/summons.json';
import stages from '../src/data/stages.json';
import talks from '../src/data/talks.json';
import { addSite, changeKind, clearHex, fieldFileName, gateRequirement, moveHex, newSite, questHexes, revealedWith, setReveal, siteAt } from '../src/lib/edit';
import { readDraft } from '../src/lib/field/draft';
import { imageSrc } from '../src/lib/images';
import missionNames from '../src/data/missions.json';
import { GAME_BATTLE_FILES, fillBattle, missionFromGame } from '../src/lib/game-battles';
import stageTalks from '../src/data/stage-talks.json';
import { STAGES_WITHOUT_PICTURE, stageCutscenes, stagePicture } from '../src/lib/stages';
import { fieldMapFor, mapsOf } from '../src/lib/field-map';
import fieldMaps from '../src/lib/field-maps.json';
import { withStageNames, type Stage } from '../src/lib/resources';
import stageNames from '../src/lib/stage-names.json';
import Ajv from 'ajv';
import { checkFields, type NameTables } from '../src/lib/field/check';
import { compileFieldFile, parseFieldFile } from '../src/lib/field/compile';
import { battleFor, withHard } from '../src/lib/field/difficulty';
import { formatField } from '../src/lib/field/format';
import { HEX_HALF_EDGE, HEX_HALF_HEIGHT, HEX_HALF_WIDTH, fieldImageRect, hexPixel } from '../src/lib/field/hex';
import { revealedOnField, shownCleared, visibleOnField } from '../src/lib/field/gates';
import { fieldFileSchema, siteSchema, type FieldFile, type FieldSiteFile } from '../src/lib/field/schema';
import { fieldJsonSchema } from '../scripts/export-schema';
import { decodeField, encodeField, linkToken } from '../src/lib/share';

const root = fileURLToPath(new URL('..', import.meta.url));

function named(rows: { id: number; name: string }[]): Map<number, string> {
  return new Map(rows.map((row) => [row.id, row.name]));
}

function nameTables(): NameTables {
  return {
    characters: named(characters),
    enemies: named(enemies),
    abilities: named(abilities),
    summons: named(summons),
    talks: named(talks),
    stages: new Set(withStageNames(stages as Stage[], stageNames).map((stage) => stage.id)),
    items: new Map(items.map((item) => [`${item.item_type}:${item.item_id}`, item.name])),
  };
}

describe('stage names', () => {
  it('has a picture for every stage but the ones listed as having none', () => {
    const ids = (stages as Stage[]).map((stage) => stage.id);
    expect(ids).not.toContain(0);
    for (const id of ids) {
      const file = join(root, 'public', 'images', 'stages', `${String(id).padStart(3, '0')}.webp`);
      expect(existsSync(file), `stage ${id}`).toBe(!STAGES_WITHOUT_PICTURE.includes(id));
      expect(stagePicture(id) === null).toBe(STAGES_WITHOUT_PICTURE.includes(id));
    }
  });

  it('names every stage that has a picture, and lists cutscenes only for stages and talks that exist', () => {
    const ids = new Set((stages as Stage[]).map((stage) => stage.id));
    const named = new Set(stageNames.filter((row) => row.name).map((row) => row.id));
    for (const id of ids) expect(named.has(id), `stage ${id}`).toBe(!STAGES_WITHOUT_PICTURE.includes(id));
    const titles = new Set(talks.map((talk) => talk.id));
    for (const [id, seen] of Object.entries(stageTalks)) {
      expect(ids.has(Number(id)), `stage ${id}`).toBe(true);
      for (const talk of seen) expect(titles.has(talk), `talk ${talk}`).toBe(true);
    }
    expect(stageCutscenes(1)[0]).toBe(1);
    expect(stageCutscenes(18)).toEqual([]);
  });

  it('merges checked names over the extracted stages', () => {
    const merged = withStageNames(
      [{ id: 1, name: '', model: 'S001' }, { id: 50, name: '', model: 'S050' }],
      stageNames,
    );
    expect(merged.find((stage) => stage.id === 1)).toMatchObject({
      name: 'Prairie',
      confirmed: true,
      model: 'S001',
    });
    expect(merged.find((stage) => stage.id === 4)).toMatchObject({ name: 'Ruined Temple', confirmed: false });
    expect(merged.find((stage) => stage.id === 18)?.name ?? '').toBe('');
    expect(merged.map((stage) => stage.id)).toEqual([...merged.map((stage) => stage.id)].sort((a, b) => a - b));
  });
});

describe('example map', () => {
  it('is named after its field number in four digits', () => {
    expect([1, 230, 1887].map(fieldFileName)).toEqual(['field-0001.json', 'field-0230.json', 'field-1887.json']);
  });

  it('finds no problems when the installed resources are loaded', () => {
    const data = JSON.parse(readFileSync(join(root, 'examples', 'field-0001.json'), 'utf8')) as { field: number };
    const problems = checkFields([{ name: fieldFileName(data.field), data }], nameTables());
    expect(problems).toEqual([]);
  });

  it('reports a battle that is both a strong enemy and a side quest', () => {
    const data = JSON.parse(readFileSync(join(root, 'examples', 'field-0001.json'), 'utf8')) as { field: number; sites: { kind: string; hex: [number, number]; strong_enemy?: true; side_quest?: true }[] };
    const battle = data.sites.find((site) => site.kind === 'battle')!;
    battle.strong_enemy = true;
    battle.side_quest = true;
    const problems = checkFields([{ name: fieldFileName(data.field), data }], nameTables());
    expect(problems.map((problem) => problem.message)).toContain(`Battle at ${battle.hex.join(', ')} is both a strong enemy and a side quest; a battle can only be one`);
  });

  it('reports a site that is both the start and the goal', () => {
    const data = JSON.parse(readFileSync(join(root, 'examples', 'field-0001.json'), 'utf8')) as { field: number; sites: { kind: string; hex: [number, number]; revealed_by?: number | null; goal?: true }[] };
    const start = data.sites.find((site) => site.revealed_by === null)!;
    start.goal = true;
    const problems = checkFields([{ name: fieldFileName(data.field), data }], nameTables());
    expect(problems.map((problem) => problem.message)).toContain(`${start.kind === 'battle' ? 'Battle' : 'Cutscene'} at ${start.hex.join(', ')} is both the start and the goal; a site can only be one`);
  });

  it('reports a revealed hex that touches nothing already showing', () => {
    const data = JSON.parse(readFileSync(join(root, 'examples', 'field-0001.json'), 'utf8')) as { field: number; sites: { quest_id?: number; hex?: [number, number] }[] };
    data.sites.find((site) => site.quest_id === 305)!.hex = [2, 2];
    const problems = checkFields([{ name: fieldFileName(data.field), data }], nameTables());
    expect(problems.map((problem) => problem.message)).toContainEqual(expect.stringMatching(/reveals hexes that touch nothing already showing: \w+ at 2, 2$/));
  });
});

describe('field links', () => {
  it('opens the example map from the README', async () => {
    const link = /^\[chapter-1\]: (\S+)$/m.exec(readFileSync(join(root, 'README.md'), 'utf8'))![1];
    expect(await decodeField(linkToken(link)!)).toEqual(JSON.parse(readFileSync(join(root, 'examples', 'field-0001.json'), 'utf8')));
  });

  const example = (): FieldFile => fieldFileSchema.parse(JSON.parse(readFileSync(join(root, 'examples', 'field-0001.json'), 'utf8')));

  it('round-trips a field through a link token', async () => {
    const field = example();
    const token = await encodeField(field);
    expect(token.startsWith('v1.')).toBe(true);
    expect(await decodeField(token)).toEqual(field);
  });

  it('rejects a token from another version', async () => {
    await expect(decodeField('v0.aaaa')).rejects.toThrow(/does not know/);
  });

  it('finds the token in a pasted link, fragment or bare token', () => {
    expect(linkToken('https://mysk.github.io/field-editor/#f=v1.abc_-')).toBe('v1.abc_-');
    expect(linkToken('  #f=v1.abc\n')).toBe('v1.abc');
    expect(linkToken('f=v1.abc')).toBe('v1.abc');
    expect(linkToken('v1.abc')).toBe('v1.abc');
    expect(linkToken('https://mysk.github.io/field-editor/')).toBe(null);
    expect(linkToken('https://mysk.github.io/field-editor/#other')).toBe(null);
    expect(linkToken('   ')).toBe(null);
  });

  it('publishes a schema that accepts the example', () => {
    const validate = new Ajv({ strict: false }).compile(fieldJsonSchema());
    expect(validate(example())).toBe(true);
  });
});

describe('field maps', () => {
  it('has a file and a thumbnail for every map, and draws a field with its first one', () => {
    expect(fieldMaps.fields.length).toBeGreaterThan(0);
    const directory = join(root, 'public', 'images', 'maps');
    for (const { field, maps, overlays } of fieldMaps.fields) {
      for (const image of [...maps, ...(overlays ?? [])]) {
        expect(existsSync(join(directory, image.file)), `field ${field} ${image.file}`).toBe(true);
        expect(existsSync(join(directory, image.thumb)), `field ${field} ${image.thumb}`).toBe(true);
      }
      expect(maps[0].level).toBe(0);
      expect(fieldMapFor(field)).toMatchObject({ url: imageSrc(`maps/${maps[0].file}`), scale: maps[0].scale_x, scaleY: maps[0].scale_y });
      expect(mapsOf(field).map((map) => map.level)).toEqual(maps.map((map) => map.level));
    }
  });
});

function cutscene(questId: number, hex: [number, number], revealedBy: number | null, goal = false): FieldSiteFile {
  return {
    quest_id: questId,
    kind: 'cutscene',
    hex,
    revealed_by: revealedBy,
    before_talk: 4,
    ...(goal ? { goal: true as const } : {}),
  };
}

/** Start at (1, 1), goal at (1, 2), and a gate at (1, 3) that opens once the goal is cleared. */
function gateField(gate: FieldSiteFile, extra: FieldSiteFile[] = []): FieldFile {
  return {
    field: 7,
    sites: [
      cutscene(1, [1, 1], null),
      cutscene(2, [1, 2], 1, true),
      gate,
      ...extra,
    ],
  };
}

describe('gates', () => {
  const gate: FieldSiteFile = {
    quest_id: 3,
    kind: 'gate',
    hex: [1, 3],
    revealed_by: 1,
    opens_when: [2],
  };

  it('parses a gate and keeps canonical key order', () => {
    const file = fieldFileSchema.parse(gateField(gate));
    const formatted = formatField(file);
    const saved = JSON.parse(formatted) as { sites: Record<string, unknown>[] };
    const savedGate = saved.sites.find((site) => site.kind === 'gate');
    expect(savedGate && Object.keys(savedGate)).toEqual(['quest_id', 'kind', 'hex', 'revealed_by', 'opens_when']);
    expect(compileFieldFile(file).sites.find((site) => site.questId === 3)).toMatchObject({
      kind: 'gate',
      hexX: 1,
      hexY: 3,
      revealedBy: 1,
      opensWhen: [2],
    });
  });

  it('round-trips a gate through a link token', async () => {
    const file = fieldFileSchema.parse(gateField(gate));
    expect(await decodeField(await encodeField(file))).toEqual(file);
  });

  it('accepts a gate with no checker problems', () => {
    const problems = checkFields([{ name: 'gate.json', data: gateField(gate) }], nameTables());
    expect(problems).toEqual([]);
  });

  it('reports a gate that lists itself, a missing quest, or a quest twice', () => {
    const messages = (opens: number[]) => checkFields(
      [{ name: 'gate.json', data: gateField({ ...gate, opens_when: opens }) }],
      nameTables(),
    ).map((problem) => problem.message);
    expect(messages([3])).toContain('Gate at 1, 3 waits on itself');
    expect(messages([99])).toContain('Gate at 1, 3 waits on something that was deleted. Remove it under Opens when cleared.');
    expect(messages([2, 2])).toContainEqual(expect.stringMatching(/^Gate at 1, 3 lists the \w+ at 1, 2 twice$/));
  });

  it('rejects a gate with no conditions', () => {
    const problems = checkFields(
      [{ name: 'gate.json', data: gateField({ ...gate, opens_when: [] }) }],
      nameTables(),
    );
    expect(problems.some((problem) => problem.message.includes('choose what has to be cleared'))).toBe(true);
  });

  it('reports a gate that waits on a quest only it reveals', () => {
    const behind = cutscene(4, [1, 4], 3);
    const problems = checkFields(
      [{ name: 'gate.json', data: gateField({ ...gate, opens_when: [4] }, [behind]) }],
      nameTables(),
    );
    expect(problems.map((problem) => problem.message).join('\n')).toMatch(/wait on each other/);
  });

  it('lets no site share the gate hex, even one the gate reveals', () => {
    const replacement = cutscene(4, [1, 3], 3);
    const problems = checkFields([{ name: 'gate.json', data: gateField(gate, [replacement]) }], nameTables());
    expect(problems.map((problem) => problem.message)).toContain('Cutscene at 1, 3 shares its hex with a gate');
  });

  it('connects the sites a gate reveals through the open gate hex', () => {
    const beyond = cutscene(4, [1, 4], 3);
    const further = { kind: 'path' as const, hexes: [[1, 5]] as [number, number][], first_quest_id: 5, revealed_by: 3 };
    const problems = checkFields([{ name: 'gate.json', data: gateField(gate, [beyond, further]) }], nameTables());
    expect(problems).toEqual([]);
  });

  it('requires a site the gate reveals to touch a hex that is showing when the gate opens', () => {
    const away = cutscene(4, [5, 5], 3);
    const problems = checkFields([{ name: 'gate.json', data: gateField(gate, [away]) }], nameTables());
    expect(problems.map((problem) => problem.message)).toContain(
      'Clearing the gate at 1, 3 reveals hexes that touch nothing already showing: cutscene at 5, 5',
    );
  });

  it('sends what a shut gate holds back, which the game keeps in cloud until it opens', () => {
    const sites = compileFieldFile(gateField(gate, [cutscene(4, [2, 2], 3)])).sites;
    expect(visibleOnField(sites, []).map((site) => site.questId)).toEqual([1]);
    expect(visibleOnField(sites, [1]).map((site) => site.questId)).toEqual([1, 2, 3, 4]);
    expect(revealedOnField(sites, [1]).map((site) => site.questId)).toEqual([1, 2, 3]);
    expect(visibleOnField(sites, [2]).map((site) => site.questId)).toEqual([1]);
    expect(revealedOnField(sites, [1, 2]).map((site) => site.questId)).toEqual([1, 2, 3, 4]);
  });

  it('never sends a gate as cleared, since the game draws that as already open', () => {
    expect(shownCleared('gate', true)).toBe(false);
    expect(shownCleared('path', false)).toBe(true);
  });

  it('reports a site behind a gate that another showing hex touches', () => {
    const behind = cutscene(4, [1, 4], 3);
    const sideDoor = cutscene(5, [1, 5], 2);
    const problems = checkFields([{ name: 'gate.json', data: gateField(gate, [behind, sideDoor]) }], nameTables());
    expect(problems.map((problem) => problem.message)).toContain(
      'Cutscene at 1, 4 is behind the gate at 1, 3 but touches the cutscene at 1, 5, so it shows before the gate opens',
    );
    const deeper = cutscene(5, [1, 5], 4);
    const sealed = checkFields([{ name: 'gate.json', data: gateField(gate, [behind, deeper]) }], nameTables());
    expect(sealed.map((problem) => problem.message).filter((message) => message.includes('behind the gate'))).toEqual([]);
  });

  it('words each requirement as the game does', () => {
    const cloud = characters.find((character) => character.id === 1)!;
    const joins: FieldSiteFile = { ...cutscene(2, [1, 2], 1, true), clear_bonus: [{ gems: 50 }, { ally: 1 }] } as FieldSiteFile;
    const file = gateField(gate);
    const names = { talks, characters };
    expect(gateRequirement({ ...file, sites: [file.sites[0], joins, gate] }, 2, names)).toBe(`Make ${cloud.name} an ally`);
    const title = talks.find((talk) => talk.id === 4)!.name;
    expect(gateRequirement(file, 2, names)).toBe(`Clear ${title}`);
  });
});

describe('allies', () => {
  const old = {
    field: 7,
    sites: [
      { ...cutscene(1, [1, 1], null), chara_icon: 1, joins: true, clear_bonus: [{ gems: 50 }, { item_type: 7, item_id: 42, num: 2 }] },
      { ...cutscene(2, [1, 2], 1), chara_icon: 9 },
      { ...cutscene(3, [1, 3], 2, true), chara_icon: 9, joins: true },
    ],
  };

  it('opens a map saved when a cutscene said `joins`, and makes the ally a reward', () => {
    const read = readDraft(old, '(file)');
    if (!('file' in read)) throw new Error(read.errors.join());
    expect(read.file.sites.map((site) => site.kind === 'cutscene' && site.clear_bonus)).toEqual([
      [{ gems: 50 }, { item_type: 7, item_id: 42, num: 2 }, { ally: 1 }],
      undefined,
      [{ ally: 9 }],
    ]);
    expect(JSON.stringify(read.file)).not.toMatch(/joins|chara_icon/);
    expect(checkFields([{ name: 'old.json', data: old }], nameTables())).toEqual([]);
  });

  it('keeps the order of the rewards, with an ally as item type 4', () => {
    const file = parseFieldFile({ field: 7, sites: [{ ...cutscene(1, [1, 1], null), clear_bonus: [{ gems: 50 }, { ally: 1 }, { item_type: 7, item_id: 42, num: 2 }] }, cutscene(2, [1, 2], 1, true)] }, 'ally.json');
    const compiled = compileFieldFile(file);
    expect(compiled.sites[0].clearBonus).toEqual([
      { item_type: 99, item_id: 2, item_num: 50 },
      { item_type: 4, item_id: 1, item_num: 1 },
      { item_type: 7, item_id: 42, item_num: 2 },
    ]);
    expect(compiled.joins.get(1)).toBe(1);
    expect(compiled.sites[0].charaIcon).toBe(1);
  });

  it('reports gems, gil or an ally given twice, but not items', () => {
    const book = { item_type: 7, item_id: 42, num: 1 };
    const data = { field: 7, sites: [{ ...cutscene(1, [1, 1], null), clear_bonus: [{ gems: 50 }, { ally: 1 }, book, book, { gems: 5 }, { ally: 9 }] }, cutscene(2, [1, 2], 1, true)] };
    expect(checkFields([{ name: 'twice.json', data }], nameTables()).map((problem) => problem.message)).toEqual([
      expect.stringMatching(/gives gems twice/),
      expect.stringMatching(/gives an ally twice/),
    ]);
  });

  it('only lets a cutscene give an ally', () => {
    const chest = { kind: 'treasure', quest_id: 4, hex: [1, 4], revealed_by: 1, treasure: [{ ally: 1 }] };
    expect(readDraft({ field: 7, sites: [...old.sites, chest] }, '(file)')).toHaveProperty('errors');
  });
});

describe('map effects and rewards', () => {
  const example = (): FieldFile => fieldFileSchema.parse(JSON.parse(readFileSync(join(root, 'examples', 'field-0001.json'), 'utf8')));

  it('keeps the Torsions, the cutscene initial clear bonus and their key order through format and compile', () => {
    const field = example();
    const text = formatField(field);
    expect(fieldFileSchema.parse(JSON.parse(text))).toEqual(field);
    const sites = compileFieldFile(field).sites;
    expect(field.sites.filter((site) => 'torsion' in site && site.torsion).map((site) => 'quest_id' in site && site.quest_id)).toEqual([303, 306]);
    expect(sites.find((site) => site.questId === 301)?.clearBonus).toEqual([{ item_type: 99, item_id: 2, item_num: 50 }]);
    // A Torsion is sent as symbol_label 1 on its site; the game draws it one hex above: 303 on [8,11], 306 on [15,2].
    expect(sites.filter((site) => site.symbolLabel !== -1).map((site) => [site.questId, site.symbolLabel])).toEqual([[303, 1], [306, 1]]);
  });

  it('gives nothing for a battle with no clear bonus', () => {
    const field = example();
    const battle = field.sites.find((site) => site.kind === 'battle')!;
    if (battle.kind !== 'battle') throw new Error('no battle');
    delete battle.clear_bonus;
    expect(compileFieldFile(field).sites.find((site) => site.questId === battle.quest_id)!.battle!.clearBonus).toEqual([]);
  });

  it('pays a mission its own reward, nothing for null, and 20 gems when an older file leaves it out', () => {
    const field = example();
    const battle = field.sites.find((site) => site.kind === 'battle')!;
    if (battle.kind !== 'battle') throw new Error('no battle');
    battle.missions = [{ no_kos: true, reward: { gil: 500 } }, { within_turns: 20 }, { breaks: 1, reward: null }];
    const missions = compileFieldFile(field).sites.find((site) => site.questId === battle.quest_id)!.battle!.missions;
    expect(missions.map((mission) => mission.reward)).toEqual([
      { item_type: 99, item_id: 1, item_num: 500 },
      { item_type: 99, item_id: 2, item_num: 20 },
      null,
    ]);
  });

  it('starts a new battle with no rewards', () => {
    const field = example();
    const added = newSite(field, 'battle', [1, 1]);
    const { scoreReward, missions, clearBonus } = compileFieldFile({ ...field, sites: [...field.sites, added] }).sites.at(-1)!.battle!;
    expect([scoreReward, ...missions.map((mission) => mission.reward), ...clearBonus]).toEqual([null, null, null, null]);
  });

  it('rejects a Torsion on a path, treasure or gate', () => {
    const data = JSON.parse(readFileSync(join(root, 'examples', 'field-0001.json'), 'utf8')) as { sites: { kind: string; torsion?: boolean }[] };
    data.sites.find((site) => site.kind === 'path')!.torsion = true;
    expect(fieldFileSchema.safeParse(data).success).toBe(false);
  });
});

describe('difficulty', () => {
  type Battle = Extract<FieldSiteFile, { kind: 'battle' }>;
  const battle: Battle = {
    quest_id: 2,
    kind: 'battle',
    name: 'Pt. 1',
    hex: [1, 2],
    revealed_by: 1,
    goal: true,
    waves: [[{ enemy: 1, level: 1 }]],
    goal_score: 900,
    score_reward: { gems: 20 },
    missions: ['no_kos', { within_turns: 15 }, { breaks: 1 }],
    clear_bonus: [{ gems: 20 }],
  };
  const field = (site: FieldSiteFile): FieldFile => ({ field: 7, sites: [cutscene(1, [1, 1], null), site] });
  const hardBattle: Battle = { ...battle, hard: { waves: [[{ enemy: 1, level: 50 }]], goal_score: 20000 } };

  it('plays Hard as Normal when a battle sets nothing for it', () => {
    const file = fieldFileSchema.parse(field(battle));
    expect(compileFieldFile(file, 'hard')).toEqual(compileFieldFile(file));
  });

  it('lays Hard\'s own values over Normal and leaves the map alone', () => {
    const file = fieldFileSchema.parse(field(hardBattle));
    const normal = compileFieldFile(file).sites[1];
    const hard = compileFieldFile(file, 'hard').sites[1];
    expect(normal.battle).toMatchObject({ waves: [[{ enemy: 1, level: 1 }]], goalScore: 900 });
    expect(hard.battle).toMatchObject({ waves: [[{ enemy: 1, level: 50 }]], goalScore: 20000, missions: normal.battle!.missions });
    expect({ ...hard, battle: undefined }).toEqual({ ...normal, battle: undefined });
  });

  it('keeps only what differs from Normal, and drops `hard` when nothing does', () => {
    const edited = { ...battleFor(hardBattle, 'hard'), score_reward: { gil: 5000 }, goal_score: 900 };
    expect(withHard(hardBattle, edited).hard).toEqual({ waves: [[{ enemy: 1, level: 50 }]], score_reward: { gil: 5000 } });
    expect(withHard(hardBattle, battleFor(hardBattle, 'normal'))).toEqual(battle);
  });

  it('lets Hard clear a bonus that Normal sets', () => {
    const cleared = withHard(battle, { ...battle, clear_bonus: undefined });
    expect(cleared.hard).toEqual({ clear_bonus: [] });
    expect(battleFor(cleared, 'hard').clear_bonus).toBeUndefined();
    const unpaid = withHard(battle, { ...battle, score_reward: null });
    expect(unpaid.hard).toEqual({ score_reward: null });
    expect(battleFor(unpaid, 'hard').score_reward).toBeNull();
  });

  it('keeps what every clear gives, and lets Hard change or clear it', () => {
    const paid: Battle = { ...battle, items: [{ item_type: 11, item_id: 2, num: 3 }], gil: 120, enhancement: 5, exp: 40 };
    const file = fieldFileSchema.parse(field(paid));
    expect(compileFieldFile(file).sites[1].battle).toMatchObject({ items: [{ item_type: 11, item_id: 2, item_num: 3 }], gil: 120, enhancement: 5, exp: 40 });
    expect(compileFieldFile(fieldFileSchema.parse(field(battle))).sites[1].battle).toMatchObject({ items: [], gil: 28, enhancement: 0, exp: 4 });
    const harder = withHard(paid, { ...paid, gil: 900, items: undefined });
    expect(harder.hard).toEqual({ items: [], gil: 900 });
    expect(battleFor(harder, 'hard')).toMatchObject({ gil: 900, enhancement: 5, exp: 40 });
    expect(battleFor(harder, 'hard').items).toBeUndefined();
    expect(Object.keys(JSON.parse(formatField(file)).sites[1]).slice(-4)).toEqual(['items', 'exp', 'gil', 'enhancement']);
    expect(fieldFileSchema.safeParse(field({ ...battle, items: [{ gems: 20 }] } as never)).success).toBe(false);
  });

  it('saves `hard` after the battle\'s own values and round-trips it', async () => {
    const file = fieldFileSchema.parse(field({ ...battle, notes: 'n', hard: { goal_score: 20000, waves: [[{ enemy: 1, level: 50 }]] } }));
    const saved = JSON.parse(formatField(file)) as { sites: Record<string, unknown>[] };
    expect(Object.keys(saved.sites[1]).slice(-2)).toEqual(['hard', 'notes']);
    expect(Object.keys(saved.sites[1].hard as object)).toEqual(['waves', 'goal_score']);
    expect(await decodeField(await encodeField(file))).toEqual(file);
    expect(new Ajv({ strict: false }).validate(fieldJsonSchema(), file)).toBe(true);
  });

  it('rejects a Hard value that is not the battle\'s to change', () => {
    expect(fieldFileSchema.safeParse(field({ ...battle, hard: { hex: [3, 3] } } as never)).success).toBe(false);
    expect(fieldFileSchema.safeParse({ field: 7, sites: [{ ...cutscene(1, [1, 1], null), hard: {} }] }).success).toBe(false);
  });

  it('checks Hard\'s own enemies and rewards, and says they are Hard\'s', () => {
    const data = field({ ...battle, hard: { waves: [[{ enemy: 99999999, level: 50 }]] } });
    const messages = checkFields([{ name: 'hard.json', data }], nameTables()).map((problem) => problem.message);
    expect(messages).toEqual(['Hard: enemy 99999999 is not in the resources']);
  });
});

describe('an unfinished map', () => {
  const unfinished = (): FieldFile => {
    const file: FieldFile = { field: 7, sites: [cutscene(1, [1, 1], null)] };
    for (const [kind, y] of [['battle', 2], ['gate', 3], ['stairs', 4], ['treasure', 5], ['path', 6]] as const) {
      file.sites.push(newSite(file, kind, [1, y]));
    }
    return file;
  };

  it('opens again as it was saved, by file and by link', async () => {
    const file = unfinished();
    expect(fieldFileSchema.safeParse(file).success).toBe(false);
    expect(readDraft(JSON.parse(formatField(file)), '(file)')).toEqual({ file: JSON.parse(JSON.stringify(file)) });
    expect(readDraft(await decodeField(await encodeField(file)), '(link)')).toEqual({ file: JSON.parse(JSON.stringify(file)) });
    expect(readDraft({ field: 7, sites: [] }, '(file)')).toEqual({ file: { field: 7, sites: [] } });
  });

  it('opens with numbers left at zero or half typed', () => {
    const file = unfinished();
    const battle = file.sites[1];
    if (battle.kind !== 'battle') throw new Error('no battle');
    battle.score_reward = { gems: 0 };
    battle.goal_score = 1.5;
    battle.missions = ['no_kos', { in_party: 1, label: '' }, { breaks: 0 }];
    expect(readDraft(file, '(file)')).toEqual({ file });
  });

  it('lists everything left to do, not only the blanks', () => {
    const messages = checkFields([{ name: 'draft.json', data: unfinished() }], nameTables()).map((problem) => problem.message).join('\n');
    expect(messages).toMatch(/Battle at \d+, \d+: a battle needs a name/);
    expect(messages).toContain('choose what has to be cleared to open it');
    expect(messages).toContain('lead nowhere');
    expect(messages).toContain('The map has no goal');
    expect(messages).not.toMatch(/quest/i);
  });

  it('is still rejected by the importer', () => {
    expect(() => parseFieldFile(unfinished(), 'draft.json')).toThrow('a battle needs a name');
  });

  it('is not an excuse for a file the map cannot draw', () => {
    const bad = (change: object) => readDraft({ field: 7, sites: [{ ...unfinished().sites[1], ...change }] }, '(file)');
    for (const change of [{ hex: [1] }, { hex: [1.5, 2] }, { level: -1 }, { missions: [] }, { waves: [] }, { waves: undefined }, { kind: 'warp' }, { extra: 1 }]) {
      expect(bad(change)).toHaveProperty('errors');
    }
    expect(readDraft({ field: 0, sites: [] }, '(file)')).toHaveProperty('errors');
    expect(readDraft([], '(file)')).toHaveProperty('errors');
  });
});

describe('game battles', () => {
  const names = { characters, abilities };
  const example = (): FieldFile => fieldFileSchema.parse(JSON.parse(readFileSync(join(root, 'examples', 'field-0001.json'), 'utf8')));
  const battle = (): Extract<FieldSiteFile, { kind: 'battle' }> => ({
    ...(newSite(example(), 'battle', [1, 1]) as Extract<FieldSiteFile, { kind: 'battle' }>),
    name: 'Mine',
    missions: [{ no_kos: true, reward: { gil: 500 } }, { within_turns: 9, reward: null }, { breaks: 1 }],
  });

  it('only names stages, enemies and missions the editor can write', () => {
    const stageIds = new Set((stages as Stage[]).map((stage) => stage.id));
    const types = new Set(missionNames.map((row) => row.id));
    for (const file of GAME_BATTLE_FILES) {
      for (const entry of file.battles) {
        expect(stageIds.has(entry.stage), `${file.file} ${entry.id}`).toBe(true);
        for (const side of entry.hard ? [entry, entry.hard] : [entry]) {
          expect(side.waves.length).toBeGreaterThan(0);
          expect(side.missions).toHaveLength(3);
          for (const mission of side.missions) {
            expect(types.has(mission[0])).toBe(true);
            expect(missionFromGame(mission, names), `${file.file} ${side.id}`).not.toBeNull();
          }
        }
      }
    }
  });

  it('fills stage, enemies, score and missions on both difficulties, and keeps the name and rewards', () => {
    const source = GAME_BATTLE_FILES.find((file) => file.file === 'config_bq_main_002_data.bin')!.battles.find((entry) => entry.hard)!;
    const filled = fillBattle(battle(), source, names);
    expect(filled.name).toBe('Mine');
    expect(filled.stage_id).toBe(source.stage);
    expect(filled.goal_score).toBe(source.score);
    expect(filled.waves.map((wave) => wave.map((slot) => [slot.enemy, slot.level]))).toEqual(source.waves);
    expect(filled.missions[0]).toMatchObject({ reward: { gil: 500 } });
    expect(filled.missions[1]).toMatchObject({ reward: null });
    const hard = battleFor(filled, 'hard');
    expect(hard.goal_score).toBe(source.hard!.score);
    expect(hard.waves[0][0].level).toBe(source.hard!.waves[0][0][1]);
    expect(siteSchema.safeParse(filled).success).toBe(true);
  });

  it('writes the two missions the client adds, and compiles them to the mission types of the client', () => {
    expect(missionFromGame([5, 0], names)).toEqual({ no_breaks_taken: true });
    expect(missionFromGame([10, 0], names)).toEqual({ use_summon: true });
    expect(missionFromGame([8, 999999], names)).toBeNull();
    expect(missionFromGame([99, 0], names)).toBeNull();
    const field = example();
    const site = { ...battle(), missions: [{ no_breaks_taken: true }, { use_summon: true }, { no_kos: true }] } as FieldSiteFile;
    const compiled = compileFieldFile({ ...field, sites: [...field.sites, site] }).sites.at(-1)!.battle!;
    expect(compiled.missions.map((mission) => mission.type)).toEqual([5, 10, 2]);
  });
});

describe('starter fields', () => {
  it('open without problems and hold every battle of their chapter', () => {
    for (const source of GAME_BATTLE_FILES.filter((file) => file.kind === 'main')) {
      const name = fieldFileName(source.number);
      const data = JSON.parse(readFileSync(join(root, 'fields', name), 'utf8'));
      const file = fieldFileSchema.parse(data);
      expect(file.field).toBe(source.number);
      expect(file.sites).toHaveLength(source.battles.length);
      expect(new Set(file.sites.map((site) => ('hex' in site ? site.hex.join() : ''))).size).toBe(file.sites.length);
      // Nothing is wrong with them but what is still to do. What reveals each battle is not known, so none says.
      expect(file.sites.every((site) => site.revealed_by === undefined)).toBe(true);
      expect(checkFields([{ name, data }], null).map((problem) => problem.message)).toEqual([
        'The map has no start. Tick Start on its first cutscene or battle.',
        'The map has no goal. Tick Goal on its last cutscene or battle.',
        `${file.sites.length} hexes have no Revealed By yet`,
      ]);
    }
  });
});

describe('quest ids', () => {
  const start = cutscene(8, [1, 1], null);

  it('does not give a new site an id that a deleted one left behind', () => {
    const file: FieldFile = { field: 7, sites: [start, cutscene(5, [1, 2], 9)] };
    expect(newSite(file, 'battle', [1, 3])).toMatchObject({ quest_id: 10 });
  });

  it('are reported by place when two sites share one, with the hex to show', () => {
    const problems = checkFields([{ name: 'same.json', data: { field: 7, sites: [start, cutscene(8, [1, 2], 8)] } }], null);
    expect(problems).toContainEqual({
      file: 'same.json',
      hex: [1, 2, 0],
      message: 'Cutscene at 1, 2 has the same quest id as the cutscene at 1, 1. Delete one and place it again.',
    });
  });
});

describe('a field with several maps', () => {
  const stairs: FieldSiteFile = { quest_id: 2, kind: 'stairs', hex: [1, 2], revealed_by: 1, direction: 'up', to: [1, 1, 1] };
  const arrival: FieldSiteFile = { ...cutscene(3, [1, 1], 1, true), level: 1 } as FieldSiteFile;
  const file = (...sites: FieldSiteFile[]): FieldFile => ({ field: 10, sites: [cutscene(1, [1, 1], null), ...sites] });
  const messages = (data: FieldFile) => checkFields([{ name: 'maps.json', data }], null).map((problem) => problem.message);

  it('joins maps by stairs, and lets the same hex be used on each', () => {
    expect(messages(file(stairs, arrival))).toEqual([]);
    expect(messages(file(arrival)).join()).toContain('Not connected to the start: cutscene at 1, 1 on Map 2');
  });

  it('reports stairs that lead nowhere, or to an empty hex', () => {
    expect(messages(file({ ...stairs, to: [1, 2, 0] }, arrival)).join()).toContain('Stairs at 1, 2 lead nowhere');
    expect(messages(file({ ...stairs, to: [5, 5, 1] }, arrival)).join()).toContain('Stairs at 1, 2 lead to 5, 5 on Map 2, which is empty');
  });

  it('keeps the map and destination through save and compile', () => {
    const saved = fieldFileSchema.parse(JSON.parse(formatField(file(stairs, arrival))));
    expect(saved.sites[2].level).toBe(1);
    const { sites } = compileFieldFile(saved);
    expect(sites.map((site) => site.hexZ)).toEqual([0, 0, 1]);
    expect(sites[1]).toMatchObject({ questType: 8, charaIcon: 25, warpTo: { x: 1, y: 1, level: 1 } });
  });

  it('puts new sites on the map they were placed on, following the stairs that lead there', () => {
    const field = file(stairs);
    expect(siteAt(field, [1, 1, 1])).toBe(-1);
    expect(siteAt(field, [1, 1])).toBe(0);
    expect(newSite(field, 'battle', [1, 1, 1])).toMatchObject({ hex: [1, 1], level: 1, revealed_by: 2 });
    expect(newSite(field, 'battle', [1, 3, 0]).level).toBeUndefined();
  });
});

describe('hex layout', () => {
  it('places the Chapter 1 painting where ReDroid draws it', () => {
    // ReDroid at 1280x720 with hex (1, 12) centred: painting quad [-0.996853, -1262.340088, 2556, 2160], ring at (346.673, 360).
    const image = fieldImageRect(2, 3);
    const ring = hexPixel(1, 12);
    const screen = (x: number, y: number) => [346.673 + (x - ring.cx) * 0.9675, 360 + (y - ring.cy) * 0.9675];
    const [left, top] = screen(image.x, image.y);
    const [right, bottom] = screen(image.x + image.width, image.y + image.height);
    expect(left).toBeCloseTo(-0.996853, 3);
    expect(top).toBeCloseTo(-1262.340088, 3);
    expect(right - left).toBeCloseTo(2556, 3);
    expect(bottom - top).toBeCloseTo(2160, 3);
  });

  it('draws neighbouring columns so their corners meet', () => {
    for (const [x, y] of [[1, 1], [2, 1], [5, 7], [6, 7]]) {
      const here = hexPixel(x, y);
      // The south-east neighbour is in the same row from an odd column and the next row from an even one.
      const east = hexPixel(x + 1, x % 2 ? y : y + 1);
      expect(east.cx - HEX_HALF_WIDTH).toBeCloseTo(here.cx + HEX_HALF_EDGE);
      expect(east.cy).toBeCloseTo(here.cy + HEX_HALF_HEIGHT);
    }
  });
});

describe('moving a site', () => {
  const start: FieldSiteFile = { quest_id: 1, kind: 'cutscene', hex: [1, 1], revealed_by: null, before_talk: 0 };
  const path: FieldSiteFile = { kind: 'path', hexes: [[1, 2], [1, 3]], first_quest_id: 2, revealed_by: 1 };
  const stairs: FieldSiteFile = { quest_id: 4, kind: 'stairs', hex: [1, 4], revealed_by: 3, direction: 'up', to: [1, 1, 0] };
  const field: FieldFile = { field: 1, sites: [start, path, stairs] };

  it('keeps everything but the hex, and stairs that led there follow it', () => {
    const moved = moveHex(field, [1, 1], [2, 1]);
    expect(moved.sites[0]).toEqual({ ...start, hex: [2, 1] });
    expect(moved.sites[2]).toEqual({ ...stairs, to: [2, 1, 0] });
  });

  it('moves one hex of a path and leaves its order alone', () => {
    expect(moveHex(field, [1, 3], [2, 3]).sites[1]).toEqual({ ...path, hexes: [[1, 2], [2, 3]] });
  });

  it('can move to another map, and takes one hex of a longer path with its quest id', () => {
    expect(moveHex(field, [1, 4], [5, 5, 1]).sites[2]).toEqual({ ...stairs, hex: [5, 5], level: 1 });
    const moved = moveHex(field, [1, 3], [5, 5, 1]);
    expect(moved.sites.slice(1, 3)).toEqual([
      { ...path, hexes: [[1, 2]] },
      { ...path, hexes: [[5, 5]], first_quest_id: 3, level: 1 },
    ]);
  });

  it('does nothing when the hex is taken', () => {
    expect(moveHex(field, [1, 1], [1, 2])).toBe(field);
  });
});

describe('what reveals a hex', () => {
  const start: FieldSiteFile = { quest_id: 1, kind: 'cutscene', hex: [1, 1], revealed_by: null, before_talk: 0 };
  const from = (file: FieldFile, hexes: [number, number][]) => hexes.reduce((next, hex) => addSite(next, 'path', hex), file);
  const reveal = (file: FieldFile, hex: [number, number]) => file.sites[siteAt(file, hex)].revealed_by;
  const problems = (file: FieldFile) => checkFields([{ name: 'field.json', data: file }], null);

  it('reveals a run of new path with what it leads from, and what comes after with the newest thing beside it', () => {
    const path = from({ field: 1, sites: [start] }, [[1, 2], [1, 3], [1, 4]]);
    // The file keeps the run as one site, though each hex was laid on its own.
    expect(path.sites[1]).toEqual({ kind: 'path', hexes: [[1, 2], [1, 3], [1, 4]], first_quest_id: 2, revealed_by: 1 });
    const battle = addSite(path, 'battle', [1, 5]);
    expect(reveal(battle, [1, 5])).toBe(1);
    expect(reveal(addSite(battle, 'path', [1, 6]), [1, 6])).toBe(5);
  });

  it('leaves a map laid out first with no reveal, as one problem however many hexes it has', () => {
    const laid = from({ field: 1, sites: [] }, [[1, 1], [1, 2], [1, 3], [1, 4], [1, 5]]);
    expect(laid.sites).toEqual([{ kind: 'path', hexes: [[1, 1], [1, 2], [1, 3], [1, 4], [1, 5]], first_quest_id: 1001 }]);
    const open = problems(laid).filter((problem) => problem.hexes);
    expect(open.map((problem) => problem.message)).toEqual(['5 hexes have no Revealed By yet']);
    expect(open[0].hexes).toHaveLength(5);
    expect(readDraft(JSON.parse(formatField(laid)), 'field.json')).toEqual({ file: laid });
    expect(() => parseFieldFile(laid, 'field.json')).toThrow('unfinished');
  });

  it('does not change what reveals a hex when what is on it changes', () => {
    const laid = from({ field: 1, sites: [] }, [[1, 1], [1, 2], [1, 3], [1, 4], [1, 5]]);
    const battle = changeKind(laid, [1, 3], 'battle');
    expect(battle.sites.map((site) => site.kind)).toEqual(['path', 'battle', 'path']);
    expect(battle.sites.every((site) => site.revealed_by === undefined)).toBe(true);
    expect(questHexes(battle).map((row) => row.questId).sort()).toEqual([1001, 1002, 1003, 1004, 1005]);
    expect(revealedWith(battle, [1, 1])).toHaveLength(5);
    expect(problems(battle).filter((problem) => problem.hexes).map((problem) => problem.message)).toEqual(['5 hexes have no Revealed By yet']);
  });

  it('moves hexes to another reveal only when it is set, whatever is on them', () => {
    const laid = from({ field: 1, sites: [] }, [[1, 1], [1, 2], [1, 3], [1, 4], [1, 5]]);
    const built = changeKind(changeKind(laid, [1, 5], 'cutscene'), [1, 2], 'battle');
    const set = setReveal(built, [[1, 3], [1, 4], [1, 5]], 1002);
    expect(revealedWith(set, [1, 4]).map(([, y]) => y).sort()).toEqual([3, 4, 5]);
    expect(revealedWith(set, [1, 1]).map(([, y]) => y).sort()).toEqual([1, 2]);
    expect(set.sites.find((site) => site.kind === 'path' && site.revealed_by === 1002)).toMatchObject({ hexes: [[1, 3], [1, 4]], first_quest_id: 1003 });
    // A hex is not revealed by itself, and nothing changes when nothing would.
    expect(reveal(setReveal(set, [[1, 2]], 1002), [1, 2])).toBeUndefined();
    expect(setReveal(set, [[1, 3]], 1002)).toBe(set);
    expect(reveal(setReveal(set, [[1, 3]], undefined), [1, 3])).toBeUndefined();
  });

  it('keeps the reveal of the hexes left when one in the middle of a path is deleted', () => {
    const path = from({ field: 1, sites: [start] }, [[1, 2], [1, 3], [1, 4]]);
    expect(clearHex(path, [1, 3]).sites.slice(1)).toEqual([
      { kind: 'path', hexes: [[1, 2]], first_quest_id: 2, revealed_by: 1 },
      { kind: 'path', hexes: [[1, 4]], first_quest_id: 4, revealed_by: 1 },
    ]);
  });

  it('opens a map where a path was said to reveal something, as revealed by what reveals that path', () => {
    const saved = {
      field: 1,
      sites: [
        start,
        { kind: 'path', hexes: [[1, 2]], first_quest_id: 2, revealed_by: 1 },
        { kind: 'path', hexes: [[1, 3]], first_quest_id: 3, revealed_by: 2 },
        { quest_id: 4, kind: 'cutscene', hex: [1, 4], revealed_by: 3, before_talk: 0, goal: true },
      ],
    };
    const opened = readDraft(saved, 'field.json');
    expect('file' in opened && opened.file.sites.map((site) => site.revealed_by)).toEqual([null, 1, 1, 1]);
    expect(problems(saved as FieldFile).map((problem) => problem.message).filter((message) => message.includes('path'))).toEqual([]);
  });
});

describe('list options', () => {
  it('lists each name once, without ids, and shows a later id of that name as the listed one', async () => {
    const { namedOptions, shownValue } = await import('../src/lib/options');
    const options = namedOptions([{ id: 1, name: 'Ifrit' }, { id: 4, name: 'Chocobo' }, { id: 8, name: 'Ifrit' }, { id: 9, name: '' }]);
    expect(options).toEqual([{ value: '1', label: 'Ifrit' }, { value: '4', label: 'Chocobo' }, { value: '9', label: 'Unnamed (9)' }]);
    expect(shownValue(options, '8')).toBe('1');
    expect(shownValue(options, '4')).toBe('4');
  });
});
