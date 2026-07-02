'use client';

import { useEffect, useState } from 'react';
import api from '../../../lib/api';
import Modal from '../../../components/Modal';
import Spinner from '../../../components/Spinner';
import StatusBadge from '../../../components/StatusBadge';

type SharedShelf = {
  id: number;
  shelf_id: number;
  role: string;
  shelf_name: string;
  owner_name: string;
  user_email: string;
  created_at: string;
};

type Book = {
  id: number;
  title: string;
  author: string;
};

type ShelfDetail = {
  id: number;
  name: string;
  description: string | null;
  owner_id: number;
  created_at: string;
  books: Book[];
  role: string;
};

export default function SharedPage() {
  const [shares, setShares] = useState<SharedShelf[]>([]);
  const [detail, setDetail] = useState<ShelfDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [detailLoading, setDetailLoading] = useState(false);
  const [error, setError] = useState('');
  const [detailOpen, setDetailOpen] = useState(false);
  const [availableBooks, setAvailableBooks] = useState<Book[]>([]);
  const [selectedBookId, setSelectedBookId] = useState<number | null>(null);
  const [actionLoading, setActionLoading] = useState(false);

  useEffect(() => {
    const fetchShares = async () => {
      setLoading(true);
      setError('');
      try {
        const [sharesRes, booksRes] = await Promise.all([
          api.get('/shelves/shared'),
          api.get('/books', { params: { page: 1, page_size: 100 } }),
        ]);
        setShares(sharesRes.data);
        setAvailableBooks(booksRes.data.items);
      } catch (err: any) {
        setError(err.response?.data?.detail || 'Failed to load shared shelves.');
      } finally {
        setLoading(false);
      }
    };
    fetchShares();
  }, []);

  const openDetail = async (shelfId: number) => {
    setDetailLoading(true);
    setError('');
    try {
      const response = await api.get(`/shelves/${shelfId}`);
      setDetail(response.data);
      setSelectedBookId(null);
      setDetailOpen(true);
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Unable to load shelf details.');
    } finally {
      setDetailLoading(false);
    }
  };

  const handleAddBook = async () => {
    if (!detail || !selectedBookId) return;
    setActionLoading(true);
    try {
      const response = await api.post(`/shelves/${detail.id}/books/${selectedBookId}`);
      setDetail(response.data);
      setSelectedBookId(null);
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Unable to add book to shelf.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleRemoveBook = async (bookId: number) => {
    if (!detail) return;
    setActionLoading(true);
    try {
      const response = await api.delete(`/shelves/${detail.id}/books/${bookId}`);
      setDetail(response.data);
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Unable to remove book.');
    } finally {
      setActionLoading(false);
    }
  };

  const availableShelfBooks = detail
    ? availableBooks.filter((book) => !detail.books.some((shelfBook) => shelfBook.id === book.id))
    : availableBooks;

  return (
    <div className="space-y-6">
      <div className="rounded-[2rem] border border-slate-800 bg-slate-950/80 p-6 shadow-2xl shadow-slate-950/40">
        <p className="text-sm uppercase tracking-[0.35em] text-amber-400">Shared With Me</p>
        <h2 className="mt-3 text-2xl font-semibold text-white">Shelves other users gave you access to</h2>
        <p className="mt-2 text-slate-400">View shelves where you can collaborate or read across shared collections.</p>
      </div>

      {loading ? (
        <div className="rounded-[2rem] border border-slate-800 bg-slate-900/80 p-10 shadow-2xl shadow-slate-950/40">
          <Spinner />
        </div>
      ) : error ? (
        <div className="rounded-[2rem] border border-rose-500/40 bg-rose-500/10 p-6 text-rose-200">{error}</div>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
          {shares.map((share) => (
            <div key={share.id} className="rounded-[2rem] border border-slate-800 bg-slate-900/80 p-6 shadow-2xl shadow-slate-950/40">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-lg font-semibold text-white">{share.shelf_name}</p>
                  <p className="mt-2 text-sm text-slate-400">Owner: {share.owner_name}</p>
                </div>
                <StatusBadge status={share.role} />
              </div>
              <div className="mt-5 flex flex-wrap gap-3">
                <button onClick={() => openDetail(share.shelf_id)} className="rounded-full border border-slate-700 bg-slate-800 px-4 py-2 text-xs text-slate-100 transition hover:bg-slate-700">
                  Open shelf
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal title={detail?.name ?? 'Shelf details'} open={detailOpen} onClose={() => setDetailOpen(false)} footer={null}>
        {detailLoading ? (
          <Spinner />
        ) : detail ? (
          <div className="space-y-6">
            <div className="rounded-3xl border border-slate-800 bg-slate-950/70 p-4">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm text-slate-400">Role</p>
                  <p className="mt-1 text-lg font-semibold text-white">{detail.role}</p>
                </div>
                <StatusBadge status={detail.role} />
              </div>
              <p className="mt-4 text-sm text-slate-400">{detail.description ?? 'No description available.'}</p>
            </div>

            <div className="space-y-4">
              <p className="text-lg font-semibold text-white">Shelf books</p>
              {detail.books.length ? (
                <ul className="space-y-3">
                  {detail.books.map((book) => (
                    <li key={book.id} className="rounded-3xl border border-slate-800 bg-slate-900/80 p-4">
                      <div className="flex items-center justify-between gap-4">
                        <div>
                          <p className="font-semibold text-white">{book.title}</p>
                          <p className="mt-1 text-sm text-slate-400">{book.author}</p>
                        </div>
                        {detail.role === 'editor' ? (
                          <button onClick={() => handleRemoveBook(book.id)} disabled={actionLoading} className="rounded-full border border-rose-500 bg-rose-500/10 px-4 py-2 text-xs text-rose-200 transition hover:bg-rose-500/20 disabled:cursor-not-allowed disabled:opacity-50">
                            Remove
                          </button>
                        ) : null}
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="rounded-3xl border border-slate-800 bg-slate-900/70 p-6 text-slate-400">No books are currently listed in this shelf.</div>
              )}
            </div>

            {detail.role === 'editor' ? (
              <div className="space-y-4 rounded-3xl border border-slate-800 bg-slate-950/70 p-5">
                <p className="text-sm uppercase tracking-[0.28em] text-slate-400">Add a book</p>
                <div className="grid gap-4 sm:grid-cols-[1fr_140px]">
                  <select value={selectedBookId ?? ''} onChange={(e) => setSelectedBookId(Number(e.target.value) || null)} className="w-full rounded-2xl border border-slate-700 bg-slate-900 px-4 py-3 text-slate-100 outline-none">
                    <option value="">Choose a book</option>
                    {availableShelfBooks.map((book) => (
                      <option key={book.id} value={book.id}>{book.title} — {book.author}</option>
                    ))}
                  </select>
                  <button onClick={handleAddBook} disabled={!selectedBookId || actionLoading} className="rounded-full bg-amber-500 px-4 py-3 text-sm font-semibold text-slate-950 transition hover:bg-amber-400 disabled:cursor-not-allowed disabled:opacity-70">
                    Add
                  </button>
                </div>
              </div>
            ) : null}
          </div>
        ) : (
          <div className="rounded-3xl border border-slate-800 bg-slate-900/70 p-6 text-slate-400">Shelf details are unavailable.</div>
        )}
      </Modal>
    </div>
  );
}
