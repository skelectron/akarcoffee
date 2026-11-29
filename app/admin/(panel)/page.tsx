import Link from "next/link";
import { PageHeader, Pill, Stat } from "@/components/admin/ui";
import { isAdmin, requireUser } from "@/lib/auth";
import { SUPPLY_LABEL, listBrands, listProducts } from "@/lib/catalog";
import { all, get } from "@/lib/db";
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

  const o = (await get<{ pending: number; unpaid: number; to_ship: number; no_shipping: number; idr30: number; usd30: number; n30: number }>(
    `SELECT COUNT(*) FILTER (WHERE status = 'pending')::int AS pending,
            COUNT(*) FILTER (WHERE status IN ('pending','confirmed','shipped') AND payment_status = 'unpaid')::int AS unpaid,
            COUNT(*) FILTER (WHERE status = 'confirmed')::int AS to_ship,
            COUNT(*) FILTER (WHERE status IN ('pending','confirmed') AND shipping_set = 0)::int AS no_shipping,
            COALESCE(SUM(total) FILTER (WHERE currency = 'IDR' AND payment_status = 'paid' AND paid_at >= to_char(now() - interval '30 days', 'YYYY-MM-DD')), 0) AS idr30,
            COALESCE(SUM(total) FILTER (WHERE currency = 'USD' AND payment_status = 'paid' AND paid_at >= to_char(now() - interval '30 days', 'YYYY-MM-DD')), 0) AS usd30,
            COUNT(*) FILTER (WHERE status <> 'cancelled' AND created_at >= to_char(now() - interval '30 days', 'YYYY-MM-DD'))::int AS n30
     FROM orders`,
  ))!;

  return (
    <>
      <PageHeader title="Dashboard" subtitle="Ringkasan pesanan, katalog dan stok Akar Coffee" actions={<><Link href="/admin/orders/new" className="a-btn-secondary">+ Pesanan manual</Link><Link href="/admin/products/new" className="a-btn-primary">+ Produk baru</Link></>} />
      <div className="mb-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Link href="/admin/orders?s=pending"><Stat label="Pesanan baru" value={String(o.pending)} hint={o.no_shipping ? `${o.no_shipping} belum diisi ongkir` : "Ongkir lengkap"} tone={o.no_shipping ? "warn" : undefined} /></Link>
        <Link href="/admin/orders?s=confirmed"><Stat label="Siap dikirim" value={String(o.to_ship)} hint="Lunas, belum dikirim" tone={o.to_ship ? "warn" : "good"} /></Link>
        <Link href="/admin/orders?s=open"><Stat label="Belum bayar" value={String(o.unpaid)} /></Link>
        {admin ? (
          <Stat label="Penjualan lunas 30 hari" value={rupiah(o.idr30)} hint={`+ $${Number(o.usd30).toFixed(2)} worldwide · ${o.n30} pesanan`} />
        ) : (
          <Stat label="Pesanan 30 hari" value={String(o.n30)} />
        )}
      </div>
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
