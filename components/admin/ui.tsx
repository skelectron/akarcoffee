import Link from "next/link";

export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: React.ReactNode; actions?: React.ReactNode }) {
  return (
    <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-stone-900">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-stone-500">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function Stat({ label, value, hint, tone }: { label: string; value: string; hint?: React.ReactNode; tone?: "good" | "bad" | "warn" }) {
  const toneCls = tone === "good" ? "text-emerald-700" : tone === "bad" ? "text-red-700" : tone === "warn" ? "text-amber-700" : "text-stone-500";
  return (
    <div className="a-card">
      <p className="text-xs font-medium uppercase tracking-wide text-stone-500">{label}</p>
      <p className="mt-2 text-2xl font-semibold tabular-nums tracking-tight text-stone-900">{value}</p>
      {hint && <p className={`mt-1 text-xs ${toneCls}`}>{hint}</p>}
    </div>
  );
}

const PILL: Record<string, string> = {
  own: "bg-[#f3ece2] text-bark",
  purchase: "bg-sky-50 text-sky-800",
  consignment: "bg-violet-50 text-violet-800",
  active: "bg-emerald-50 text-emerald-800",
  inactive: "bg-stone-100 text-stone-500",
  low: "bg-amber-50 text-amber-800",
  out: "bg-red-50 text-red-700",
  admin: "bg-[#f3ece2] text-bark",
  staff: "bg-stone-100 text-stone-700",
};

export function Pill({ kind, children }: { kind: string; children: React.ReactNode }) {
  return <span className={`inline-flex items-center whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium ${PILL[kind] ?? "bg-stone-100 text-stone-700"}`}>{children}</span>;
}

export function Empty({ children }: { children: React.ReactNode }) {
  return <div className="rounded-xl border border-dashed border-stone-300 p-10 text-center text-sm text-stone-500">{children}</div>;
}

export function Tabs({ tabs, current }: { tabs: { href: string; label: string; key: string }[]; current: string }) {
  return (
    <div className="mb-4 flex flex-wrap gap-1 border-b border-stone-200">
      {tabs.map((t) => (
        <Link
          key={t.key}
          href={t.href}
          className={`-mb-px border-b-2 px-3 py-2 text-sm ${current === t.key ? "border-bark font-medium text-stone-900" : "border-transparent text-stone-500 hover:text-stone-800"}`}
        >
          {t.label}
        </Link>
      ))}
    </div>
  );
}
