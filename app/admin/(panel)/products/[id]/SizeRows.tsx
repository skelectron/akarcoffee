"use client";
import { useState } from "react";

export type SizeRow = { id?: number; grams: number; sku: string; price_idr: number; price_usd: number; cost_idr: number; reorder_level: number; active: boolean; stock?: number };

const blank = (grams: number): SizeRow => ({ grams, sku: "", price_idr: 0, price_usd: 0, cost_idr: 0, reorder_level: 3, active: true, stock: 0 });

/** Editable size table; serialised into the hidden `sizes_json` field. */
export function SizeRows({ initial, admin }: { initial: SizeRow[]; admin: boolean }) {
  const [rows, setRows] = useState<SizeRow[]>(initial.length ? initial : [blank(200), blank(500), blank(1000)]);
  const set = (i: number, patch: Partial<SizeRow>) => setRows((r) => r.map((x, j) => (j === i ? { ...x, ...patch } : x)));
  const n = (v: string) => Number(v.replace(/[^\d.]/g, "")) || 0;

  return (
    <div>
      <input type="hidden" name="sizes_json" value={JSON.stringify(rows)} />
      <div className="overflow-x-auto">
        <table className="a-table">
          <thead>
            <tr>
              <th>Gram</th>
              <th>Harga Rp</th>
              <th>Harga US$</th>
              {admin && <th>Modal / bagian roaster Rp</th>}
              <th>Min. stok</th>
              <th>SKU</th>
              <th>Stok</th>
              <th>Aktif</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={r.id ?? `new-${i}`}>
                <td><input value={r.grams || ""} onChange={(e) => set(i, { grams: n(e.target.value) })} inputMode="numeric" className="a-input w-20" /></td>
                <td><input value={r.price_idr || ""} onChange={(e) => set(i, { price_idr: n(e.target.value) })} inputMode="numeric" className="a-input w-28" /></td>
                <td><input value={r.price_usd || ""} onChange={(e) => set(i, { price_usd: Number(e.target.value) || 0 })} inputMode="decimal" className="a-input w-24" /></td>
                {admin && (
                  <td><input value={r.cost_idr || ""} onChange={(e) => set(i, { cost_idr: n(e.target.value) })} inputMode="numeric" placeholder="otomatis" className="a-input w-28" /></td>
                )}
                <td><input value={r.reorder_level} onChange={(e) => set(i, { reorder_level: n(e.target.value) })} inputMode="numeric" className="a-input w-16" /></td>
                <td><input value={r.sku} onChange={(e) => set(i, { sku: e.target.value })} placeholder="otomatis" className="a-input w-44" /></td>
                <td>
                  {r.id ? (
                    <span className="tabular-nums">{r.stock}</span>
                  ) : (
                    <input value={r.stock || ""} onChange={(e) => set(i, { stock: n(e.target.value) })} inputMode="numeric" placeholder="awal" className="a-input w-20" />
                  )}
                </td>
                <td><input type="checkbox" checked={r.active} onChange={(e) => set(i, { active: e.target.checked })} className="accent-bark" /></td>
                <td>
                  <button type="button" onClick={() => setRows((x) => x.filter((_, j) => j !== i))} className="text-xs text-red-700 hover:underline">Hapus</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <button type="button" onClick={() => setRows((r) => [...r, blank(0)])} className="a-btn-secondary mt-3">+ Ukuran</button>
      <p className="mt-2 text-xs text-stone-500">
        Stok ukuran yang sudah ada diubah lewat &ldquo;Sesuaikan stok&rdquo; di bawah supaya tercatat di riwayat.
        {admin && " Modal kosong pada produk konsinyasi diisi otomatis: harga − komisi."}
      </p>
    </div>
  );
}
