'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import api from '../../lib/api';
import StatCard from '../../components/dashboard/StatCard';
import ActivityItem from '../../components/dashboard/ActivityItem';
import ProgressBar from '../../components/dashboard/ProgressBar';

type Activity = {
  id: number;
  message: string;
  type: string;
  created_at: string;
  extra?: any;
};

type BookSummary = {
  id: number;
  title: string;
  author: string;
  current_page: number | null;
  total_pages: number | null;
  progress: number | null;
  status: string;
};

type DashboardData = {
  want_to_read: number;
  reading: number;
  finished: number;
  finished_this_year: number;
  average_rating: number | null;
  shelf_with_most_books: string | null;
  lent_out_count: number;
  shared_with_me_count: number;
  recent_activity: Activity[];
};

export default function DashboardPage() {
  const router = useRouter();
  const [dashboard, setDashboard] = useState<DashboardData | null>(null);
  const [readingBooks, setReadingBooks] = useState<BookSummary[]>([]);
  const [borrowedCount, setBorrowedCount] = useState(0);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = typeof window !== 'undefined' ? sessionStorage.getItem('booknest_access_token') : null;
    if (!token) {
      router.replace('/login');
      return;
    }

    const fetchData = async () => {
      setLoading(true);
      setError('');

      try {
        const [dashboardRes, booksRes, borrowedRes] = await Promise.all([
          api.get('/dashboard'),
          api.get('/books', { params: { status: 'Reading', page: 1, page_size: 4, sort: 'created_at' } }),
          api.get('/lending/borrowed'),
        ]);

        setDashboard(dashboardRes.data);
        setReadingBooks(
          booksRes.data.items.map((book: any) => ({
            id: book.id,
            title: book.title,
            author: book.author,
            current_page: book.current_page ?? 0,
            total_pages: book.total_pages ?? 0,
            progress: book.progress ?? 0,
            status: book.status,
          }))
        );
        setBorrowedCount(Array.isArray(borrowedRes.data) ? borrowedRes.data.length : 0);
      } catch (err: any) {
        setError(err.response?.data?.detail || 'Unable to load dashboard data');
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [router]);

  const stats = useMemo(() => {
    if (!dashboard) return [];
    return [
      { label: 'Want to Read', value: dashboard.want_to_read },
      { label: 'Reading Now', value: dashboard.reading },
      { label: 'Finished', value: dashboard.finished },
      { label: 'Avg Rating', value: dashboard.average_rating ?? '—', sublabel: 'this year' },
      { label: 'Top Shelf', value: dashboard.shelf_with_most_books ?? 'None' },
      { label: 'Lent Out', value: dashboard.lent_out_count, sublabel: 'books out' },
      { label: 'Shared With Me', value: dashboard.shared_with_me_count, sublabel: 'shelves' },
      { label: 'Borrowing', value: borrowedCount, sublabel: 'books' },
    ];
  }, [dashboard, borrowedCount]);

  const handleLogout = () => {
    if (typeof window !== 'undefined') {
      sessionStorage.removeItem('booknest_access_token');
      sessionStorage.removeItem('booknest_refresh_token');
    }
    router.replace('/login');
  };

  if (loading) {
    return (
      <main className="mx-auto min-h-screen max-w-7xl px-6 py-10">
        <div className="rounded-[2rem] border border-slate-800 bg-slate-900/70 p-10 shadow-2xl shadow-slate-950/40">
          <div className="h-8 w-52 animate-pulse rounded-full bg-slate-800" />
          <div className="mt-6 space-y-4">
            <div className="h-28 rounded-[1.75rem] bg-slate-800" />
            <div className="h-72 rounded-[1.75rem] bg-slate-800" />
          </div>
        </div>
      </main>
    );
  }

  if (error) {
    return (
      <main className="mx-auto min-h-screen max-w-7xl px-6 py-10">
        <div className="rounded-[2rem] border border-rose-500/40 bg-rose-500/10 p-8 text-rose-200">{error}</div>
      </main>
    );
  }

  return (
    <main className="mx-auto min-h-screen max-w-7xl px-6 py-10">
      <div className="grid gap-6 xl:grid-cols-[1.5fr_1fr]">
        <section className="space-y-6 rounded-[2rem] border border-slate-800 bg-slate-900/80 p-8 shadow-2xl shadow-slate-950/40">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-sm uppercase tracking-[0.35em] text-amber-400">BookNest</p>
              <h1 className="mt-3 text-4xl font-semibold text-white">Your reading dashboard</h1>
              <p className="mt-3 max-w-2xl text-slate-400">Live book progress, lending status, shared shelves, and recent activity powered by BookNest APIs.</p>
            </div>
            <button onClick={handleLogout} className="rounded-full border border-slate-700 bg-slate-800 px-5 py-3 text-sm font-semibold text-slate-100 transition hover:bg-slate-700">
              Log out
            </button>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {stats.map((stat) => (
              <StatCard key={stat.label} label={stat.label} value={stat.value} sublabel={stat.sublabel} />
            ))}
          </div>

          <div className="grid gap-6 xl:grid-cols-[1.05fr_0.95fr]">
            <div className="rounded-[1.75rem] border border-slate-800 bg-slate-950/80 p-6">
              <div className="mb-5 flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm uppercase tracking-[0.32em] text-slate-400">Currently reading</p>
                  <h2 className="mt-2 text-2xl font-semibold text-white">In progress</h2>
                </div>
                <span className="rounded-full bg-slate-800 px-3 py-1 text-xs uppercase tracking-[0.24em] text-slate-400">{readingBooks.length} books</span>
              </div>
              <div className="space-y-4">
                {readingBooks.length ? (
                  readingBooks.map((book, index) => (
                    <ProgressBar
                      key={book.id}
                      title={book.title}
                      author={book.author}
                      progress={Math.round(book.progress)}
                      colorClass={['bg-cyan-500', 'bg-amber-500', 'bg-emerald-500'][index % 3]}
                    />
                  ))
                ) : (
                  <div className="rounded-3xl border border-slate-800 bg-slate-900/70 p-6 text-slate-400">No books currently marked Reading.</div>
                )}
              </div>
            </div>

            <div className="rounded-[1.75rem] border border-slate-800 bg-slate-950/80 p-6">
              <div className="mb-5 flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm uppercase tracking-[0.32em] text-slate-400">Activity feed</p>
                  <h2 className="mt-2 text-2xl font-semibold text-white">Recent events</h2>
                </div>
                <span className="rounded-full bg-slate-800 px-3 py-1 text-xs uppercase tracking-[0.24em] text-slate-400">Live</span>
              </div>
              <ul className="space-y-4">
                {dashboard?.recent_activity.length ? (
                  dashboard.recent_activity.map((item) => (
                    <ActivityItem key={item.id} message={item.message} createdAt={item.created_at} type={item.type} />
                  ))
                ) : (
                  <li className="rounded-3xl border border-slate-800 bg-slate-900/70 p-6 text-slate-400">No activity yet.</li>
                )}
              </ul>
            </div>
          </div>
        </section>

        <aside className="space-y-6 rounded-[2rem] border border-slate-800 bg-slate-900/80 p-8 shadow-2xl shadow-slate-950/40">
          <div className="rounded-[1.75rem] border border-slate-800 bg-slate-950/80 p-6">
            <p className="text-sm uppercase tracking-[0.32em] text-slate-400">Borrowed books</p>
            <p className="mt-4 text-5xl font-semibold text-white">{borrowedCount}</p>
            <p className="mt-2 text-sm text-slate-500">Currently borrowed from other users</p>
          </div>
          <div className="rounded-[1.75rem] border border-slate-800 bg-slate-950/80 p-6">
            <p className="text-sm uppercase tracking-[0.32em] text-slate-400">Shelf highlight</p>
            <p className="mt-4 text-2xl font-semibold text-white">{dashboard?.shelf_with_most_books ?? 'No shelf yet'}</p>
            <p className="mt-2 text-sm text-slate-500">Shelf with the most books in your library</p>
          </div>
        </aside>
      </div>
    </main>
  );
}
