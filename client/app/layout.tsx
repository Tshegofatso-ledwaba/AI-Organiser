import type { Metadata } from 'next';
import './globals.css';
import './nexus-design.css';

export const metadata: Metadata = {
  title: 'ORGANISER — Personal command centre',
  description: 'Turn scattered information into organised knowledge and clear actions.',
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
