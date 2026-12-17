import { Dialog as Base } from '@base-ui/react/dialog';
import type { ReactNode } from 'react';
import { IconButton } from './Button';
import { cx } from './cx';
import { CloseIcon } from './icons';
import styles from './Dialog.module.css';

export function Dialog(props: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: ReactNode;
  description?: ReactNode;
  /** The buttons along the foot. Wrap one that closes the dialog in `<DialogClose render={<Button />}>`. */
  actions?: ReactNode;
  className?: string;
  children?: ReactNode;
}) {
  return (
    <Base.Root open={props.open} onOpenChange={(open) => props.onOpenChange(open)}>
      <Base.Portal>
        <Base.Backdrop className={styles.backdrop} />
        <Base.Viewport className={styles.viewport}>
          <Base.Popup className={cx(styles.popup, props.className)}>
            <div className={styles.header}>
              <div className={styles.headings}>
                <Base.Title className={styles.title}>{props.title}</Base.Title>
                {props.description && <Base.Description className={styles.description}>{props.description}</Base.Description>}
              </div>
              <Base.Close render={<IconButton label="Close dialog" icon={<CloseIcon />} className={styles.close} />} />
            </div>
            {props.children && <div className={styles.body}>{props.children}</div>}
            {props.actions && <div className={styles.footer}>{props.actions}</div>}
          </Base.Popup>
        </Base.Viewport>
      </Base.Portal>
    </Base.Root>
  );
}

export const DialogClose = Base.Close;
