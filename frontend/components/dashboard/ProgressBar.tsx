type ProgressBarProps = {
  title: string;
  author: string;
  progress: number;
  colorClass: string;
};

export default function ProgressBar({ title, author, progress, colorClass }: ProgressBarProps) {
  return (
    <div className="rounded-[1.75rem] border border-slate-800 bg-slate-950 p-5">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-slate-200">{title}</p>
          <p className="mt-1 text-xs text-slate-500">{author}</p>
        </div>
        <span className="rounded-full bg-slate-800 px-3 py-1 text-xs uppercase tracking-[0.22em] text-slate-400">{progress}%</span>
      </div>
      <div className="mt-4 h-3 overflow-hidden rounded-full bg-slate-800">
        <div className={`h-full rounded-full ${colorClass}`} style={{ width: `${progress}%` }} />
      </div>
    </div>
  );
}
