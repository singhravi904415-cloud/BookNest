'use client';

import { useEffect, useMemo, useState } from 'react';
import api from '../../../lib/api';
import Modal from '../../../components/Modal';
import Spinner from '../../../components/Spinner';
import StatusBadge from '../../../components/StatusBadge';

type Book = {
  id: number;
  title: string;
  author: string;
  status: string;
  progress: number | null;
  total_pages: number | null;
};

type Shelf = {
  id: number;
  name: string;
  description: string | null;
  owner_id: number;
  created_at: string;
};

type ShelfDetail = Shelf & {
  books: Book[];
  role: string;
};

export default function ShelvesPage() {
  const [shelves, setShelves] = useState<Shelf[]>([]);
  const [books, setBooks] = useState<Book[]>([]);
  const [detail, setDetail] = useState<ShelfDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [detailLoading, setDetailLoading] = useState(false);
  const [error, setError] = useState('');
  const [newShelfOpen, setNewShelfOpen] = useState(false);
  const [detailOpen, setDetailOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [newShelfName, setNewShelfName] = useState('');
  const [newShelfDescription, setNewShelfDescription] = useState('');
  const [shareEmail, setShareEmail] = useState('');
  const [shareRole, setShareRole] = useState('editor');
  const [selectedBookId, setSelectedBookId] = useState<number | null>(null);
  const [actionLoading, setActionLoading] = useState(false);

  useEffect(() => {
    const fetchShelves = async () => {
      setLoading(true);
      setError('');
      try {
        const [shelvesRes, booksRes] = await Promise.all([
          api.get('/shelves'),
          api.get('/books', { params: { page: 1, page_size: 100 } }),
        ]);
        setShelves(shelvesRes.data);
        setBooks(booksRes.data.items);
      } catch (err: any) {
        setError(err.response?.data?.detail || 'Failed to load shelves.');
      } finally {
        setLoading(false);
      }
    };

    fetchShelves();
  }, []);

  const openShelfDetail = async (shelfId: number) => {
    setDetailLoading(true);
    setError('');
    try {
      const response = await api.get(`/shelves/${shelfId}`);
      setDetail(response.data);
      setDetailOpen(true);
      setSelectedBookId(null);
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Unable to load shelf details.');
    } finally {
      setDetailLoading(false);
    }
  };

  const refreshShelves = async () => {
    try {
      const response = await api.get('/shelves');
      setShelves(response.data);
    } catch {
      // ignore
    }
  };

  const handleCreateShelf = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setActionLoading(true);
    try {
      await api.post('/shelves', { name: newShelfName, description: newShelfDescription || undefined });
      setNewShelfOpen(false);
      setNewShelfName('');
      setNewShelfDescription('');
      await refreshShelves();
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Unable to create shelf.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleDeleteShelf = async (shelfId: number) => {
    if (!confirm('Delete this shelf?')) return;
    setActionLoading(true);
    try {
      await api.delete(`/shelves/${shelfId}`);
      setShelves((current) => current.filter((shelf) => shelf.id !== shelfId));
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Unable to delete shelf.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleShareShelf = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!detail) return;
    setActionLoading(true);
    try {
      await api.post(`/shelves/${detail.id}/share`, { email: shareEmail, role: shareRole });
      setShareOpen(false);
      setShareEmail('');
      setShareRole('editor');
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Unable to share shelf.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleAddBookToShelf = async () => {
    if (!detail || !selectedBookId) return;
    setActionLoading(true);
    try {
      const response = await api.post(`/shelves/${detail.id}/books/${selectedBookId}`);
      setDetail(response.data);
      setSelectedBookId(null);
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Unable to add book.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleRemoveBookFromShelf = async (bookId: number) => {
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

  const availableBooks = useMemo(() => {
    if (!detail) return books;
    const shelfBookIds = new Set(detail.books.map((book) => book.id));
    return books.filter((book) => !shelfBookIds.has(book.id));
  }, [books, detail]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 rounded-[2rem] border border-slate-800 bg-slate-950/80 p-6 shadow-2xl shadow-slate-950/40 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm uppercase tracking-[0.35em] text-amber-400">Shelves</p>
          <h2 className="text-2xl font-semibold text-white">Organize collections</h2>
        </div>
        <button onClick={() => setNewShelfOpen(true)} className="rounded-full bg-amber-500 px-5 py-3 text-sm font-semibold text-slate-950 transition hover:bg-amber-400">
          New shelf
        </button>
      </div>

      {loading ? (
        <div className="rounded-[2rem] border border-slate-800 bg-slate-900/80 p-10 shadow-2xl shadow-slate-950/40">
          <Spinner />
        </div>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
          {shelves.map((shelf) => (
            <div key={shelf.id} className="rounded-[2rem] border border-slate-800 bg-slate-900/80 p-6 shadow-2xl shadow-slate-950/40">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-lg font-semibold text-white">{shelf.name}</p>
                  <p className="mt-2 text-sm text-slate-400">{shelf.description ?? 'No description'}</p>
                </div>
                <div className="rounded-full bg-slate-800 px-3 py-1 text-xs uppercase tracking-[0.24em] text-slate-400">Shelf</div>
              </div>
              <div className="mt-5 flex flex-wrap gap-3">
                <button onClick={() => openShelfDetail(shelf.id)} className="rounded-full border border-slate-700 bg-slate-800 px-4 py-2 text-xs text-slate-100 transition hover:bg-slate-700">
                  View
                </button>
                <button onClick={() => handleDeleteShelf(shelf.id)} disabled={actionLoading} className="rounded-full border border-rose-500 bg-rose-500/10 px-4 py-2 text-xs text-rose-200 transition hover:bg-rose-500/20 disabled:cursor-not-allowed disabled:opacity-50">
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal title="Create new shelf" open={newShelfOpen} onClose={() => setNewShelfOpen(false)} footer={null}>
        <form className="space-y-4" onSubmit={handleCreateShelf}>
          <label className="block text-sm text-slate-300">
            Shelf name
            <input value={newShelfName} onChange={(e) => setNewShelfName(e.target.value)} required className="mt-2 w-full rounded-2xl border border-slate-700 bg-slate-950 px-4 py-3 text-slate-100 outline-none" />
          </label>
          <label className="block text-sm text-slate-300">
            Description
            <textarea value={newShelfDescription} onChange={(e) => setNewShelfDescription(e.target.value)} className="mt-2 h-28 w-full rounded-2xl border border-slate-700 bg-slate-950 px-4 py-3 text-slate-100 outline-none" />
          </label>
          <button type="submit" disabled={actionLoading} className="w-full rounded-full bg-amber-500 px-4 py-3 text-sm font-semibold text-slate-950 transition hover:bg-amber-400 disabled:cursor-not-allowed disabled:opacity-70">
            {actionLoading ? 'Creating…' : 'Create shelf'}
          </button>
        </form>
      </Modal>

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
              <div className="flex items-center justify-between gap-4">
                <p className="text-lg font-semibold text-white">Shelf books</p>
                {detail.role !== 'viewer' ? (
                  <button onClick={() => setShareOpen(true)} className="rounded-full border border-slate-700 bg-slate-800 px-4 py-2 text-xs text-slate-100 transition hover:bg-slate-700">
                    Share shelf
                  </button>
                ) : null}
              </div>
              {detail.books.length ? (
                <ul className="space-y-3">
                  {detail.books.map((book) => (
                    <li key={book.id} className="rounded-3xl border border-slate-800 bg-slate-900/80 p-4">
                      <div className="flex items-center justify-between gap-4">
                        <div>
                          <p className="font-semibold text-white">{book.title}</p>
                          <p className="mt-1 text-sm text-slate-400">{book.author}</p>
                        </div>
                        {detail.role !== 'viewer' ? (
                          <button onClick={() => handleRemoveBookFromShelf(book.id)} disabled={actionLoading} className="rounded-full border border-rose-500 bg-rose-500/10 px-4 py-2 text-xs text-rose-200 transition hover:bg-rose-500/20 disabled:cursor-not-allowed disabled:opacity-50">
                            Remove
                          </button>
                        ) : null}
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="rounded-3xl border border-slate-800 bg-slate-900/70 p-6 text-slate-400">No books are currently assigned to this shelf.</div>
              )}
            </div>

            {detail.role !== 'viewer' ? (
              <div className="space-y-4 rounded-3xl border border-slate-800 bg-slate-950/70 p-5">
                <p className="text-sm uppercase tracking-[0.28em] text-slate-400">Add a book</p>
                <div className="grid gap-4 sm:grid-cols-[1fr_140px]">
                  <select value={selectedBookId ?? ''} onChange={(e) => setSelectedBookId(Number(e.target.value) || null)} className="w-full rounded-2xl border border-slate-700 bg-slate-900 px-4 py-3 text-slate-100 outline-none">
                    <option value="">Choose a book</option>
                    {availableBooks.map((book) => (
                      <option key={book.id} value={book.id}>{book.title} — {book.author}</option>
                    ))}
                  </select>
                  <button onClick={handleAddBookToShelf} disabled={!selectedBookId || actionLoading} className="rounded-full bg-amber-500 px-4 py-3 text-sm font-semibold text-slate-950 transition hover:bg-amber-400 disabled:cursor-not-allowed disabled:opacity-70">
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

      <Modal title="Share shelf" open={shareOpen} onClose={() => setShareOpen(false)} footer={null}>
        <form className="space-y-4" onSubmit={handleShareShelf}>
          <label className="block text-sm text-slate-300">
            Collaborator email
            <input value={shareEmail} onChange={(e) => setShareEmail(e.target.value)} type="email" required className="mt-2 w-full rounded-2xl border border-slate-700 bg-slate-950 px-4 py-3 text-slate-100 outline-none" />
          </label>
          <label className="block text-sm text-slate-300">
            Role
            <select value={shareRole} onChange={(e) => setShareRole(e.target.value)} className="mt-2 w-full rounded-2xl border border-slate-700 bg-slate-950 px-4 py-3 text-slate-100 outline-none">
              <option value="editor">Editor</option>
              <option value="viewer">Viewer</option>
            </select>
          </label>
          <button type="submit" disabled={actionLoading} className="w-full rounded-full bg-amber-500 px-4 py-3 text-sm font-semibold text-slate-950 transition hover:bg-amber-400 disabled:cursor-not-allowed disabled:opacity-70">
            {actionLoading ? 'Sharing…' : 'Share shelf'}
          </button>
        </form>
      </Modal>
    </div>
  );
}
