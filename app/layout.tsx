import './globals.css';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'SAQR AI | صقر',
  description: 'صقر واحد، عقل شامل، وإنت صاحب القرار.',
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="ar" dir="rtl"><body>{children}</body></html>;
}
