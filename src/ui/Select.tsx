import { Combobox as BaseCombobox } from '@base-ui/react/combobox';
import { Field } from '@base-ui/react/field';
import { Select as BaseSelect } from '@base-ui/react/select';
import { useMemo, type ReactNode } from 'react';
import { cx } from './cx';
import { GameIcon } from './GameIcon';
import { CheckIcon, ChevronDownIcon, CloseIcon } from './icons';
import fieldStyles from './Field.module.css';
import styles from './Popup.module.css';

export interface Option {
  value: string;
  label: string;
  /** One of the game's sprites, by file name, shown before the label in a `Select`. */
  icon?: string;
}

interface SelectProps {
  label: ReactNode;
  options: readonly Option[];
  value: string | null;
  onValueChange: (value: string | null) => void;
}

/** A short list. For one too long to scroll, use `Combobox`. */
export function Select({ label, options, value, onValueChange }: SelectProps) {
  return (
    <Field.Root className={fieldStyles.field}>
      <Field.Label data-field-label className={fieldStyles.label} nativeLabel={false} render={<div />}>{label}</Field.Label>
      <BaseSelect.Root items={options} value={value} onValueChange={(next) => onValueChange(next)}>
        <BaseSelect.Trigger className={styles.trigger}>
          <BaseSelect.Value className={styles.value}>
            {(chosen: string | null) => {
              const option = options.find((entry) => entry.value === chosen);
              return option ? <>{option.icon && <GameIcon name={option.icon} size={24} />}{option.label}</> : null;
            }}
          </BaseSelect.Value>
          <BaseSelect.Icon className={styles.triggerIcon}>
            <ChevronDownIcon size={16} />
          </BaseSelect.Icon>
        </BaseSelect.Trigger>
        <BaseSelect.Portal>
          <BaseSelect.Positioner className={styles.positioner} sideOffset={6} alignItemWithTrigger={false}>
            <BaseSelect.Popup className={styles.popup}>
              <BaseSelect.List>
                {options.map((option) => (
                  <BaseSelect.Item key={option.value} value={option.value} className={styles.item}>
                    <span className={styles.itemIndicator}>
                      <BaseSelect.ItemIndicator>
                        <CheckIcon size={16} />
                      </BaseSelect.ItemIndicator>
                    </span>
                    {option.icon && <GameIcon name={option.icon} size={28} />}
                    <BaseSelect.ItemText className={styles.itemText}>{option.label}</BaseSelect.ItemText>
                  </BaseSelect.Item>
                ))}
              </BaseSelect.List>
            </BaseSelect.Popup>
          </BaseSelect.Positioner>
        </BaseSelect.Portal>
      </BaseSelect.Root>
    </Field.Root>
  );
}

/** A list to type into. Only the first 100 matches are drawn, so long lists stay quick. */
export function Combobox({ label, options, value, onValueChange, description, placeholder, clearable, className }: SelectProps & {
  description?: ReactNode;
  placeholder?: string;
  /** Shows a button that clears the choice. */
  clearable?: boolean;
  className?: string;
}) {
  const byValue = useMemo(() => new Map(options.map((option) => [option.value, option])), [options]);
  return (
    <Field.Root className={cx(fieldStyles.field, className)}>
      <Field.Label data-field-label className={fieldStyles.label}>{label}</Field.Label>
      <BaseCombobox.Root<Option>
        items={options}
        // A value that is not in the list, or not loaded yet, shows as itself.
        value={value === null ? null : byValue.get(value) ?? { value, label: value }}
        onValueChange={(next) => onValueChange(next?.value ?? null)}
        isItemEqualToValue={(a, b) => a.value === b.value}
        limit={100}
      >
        <BaseCombobox.InputGroup className={cx(fieldStyles.control, styles.comboControl)}>
          <BaseCombobox.Input className={fieldStyles.input} placeholder={placeholder} />
          {clearable && (
            <BaseCombobox.Clear className={styles.comboButton} aria-label={typeof label === 'string' ? `Clear ${label}` : 'Clear'}>
              <CloseIcon size={16} />
            </BaseCombobox.Clear>
          )}
          <BaseCombobox.Trigger className={cx(styles.comboButton, styles.comboTrigger)} aria-label="Show Options">
            <ChevronDownIcon size={16} />
          </BaseCombobox.Trigger>
        </BaseCombobox.InputGroup>
        <BaseCombobox.Portal>
          <BaseCombobox.Positioner className={styles.positioner} sideOffset={6}>
            <BaseCombobox.Popup className={styles.comboPopup}>
              <BaseCombobox.Empty className={styles.empty}>No Matches</BaseCombobox.Empty>
              <BaseCombobox.List>
                {(option: Option) => (
                  <BaseCombobox.Item key={option.value} value={option} className={styles.item}>
                    <span className={styles.itemIndicator}>
                      <BaseCombobox.ItemIndicator>
                        <CheckIcon size={16} />
                      </BaseCombobox.ItemIndicator>
                    </span>
                    <span className={styles.itemText}>{option.label}</span>
                  </BaseCombobox.Item>
                )}
              </BaseCombobox.List>
            </BaseCombobox.Popup>
          </BaseCombobox.Positioner>
        </BaseCombobox.Portal>
      </BaseCombobox.Root>
      {description && <Field.Description className={fieldStyles.description}>{description}</Field.Description>}
    </Field.Root>
  );
}
