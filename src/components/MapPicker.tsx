import { useState, type ReactNode } from 'react';
import { GameIcon, TextField } from '@dff-oo/omnia-ui';
import type { FieldFile } from '../lib/field/schema';
import { emptyField } from '../lib/edit';
import { MAPPED_FIELDS, mapName } from '../lib/field-map';
import { mapIcon } from '../lib/game-icons';
import { imageSrc } from '../lib/images';
import styles from './MapPicker.module.css';

/**
 * A picture for each group, from public/images/icons-colour. The acts are places painted on the world maps, by file
 * number (WorldMapContinent, _2, _3, _4). The events are the world map's blue icons, coloured from the game's art and
 * paired by what they show: torn pages for Lost Chapters, the party for Intersecting Wills. The client's pairing is
 * not known.
 */
const GROUP_ICONS: Record<string, string> = {
  'Act 1': 'world-island',
  'Act 2': 'world-act-2',
  'Act 3': 'world-act-3',
  'Act 4': 'world-act-4',
  'World of Illusions': 'world-rift',
  'Radiant Artifacts': 'world-crystal',
  'Lost Chapters': 'world-pages',
  'Illusory Lighthouse': 'world-towers',
  'Glittering City of Gold': 'world-palace',
  Abyss: 'world-spires',
  'Intersecting Wills': 'world-party',
};

const GROUPS = [...new Set(MAPPED_FIELDS.map((entry) => entry.group))].map((name) => ({
  name,
  count: MAPPED_FIELDS.filter((entry) => entry.group === name).length,
}));

/** Every map, by its painting. Choosing one opens its field, empty, on that map. `action` sits beside the search. */
export function MapPicker(props: { onCreate: (file: FieldFile, level: number) => void; action?: ReactNode }) {
  const [group, setGroup] = useState(MAPPED_FIELDS[0].group);
  const [search, setSearch] = useState('');
  const query = search.trim().toLowerCase();
  const shown = MAPPED_FIELDS.filter((entry) =>
    query ? `${entry.name} ${entry.group} #${entry.field}`.toLowerCase().includes(query) : entry.group === group);

  return (
    <div className={styles.picker}>
      <div className={styles.rail}>
        <div className={styles.search}>
          <TextField label="Search all maps" type="search" value={search} onChange={(event) => setSearch(event.target.value)} />
          {props.action}
        </div>
        <div className={styles.groups} role="group" aria-label="Chapter or event">
          {GROUPS.map(({ name, count }) => (
            <button
              key={name}
              type="button"
              aria-pressed={!query && name === group}
              onClick={() => {
                setGroup(name);
                setSearch('');
              }}
            >
              <img src={imageSrc(`icons-colour/${GROUP_ICONS[name] ?? 'world-island'}.png`)} alt="" />
              <span className={`${styles.groupName} gold-text-pressed`}>{name}</span>
              <span className={styles.count}>{count}</span>
            </button>
          ))}
        </div>
      </div>
      <div className={styles.results}>
        {shown.length === 0 && (
          <div className={styles.empty}>
            <GameIcon name={mapIcon('sticker-huh')} size={128} />
            <p>No map matches “{search.trim()}”.</p>
          </div>
        )}
        <ul key={query || group} className={styles.list}>
          {shown.flatMap((entry) => entry.maps.map((map) => {
            const part = entry.maps.length > 1 ? mapName(map.level) : '';
            return (
              <li key={`${entry.field}-${map.level}`}>
                <button
                  type="button"
                  className={styles.card}
                  aria-label={part ? `${entry.name}, ${part}` : entry.name}
                  onClick={() => props.onCreate(emptyField(entry.field), map.level)}
                >
                  <img src={map.thumb} alt="" loading="lazy" />
                  <span className={styles.caption}>
                    <span className={styles.name}>{entry.name}</span>
                    <span className={`${styles.id} gold-text`}>{part && `${part} · `}#{entry.field}</span>
                  </span>
                </button>
              </li>
            );
          }))}
        </ul>
      </div>
    </div>
  );
}
