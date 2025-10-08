export default function Card({ title, value, subtitle }) {
  return (
    <div className="rounded-2xl border bg-[var(--brand-surface)] p-5 shadow-sm hover:shadow transition">
      <div className="text-sm text-gray-500">{title}</div>
      <div className="text-2xl font-semibold text-[var(--brand-ink)]">{value}</div>
      {subtitle && <div className="text-xs text-gray-500 mt-1">{subtitle}</div>}
    </div>
  );
}
