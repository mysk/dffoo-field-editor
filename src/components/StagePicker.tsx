import { useMemo, useState } from 'react';
import { ChevronDownIcon, CloseIcon, Dialog, IconButton, Popover, TextField, type Option } from '../ui';
import { stageCutscenes, stagePicture } from '../lib/stages';
import { PictureCard } from './PictureCard';
import styles from './StagePicker.module.css';

/** "Prairie (12)" as the card writes it: the name, with the number on its own line. */
function stageName(option: Option): string {
  return option.label.replace(/ \(\d+\)$/, '');
}

/** A battle's stage, chosen from pictures of them all. */
export function StagePicker(props: {
  options: Option[];
  /** Cutscene titles by talk id, to say where a stage is seen. */
  talks: readonly { id: number; name: string }[];
  value: number | undefined;
  onChange: (id: number | undefined) => void;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const chosen = props.options.find((option) => Number(option.value) === props.value);
  const stages = useMemo(() => {
    const titles = new Map(props.talks.map((talk) => [talk.id, talk.name]));
    return props.options.map((option) => {
      const seen = stageCutscenes(Number(option.value)).map((talk) => titles.get(talk)).filter((title) => title !== undefined);
      return { ...option, seen, words: [option.label, ...seen].join('\n').toLowerCase() };
    });
  }, [props.options, props.talks]);
  /** While searching, a stage shows the cutscene that matched, not just its first. */
  const found = query.trim().toLowerCase();
  const shown = useMemo(() => {
    const words = query.trim().toLowerCase();
    return words ? stages.filter((stage) => stage.words.includes(words)) : stages;
  }, [stages, query]);

  const choose = () => {
    setQuery('');
    setOpen(true);
  };

  return (
    <div className={styles.field}>
      <span className={styles.label} id="stage-label">Stage</span>
      {props.value === undefined ? (
        <button type="button" className={styles.empty} aria-labelledby="stage-label" onClick={choose}>
          <ChevronDownIcon size={16} />
        </button>
      ) : (
        <div className={styles.chosen}>
          <PictureCard
            src={stagePicture(props.value)}
            missing="No Picture"
            name={chosen ? stageName(chosen) : `Stage ${props.value}`}
            detail={`#${props.value}`}
            label={`Stage: ${chosen?.label ?? props.value}`}
            ratio="3 / 1"
            onClick={choose}
          />
          <IconButton className={styles.clear} label="Clear Stage" icon={<CloseIcon size={16} />} onClick={() => props.onChange(undefined)} />
        </div>
      )}
      <Dialog open={open} onOpenChange={setOpen} title="Stage" className={`${styles.dialog} game-window`}>
        <div className={styles.search}>
          <TextField label="Search" type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Name, Number or Cutscene Title" />
        </div>
        <div className={styles.grid}>
          {shown.map((option) => (
            <div key={option.value} className={styles.cell}>
              <PictureCard
                src={stagePicture(Number(option.value))}
                missing="No Picture"
                name={stageName(option)}
                detail={`#${option.value}`}
                note={(found && option.seen.find((title) => title.toLowerCase().includes(found))) || option.seen[0]}
                label={option.label}
                pressed={Number(option.value) === props.value}
                ratio="16 / 9"
                onClick={() => {
                  props.onChange(Number(option.value));
                  setOpen(false);
                }}
              />
              {option.seen.length > 1 && (
                <Popover
                  align="end"
                  className="game-window"
                  trigger={<button type="button" className={styles.more} aria-label={`${option.seen.length} cutscenes on ${stageName(option)}`}>{option.seen.length} Cutscenes</button>}
                  title={stageName(option)}
                  description={`Seen in ${option.seen.length} cutscenes`}
                >
                  <ul className={styles.seen}>
                    {option.seen.map((title, index) => (
                      <li key={index} className={found && title.toLowerCase().includes(found) ? styles.match : undefined}>{title}</li>
                    ))}
                  </ul>
                </Popover>
              )}
            </div>
          ))}
        </div>
        {shown.length === 0 && <p className={styles.none}>No Matches</p>}
      </Dialog>
    </div>
  );
}
