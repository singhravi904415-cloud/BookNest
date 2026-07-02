type StatusBadgeProps = {
  status: string;
};

const statusMap: Record<string, string> = {
  'Want to Read': 'bg-slate-800 text-slate-200',
  Reading: 'bg-cyan-500 text-slate-950',
  Finished: 'bg-amber-500 text-slate-950',
  editor: 'bg-emerald-500 text-slate-950',
  viewer: 'bg-slate-700 text-slate-200',
};

export default function StatusBadge({ status }: StatusBadgeProps) {
  return <span className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${statusMap[status] ?? 'bg-slate-700 text-slate-100'}`}>{status}</span>;
}
