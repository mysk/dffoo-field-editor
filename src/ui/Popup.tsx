import { Menu as BaseMenu } from '@base-ui/react/menu';
import { Popover as BasePopover } from '@base-ui/react/popover';
import { Tooltip as BaseTooltip } from '@base-ui/react/tooltip';
import type { ReactElement, ReactNode } from 'react';
import styles from './Popup.module.css';

/** Shares the hover delay between tooltips. Goes once, round the page. */
export function TooltipProvider({ children }: { children: ReactNode }) {
  return <BaseTooltip.Provider delay={400}>{children}</BaseTooltip.Provider>;
}

export function Tooltip({ content, children }: { content: ReactNode; children: ReactElement }) {
  return (
    <BaseTooltip.Root>
      <BaseTooltip.Trigger render={children} />
      <BaseTooltip.Portal>
        <BaseTooltip.Positioner className={styles.positioner} side="top" sideOffset={8}>
          <BaseTooltip.Popup className={styles.tooltip}>{content}</BaseTooltip.Popup>
        </BaseTooltip.Positioner>
      </BaseTooltip.Portal>
    </BaseTooltip.Root>
  );
}

export function Popover(props: { trigger: ReactElement; title: ReactNode; description: ReactNode; align?: 'start' | 'center' | 'end'; className?: string; children: ReactNode }) {
  return (
    <BasePopover.Root>
      <BasePopover.Trigger render={props.trigger} />
      <BasePopover.Portal>
        <BasePopover.Positioner className={styles.positioner} side="bottom" align={props.align ?? 'center'} sideOffset={8}>
          <BasePopover.Popup className={props.className ? `${styles.popover} ${props.className}` : styles.popover}>
            <BasePopover.Title className={styles.popoverTitle}>{props.title}</BasePopover.Title>
            <BasePopover.Description className={styles.popoverDescription}>{props.description}</BasePopover.Description>
            {props.children}
          </BasePopover.Popup>
        </BasePopover.Positioner>
      </BasePopover.Portal>
    </BasePopover.Root>
  );
}

export function Menu({ trigger, children }: { trigger: ReactElement; children: ReactNode }) {
  return (
    <BaseMenu.Root>
      <BaseMenu.Trigger render={trigger} />
      <BaseMenu.Portal>
        <BaseMenu.Positioner className={styles.positioner} side="bottom" align="start" sideOffset={6}>
          <BaseMenu.Popup className={styles.popup}>{children}</BaseMenu.Popup>
        </BaseMenu.Positioner>
      </BaseMenu.Portal>
    </BaseMenu.Root>
  );
}

export function MenuItem({ children, disabled, onClick }: { children: ReactNode; disabled?: boolean; onClick: () => void }) {
  return (
    <BaseMenu.Item className={styles.item} disabled={disabled} onClick={onClick}>
      <span className={styles.itemText}>{children}</span>
    </BaseMenu.Item>
  );
}
