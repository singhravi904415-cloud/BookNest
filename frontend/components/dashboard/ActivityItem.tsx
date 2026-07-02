type ActivityItemProps = {
  message: string;
  createdAt: string;
  type: string;
};

const badgeColors: Record<string, string> = {
  book_added: 'bg-cyan-500 text-slate-950',
  status_changed: 'bg-amber-500 text-slate-950',
  book_lent: 'bg-emerald-500 text-slate-950',
  book_returned: 'bg-slate-200 text-slate-950',
  shelf_shared: 'bg-violet-500 text-slate-950',
  book_added_to_shelf: 'bg-blue-500 text-slate-950',
  book_removed_from_shelf: 'bg-rose-500 text-slate-950',
  role_changed: 'bg-amber-500 text-slate-950',
  collaborator_removed: 'bg-rose-500 text-slate-950',
};

export default function ActivityItem({ message, createdAt, type }: ActivityItemProps) {
  return (
    <li className="rounded-[1.5rem] border border-slate-800 bg-slate-950 p-4">
      <div className="flex items-center justify-between gap-4">
        <span className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${badgeColors[type] ?? 'bg-slate-700 text-slate-100'}`}>{type.replace(/_/g, ' ')}</span>
        <span className="text-xs uppercase tracking-[0.25em] text-slate-500">{new Date(createdAt).toLocaleDateString()}</span>
      </div>
      <p className="mt-3 text-sm leading-6 text-slate-300">{message}</p>
    </li>
  );
}
