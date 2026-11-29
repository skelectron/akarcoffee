"use client";
import { useState } from "react";

export type PickVariant = { id: number; label: string; stock: number; idr: number; usd: number };
type Line = { variantId: number; qty: number; grind: string };

const GRINDS: [string, string][] = [
  ["whole", "Biji utuh"],
  ["espresso", "Espresso"],
  ["moka", "Moka pot"],
  ["filter", "Filter / V60"],
  ["french", "French press / tubruk"],
];

/** Item rows for a manual order; serialised into `items_json`. Prices shown follow the chosen region. */
export function ItemPicker({ variants }: { variants: PickVariant[] }) {
  const [region, setRegion] = useState<"id" | "intl">("id");
  const [lines, setLines] = useState<Line[]>([{ variantId: 0, qty: 1, grind: "whole" }]);
  const set = (i: number, p: Partial<Line>) => setLines((l) => l.map((x, j) => (j === i ? { ...x, ...p } : x)));
  const byId = new Map(variants.map((v) => [v.id, v]));
  const price = (v?: PickVariant) => (v ? (region === "id" ? v.idr : v.usd) : 0);
  const fmt = (n: number) => (region === "id" ? "Rp" + Math.round(n).toLocaleString("id-ID") : "$" + n.toFixed(2));
  const subtotal = lines.reduce((s, l) => s + price(byId.get(l.variantId)) * l.qty, 0);

  return (
    <div className="space-y-3">
      <input type="hidden" name="items_json" value={JSON.stringify(lines.filter((l) => l.variantId))} />
      <div>
        <label className="a-label">Pasar</label>
        <select name="region" value={region} onChange={(e) => setRegion(e.target.value as "id" | "intl")} className="a-input w-auto">
          <option value="id">Indonesia (IDR)</option>
          <option value="intl">Worldwide (USD)</option>
        </select>
      </div>
      {lines.map((l, i) => {
        const v = byId.get(l.variantId);
        return (
          <div key={i} className="flex flex-wrap items-center gap-2">
            <select value={l.variantId} onChange={(e) => set(i, { variantId: Number(e.target.value) })} className="a-input min-w-64 flex-1">
              <option value={0}>— pilih produk —</option>
              {variants.map((x) => (
                <option key={x.id} value={x.id} disabled={x.stock <= 0}>
                  {x.label} · stok {x.stock}
                </option>
              ))}
            </select>
            <select value={l.grind} onChange={(e) => set(i, { grind: e.target.value })} className="a-input w-auto">
              {GRINDS.map(([k, label]) => <option key={k} value={k}>{label}</option>)}
            </select>
            <input value={l.qty} onChange={(e) => set(i, { qty: Math.max(1, Number(e.target.value.replace(/\D/g, "")) || 1) })} inputMode="numeric" className="a-input w-16" />
            <span className="w-28 text-right text-sm tabular-nums">{fmt(price(v) * l.qty)}</span>
            <button type="button" onClick={() => setLines((x) => x.filter((_, j) => j !== i))} className="text-xs text-red-700 hover:underline">Hapus</button>
          </div>
        );
      })}
      <div className="flex items-center justify-between">
        <button type="button" onClick={() => setLines((x) => [...x, { variantId: 0, qty: 1, grind: "whole" }])} className="a-btn-secondary">+ Item</button>
        <p className="text-sm">Subtotal <strong className="tabular-nums">{fmt(subtotal)}</strong></p>
      </div>
    </div>
  );
}
