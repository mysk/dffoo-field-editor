import type { ComponentPropsWithRef, ReactNode } from 'react';
import { cx } from './cx';
import { ErrorIcon, WarningIcon } from './icons';
import styles from './Callout.module.css';

const TONES = {
  warning: { icon: <WarningIcon />, label: 'Warning' },
  danger: { icon: <ErrorIcon />, label: 'Error' },
};

export function Callout({ tone, title, className, children, ...props }: Omit<ComponentPropsWithRef<'div'>, 'title'> & { tone: keyof typeof TONES; title: ReactNode }) {
  return (
    <div className={cx(styles.callout, styles[tone], className)} {...props}>
      <span className={styles.icon}>{TONES[tone].icon}</span>
      <div className={styles.body}>
        <span className="sr-only">{TONES[tone].label}: </span>
        <p className={styles.title}>{title}</p>
        {children && <div>{children}</div>}
      </div>
    </div>
  );
}
