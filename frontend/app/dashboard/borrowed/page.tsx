'use client';

import { useEffect, useState } from 'react';
import api from '../../../lib/api';
import Spinner from '../../../components/Spinner';

type Book = {
  id: number;
  title: string;
  author: string;
  status: string;
  current_page: number | null;
  total_pages: number | null;
  progress: number | null;
  lent_to_id: number | null;
  lent_to_name: string | null;
};

export default function BorrowedPage() {
  const [books, setBooks] = useState<Book[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchBorrowed = async () => {
      setLoading(true);
      setError('');
      try {
        const response = await api.get('/lending/borrowed');
        setBooks(response.data);
      } catch (err: any) {
        setError(err.response?.data?.detail || 'Unable to load borrowed books.');
      } finally {
        setLoading(false);
      }
    };

    fetchBorrowed();
  }, []);

  return (
    <div className="space-y-6">
      <div className="rounded-[2rem] border border-slate-800 bg-slate-950/80 p-6 shadow-2xl shadow-slate-950/40">
        <p className="text-sm uppercase tracking-[0.35em] text-amber-400">Borrowed</p>
        <h2 className="mt-3 text-2xl font-semibold text-white">Books you currently have borrowed</h2>
        <p className="mt-2 text-slate-400">This list is read-only so you can track what needs to be returned.</p>
      </div>

      {loading ? (
        <div className="rounded-[2rem] border border-slate-800 bg-slate-900/80 p-10 shadow-2xl shadow-slate-950/40">
          <Spinner />
        </div>
      ) : error ? (
        <div className="rounded-[2rem] border border-rose-500/40 bg-rose-500/10 p-6 text-rose-200">{error}</div>
      ) : books.length ? (
        <div className="space-y-4">
          {books.map((book) => (
            <div key={book.id} className="rounded-[2rem] border border-slate-800 bg-slate-900/80 p-6 shadow-2xl shadow-slate-950/40">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-lg font-semibold text-white">{book.title}</p>
                  <p className="text-sm text-slate-400">{book.author}</p>
                </div>
                <div className="rounded-full bg-slate-800 px-4 py-2 text-xs uppercase tracking-[0.24em] text-slate-300">{book.status}</div>
              </div>
              <div className="mt-4 text-sm text-slate-400">Progress: {book.current_page ?? 0}/{book.total_pages ?? '—'}</div>
            </div>
          ))}
        </div>
      ) : (
        <div className="rounded-[2rem] border border-slate-800 bg-slate-900/80 p-10 shadow-2xl shadow-slate-950/40 text-slate-400">You are not currently borrowing any books.</div>
      )}
    </div>
  );
}
