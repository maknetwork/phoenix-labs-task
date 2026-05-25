import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'GLP-1 Eligibility Screening',
  description: 'Self-screening form for GLP-1 weight-loss medication eligibility',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:px-4 focus:py-2 focus:bg-indigo-600 focus:text-white focus:rounded-md"
        >
          Skip to main content
        </a>
        <main id="main-content">{children}</main>
      </body>
    </html>
  );
}
