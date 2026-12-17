'use client';

import { useEffect, useState } from 'react';
import { Button, Callout, CopyField, Dialog, DialogClose, DownloadIcon, GameIcon } from '@dff-oo/omnia-ui';
import type { FieldFile } from '../lib/field/schema';
import { downloadField, fieldFileName } from '../lib/edit';
import { mapIcon } from '../lib/game-icons';
import { encodeField } from '../lib/share';
import styles from './Editor.module.css';

export function SaveField(props: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  file: FieldFile | null;
  /** What is left to fix before the map can be submitted. It can be saved regardless. */
  problems: string[];
}) {
  const [link, setLink] = useState('');
  const [linkError, setLinkError] = useState('');

  useEffect(() => {
    if (!props.open) {
      setLink('');
      setLinkError('');
      return;
    }
    if (!props.file) return;
    let cancel = false;
    const file = props.file;
    void encodeField(file)
      .then((token) => {
        if (cancel) return;
        setLink(`${location.origin}${location.pathname}${location.search}#f=${token}`);
      })
      .catch((error: unknown) => {
        if (!cancel) setLinkError(error instanceof Error ? error.message : String(error));
      });
    return () => {
      cancel = true;
    };
  }, [props.open, props.file]);

  return (
    <Dialog
      open={props.open}
      onOpenChange={props.onOpenChange}
      className="game-window"
      title="Save map"
      description="Share a link to this map, or download it as JSON."
      actions={
        <>
          <DialogClose render={<Button className="game-button" />}>Close</DialogClose>
          <Button
            variant="primary"
            className="game-button"
            startIcon={<DownloadIcon size={16} />}
            disabled={!props.file}
            onClick={() => {
              if (props.file) downloadField(fieldFileName(props.file.field), props.file);
            }}
          >
            Download JSON
          </Button>
        </>
      }
    >
      <div className={styles.dialogBody}>
        {props.problems.length === 0 ? (
          <div className={styles.moogle}>
            <GameIcon name={mapIcon('sticker-awesome')} size={96} />
            <p>No problems found. This map is ready to submit.</p>
          </div>
        ) : (
          <div className={styles.moogle}>
            <GameIcon name={mapIcon('sticker-dont-give-up')} size={96} />
            <Callout tone="warning" title="This map isn't finished">
            <p className={styles.note}>You can save it now and carry on later. Fix these before you submit it:</p>
            <ul className={styles.errorList}>
              {props.problems.map((problem) => (
                <li key={problem}>{problem}</li>
              ))}
            </ul>
          </Callout>
          </div>
        )}
        <p className={styles.note}>Anyone with the link opens this map as it is now.</p>
        {link ? (
          <CopyField label="Share link" value={link} copyLabel="Copy link" />
        ) : (
          <p className={styles.note}>{linkError || 'Preparing the link…'}</p>
        )}
      </div>
    </Dialog>
  );
}
