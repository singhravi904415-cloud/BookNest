import Link from 'next/link';

export default function Home() {
  return (
    <main className="mx-auto flex min-h-screen max-w-5xl flex-col justify-center px-6 py-12">
      <div className="rounded-3xl border border-slate-800 bg-slate-900/70 p-10 shadow-2xl shadow-slate-950/40">
        <p className="text-sm uppercase tracking-[0.35em] text-amber-400">BookNest</p>
        <h1 className="mt-3 text-4xl font-semibold text-white sm:text-5xl">Track books, shelves, lending, and live reading activity.</h1>
        <p className="mt-5 max-w-2xl text-lg text-slate-300">A production-ready reading tracker with auth, RBAC-backed shelves, progress tracking, and real-time updates across users.</p>
        <div className="mt-8 flex flex-wrap gap-4">
          <Link href="/login" className="rounded-full bg-amber-500 px-5 py-3 font-medium text-slate-950 transition hover:bg-amber-400">Login</Link>
          <Link href="/signup" className="rounded-full border border-slate-700 px-5 py-3 font-medium text-slate-100 transition hover:bg-slate-800">Create account</Link>
          <Link href="/dashboard" className="rounded-full border border-slate-700 px-5 py-3 font-medium text-slate-100 transition hover:bg-slate-800">Open dashboard</Link>
        </div>
      </div>
    </main>
  );
}
