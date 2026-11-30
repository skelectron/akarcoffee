"use client";
import { useState, useTransition } from "react";
import { submitInquiry } from "@/app/(store)/actions";
import { COUNTRIES } from "@/lib/countries";
import { WhatsAppIcon } from "./Icons";
import { useRegion } from "./region";

type Lot = { id: number; name: string };
type Row = { productId: number; kg: string };

export function PrintButton({ label }: { label: string }) {
  return (
    <button type="button" onClick={() => window.print()} className="btn-outline print:hidden">
      {label}
    </button>
  );
}

/** Wholesale quote request: saved in the back office, then optionally sent on WhatsApp too. */
export function QuoteForm({ lots, initialLot }: { lots: Lot[]; initialLot: number }) {
  const { region, t, wa } = useRegion();
  const id = region === "id";
  const [rows, setRows] = useState<Row[]>([{ productId: lots.some((l) => l.id === initialLot) ? initialLot : 0, kg: initialLot ? "60" : "" }]);
  const [error, setError] = useState("");
  const [sent, setSent] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const set = (i: number, p: Partial<Row>) => setRows((r) => r.map((x, j) => (j === i ? { ...x, ...p } : x)));
  const byId = new Map(lots.map((l) => [l.id, l]));

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    const items = rows
      .filter((r) => r.productId && Number(r.kg) > 0)
      .map((r) => ({ productId: r.productId, name: byId.get(r.productId)?.name ?? "", kg: Number(r.kg) }));
    setError("");
    start(async () => {
      const r = await submitInquiry({ ...f, name: f.name, items });
      if (!r.ok) return setError(r.error);
      const termLabel: Record<string, string> = { exw: t.termsExw, fob: t.termsFob, delivered: t.termsDelivered };
      setSent(
        [
          `${id ? "Halo Akar Coffee, saya minta penawaran grosir" : "Hi Akar Coffee, I'd like a wholesale quote"} (#${r.id})`,
          "",
          ...items.map((i) => `• ${i.name}: ${i.kg} kg`),
          f.terms ? `${t.terms}: ${termLabel[f.terms] ?? f.terms}` : "",
          f.message ? `\n${f.message}` : "",
          "",
          [f.name, f.company, f.country && (COUNTRIES.find((c) => c.code === f.country)?.name ?? f.country)].filter(Boolean).join(" · "),
        ]
          .filter((l) => l !== "")
          .join("\n"),
      );
    });
  }

  if (sent != null) {
    return (
      <div className="rounded-2xl bg-sand p-8">
        <p className="font-display text-2xl text-bark">{t.requestSent}</p>
        <a href={wa(sent)} target="_blank" rel="noreferrer" className="btn-primary mt-6">
          <WhatsAppIcon /> {t.requestWa}
        </a>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="space-y-5 rounded-2xl border border-linen bg-white/40 p-6">
      <div className="space-y-2">
        {rows.map((r, i) => (
          <div key={i} className="flex flex-wrap gap-2">
            <select aria-label={t.wsLot} value={r.productId} onChange={(e) => set(i, { productId: Number(e.target.value) })} className="field min-w-0 flex-1 basis-56">
              <option value={0}>{t.wsLot}…</option>
              {lots.map((l) => (
                <option key={l.id} value={l.id}>{l.name}</option>
              ))}
            </select>
            <label className="flex items-center gap-2">
              <input aria-label={t.kg} value={r.kg} onChange={(e) => set(i, { kg: e.target.value.replace(/\D/g, "") })} inputMode="numeric" placeholder="60" className="field w-24" />
              <span className="text-sm text-muted">{t.kg}</span>
            </label>
            {rows.length > 1 && (
              <button type="button" onClick={() => setRows((x) => x.filter((_, j) => j !== i))} className="px-2 text-sm text-muted hover:text-bark" aria-label={t.remove}>
                ×
              </button>
            )}
          </div>
        ))}
        <button type="button" onClick={() => setRows((x) => [...x, { productId: 0, kg: "" }])} className="text-sm text-bark underline underline-offset-4 hover:text-ochre">
          {t.addLot}
        </button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="q-name">{t.fullName} *</label>
          <input id="q-name" name="name" required className="field" autoComplete="name" />
        </div>
        <div>
          <label className="label" htmlFor="q-company">{t.company}</label>
          <input id="q-company" name="company" className="field" autoComplete="organization" />
        </div>
        <div>
          <label className="label" htmlFor="q-email">{t.email}</label>
          <input id="q-email" name="email" type="email" className="field" autoComplete="email" />
        </div>
        <div>
          <label className="label" htmlFor="q-phone">{t.phone}</label>
          <input id="q-phone" name="phone" inputMode="tel" className="field" autoComplete="tel" />
        </div>
        <div>
          <label className="label" htmlFor="q-country">{t.country}</label>
          <select id="q-country" name="country" defaultValue={id ? "ID" : ""} className="field">
            <option value="">{t.selectCountry}</option>
            <option value="ID">Indonesia</option>
            {COUNTRIES.map((c) => (
              <option key={c.code} value={c.code} suppressHydrationWarning>{c.name}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="q-terms">{t.terms}</label>
          <select id="q-terms" name="terms" defaultValue={id ? "delivered" : "fob"} className="field">
            <option value="exw">{t.termsExw}</option>
            <option value="fob">{t.termsFob}</option>
            <option value="delivered">{t.termsDelivered}</option>
          </select>
        </div>
      </div>
      <div>
        <label className="label" htmlFor="q-message">{t.message}</label>
        <textarea id="q-message" name="message" rows={3} className="field" />
      </div>
      {error && <p className="rounded-xl bg-red-50 p-3 text-sm text-red-800">{error}</p>}
      <button className="btn-primary w-full sm:w-auto" disabled={pending}>{pending ? "…" : t.sendRequest}</button>
    </form>
  );
}
