'use client';

import { useEffect, useMemo, useState } from 'react';
import api from '../../../lib/api';
import Modal from '../../../components/Modal';
import Spinner from '../../../components/Spinner';
import StatusBadge from '../../../components/StatusBadge';

const statuses = ['Want to Read', 'Reading', 'Finished'] as const;
const sortOptions = [
  { key: 'created_at', label: 'Newest' },
  { key: 'title', label: 'Title' },
  { key: 'rating', label: 'Rating' },
];

type Book = {
  id: number;
  title: string;
  author: string;
  status: string;
  total_pages: number | null;
  current_page: number | null;
  progress: number | null;
  rating: number | null;
  notes: string | null;
  lent_to_id: number | null;
  lent_to_name: string | null;
  created_at: string;
  updated_at: string;
};

const stars = (count: number | null) => {
  if (!count) return 'No rating';
  return '★'.repeat(count) + '☆'.repeat(5 - count);
};

export default function BooksPage() {
  const [books, setBooks] = useState<Book[]>([]);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [sort, setSort] = useState('created_at');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [addOpen, setAddOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [editingProgressId, setEditingProgressId] = useState<number | null>(null);
  const [progressValue, setProgressValue] = useState('');
  const [activeBook, setActiveBook] = useState<Book | null>(null);
  const [formState, setFormState] = useState({
    title: '',
    author: '',
    status: 'Want to Read',
    total_pages: '',
    rating: '',
    notes: '',
  });

  const queryParams = useMemo(
    () => ({
      search: search || undefined,
      status: status || undefined,
      sort,
      page,
      page_size: pageSize,
    }),
    [search, status, sort, page, pageSize]
  );

  useEffect(() => {
    const fetchBooks = async () => {
      setLoading(true);
      setError('');
      try {
        const response = await api.get('/books', { params: queryParams });
        setBooks(response.data.items);
        setTotal(response.data.total);
      } catch (err: any) {
        setError(err.response?.data?.detail || 'Failed to load books.');
      } finally {
        setLoading(false);
      }
    };
    fetchBooks();
  }, [queryParams]);

  const pageCount = Math.max(1, Math.ceil(total / pageSize));

  const resetForm = () => {
    setFormState({ title: '', author: '', status: 'Want to Read', total_pages: '', rating: '', notes: '' });
    setActiveBook(null);
  };

  const openEdit = (book: Book) => {
    setActiveBook(book);
    setFormState({
      title: book.title,
      author: book.author,
      status: book.status,
      total_pages: book.total_pages?.toString() ?? '',
      rating: book.rating?.toString() ?? '',
      notes: book.notes ?? '',
    });
    setEditOpen(true);
  };

  const handleAddSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    try {
      await api.post('/books', {
        title: formState.title,
        author: formState.author,
        status: formState.status,
        total_pages: formState.total_pages ? Number(formState.total_pages) : undefined,
        rating: formState.rating ? Number(formState.rating) : undefined,
        notes: formState.notes || undefined,
      });
      setAddOpen(false);
      resetForm();
      setPage(1);
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Unable to add book.');
    } finally {
      setSaving(false);
    }
  };

  const handleEditSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!activeBook) return;
    setSaving(true);
    try {
      await api.patch(`/books/${activeBook.id}`, {
        title: formState.title,
        author: formState.author,
        status: formState.status,
        total_pages: formState.total_pages ? Number(formState.total_pages) : undefined,
        rating: formState.rating ? Number(formState.rating) : undefined,
        notes: formState.notes || undefined,
      });
      setEditOpen(false);
      resetForm();
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Unable to update book.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (bookId: number) => {
    if (!confirm('Delete this book permanently?')) return;
    setActionLoading(true);
    try {
      await api.delete(`/books/${bookId}`);
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Unable to delete book.');
    } finally {
      setActionLoading(false);
    }
  };

  const startProgressEdit = (book: Book) => {
    setEditingProgressId(book.id);
    setProgressValue(book.current_page?.toString() ?? '0');
  };

  const saveProgress = async (book: Book) => {
    setActionLoading(true);
    try {
      await api.patch(`/books/${book.id}`, {
        current_page: Number(progressValue),
      });
      setEditingProgressId(null);
      setProgressValue('');
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Unable to update progress.');
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 rounded-[2rem] border border-slate-800 bg-slate-950/80 p-6 shadow-2xl shadow-slate-950/40 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
        <div className="space-y-2">
          <p className="text-sm uppercase tracking-[0.35em] text-amber-400">My books</p>
          <h2 className="text-2xl font-semibold text-white">Manage your library</h2>
        </div>
        <button onClick={() => setAddOpen(true)} className="rounded-full bg-amber-500 px-5 py-3 text-sm font-semibold text-slate-950 transition hover:bg-amber-400">
          Add book
        </button>
      </div>

      <div className="grid gap-4 xl:grid-cols-[1fr_260px]">
        <div className="rounded-[2rem] border border-slate-800 bg-slate-900/80 p-6 shadow-2xl shadow-slate-950/40">
          <div className="grid gap-4 md:grid-cols-3">
            <label className="space-y-2 text-sm text-slate-300">
              Search
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Title or author"
                className="w-full rounded-2xl border border-slate-700 bg-slate-950 px-4 py-3 text-slate-100 outline-none"
              />
            </label>
            <label className="space-y-2 text-sm text-slate-300">
              Status
              <select value={status} onChange={(e) => setStatus(e.target.value)} className="w-full rounded-2xl border border-slate-700 bg-slate-950 px-4 py-3 text-slate-100 outline-none">
                <option value="">All</option>
                {statuses.map((value) => (
                  <option key={value} value={value}>{value}</option>
                ))}
              </select>
            </label>
            <label className="space-y-2 text-sm text-slate-300">
              Sort
              <select value={sort} onChange={(e) => setSort(e.target.value)} className="w-full rounded-2xl border border-slate-700 bg-slate-950 px-4 py-3 text-slate-100 outline-none">
                {sortOptions.map((option) => (
                  <option key={option.key} value={option.key}>{option.label}</option>
                ))}
              </select>
            </label>
          </div>
        </div>

        <div className="rounded-[2rem] border border-slate-800 bg-slate-900/80 p-6 shadow-2xl shadow-slate-950/40">
          <p className="text-sm uppercase tracking-[0.35em] text-slate-400">Page controls</p>
          <div className="mt-4 space-y-4">
            <div className="flex items-center justify-between gap-4 rounded-3xl bg-slate-950/70 px-4 py-4">
              <div>
                <p className="text-sm text-slate-400">Page</p>
                <p className="text-lg font-semibold text-white">{page} / {pageCount}</p>
              </div>
              <div>
                <button disabled={page <= 1} onClick={() => setPage((value) => Math.max(1, value - 1))} className="rounded-full border border-slate-700 px-4 py-2 text-sm text-slate-300 transition hover:bg-slate-950/70 disabled:cursor-not-allowed disabled:opacity-50">
                  Prev
                </button>
                <button disabled={page >= pageCount} onClick={() => setPage((value) => Math.min(pageCount, value + 1))} className="ml-3 rounded-full border border-slate-700 px-4 py-2 text-sm text-slate-300 transition hover:bg-slate-950/70 disabled:cursor-not-allowed disabled:opacity-50">
                  Next
                </button>
              </div>
            </div>
            <label className="space-y-2 text-sm text-slate-300">
              Rows per page
              <select value={pageSize} onChange={(e) => setPageSize(Number(e.target.value))} className="w-full rounded-2xl border border-slate-700 bg-slate-950 px-4 py-3 text-slate-100 outline-none">
                {[10, 20, 50].map((value) => (
                  <option key={value} value={value}>{value} rows</option>
                ))}
              </select>
            </label>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="rounded-[2rem] border border-slate-800 bg-slate-900/80 p-10 shadow-2xl shadow-slate-950/40">
          <Spinner />
        </div>
      ) : (
        <div className="overflow-hidden rounded-[2rem] border border-slate-800 bg-slate-900/80 shadow-2xl shadow-slate-950/40">
          <table className="min-w-full border-collapse text-left text-sm">
            <thead>
              <tr className="bg-slate-950/80 text-slate-400">
                <th className="px-6 py-4">Title</th>
                <th className="px-6 py-4">Status</th>
                <th className="px-6 py-4">Progress</th>
                <th className="px-6 py-4">Rating</th>
                <th className="px-6 py-4">Actions</th>
              </tr>
            </thead>
            <tbody>
              {books.map((book) => (
                <tr key={book.id} className="border-t border-slate-800 text-slate-200">
                  <td className="px-6 py-4 align-top">
                    <div className="flex items-start gap-3">
                      <span className={`mt-1 inline-block h-10 w-1 rounded-full ${book.status === 'Reading' ? 'bg-cyan-500' : book.status === 'Finished' ? 'bg-amber-500' : 'bg-slate-500'}`} />
                      <div>
                        <div className="font-semibold text-white">{book.title}</div>
                        <div className="mt-1 text-sm text-slate-400">{book.author}</div>
                        {book.lent_to_id ? <div className="mt-2 text-xs text-amber-400">Lent to ID {book.lent_to_id}</div> : null}
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 align-top">
                    <StatusBadge status={book.status} />
                  </td>
                  <td className="px-6 py-4 align-top">
                    {editingProgressId === book.id ? (
                      <div className="flex items-center gap-2">
                        <input
                          type="number"
                          min="0"
                          max={book.total_pages ?? 9999}
                          value={progressValue}
                          onChange={(e) => setProgressValue(e.target.value)}
                          className="w-24 rounded-2xl border border-slate-700 bg-slate-950 px-3 py-2 text-slate-100 outline-none"
                        />
                        <button onClick={() => saveProgress(book)} disabled={actionLoading} className="rounded-full bg-emerald-500 px-3 py-2 text-xs font-semibold text-slate-950 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-50">
                          Save
                        </button>
                        <button onClick={() => setEditingProgressId(null)} className="rounded-full border border-slate-700 px-3 py-2 text-xs text-slate-300 transition hover:bg-slate-950/70">
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button onClick={() => startProgressEdit(book)} className="group w-full text-left">
                        <div className="mb-2 h-2 overflow-hidden rounded-full bg-slate-800">
                          <div style={{ width: `${Math.round(book.progress || 0)}%` }} className="h-full rounded-full bg-cyan-500 transition-all duration-300" />
                        </div>
                        <div className="text-xs text-slate-400">{book.current_page ?? 0}/{book.total_pages ?? '—'}</div>
                      </button>
                    )}
                  </td>
                  <td className="px-6 py-4 align-top">
                    <span className="text-sm text-amber-300">{stars(book.rating)}</span>
                  </td>
                  <td className="px-6 py-4 align-top">
                    <div className="flex flex-wrap gap-2">
                      <button onClick={() => openEdit(book)} className="rounded-full border border-slate-700 bg-slate-800 px-3 py-2 text-xs text-slate-100 transition hover:bg-slate-700">
                        Edit
                      </button>
                      <button onClick={() => handleDelete(book.id)} disabled={actionLoading} className="rounded-full border border-rose-500 bg-rose-500/10 px-3 py-2 text-xs text-rose-300 transition hover:bg-rose-500/20 disabled:cursor-not-allowed disabled:opacity-60">
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-4 rounded-[2rem] border border-slate-800 bg-slate-900/80 p-6 shadow-2xl shadow-slate-950/40">
        <p className="text-sm text-slate-400">Showing {books.length} of {total} books</p>
        <div className="flex flex-wrap gap-2">
          <button disabled={page <= 1} onClick={() => setPage((value) => Math.max(1, value - 1))} className="rounded-full border border-slate-700 px-4 py-2 text-sm text-slate-300 transition hover:bg-slate-950/70 disabled:cursor-not-allowed disabled:opacity-50">
            Previous
          </button>
          <button disabled={page >= pageCount} onClick={() => setPage((value) => Math.min(pageCount, value + 1))} className="rounded-full border border-slate-700 px-4 py-2 text-sm text-slate-300 transition hover:bg-slate-950/70 disabled:cursor-not-allowed disabled:opacity-50">
            Next
          </button>
        </div>
      </div>

      <Modal title="Add book" open={addOpen} onClose={() => { setAddOpen(false); resetForm(); }} footer={null}>
        <form className="space-y-4" onSubmit={handleAddSubmit}>
          <label className="block text-sm text-slate-300">
            Title
            <input value={formState.title} onChange={(e) => setFormState({ ...formState, title: e.target.value })} required className="mt-2 w-full rounded-2xl border border-slate-700 bg-slate-950 px-4 py-3 text-slate-100 outline-none" />
          </label>
          <label className="block text-sm text-slate-300">
            Author
            <input value={formState.author} onChange={(e) => setFormState({ ...formState, author: e.target.value })} required className="mt-2 w-full rounded-2xl border border-slate-700 bg-slate-950 px-4 py-3 text-slate-100 outline-none" />
          </label>
          <div className="grid gap-4 md:grid-cols-2">
            <label className="block text-sm text-slate-300">
              Status
              <select value={formState.status} onChange={(e) => setFormState({ ...formState, status: e.target.value })} className="mt-2 w-full rounded-2xl border border-slate-700 bg-slate-950 px-4 py-3 text-slate-100 outline-none">
                {statuses.map((value) => (
                  <option key={value} value={value}>{value}</option>
                ))}
              </select>
            </label>
            <label className="block text-sm text-slate-300">
              Rating
              <input value={formState.rating} onChange={(e) => setFormState({ ...formState, rating: e.target.value })} type="number" min="1" max="5" placeholder="1-5" className="mt-2 w-full rounded-2xl border border-slate-700 bg-slate-950 px-4 py-3 text-slate-100 outline-none" />
            </label>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            <label className="block text-sm text-slate-300">
              Total pages
              <input value={formState.total_pages} onChange={(e) => setFormState({ ...formState, total_pages: e.target.value })} type="number" min="1" className="mt-2 w-full rounded-2xl border border-slate-700 bg-slate-950 px-4 py-3 text-slate-100 outline-none" />
            </label>
            <label className="block text-sm text-slate-300">
              Notes
              <textarea value={formState.notes} onChange={(e) => setFormState({ ...formState, notes: e.target.value })} className="mt-2 h-28 w-full rounded-2xl border border-slate-700 bg-slate-950 px-4 py-3 text-slate-100 outline-none" />
            </label>
          </div>
          <button type="submit" disabled={saving} className="w-full rounded-full bg-amber-500 px-4 py-3 text-sm font-semibold text-slate-950 transition hover:bg-amber-400 disabled:cursor-not-allowed disabled:opacity-70">
            {saving ? 'Saving…' : 'Create book'}
          </button>
        </form>
      </Modal>

      <Modal title="Edit book" open={editOpen} onClose={() => { setEditOpen(false); resetForm(); }} footer={null}>
        <form className="space-y-4" onSubmit={handleEditSubmit}>
          <label className="block text-sm text-slate-300">
            Title
            <input value={formState.title} onChange={(e) => setFormState({ ...formState, title: e.target.value })} required className="mt-2 w-full rounded-2xl border border-slate-700 bg-slate-950 px-4 py-3 text-slate-100 outline-none" />
          </label>
          <label className="block text-sm text-slate-300">
            Author
            <input value={formState.author} onChange={(e) => setFormState({ ...formState, author: e.target.value })} required className="mt-2 w-full rounded-2xl border border-slate-700 bg-slate-950 px-4 py-3 text-slate-100 outline-none" />
          </label>
          <div className="grid gap-4 md:grid-cols-2">
            <label className="block text-sm text-slate-300">
              Status
              <select value={formState.status} onChange={(e) => setFormState({ ...formState, status: e.target.value })} className="mt-2 w-full rounded-2xl border border-slate-700 bg-slate-950 px-4 py-3 text-slate-100 outline-none">
                {statuses.map((value) => (
                  <option key={value} value={value}>{value}</option>
                ))}
              </select>
            </label>
            <label className="block text-sm text-slate-300">
              Rating
              <input value={formState.rating} onChange={(e) => setFormState({ ...formState, rating: e.target.value })} type="number" min="1" max="5" placeholder="1-5" className="mt-2 w-full rounded-2xl border border-slate-700 bg-slate-950 px-4 py-3 text-slate-100 outline-none" />
            </label>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            <label className="block text-sm text-slate-300">
              Total pages
              <input value={formState.total_pages} onChange={(e) => setFormState({ ...formState, total_pages: e.target.value })} type="number" min="1" className="mt-2 w-full rounded-2xl border border-slate-700 bg-slate-950 px-4 py-3 text-slate-100 outline-none" />
            </label>
            <label className="block text-sm text-slate-300">
              Notes
              <textarea value={formState.notes} onChange={(e) => setFormState({ ...formState, notes: e.target.value })} className="mt-2 h-28 w-full rounded-2xl border border-slate-700 bg-slate-950 px-4 py-3 text-slate-100 outline-none" />
            </label>
          </div>
          <button type="submit" disabled={saving} className="w-full rounded-full bg-amber-500 px-4 py-3 text-sm font-semibold text-slate-950 transition hover:bg-amber-400 disabled:cursor-not-allowed disabled:opacity-70">
            {saving ? 'Saving…' : 'Update book'}
          </button>
        </form>
      </Modal>
    </div>
  );
}
