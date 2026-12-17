import { Dialog } from '@dff-oo/omnia-ui';
import type { FieldFile } from '../lib/field/schema';
import { MapPicker } from './MapPicker';
import styles from './Editor.module.css';

/** The map picker over a map that is already open. */
export function NewField(props: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreate: (file: FieldFile, level: number) => void;
}) {
  return (
    <Dialog open={props.open} onOpenChange={props.onOpenChange} size="lg" className={`${styles.pickerDialog} game-window`} title="New map" description="Choose the map you want to build. It replaces the one on screen.">
      <div className={styles.pickerFrame}>
        <MapPicker onCreate={props.onCreate} />
      </div>
    </Dialog>
  );
}
