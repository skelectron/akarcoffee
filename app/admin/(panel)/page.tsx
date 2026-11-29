import Link from "next/link";
import { PageHeader, Pill, Stat } from "@/components/admin/ui";
import { isAdmin, requireUser } from "@/lib/auth";
import { SUPPLY_LABEL, listBrands, listProducts } from "@/lib/catalog";
import { all } from "@/lib/db";
import { grams, rupiah } from "@/lib/format";
import { MOVE_LABEL } from "@/lib/stock";

export const metadata = { title: "Dashboard" };

export default async function Dashboard() {
  const admin = isAdmin(await requireUser());
  const [products, brands] = await Promise.all([listProducts({ includeInactive: true }), listBrands({ includeInactive: true })]);
  const active = products.filter((p) => p.active);
  const sizes = active.flatMap((p) => p.sizes.filter((s) => s.active).map((s) => ({ p, s })));
  const low = sizes.filter(({ s }) => s.stock <= s.reorderLevel).sort((a, b) => a.s.stock - b.s.stock);
  const units = sizes.reduce((n, { s }) => n + Math.max(s.stock, 0), 0);
  // own + purchased beans are our inventory; consignment stock still belongs to the roaster
  const ownedValue = sizes.filter(({ p }) => p.supplyMode !== "consignment").reduce((n, { s }) => n + Math.max(s.stock, 0) * s.cost, 0);
  const consignValue = sizes.filter(({ p }) => p.supplyMode === "consignment").reduce((n, { s }) => n + Math.max(s.stock, 0) * s.cost, 0);
  const moves = await all<{ id: number; qty: number; type: string; note: string | null; balance: number; user_name: string; created_at: string; name: string; grams: number; product_id: number }>(
    `SELECT m.*, p.name, v.grams, p.id AS product_id FROM stock_moves m JOIN variants v ON v.id = m.variant_id JOIN products p ON p.id = v.product_id
     ORDER BY m.id DESC LIMIT 8`,
  );

  return (
    <>
      <PageHeader title="Dashboard" subtitle="Ringkasan katalog dan stok Akar Coffee" actions={<Link href="/admin/products/new" className="a-btn-primary">+ Produk baru</Link>} />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Produk aktif" value={String(active.length)} hint={`${products.length - active.length} nonaktif`} />
        <Stat label="Roaster" value={String(brands.filter((b) => b.active).length)} hint={`${brands.filter((b) => b.supplyMode === "consignment").length} konsinyasi · ${brands.filter((b) => b.supplyMode === "purchase").length} beli putus`} />
        <Stat label="Stok (pack)" value={units.toLocaleString("id-ID")} hint={low.length ? `${low.length} ukuran menipis` : "Semua aman"} tone={low.length ? "warn" : "good"} />
        {admin ? (
          <Stat label="Nilai persediaan" value={rupiah(ownedValue)} hint={`+ ${rupiah(consignValue)} titipan konsinyasi`} />
        ) : (
          <Stat label="Ukuran dijual" value={String(sizes.length)} />
        )}
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <div className="a-card p-0">
          <div className="flex items-center justify-between px-5 py-4">
            <h2 className="font-semibold text-stone-900">Stok menipis</h2>
            <Link href="/admin/stock?f=low" className="text-sm text-bark hover:underline">Lihat semua</Link>
          </div>
          {low.length === 0 ? (
            <p className="px-5 pb-5 text-sm text-stone-500">Tidak ada stok di bawah batas minimum.</p>
          ) : (
            <table className="a-table">
              <tbody>
                {low.slice(0, 8).map(({ p, s }) => (
                  <tr key={s.id}>
                    <td>
                      <Link href={`/admin/products/${p.id}`} className="font-medium hover:underline">{p.name}</Link>
                      <span className="text-stone-500"> · {grams(s.grams)}</span>
                      <p className="text-xs text-stone-500">{p.brand.name}</p>
                    </td>
                    <td className="text-right">{s.stock <= 0 ? <Pill kind="out">Habis</Pill> : <Pill kind="low">{s.stock} tersisa</Pill>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        <div className="a-card p-0">
          <div className="flex items-center justify-between px-5 py-4">
            <h2 className="font-semibold text-stone-900">Pergerakan stok terakhir</h2>
            <Link href="/admin/stock?view=history" className="text-sm text-bark hover:underline">Riwayat</Link>
          </div>
          <table className="a-table">
            <tbody>
              {moves.map((m) => (
                <tr key={m.id}>
                  <td>
                    <Link href={`/admin/products/${m.product_id}`} className="hover:underline">{m.name}</Link>
                    <span className="text-stone-500"> · {grams(m.grams)}</span>
                    <p className="text-xs text-stone-500">{MOVE_LABEL[m.type] ?? m.type} · {m.user_name} · {m.created_at.slice(0, 16)}</p>
                  </td>
                  <td className={`text-right tabular-nums ${m.qty > 0 ? "text-emerald-700" : "text-red-700"}`}>{m.qty > 0 ? `+${m.qty}` : m.qty}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="a-card mt-6">
        <h2 className="mb-3 font-semibold text-stone-900">Roaster</h2>
        <div className="flex flex-wrap gap-2">
          {brands.map((b) => (
            <Link key={b.id} href={`/admin/brands/${b.id}`} className="flex items-center gap-2 rounded-lg border border-stone-200 px-3 py-2 text-sm hover:bg-stone-50">
              <span className="h-3 w-3 rounded-full" style={{ background: b.color }} />
              {b.name}
              <Pill kind={b.supplyMode}>{SUPPLY_LABEL[b.supplyMode]}{b.supplyMode === "consignment" ? ` ${b.commissionPct}%` : ""}</Pill>
            </Link>
          ))}
        </div>
      </div>
    </>
  );
}
