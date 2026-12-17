import type { Metadata } from 'next';
import { TooltipProvider } from '@dff-oo/omnia-ui';
import '@fontsource-variable/cabin/wght.css';
import '@dff-oo/omnia-ui/tokens.css';
import '@dff-oo/omnia-ui/globals.css';
import { tabTitle } from '../lib/site';
import './theme.css';

export const metadata: Metadata = {
  title: tabTitle(),
  description: 'Build chapter maps for DISSIDIA FINAL FANTASY OPERA OMNIA. A personal fan project by Mysk.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-omnia-theme="dark">
      <body>
        <div className="omnia-root">
          <TooltipProvider>{children}</TooltipProvider>
        </div>
      </body>
    </html>
  );
}
