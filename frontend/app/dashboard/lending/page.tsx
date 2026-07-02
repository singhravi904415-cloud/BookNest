'use client';

import { useEffect, useMemo, useState } from 'react';
import api from '../../../lib/api';
import Modal from '../../../components/Modal';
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

export default function LendingPage() {
  const [books, setBooks] = useState<Book[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [lendOpen, setLendOpen] = useState(false);
  const [selectedBookId, setSelectedBookId] = useState<number | null>(null);
  const [borrowerEmail, setBorrowerEmail] = useState('');
  const [actionLoading, setActionLoading] = useState(false);

  const fetchBooks = async () => {
    setLoading(true);
    setError('');
    try {
      const response = await api.get('/books', { params: { page: 1, page_size: 100 } });
      setBooks(response.data.items);
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Unable to load books.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBooks();
  }, []);

  const lentBooks = useMemo(() => books.filter((book) => book.lent_to_id !== null), [books]);
  const availableBooks = useMemo(() => books.filter((book) => book.lent_to_id === null), [books]);

  const handleLend = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!selectedBookId) return;
    setActionLoading(true);
    try {
      await api.post(`/lending/${selectedBookId}/lend`, { borrower_email: borrowerEmail });
      setLendOpen(false);
      setSelectedBookId(null);
      setBorrowerEmail('');
      await fetchBooks();
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Unable to lend book.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleReturn = async (bookId: number) => {
    setActionLoading(true);
    try {
      await api.post(`/lending/${bookId}/return`);
      await fetchBooks();
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Unable to return book.');
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 rounded-[2rem] border border-slate-800 bg-slate-950/80 p-6 shadow-2xl shadow-slate-950/40 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm uppercase tracking-[0.35em] text-amber-400">Lending</p>
          <h2 className="text-2xl font-semibold text-white">Manage loans</h2>
        </div>
        <button onClick={() => setLendOpen(true)} className="rounded-full bg-amber-500 px-5 py-3 text-sm font-semibold text-slate-950 transition hover:bg-amber-400">
          Lend a book
        </button>
      </div>

      {loading ? (
        <div className="rounded-[2rem] border border-slate-800 bg-slate-900/80 p-10 shadow-2xl shadow-slate-950/40">
          <Spinner />
        </div>
      ) : (
        <div className="grid gap-6 xl:grid-cols-2">
          <div className="rounded-[2rem] border border-slate-800 bg-slate-900/80 p-6 shadow-2xl shadow-slate-950/40">
            <p className="text-sm uppercase tracking-[0.28em] text-slate-400">Books available</p>
            <p className="mt-2 text-lg font-semibold text-white">Choose a book to lend</p>
            <div className="mt-6 space-y-3">
              {availableBooks.length ? (
                availableBooks.map((book) => (
                  <div key={book.id} className="rounded-3xl border border-slate-800 bg-slate-950/70 p-4">
                    <div className="flex items-center justify-between gap-4">
                      <div>
                        <p className="font-semibold text-white">{book.title}</p>
                        <p className="mt-1 text-sm text-slate-400">{book.author}</p>
                      </div>
                      <span className="rounded-full bg-slate-800 px-3 py-1 text-xs uppercase tracking-[0.24em] text-slate-400">{book.status}</span>
                    </div>
                  </div>
                ))
              ) : (
                <div className="rounded-3xl border border-slate-800 bg-slate-900/70 p-6 text-slate-400">No available books to lend.</div>
              )}
            </div>
          </div>

          <div className="rounded-[2rem] border border-slate-800 bg-slate-900/80 p-6 shadow-2xl shadow-slate-950/40">
            <p className="text-sm uppercase tracking-[0.28em] text-slate-400">Currently lent</p>
            <p className="mt-2 text-lg font-semibold text-white">Books out on loan</p>
            <div className="mt-6 space-y-3">
              {lentBooks.length ? (
                lentBooks.map((book) => (
                  <div key={book.id} className="rounded-3xl border border-slate-800 bg-slate-950/70 p-4">
                    <div className="flex items-center justify-between gap-4">
                      <div>
                        <p className="font-semibold text-white">{book.title}</p>
                        <p className="mt-1 text-sm text-slate-400">{book.author}</p>
                        <p className="mt-2 text-xs text-slate-500">Borrower ID {book.lent_to_id ?? 'unknown'}</p>
                      </div>
                      <button onClick={() => handleReturn(book.id)} disabled={actionLoading} className="rounded-full bg-emerald-500 px-4 py-2 text-xs font-semibold text-slate-950 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-50">
                        Mark returned
                      </button>
                    </div>
                  </div>
                ))
              ) : (
                <div className="rounded-3xl border border-slate-800 bg-slate-900/70 p-6 text-slate-400">No books are currently lent out.</div>
              )}
            </div>
          </div>
        </div>
      )}

      <Modal title="Lend a book" open={lendOpen} onClose={() => setLendOpen(false)} footer={null}>
        <form className="space-y-4" onSubmit={handleLend}>
          <label className="block text-sm text-slate-300">
            Select book
            <select value={selectedBookId ?? ''} onChange={(e) => setSelectedBookId(Number(e.target.value) || null)} required className="mt-2 w-full rounded-2xl border border-slate-700 bg-slate-950 px-4 py-3 text-slate-100 outline-none">
              <option value="">Choose a book</option>
              {availableBooks.map((book) => (
                <option key={book.id} value={book.id}>{book.title} — {book.author}</option>
              ))}
            </select>
          </label>
          <label className="block text-sm text-slate-300">
            Borrower email
            <input value={borrowerEmail} onChange={(e) => setBorrowerEmail(e.target.value)} type="email" required className="mt-2 w-full rounded-2xl border border-slate-700 bg-slate-950 px-4 py-3 text-slate-100 outline-none" />
          </label>
          <button type="submit" disabled={actionLoading} className="w-full rounded-full bg-amber-500 px-4 py-3 text-sm font-semibold text-slate-950 transition hover:bg-amber-400 disabled:cursor-not-allowed disabled:opacity-70">
            {actionLoading ? 'Lending…' : 'Lend book'}
          </button>
        </form>
      </Modal>
    </div>
  );
}
