import type { Metadata } from 'next';
import { TooltipProvider } from '../ui';
import '@fontsource-variable/cabin/wght.css';
import { tabTitle } from '../lib/site';
import './theme.css';

export const metadata: Metadata = {
  title: tabTitle(),
  description: 'Build chapter maps for DISSIDIA FINAL FANTASY OPERA OMNIA. A personal fan project by Mysk.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <div className="page">
          <TooltipProvider>{children}</TooltipProvider>
        </div>
      </body>
    </html>
  );
}
