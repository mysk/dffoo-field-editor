import { Tabs as Base } from '@base-ui/react/tabs';
import type { ComponentProps } from 'react';
import { cx } from './cx';
import styles from './Tabs.module.css';

type Props<T extends React.ElementType> = Omit<ComponentProps<T>, 'className'> & { className?: string };

export const Tabs = ({ className, ...props }: Props<typeof Base.Root>) => <Base.Root className={cx(styles.root, className)} {...props} />;

export const TabList = ({ className, children, ...props }: Props<typeof Base.List>) => (
  <Base.List className={cx(styles.list, className)} {...props}>
    {children}
    <Base.Indicator className={styles.indicator} />
  </Base.List>
);

export const Tab = ({ className, ...props }: Props<typeof Base.Tab>) => <Base.Tab className={cx(styles.tab, className)} {...props} />;

export const TabPanel = ({ className, ...props }: Props<typeof Base.Panel>) => <Base.Panel className={cx(styles.panel, className)} {...props} />;
