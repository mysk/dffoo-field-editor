import styles from './PictureCard.module.css';

/** A picture to choose, with its name written over the foot of it. Maps and stages share it. */
export function PictureCard(props: {
  /** Nothing to show: a stage with no picture, or nothing chosen yet. */
  src: string | null;
  name: string;
  /** The gold line under the name: its number, or its part. */
  detail?: string;
  /** Quieter words after it, cut short to keep to one line. */
  note?: string;
  /** Said in place of the picture when there is none. */
  missing?: string;
  label?: string;
  pressed?: boolean;
  /** Stage pictures are 16:9, the maps' a little taller. */
  ratio?: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      className={styles.card}
      style={props.ratio ? { aspectRatio: props.ratio } : undefined}
      aria-label={props.label}
      aria-pressed={props.pressed}
      onClick={props.onClick}
    >
      {props.src
        ? <img src={props.src} alt="" loading="lazy" />
        : <span className={styles.missing}>{props.missing}</span>}
      <span className={styles.caption}>
        <span className={styles.name}>{props.name}</span>
        {(props.detail || props.note) && (
          <span className={styles.under}>
            {props.detail && <span className={`${styles.detail} gold-text`}>{props.detail}</span>}
            {props.note && <span className={styles.note}>{props.note}</span>}
          </span>
        )}
      </span>
    </button>
  );
}
