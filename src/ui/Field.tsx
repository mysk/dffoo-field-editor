import { Checkbox as BaseCheckbox } from '@base-ui/react/checkbox';
import { Field } from '@base-ui/react/field';
import { useState, type ComponentProps, type ComponentPropsWithRef, type ReactNode } from 'react';
import { IconButton } from './Button';
import { cx } from './cx';
import { CheckIcon, CopyIcon } from './icons';
import styles from './Field.module.css';

interface Labelled {
  label: ReactNode;
  description?: ReactNode;
  className?: string;
}

export function TextField({ label, description, className, ...input }: Labelled & Omit<ComponentPropsWithRef<'input'>, 'className'>) {
  return (
    <Field.Root className={cx(styles.field, className)}>
      <Field.Label data-field-label className={styles.label}>{label}</Field.Label>
      <div className={styles.control}>
        <Field.Control className={styles.input} {...input} />
      </div>
      {description && <Field.Description className={styles.description}>{description}</Field.Description>}
    </Field.Root>
  );
}

export function TextArea({ label, description, className, ...textarea }: Labelled & Omit<ComponentPropsWithRef<'textarea'>, 'className'>) {
  return (
    <Field.Root className={cx(styles.field, className)}>
      <Field.Label data-field-label className={styles.label}>{label}</Field.Label>
      <div className={cx(styles.control, styles.textareaControl)}>
        <Field.Control render={<textarea className={cx(styles.input, styles.textarea)} {...textarea} />} />
      </div>
      {description && <Field.Description className={styles.description}>{description}</Field.Description>}
    </Field.Root>
  );
}

/** A value that can't be edited, with a button that copies it. */
export function CopyField({ label, value, copyLabel }: { label: ReactNode; value: string; copyLabel: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <Field.Root className={styles.field}>
      <Field.Label data-field-label className={styles.label}>{label}</Field.Label>
      <div className={cx(styles.control, styles.copyControl)}>
        <Field.Control className={cx(styles.input, styles.copyValue)} readOnly value={value} />
        <IconButton
          size="sm"
          label={copied ? 'Copied' : copyLabel}
          icon={copied ? <CheckIcon size={16} /> : <CopyIcon size={16} />}
          onClick={() => {
            void navigator.clipboard.writeText(value).then(() => {
              setCopied(true);
              window.setTimeout(() => setCopied(false), 2000);
            });
          }}
        />
      </div>
      <span className="sr-only" role="status">{copied ? 'Copied.' : ''}</span>
    </Field.Root>
  );
}

export function Checkbox({ label, disabled, ...props }: { label: ReactNode } & Omit<ComponentProps<typeof BaseCheckbox.Root>, 'className' | 'render' | 'children'>) {
  return (
    <Field.Root className={cx(styles.field, styles.choiceField)} disabled={disabled}>
      <Field.Label className={styles.choice} data-disabled={disabled ? '' : undefined}>
        <BaseCheckbox.Root className={styles.box} disabled={disabled} {...props}>
          <BaseCheckbox.Indicator>
            <CheckIcon size={16} />
          </BaseCheckbox.Indicator>
        </BaseCheckbox.Root>
        <span className={styles.choiceText}>{label}</span>
      </Field.Label>
    </Field.Root>
  );
}
