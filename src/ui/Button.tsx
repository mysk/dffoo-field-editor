import type { ComponentPropsWithRef, MouseEvent, ReactNode } from 'react';
import { cx } from './cx';
import styles from './Button.module.css';

export interface ButtonProps extends ComponentPropsWithRef<'button'> {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
  size?: 'sm' | 'md';
  /** As wide as its container. */
  block?: boolean;
  /** Shows a spinner and ignores clicks, while keeping focus. */
  loading?: boolean;
}

export function Button({ variant = 'secondary', size = 'md', block, loading = false, className, onClick, children, ...props }: ButtonProps) {
  function click(event: MouseEvent<HTMLButtonElement>) {
    if (loading) event.preventDefault();
    else onClick?.(event);
  }
  return (
    <button
      type="button"
      className={cx(styles.button, styles[variant], size === 'sm' && styles.sm, block && styles.block, className)}
      aria-busy={loading || undefined}
      aria-disabled={loading || undefined}
      onClick={click}
      {...props}
    >
      <span className={styles.label}>{children}</span>
      {loading && (
        <svg className={styles.spinner} width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden>
          <circle cx="12" cy="12" r="9" strokeOpacity="0.25" />
          <path d="M21 12a9 9 0 0 0-9-9" strokeLinecap="round" />
        </svg>
      )}
    </button>
  );
}

/** A button that is only an icon. `label` is its name for screen readers. */
export function IconButton({ label, icon, variant = 'ghost', className, ...props }: Omit<ButtonProps, 'children' | 'block'> & { label: string; icon: ReactNode }) {
  return (
    <Button aria-label={label} variant={variant} className={cx(styles.icon, className)} {...props}>
      {icon}
    </Button>
  );
}
