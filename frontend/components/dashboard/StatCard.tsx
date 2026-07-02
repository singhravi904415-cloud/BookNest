type StatCardProps = {
  label: string;
  value: string | number;
  sublabel?: string;
};

export default function StatCard({ label, value, sublabel }: StatCardProps) {
  return (
    <div className="rounded-[1.75rem] border border-slate-800 bg-slate-900/80 p-6 shadow-[0_20px_120px_-40px_rgba(15,23,42,0.85)]">
      <div className="text-sm font-semibold uppercase tracking-[0.28em] text-slate-400">{label}</div>
      <div className="mt-4 text-4xl font-semibold text-white">{value}</div>
      {sublabel ? <div className="mt-2 text-sm text-slate-500">{sublabel}</div> : null}
    </div>
  );
}
