import { useMemo, type ReactNode } from 'react';
import { Combobox as BaseCombobox } from '@base-ui/react/combobox';
import { Button, CheckIcon, Checkbox, CloseIcon, Combobox, GameIcon, gameIconSrc, IconButton, type Option, Select, Tab, TabList, TabPanel, Tabs, TextField } from '../ui';
import { FALLBACK, MISSION_TYPES, missionReward } from '../lib/field/compile';
import { DIFFICULTIES, battleFor, withHard, type Difficulty } from '../lib/field/difficulty';
import { rewardKind, type CutsceneRewardFile, type ItemFile, type MissionFile, type RewardFile, type FieldFile, type FieldSiteFile } from '../lib/field/schema';
import type { Resources } from '../lib/resources';
import { KINDS, changeKind, clearHex, clearHexes, gateRequirement, levelOf, questHexes, sameHex, setReveal, siteAt, siteLabel, type HexAt, type Kind } from '../lib/edit';
import { GAME_HEX_FRAME, battleHelmet, difficultySrc, kindIcon, siteIcon, stairsIcon } from '../lib/game-icons';
import { HEX_HALF_EDGE, HEX_HALF_HEIGHT, HEX_HALF_WIDTH } from '../lib/field/hex';
import { mapName } from '../lib/field-map';
import { labelledOptions, namedOptions, shownValue, stageOptions } from '../lib/options';
import { StagePicker } from './StagePicker';
import styles from './SitePanel.module.css';

type Battle = Extract<FieldSiteFile, { kind: 'battle' }>;
/** What Normal and Hard each have for a battle. The tab stays put when another battle is picked. */
export type BattleTab = 'enemies' | 'goals' | 'rewards';

const BATTLE_TABS: { value: BattleTab; label: string }[] = [
  { value: 'enemies', label: 'Enemies' },
  { value: 'goals', label: 'Goals' },
  { value: 'rewards', label: 'Results' },
];

type Placed = Extract<FieldSiteFile, { kind: 'cutscene' | 'battle' }>;

const KIND_OPTIONS = KINDS.map(({ kind, label }) => ({ value: kind, label }));

/** A short visible label with extra words for screen readers, e.g. "Level" read as "Level, enemy B". */
function Label(props: { text: string; context: string }) {
  return (
    <>
      {props.text}
      <span className="sr-only">, {props.context}</span>
    </>
  );
}

function Group(props: { legend: ReactNode; children: ReactNode; className?: string }) {
  return (
    <fieldset className={props.className ? `${styles.group} ${props.className}` : styles.group}>
      <legend className={`${styles.legend} gold-text`}>{props.legend}</legend>
      {props.children}
    </fieldset>
  );
}

/** A path's hex as the map draws it: the cell alone, with no icon. */
export function PathHex() {
  const [x, y] = [HEX_HALF_WIDTH, HEX_HALF_HEIGHT];
  const edge = HEX_HALF_EDGE;
  return (
    <svg viewBox={`${-x - 8} ${-y - 8} ${2 * x + 16} ${2 * y + 16}`} aria-hidden="true" className={styles.pathHex}>
      <polygon points={`${-x},0 ${-edge},${-y} ${edge},${-y} ${x},0 ${edge},${y} ${-edge},${y}`} />
    </svg>
  );
}

/** An icon on the game's hex, as the map shows it. */
function IconHex({ name }: { name: string }) {
  const { left, top, width, height, size } = GAME_HEX_FRAME;
  const icon = height * 0.8;
  return (
    <svg viewBox={`${left - 12} ${top - 12} ${width + 24} ${height + 24}`} aria-hidden="true">
      <image href={gameIconSrc('hex-event')} width={size} height={size} />
      <image href={gameIconSrc(name)} x={left + (width - icon) / 2} y={top + (height - icon) / 2} width={icon} height={icon} />
    </svg>
  );
}

export function SitePanel(props: {
  file: FieldFile;
  at: HexAt;
  resources: Resources;
  /** Which difficulty a battle's enemies, targets and rewards are shown for. */
  difficulty: Difficulty;
  onDifficultyChange: (difficulty: Difficulty) => void;
  tab: BattleTab;
  onTabChange: (tab: BattleTab) => void;
  onChange: (file: FieldFile) => void;
  onClose: () => void;
  /** Let the next clicked hex be where these stairs lead. */
  onLink: (questId: number) => void;
  /** Let the next clicked empty hex be where this site goes. */
  onMove: () => void;
  /** Put a new site of this kind on the hex, which is empty. */
  onAdd: (kind: Kind) => void;
  onShow: (hex: HexAt) => void;
}) {
  const { file, at, resources } = props;
  const index = siteAt(file, at);
  const site = index >= 0 ? file.sites[index] : undefined;
  const options = useMemo(() => ({
    characters: namedOptions(resources.characters),
    enemies: namedOptions(resources.enemies),
    abilities: namedOptions(resources.abilities),
    summons: namedOptions(resources.summons),
    stages: stageOptions(resources.stages),
    talks: namedOptions(resources.talks),
    items: labelledOptions(resources.items, (item) => item.name, (item) => `${item.item_type}:${item.item_id}`),
  }), [resources]);
  const quests = useMemo(() => questOptions(file, resources.talks), [file, resources.talks]);

  function put(next: FieldSiteFile) {
    const sites = file.sites.slice();
    sites[index] = next;
    props.onChange({ ...file, sites });
  }

  if (!site) {
    return (
      <div className={styles.panel}>
        <header className={styles.header}>
          <div className={styles.headerRow}>
            <GameIcon name="bubble-question" size={44} />
            <div className={styles.headerText}>
              <h2 className={styles.heading}>Hex {at[0]}, {at[1]}</h2>
              <p className={styles.meta}>What is on this hex?</p>
            </div>
            <IconButton label="Close Inspector" icon={<CloseIcon size={16} />} onClick={props.onClose} />
          </div>
        </header>
        <div className={styles.body}>
          <TorsionNote file={file} at={at} talks={resources.talks} onShow={props.onShow} />
          <div className={styles.kinds}>
            {KINDS.map(({ kind, label }) => (
              <button key={kind} type="button" onClick={() => props.onAdd(kind)}>
                {kind === 'path' ? <PathHex /> : <IconHex name={kindIcon(kind)} />}
                {label}
              </button>
            ))}
          </div>
          <p className={styles.meta}>Path keeps going: click or drag over each hex the party can walk on.</p>
        </div>
      </div>
    );
  }

  const ownIds = site.kind === 'path'
    ? site.hexes.map((_, step) => site.first_quest_id + step)
    : [site.quest_id];
  const gateOptions = quests.all.filter((option) => !ownIds.includes(Number(option.value)));
  const revealOptions = quests.revealers.filter((option) => !ownIds.includes(Number(option.value)));

  const about = (
    <>
      <div className={styles.fields}>
        <Select
          label="Type"
          options={KIND_OPTIONS}
          value={site.kind}
          onValueChange={(kind) => kind && props.onChange(changeKind(file, at, kind as Kind))}
        />

        {site.kind === 'cutscene' && (
          <Combobox
            label="Cutscene"
            options={options.talks}
            value={site.before_talk ? shownValue(options.talks, String(site.before_talk)) : null}
            onValueChange={(key) => put({ ...site, before_talk: key === null ? 0 : Number(key) })}
            clearable
            placeholder="Search Cutscene Titles"
          />
        )}

        {site.kind === 'battle' && (
          <TextField label="Name" value={site.name} onChange={(event) => put({ ...site, name: event.target.value })} />
        )}
        {site.kind === 'treasure' && (
          <TextField
            label="Name"
            placeholder="Optional"
            value={site.name ?? ''}
            onChange={(event) => put({ ...site, name: event.target.value || undefined })}
          />
        )}

        {site.revealed_by !== null && (
          <Combobox
            label="Revealed By"
            options={revealOptions}
            value={site.revealed_by === undefined ? null : String(site.revealed_by)}
            onValueChange={(key) => props.onChange(setReveal(file, [at], key === null ? undefined : Number(key)))}
            clearable
            placeholder="Not Chosen Yet"
          />
        )}
        {site.kind === 'battle' && (
          <Select
            label="Icon"
            options={BATTLE_ICONS}
            value={battleHelmet(site)}
            onValueChange={(icon) => {
              const type = BATTLE_TYPES.find(({ flags }) => battleHelmet(flags) === icon);
              if (type) put({ ...site, strong_enemy: undefined, side_quest: undefined, ...type.flags });
            }}
          />
        )}
        {(site.kind === 'cutscene' || site.kind === 'battle') && <PlacedFields site={site} options={options} talks={resources.talks} onChange={put} />}
        {(site.kind === 'cutscene' || site.kind === 'battle') && (
          <div className={site.kind === 'battle' ? styles.checks : `${styles.checks} ${styles.wide}`}>
            <Checkbox
              label="Start"
              checked={site.revealed_by === null}
              onCheckedChange={(checked) => put(checked ? { ...site, revealed_by: null, goal: undefined } : { ...site, revealed_by: undefined })}
            />
            <Checkbox
              label="Goal"
              title="The start can't also be the goal."
              checked={site.goal === true}
              onCheckedChange={(checked) => put(checked
                ? { ...site, goal: true, revealed_by: site.revealed_by ?? undefined }
                : { ...site, goal: undefined })}
            />
            <PlacedChecks site={site} onChange={put} />
          </div>
        )}
      </div>

      {site.kind === 'gate' && (
        <>
          <OpensWhen
            options={gateOptions}
            selected={site.opens_when.map(String)}
            onChange={(ids) => put({ ...site, opens_when: ids.map(Number) })}
          />
          <Group legend="Requirements" className={styles.card}>
            {site.opens_when.length > 0 ? (
              <ul className={styles.requirements}>
                {site.opens_when.map((id) => <li key={id}>{gateRequirement(file, id, resources)}</li>)}
              </ul>
            ) : (
              <p className={styles.meta}>Pick at least one above.</p>
            )}
          </Group>
        </>
      )}

      {site.kind === 'stairs' && (
        <div className={`${styles.battleTypes} ${styles.directions}`} role="group" aria-label="Direction">
          {(['down', 'up'] as const).map((direction) => (
            <button key={direction} type="button" aria-pressed={site.direction === direction} onClick={() => put({ ...site, direction })}>
              <IconHex name={stairsIcon(direction)} />
              {direction === 'up' ? 'Up' : 'Down'}
            </button>
          ))}
        </div>
      )}

      {site.kind === 'stairs' && (
        <Group legend="Leads To" className={styles.card}>
          <p className={styles.meta}>
            {sameHex(site.to, at) ? 'Nowhere yet. Pick a hex, on this map or another one.' : `Hex ${site.to[0]}, ${site.to[1]} on ${mapName(site.to[2])}`}
          </p>
          <div className={styles.pair}>
            <Button size="sm" onClick={() => props.onLink(site.quest_id)}>
              {sameHex(site.to, at) ? 'Pick a Hex' : 'Change'}
            </Button>
            {!sameHex(site.to, at) && (
              <Button size="sm" variant="secondary" onClick={() => props.onShow(site.to)}>
                Go There
              </Button>
            )}
          </div>
        </Group>
      )}
    </>
  );

  return (
    <div className={styles.panel}>
      <header className={styles.header}>
        <div className={styles.headerRow}>
          {site.kind === 'path' ? <PathHex /> : <GameIcon name={siteIcon(site) ?? kindIcon(site.kind)} size={44} />}
          <div className={styles.headerText}>
            <h2 className={styles.heading}>{siteLabel(file, index, resources.talks)}</h2>
            <p className={styles.meta}>Hex {at[0]}, {at[1]}</p>
          </div>
          <IconButton label="Close Inspector" icon={<CloseIcon size={16} />} onClick={props.onClose} />
        </div>
      </header>

      {site.kind === 'battle' ? (
        <div className={styles.body}>
          <TorsionNote file={file} at={at} talks={resources.talks} onShow={props.onShow} />
          {about}
          <Tabs className={styles.tabs} data-difficulty={props.difficulty} value={props.tab} onValueChange={(value) => props.onTabChange(value as BattleTab)}>
            <div className={styles.pinned}>
              <div className={styles.difficulties} role="group" aria-label="Difficulty">
                {DIFFICULTIES.map(({ value, label }) => (
                  <button key={value} type="button" aria-pressed={props.difficulty === value} onClick={() => props.onDifficultyChange(value)}>
                    <img src={difficultySrc(value)} alt={label} width={201} height={64} />
                  </button>
                ))}
              </div>
              <TabList aria-label="Battle" className={styles.tabList}>
                {BATTLE_TABS.map(({ value, label }) => <Tab key={value} value={value} className={styles.tab}>{label}</Tab>)}
              </TabList>
            </div>
            {BATTLE_TABS.map(({ value }) => (
              <TabPanel key={value} value={value} className={styles.tabPanel}>
                <BattleFields
                  section={value}
                  site={site}
                  resources={resources}
                  options={options}
                  difficulty={props.difficulty}
                  onChange={put}
                />
              </TabPanel>
            ))}
          </Tabs>
        </div>
      ) : (
        <div className={styles.body}>
          <TorsionNote file={file} at={at} talks={resources.talks} onShow={props.onShow} />
          {about}
          {site.kind === 'cutscene' && (
            <RewardList
              label="Clear Rewards"
              rewards={site.clear_bonus ?? []}
              items={options.items}
              characters={options.characters}
              minimum={0}
              onChange={(clear_bonus) => put({ ...site, clear_bonus: clear_bonus.length ? clear_bonus : undefined })}
            />
          )}
          {site.kind === 'treasure' && (
            <RewardList
              label="Contents"
              rewards={site.treasure}
              items={options.items}
              minimum={1}
              onChange={(treasure) => put({ ...site, treasure: treasure as RewardFile[] })}
            />
          )}
        </div>
      )}
      <div className={styles.actions}>
        <Button className="game-button" onClick={props.onMove}>Move</Button>
        <Button variant="danger" className="game-button" data-tone="danger" onClick={() => props.onChange(clearHex(file, at))}>
          Delete
        </Button>
      </div>
    </div>
  );
}

/**
 * The vortex over this hex belongs to the site one hex below it, which is where the game draws it from.
 * Says so, since clicking the vortex picks the hex under it.
 */
function TorsionNote(props: { file: FieldFile; at: HexAt; talks: Resources['talks']; onShow: (hex: HexAt) => void }) {
  const below: HexAt = [props.at[0], props.at[1] + 1, levelOf(props.at)];
  const index = siteAt(props.file, below);
  const site = index >= 0 ? props.file.sites[index] : undefined;
  if (!site || (site.kind !== 'cutscene' && site.kind !== 'battle') || !site.torsion) return null;
  return (
    <p className={styles.torsionNote}>
      <span>The Torsion here belongs to {siteLabel(props.file, index, props.talks)}.</span>
      <Button size="sm" variant="outline" onClick={() => props.onShow(below)}>Go There</Button>
    </p>
  );
}

/** Quests that must be cleared before a gate opens. Several can be chosen. */
function OpensWhen(props: { options: Option[]; selected: readonly string[]; onChange: (ids: string[]) => void }) {
  const chosen = props.selected.map((id) => props.options.find((option) => option.value === id) ?? { value: id, label: 'Deleted' });
  return (
    <div className={styles.opens}>
      <span className={styles.opensLabel} id="opens-when-label">Opens When Cleared</span>
      <BaseCombobox.Root<Option, true>
        multiple
        items={props.options}
        value={chosen}
        onValueChange={(next) => props.onChange(next.map((option) => option.value))}
        isItemEqualToValue={(left, right) => left.value === right.value}
      >
        <BaseCombobox.InputGroup className={styles.opensControl} aria-labelledby="opens-when-label">
          <BaseCombobox.Chips className={styles.chips}>
            {chosen.map((option) => (
              <BaseCombobox.Chip key={option.value} className={styles.chip}>
                {option.label}
                <BaseCombobox.ChipRemove className={styles.chipRemove} aria-label={`Remove ${option.label}`}>
                  <CloseIcon size={16} />
                </BaseCombobox.ChipRemove>
              </BaseCombobox.Chip>
            ))}
            <BaseCombobox.Input className={styles.opensInput} aria-label="Opens When Cleared" placeholder={chosen.length ? '' : 'Search This Map'} />
          </BaseCombobox.Chips>
          <BaseCombobox.Trigger className={styles.opensTrigger} aria-label="Show Options" />
        </BaseCombobox.InputGroup>
        <BaseCombobox.Portal>
          <BaseCombobox.Positioner className={styles.opensPositioner} sideOffset={6}>
            <BaseCombobox.Popup className={styles.opensPopup}>
              <BaseCombobox.Empty className={styles.opensEmpty}>No Matches</BaseCombobox.Empty>
              <BaseCombobox.List>
                {(option: Option) => (
                  <BaseCombobox.Item key={option.value} value={option} className={styles.opensItem}>
                    <span className={styles.opensMark}>
                      <BaseCombobox.ItemIndicator>
                        <CheckIcon size={16} />
                      </BaseCombobox.ItemIndicator>
                    </span>
                    {option.label}
                  </BaseCombobox.Item>
                )}
              </BaseCombobox.List>
            </BaseCombobox.Popup>
          </BaseCombobox.Positioner>
        </BaseCombobox.Portal>
      </BaseCombobox.Root>
    </div>
  );
}

/** Everything on the map by name and hex, and the part of it that can reveal something: a path reveals nothing. */
function questOptions(file: FieldFile, talks: Resources['talks']): { all: Option[]; revealers: Option[] } {
  const rows = questHexes(file).filter((row) => row.site >= 0).sort((a, b) => a.questId - b.questId);
  const option = (row: (typeof rows)[number]): Option => ({
    value: String(row.questId),
    label: `${siteLabel(file, row.site, talks)} (${row.hex[0]}, ${row.hex[1]}${row.hex[2] ? `, ${mapName(row.hex[2])}` : ''})`,
  });
  return { all: rows.map(option), revealers: rows.filter((row) => file.sites[row.site].kind !== 'path').map(option) };
}

/** Several hexes picked together. They share one thing to set, what reveals them, and can be deleted together. */
export function SelectionPanel(props: {
  file: FieldFile;
  hexes: readonly HexAt[];
  resources: Resources;
  onChange: (file: FieldFile) => void;
  onClose: () => void;
}) {
  const { file, hexes } = props;
  const quests = useMemo(() => questOptions(file, props.resources.talks), [file, props.resources.talks]);
  const rows = questHexes(file).filter((row) => hexes.some((hex) => sameHex(hex, row.hex)));
  const own = new Set(rows.map((row) => String(row.questId)));
  const reveals = [...new Set(rows.map((row) => file.sites[row.site].revealed_by))];
  const shared = reveals.length === 1 ? reveals[0] : undefined;
  return (
    <div className={styles.panel}>
      <header className={styles.header}>
        <div className={styles.headerRow}>
          <PathHex />
          <div className={styles.headerText}>
            <h2 className={styles.heading}>{hexes.length} {hexes.length === 1 ? 'Hex' : 'Hexes'} Selected</h2>
            <p className={styles.meta}>Click a hex to add it or take it out.</p>
          </div>
          <IconButton label="Close Inspector" icon={<CloseIcon size={16} />} onClick={props.onClose} />
        </div>
      </header>
      <div className={styles.body}>
        <div className={styles.fields}>
          <Combobox
            className={styles.span}
            label="Revealed By"
            options={quests.revealers.filter((option) => !own.has(option.value))}
            value={typeof shared === 'number' ? String(shared) : null}
            onValueChange={(key) => props.onChange(setReveal(file, hexes, key === null ? undefined : Number(key)))}
            clearable
            placeholder={reveals.length > 1 ? 'Not the Same for All' : shared === null ? 'The Start' : 'Not Chosen Yet'}
          />
        </div>
      </div>
      <div className={styles.actions}>
        <Button variant="danger" className="game-button" data-tone="danger" disabled={hexes.length === 0} onClick={() => props.onChange(clearHexes(file, hexes))}>
          Delete
        </Button>
      </div>
    </div>
  );
}

interface PanelOptions {
  characters: Option[];
  enemies: Option[];
  abilities: Option[];
  summons: Option[];
  stages: Option[];
  items: Option[];
}

function PlacedFields(props: { site: Placed; options: PanelOptions; talks: Resources['talks']; onChange: (site: Placed) => void }) {
  const { site, options } = props;
  const optional = (key: string | null) => (key === null ? undefined : Number(key));
  return (
    <>
      {site.kind === 'battle' && (
        <StagePicker options={options.stages} talks={props.talks} value={site.stage_id} onChange={(stage_id) => props.onChange({ ...site, stage_id })} />
      )}
      <Combobox
        label="Grants Summon"
        options={options.summons}
        value={site.grants_summon === undefined ? null : shownValue(options.summons, String(site.grants_summon))}
        clearable
        onValueChange={(key) => props.onChange({ ...site, grants_summon: optional(key) })}
      />
    </>
  );
}

function PlacedChecks({ site, onChange }: { site: Placed; onChange: (site: Placed) => void }) {
  return (
    <>
      <Checkbox
        label="Torsion"
        title="The game draws a Torsion, its swirling vortex, one hex above this site, from the chapter's start."
        checked={site.torsion === true}
        onCheckedChange={(checked) => onChange({ ...site, torsion: checked ? true : undefined })}
      />
    </>
  );
}

/** A battle's types, each with its own helmet on the map. */
const BATTLE_TYPES: { label: string; flags: Pick<Battle, 'strong_enemy' | 'side_quest'> }[] = [
  { label: 'Enemy', flags: {} },
  { label: 'Strong Enemy', flags: { strong_enemy: true } },
  { label: 'Side Quest', flags: { side_quest: true } },
];

/** The helmets to choose from, as a list: there will be more of them than fit side by side. */
const BATTLE_ICONS: Option[] = BATTLE_TYPES.map(({ label, flags }) => ({ value: battleHelmet(flags), label, icon: battleHelmet(flags) }));

const MISSION_KINDS = [
  { kind: 'no_kos', type: MISSION_TYPES.no_kos, fallback: 'Clear without any KOs' },
  { kind: 'within_turns', type: MISSION_TYPES.within_turns, fallback: 'Clear within %d turns' },
  { kind: 'breaks', type: MISSION_TYPES.breaks, fallback: 'Inflict %d or more Breaks' },
  { kind: 'no_breaks_taken', type: MISSION_TYPES.no_breaks_taken, fallback: 'Clear without taking any Breaks' },
  { kind: 'use_summon', type: MISSION_TYPES.use_summon, fallback: 'Use a summon' },
  { kind: 'in_party', type: MISSION_TYPES.in_party, fallback: 'Have %s in your party' },
  { kind: 'use_ability', type: MISSION_TYPES.use_ability, fallback: 'Use %s' },
] as const;

type MissionKind = (typeof MISSION_KINDS)[number]['kind'];

function missionKind(mission: MissionFile): MissionKind {
  if (mission === 'no_kos' || 'no_kos' in mission) return 'no_kos';
  if ('within_turns' in mission) return 'within_turns';
  if ('breaks' in mission) return 'breaks';
  if ('no_breaks_taken' in mission) return 'no_breaks_taken';
  if ('use_summon' in mission) return 'use_summon';
  if ('in_party' in mission) return 'in_party';
  return 'use_ability';
}

/** Enemy slots are lettered A, B, C… within a wave, falling back to numbers past Z. */
const slotName = (enemyIndex: number) => (enemyIndex < 26 ? String.fromCharCode(65 + enemyIndex) : String(enemyIndex + 1));

function BattleFields(props: {
  section: BattleTab;
  site: Battle;
  resources: Resources;
  options: PanelOptions;
  difficulty: Difficulty;
  onChange: (site: Battle) => void;
}) {
  const { site } = props;
  if (props.difficulty === 'normal') {
    return <BattleContent section={props.section} site={site} resources={props.resources} options={props.options} onChange={props.onChange} />;
  }
  return (
    <BattleContent
      section={props.section}
      site={battleFor(site, 'hard')}
      resources={props.resources}
      options={props.options}
      onChange={(edited) => props.onChange(withHard(site, edited))}
    />
  );
}

/** A battle's enemies, targets and rewards on one difficulty. */
function BattleContent(props: { section: BattleTab; site: Battle; resources: Resources; options: PanelOptions; onChange: (site: Battle) => void }) {
  const { site, resources } = props;
  const missionText = (type: number, fallback: string) =>
    (resources.missions.find((row) => row.id === type)?.name ?? fallback).replace('%d', 'N').replace('%s', '…');
  const missionOptions = MISSION_KINDS.map((entry) => ({ value: entry.kind, label: missionText(entry.type, entry.fallback) }));

  function setWaves(waves: Battle['waves']) {
    props.onChange({ ...site, waves });
  }

  function setMission(slot: number, mission: MissionFile) {
    const missions = site.missions.slice() as Battle['missions'];
    missions[slot] = mission;
    props.onChange({ ...site, missions });
  }

  function setMissionReward(slot: number, reward: RewardFile | null) {
    const mission = site.missions[slot];
    setMission(slot, mission === 'no_kos' ? { no_kos: true, reward } : { ...mission, reward });
  }

  function retype(slot: number, kind: MissionKind) {
    const old = site.missions[slot];
    const extra = old !== 'no_kos' && old.reward !== undefined ? { reward: old.reward } : {};
    const firstCharacter = resources.characters[0];
    const firstAbility = resources.abilities[0];
    switch (kind) {
      case 'no_kos': return setMission(slot, Object.keys(extra).length ? { no_kos: true, ...extra } : 'no_kos');
      case 'within_turns': return setMission(slot, { within_turns: 20, ...extra });
      case 'breaks': return setMission(slot, { breaks: 1, ...extra });
      case 'no_breaks_taken': return setMission(slot, { no_breaks_taken: true, ...extra });
      case 'use_summon': return setMission(slot, { use_summon: true, ...extra });
      case 'in_party': return setMission(slot, { in_party: firstCharacter?.id ?? 1, label: firstCharacter?.name ?? 'Cloud', ...extra });
      default: return setMission(slot, { use_ability: firstAbility?.id ?? 1, label: firstAbility?.name ?? 'Ability', ...extra });
    }
  }

  if (props.section === 'enemies') return (
    <>
      {site.waves.map((wave, waveIndex) => (
        <Group key={waveIndex} legend={`Wave ${waveIndex + 1}`} className={styles.card}>
          {site.waves.length > 1 && (
            <Button
              size="sm"
              variant="secondary"
              className={styles.cardRemove}
              onClick={() => setWaves(site.waves.filter((_, i) => i !== waveIndex))}
            >
              Remove Wave<span className="sr-only"> {waveIndex + 1}</span>
            </Button>
          )}
          {wave.map((enemy, enemyIndex) => {
            const slot = slotName(enemyIndex);
            return (
              <div key={enemyIndex} className={styles.enemy}>
                <span className={styles.letter} aria-hidden="true">{slot}</span>
                <Combobox
                  label={<Label text="Enemy" context={`${slot}, wave ${waveIndex + 1}`} />}
                  options={props.options.enemies}
                  value={shownValue(props.options.enemies, String(enemy.enemy))}
                  onValueChange={(key) => {
                    if (key === null) return;
                    const waves = site.waves.map((row) => row.slice());
                    waves[waveIndex][enemyIndex] = { ...enemy, enemy: Number(key) };
                    setWaves(waves);
                  }}
                />
                <TextField
                  label={<Label text="Level" context={`enemy ${slot}, wave ${waveIndex + 1}`} />}
                  type="number"
                  min="1"
                  value={enemy.level}
                  onChange={(event) => {
                    const waves = site.waves.map((row) => row.slice());
                    waves[waveIndex][enemyIndex] = { ...enemy, level: Math.max(1, Number(event.target.value)) };
                    setWaves(waves);
                  }}
                />
                {wave.length > 1 && (
                  <IconButton
                    className={styles.rowRemove}
                    label={`Remove enemy ${slot} from wave ${waveIndex + 1}`}
                    icon={<CloseIcon size={16} />}
                    onClick={() => setWaves(site.waves.map((row, i) => (i === waveIndex ? row.filter((_, j) => j !== enemyIndex) : row)))}
                  />
                )}
              </div>
            );
          })}
          <Button
            size="sm"
            className={styles.add}
            onClick={() => setWaves(site.waves.map((row, i) => (i === waveIndex ? [...row, { ...row[row.length - 1] }] : row)))}
          >
            Add Enemy<span className="sr-only"> to wave {waveIndex + 1}</span>
          </Button>
        </Group>
      ))}
      <Button size="sm" className={styles.add} onClick={() => setWaves([...site.waves, [{ enemy: 1, level: 1 }]])}>
        Add Wave
      </Button>
    </>
  );

  if (props.section === 'goals') return (
    <>
      <Group legend="Goal Score" className={`${styles.card} ${styles.goal}`}>
        <div className={styles.mission}>
          <TextField
            label="Goal Score"
            type="number"
            min="0"
            value={site.goal_score}
            onChange={(event) => props.onChange({ ...site, goal_score: Number(event.target.value) })}
          />
        </div>
        <RewardEditor optional reward={site.score_reward} items={props.options.items} context="score reward" onChange={(score_reward) => props.onChange({ ...site, score_reward: score_reward as RewardFile | null })} />
      </Group>
      {site.missions.map((mission, slot) => {
        const kind = missionKind(mission);
        const name = `Mission ${slot + 1}`;
        return (
          <Group key={slot} legend={name} className={`${styles.card} ${styles.goal}`}>
            <div className={styles.mission}>
              <Select label={name} options={missionOptions} value={kind} onValueChange={(next) => next && retype(slot, next as MissionKind)} />
              {mission !== 'no_kos' && 'within_turns' in mission && (
                <TextField
                  label={<Label text="Turns" context={name.toLowerCase()} />}
                  type="number"
                  min="1"
                  value={mission.within_turns}
                  onChange={(event) => setMission(slot, { ...mission, within_turns: Math.max(1, Number(event.target.value)) })}
                />
              )}
              {mission !== 'no_kos' && 'breaks' in mission && (
                <TextField
                  label={<Label text="Breaks" context={name.toLowerCase()} />}
                  type="number"
                  min="1"
                  value={mission.breaks}
                  onChange={(event) => setMission(slot, { ...mission, breaks: Math.max(1, Number(event.target.value)) })}
                />
              )}
              {mission !== 'no_kos' && 'in_party' in mission && (
                <Combobox
                  label={<Label text="Character" context={name.toLowerCase()} />}
                  options={props.options.characters}
                  value={shownValue(props.options.characters, String(mission.in_party))}
                  onValueChange={(key) => {
                    const character = resources.characters.find((row) => String(row.id) === key);
                    if (character) setMission(slot, { ...mission, in_party: character.id, label: character.name });
                  }}
                />
              )}
              {mission !== 'no_kos' && 'use_ability' in mission && (
                <Combobox
                  label={<Label text="Ability" context={name.toLowerCase()} />}
                  options={props.options.abilities}
                  value={shownValue(props.options.abilities, String(mission.use_ability))}
                  onValueChange={(key) => {
                    const ability = resources.abilities.find((row) => String(row.id) === key);
                    if (ability) setMission(slot, { ...mission, use_ability: ability.id, label: ability.name });
                  }}
                />
              )}
            </div>
            <RewardEditor
              optional
              reward={missionReward(mission)}
              items={props.options.items}
              context={`${name.toLowerCase()} reward`}
              onChange={(reward) => setMissionReward(slot, reward as RewardFile | null)}
            />
          </Group>
        );
      })}
    </>
  );

  // The game's Results screen after a battle: Items, Gil, Enhancement and EXP. Blank is left out of the file.
  const amount = (key: 'gil' | 'enhancement' | 'exp', label: string, unwritten?: number) => (
    <Group legend={label} className={styles.card}>
    <TextField
      label={label}
      type="number"
      min="0"
      placeholder={unwritten === undefined ? undefined : String(unwritten)}
      value={site[key] ?? ''}
      onChange={(event) => props.onChange({ ...site, [key]: event.target.value === '' ? undefined : Math.max(0, Number(event.target.value)) })}
    />
    </Group>
  );
  return (
    <>
      <RewardList
        label="Items"
        itemsOnly
        rewards={site.items ?? []}
        items={props.options.items}
        minimum={0}
        onChange={(items) => props.onChange({ ...site, items: items.length ? (items as ItemFile[]) : undefined })}
      />
      <div className={styles.amounts}>
        {amount('gil', 'Gil', FALLBACK.gil)}
        {amount('enhancement', 'Enhancement')}
        {amount('exp', 'EXP', FALLBACK.exp)}
      </div>
      <RewardList
        label="Initial Clear Bonus"
        rewards={site.clear_bonus ?? []}
        items={props.options.items}
        minimum={0}
        onChange={(clear_bonus) => props.onChange({ ...site, clear_bonus: clear_bonus.length ? (clear_bonus as RewardFile[]) : undefined })}
      />
    </>
  );
}

const REWARD_KINDS = [
  { value: 'gems', label: 'Gems' },
  { value: 'gil', label: 'Gil' },
  { value: 'item', label: 'Item' },
];

const NO_REWARD = { value: 'none', label: 'None' };
const ALLY_KIND = { value: 'ally', label: 'Ally' };

/** Gems, gil, an item or an ally, on one line. Only a list that is given `characters` offers an ally. */
function RewardEditor(props: {
  reward: CutsceneRewardFile | null;
  /** Offer None. A list has its own way to remove a reward. */
  optional?: boolean;
  /** A list that holds nothing but items has no kind to choose. */
  itemsOnly?: boolean;
  /** Kinds the rest of the list already has, and so not offered. */
  taken?: string[];
  items: Option[];
  characters?: Option[];
  context: string;
  onChange: (reward: CutsceneRewardFile | null) => void;
}) {
  const { reward } = props;
  const kind = reward ? rewardKind(reward) : 'none';
  const amount = !reward ? 1 : 'gems' in reward ? reward.gems : 'gil' in reward ? reward.gil : 'ally' in reward ? 1 : reward.num;
  const setAmount = (value: number) => {
    const n = Math.max(1, value);
    if (!reward) return;
    if ('gems' in reward) props.onChange({ gems: n });
    else if ('gil' in reward) props.onChange({ gil: n });
    else if (!('ally' in reward)) props.onChange({ ...reward, num: n });
  };
  return (
    <div className={props.itemsOnly ? `${styles.reward} ${styles.rewardItems}` : styles.reward}>
      {!props.itemsOnly && <Select
        label={<Label text="Reward" context={props.context} />}
        options={[...(props.optional ? [NO_REWARD] : []), ...REWARD_KINDS, ...(props.characters ? [ALLY_KIND] : [])]
          .filter((option) => !props.taken?.includes(option.value))}
        value={kind}
        onValueChange={(next) => {
          if (next === kind) return;
          if (next === 'none') props.onChange(null);
          else if (next === 'gems') props.onChange({ gems: amount });
          else if (next === 'gil') props.onChange({ gil: amount });
          else if (next === 'ally') props.onChange({ ally: Number(props.characters?.[0]?.value ?? 1) });
          else if (next === 'item') {
            props.onChange(firstItem(props.items, amount));
          }
        }}
      />}
      {reward && ('ally' in reward ? (
        <Combobox
          label={<Label text="Character" context={props.context} />}
          className={styles.rewardAlly}
          options={props.characters ?? []}
          value={shownValue(props.characters ?? [], String(reward.ally))}
          onValueChange={(key) => key !== null && props.onChange({ ally: Number(key) })}
        />
      ) : (
        <TextField
          label={<Label text="Amount" context={props.context} />}
          type="number"
          min="1"
          value={amount}
          onChange={(event) => setAmount(Number(event.target.value))}
        />
      ))}
      {reward && 'item_type' in reward && (
        <Combobox
          label={<Label text="Item" context={props.context} />}
          className={styles.rewardItem}
          options={props.items}
          value={shownValue(props.items, `${reward.item_type}:${reward.item_id}`)}
          onValueChange={(key) => {
            if (key === null) return;
            const [type, id] = key.split(':').map(Number);
            props.onChange({ ...reward, item_type: type, item_id: id });
          }}
        />
      )}
    </div>
  );
}

const firstItem = (items: Option[], num: number): RewardFile => {
  const [type, id] = (items[0]?.value ?? '11:2').split(':').map(Number);
  return { item_type: type, item_id: id, num };
};

/** Rewards in the order the game gives them. Only items can appear more than once. */
function RewardList(props: {
  label: string;
  /** Where a tab already names the list, its label is only read aloud. */
  hideLabel?: boolean;
  rewards: CutsceneRewardFile[];
  /** Items only: the list has no gems, gil or ally to offer. */
  itemsOnly?: boolean;
  items: Option[];
  characters?: Option[];
  minimum: number;
  onChange: (rewards: CutsceneRewardFile[]) => void;
}) {
  const kinds = props.rewards.map(rewardKind);
  return (
    <Group legend={props.label} className={props.hideLabel ? `${styles.card} ${styles.unlabelled}` : styles.card}>
      {props.rewards.length === 0 && <p className={styles.meta}>{props.itemsOnly ? 'No items yet.' : 'No rewards yet.'}</p>}
      {props.rewards.map((reward, index) => (
        <div key={index} className={styles.rewardRow}>
          <span className={styles.letter} aria-hidden="true">{index + 1}</span>
          <RewardEditor
            reward={reward}
            itemsOnly={props.itemsOnly}
            items={props.items}
            characters={props.characters}
            taken={kinds.filter((kind, i) => i !== index && kind !== 'item')}
            context={`${props.label.toLowerCase()} ${index + 1}`}
            onChange={(next) => next && props.onChange(props.rewards.map((row, i) => (i === index ? next : row)))}
          />
          {props.rewards.length > props.minimum && (
            <IconButton
              label={`Remove reward ${index + 1}`}
              icon={<CloseIcon size={16} />}
              onClick={() => props.onChange(props.rewards.filter((_, i) => i !== index))}
            />
          )}
        </div>
      ))}
      <Button size="sm" className={styles.add} onClick={() => props.onChange([...props.rewards, props.itemsOnly || kinds.includes('gems') ? firstItem(props.items, 1) : { gems: 50 }])}>
        {props.itemsOnly ? 'Add Item' : 'Add Reward'}
      </Button>
    </Group>
  );
}
