"use client";

import { usePathname } from 'next/navigation';

export default function Topbar() {
  const pathname = usePathname();
  const pageTitle = pathname?.split('/').pop()?.replace(/-/g, ' ') || 'Dashboard';

  return (
    <div className="flex flex-col gap-3 rounded-[2rem] border border-slate-800 bg-slate-900/80 p-6 shadow-2xl shadow-slate-950/40 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <p className="text-sm uppercase tracking-[0.35em] text-amber-400">{pageTitle}</p>
        <h1 className="mt-2 text-2xl font-semibold text-white">{pageTitle}</h1>
      </div>
      <div className="flex items-center gap-3">
        <span className="inline-flex h-3 w-3 animate-pulse rounded-full bg-emerald-400" />
        <span className="text-sm text-slate-300">Live</span>
      </div>
    </div>
  );
}
