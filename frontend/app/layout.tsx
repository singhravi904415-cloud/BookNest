import './globals.css';
import type { Metadata } from 'next';
import AuthProvider from './AuthProvider';

export const metadata: Metadata = {
  title: 'BookNest',
  description: 'Reading tracker with shelves, sharing, lending, and live updates',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="bg-slate-950 text-slate-100">
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}
