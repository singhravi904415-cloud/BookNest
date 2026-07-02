"use client";

import Link from 'next/link';
import { usePathname } from 'next/navigation';

const navItems = [
  { label: 'Dashboard', href: '/dashboard' },
  { label: 'My Books', href: '/dashboard/books' },
  { label: 'Shelves', href: '/dashboard/shelves' },
  { label: 'Shared With Me', href: '/dashboard/shared' },
  { label: 'Lending', href: '/dashboard/lending' },
  { label: 'Borrowed', href: '/dashboard/borrowed' },
];

export default function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="hidden w-72 shrink-0 flex-col gap-8 border-r border-slate-800 bg-[#0a0f1e] px-6 py-8 lg:flex">
      <div className="space-y-3">
        <div className="flex items-center gap-3 rounded-3xl bg-slate-950/80 px-4 py-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-500 text-slate-950">B</div>
          <div>
            <p className="text-sm uppercase tracking-[0.35em] text-amber-400">BookNest</p>
            <p className="text-sm text-slate-300">Reading tracker</p>
          </div>
        </div>
        <nav className="space-y-2">
          {navItems.map((item) => {
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`block rounded-3xl px-4 py-3 text-sm font-medium transition ${
                  active ? 'bg-slate-900 text-white shadow-[0_10px_30px_-20px_rgba(15,23,42,0.9)]' : 'text-slate-300 hover:bg-slate-950/80 hover:text-white'
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>
      </div>
    </aside>
  );
}
