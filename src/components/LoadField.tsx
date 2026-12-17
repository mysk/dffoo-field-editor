import { useEffect, useRef, useState } from 'react';
import { Button, Callout, Dialog, DialogClose, GameIcon, TextArea, UploadIcon } from '@dff-oo/omnia-ui';
import { mapIcon } from '../lib/game-icons';
import { readDraft } from '../lib/field/draft';
import type { FieldFile } from '../lib/field/schema';
import { decodeField, linkToken } from '../lib/share';
import styles from './Editor.module.css';

type Read = { file: FieldFile } | { errors: string[] };

/** Parses an uploaded field file, or returns what is wrong with it. */
export async function readField(upload: File): Promise<Read> {
  let data: unknown;
  try {
    data = JSON.parse(await upload.text());
  } catch {
    return { errors: [`${upload.name} is not valid JSON.`] };
  }
  return readDraft(data, '(file)');
}

/** Decodes a field link token, or returns what is wrong with it. */
export async function readLink(token: string): Promise<Read> {
  try {
    return readDraft(await decodeField(token), '(link)');
  } catch (error) {
    return { errors: [error instanceof Error ? error.message : String(error)] };
  }
}

export function LoadField(props: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onOpen: (file: FieldFile) => void;
  /** Errors from a link in the address bar, shown when the dialog opens. */
  notice?: string[];
}) {
  const fileInput = useRef<HTMLInputElement>(null);
  const [link, setLink] = useState('');
  const [errors, setErrors] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (props.open && props.notice && props.notice.length > 0) setErrors(props.notice);
  }, [props.open, props.notice]);

  function openChange(open: boolean) {
    if (!open) {
      setLink('');
      setErrors([]);
    }
    props.onOpenChange(open);
  }

  async function finish(read: Promise<Read>) {
    setBusy(true);
    const result = await read;
    setBusy(false);
    if ('errors' in result) setErrors(result.errors);
    else {
      setLink('');
      setErrors([]);
      props.onOpen(result.file);
    }
  }

  function loadLink() {
    const token = linkToken(link);
    if (!token) {
      setErrors(['Paste a share link, the #f=… part of one, or its v1.… code.']);
      return;
    }
    void finish(readLink(token));
  }

  return (
    <Dialog
      open={props.open}
      onOpenChange={openChange}
      className="game-window"
      title="Load a map"
      description="Paste a share link, or choose a JSON file."
      actions={
        <>
          <Button className={`${styles.footerStart} game-button`} startIcon={<UploadIcon size={16} />} onClick={() => fileInput.current?.click()}>
            Choose JSON file…
          </Button>
          <DialogClose render={<Button className="game-button" />}>Cancel</DialogClose>
          <Button variant="primary" className="game-button" loading={busy} disabled={!link.trim()} onClick={loadLink}>
            Load link
          </Button>
        </>
      }
    >
      <div className={styles.dialogBody}>
        <TextArea
          label="Share link"
          description="Enter loads the link; Shift+Enter adds a new line."
          autoFocus
          value={link}
          placeholder="https://mysk.github.io/field-editor/#f=v1.…"
          className={styles.linkInput}
          onChange={(event) => {
            setLink(event.target.value);
            setErrors([]);
          }}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && !event.shiftKey) {
              event.preventDefault();
              loadLink();
            }
          }}
        />
        <input
          ref={fileInput}
          type="file"
          accept=".json,application/json"
          hidden
          onChange={(event) => {
            const upload = event.target.files?.[0];
            event.target.value = '';
            if (upload) void finish(readField(upload));
          }}
        />
        {errors.length > 0 && (
          <div className={styles.moogle}>
            <GameIcon name={mapIcon('sticker-sorry')} size={96} />
            <Callout tone="danger" role="alert" title="This map could not be loaded">
            <ul className={styles.errorList}>
              {errors.map((error) => (
                <li key={error}>{error}</li>
              ))}
            </ul>
          </Callout>
          </div>
        )}
      </div>
    </Dialog>
  );
}
