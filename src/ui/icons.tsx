import type { ReactNode } from 'react';

const icon = (paths: ReactNode) =>
  function Icon({ size = 20 }: { size?: number }) {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" focusable="false" aria-hidden>
        {paths}
      </svg>
    );
  };

export const CheckIcon = icon(<path d="m5 12.5 4.5 4.5L19 7.5" />);
export const ChevronDownIcon = icon(<path d="m6 9 6 6 6-6" />);
export const CloseIcon = icon(<path d="M6 6l12 12M18 6 6 18" />);
export const CopyIcon = icon(<><rect x="8.5" y="8.5" width="11" height="11" rx="1.5" /><path d="M15.5 8.5V5A1.5 1.5 0 0 0 14 3.5H5A1.5 1.5 0 0 0 3.5 5v9A1.5 1.5 0 0 0 5 15.5h3.5" /></>);
export const ErrorIcon = icon(<><circle cx="12" cy="12" r="9" /><path d="M12 7.5V13M12 16.5v.01" /></>);
export const FitIcon = icon(<path d="M4 9V5h4M15 5h5v4M20 15v4h-4M9 20H5v-4" />);
export const ImageIcon = icon(<><rect x="4" y="5" width="16" height="14" rx="2" /><circle cx="9" cy="10" r="1.4" /><path d="m4 16 4.5-4.5 3.5 3.5L15 12l5 5" /></>);
export const RedoIcon = icon(<path d="m15 14 5-5-5-5M20 9H9.5a5.5 5.5 0 0 0 0 11H13" />);
export const UndoIcon = icon(<path d="M9 14 4 9l5-5M4 9h10.5a5.5 5.5 0 0 1 0 11H11" />);
export const WarningIcon = icon(<><path d="M10.3 4.2 2.8 17.5A2 2 0 0 0 4.5 20.5h15a2 2 0 0 0 1.7-3L13.7 4.2a2 2 0 0 0-3.4 0Z" /><path d="M12 10v4M12 17v.01" /></>);
export const ZoomInIcon = icon(<><circle cx="10.5" cy="10.5" r="6" /><path d="m15 15 4.5 4.5M10.5 8v5M8 10.5h5" /></>);
export const ZoomOutIcon = icon(<><circle cx="10.5" cy="10.5" r="6" /><path d="m15 15 4.5 4.5M8 10.5h5" /></>);
