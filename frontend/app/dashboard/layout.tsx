import type { Metadata } from 'next';
import Sidebar from './components/Sidebar';
import Topbar from './components/Topbar';

export const metadata: Metadata = {
  title: 'BookNest Dashboard',
  description: 'BookNest reading dashboard for books, shelves, lending, and activity',
};

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-[#0a0f1e]">
      <div className="mx-auto grid min-h-screen max-w-[1700px] grid-cols-1 lg:grid-cols-[280px_1fr]">
        <Sidebar />
        <div className="flex min-h-screen flex-col gap-6 px-4 py-6 sm:px-6 lg:px-8">
          <Topbar />
          {children}
        </div>
      </div>
    </div>
  );
}
