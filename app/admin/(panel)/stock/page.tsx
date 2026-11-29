import Link from "next/link";
import { PageHeader, Pill, Tabs } from "@/components/admin/ui";
import { requireUser } from "@/lib/auth";
import { listProducts } from "@/lib/catalog";
import { all } from "@/lib/db";
import { grams } from "@/lib/format";
import { MOVE_LABEL } from "@/lib/stock";
import { adjustStockAction } from "../actions";

export const metadata = { title: "Stok" };

export default async function StockPage({ searchParams }: { searchParams: Promise<{ view?: string; f?: string }> }) {
  await requireUser();
  const sp = await searchParams;
  const tabs = [
    { key: "stock", label: "Stok per ukuran", href: "/admin/stock" },
    { key: "low", label: "Menipis", href: "/admin/stock?f=low" },
    { key: "history", label: "Riwayat", href: "/admin/stock?view=history" },
  ];
  const current = sp.view === "history" ? "history" : sp.f === "low" ? "low" : "stock";

  if (current === "history") {
    const moves = await all<{ id: number; qty: number; type: string; note: string | null; balance: number; user_name: string; created_at: string; name: string; grams: number; product_id: number; brand: string }>(
      `SELECT m.*, p.name, v.grams, p.id AS product_id, b.name AS brand FROM stock_moves m
       JOIN variants v ON v.id = m.variant_id JOIN products p ON p.id = v.product_id JOIN brands b ON b.id = p.brand_id
       ORDER BY m.id DESC LIMIT 200`,
    );
    return (
      <>
        <PageHeader title="Stok" subtitle="200 pergerakan terakhir" />
        <Tabs tabs={tabs} current={current} />
        <div className="a-card overflow-x-auto p-0">
          <table className="a-table">
            <thead>
              <tr><th>Waktu</th><th>Produk</th><th>Jenis</th><th className="text-right">Qty</th><th className="text-right">Saldo</th><th>Oleh</th></tr>
            </thead>
            <tbody>
              {moves.map((m) => (
                <tr key={m.id}>
                  <td className="whitespace-nowrap text-xs text-stone-500">{m.created_at.slice(0, 16)}</td>
                  <td>
                    <Link href={`/admin/products/${m.product_id}`} className="hover:underline">{m.name}</Link> · {grams(m.grams)}
                    <span className="block text-xs text-stone-500">{m.brand}</span>
                  </td>
                  <td>{MOVE_LABEL[m.type] ?? m.type}{m.note && <span className="block text-xs text-stone-500">{m.note}</span>}</td>
                  <td className={`text-right tabular-nums ${m.qty > 0 ? "text-emerald-700" : "text-red-700"}`}>{m.qty > 0 ? `+${m.qty}` : m.qty}</td>
                  <td className="text-right tabular-nums">{m.balance}</td>
                  <td className="text-xs text-stone-500">{m.user_name}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </>
    );
  }

  const products = await listProducts({ includeInactive: true });
  let rows = products.filter((p) => p.active).flatMap((p) => p.sizes.filter((s) => s.active).map((s) => ({ p, s })));
  if (current === "low") rows = rows.filter(({ s }) => s.stock <= s.reorderLevel).sort((a, b) => a.s.stock - b.s.stock);
  const back = current === "low" ? "/admin/stock?f=low" : "/admin/stock";

  return (
    <>
      <PageHeader title="Stok" subtitle="Terima barang, penyesuaian, dan stock opname per ukuran" />
      <Tabs tabs={tabs} current={current} />
      <div className="a-card overflow-x-auto p-0">
        <table className="a-table">
          <thead>
            <tr><th>Produk</th><th>SKU</th><th className="text-right">Stok</th><th>Ubah stok</th></tr>
          </thead>
          <tbody>
            {rows.map(({ p, s }) => (
              <tr key={s.id}>
                <td>
                  <Link href={`/admin/products/${p.id}`} className="font-medium hover:underline">{p.name}</Link> · {grams(s.grams)}
                  <span className="block text-xs text-stone-500">{p.brand.name}</span>
                </td>
                <td className="text-xs text-stone-500">{s.sku}</td>
                <td className="text-right tabular-nums">
                  {s.stock <= 0 ? <Pill kind="out">{s.stock}</Pill> : s.stock <= s.reorderLevel ? <Pill kind="low">{s.stock}</Pill> : s.stock}
                </td>
                <td>
                  <form action={adjustStockAction} className="flex flex-wrap items-center gap-1.5">
                    <input type="hidden" name="variant_id" value={s.id} />
                    <input type="hidden" name="back" value={back} />
                    <select name="mode" className="a-input w-auto py-1.5 text-xs">
                      <option value="receive">Terima +</option>
                      <option value="adjust">Sesuaikan ±</option>
                      <option value="count">Opname =</option>
                    </select>
                    <input name="qty" inputMode="numeric" required className="a-input w-20 py-1.5" />
                    <input name="note" placeholder="catatan" className="a-input w-36 py-1.5" />
                    <button className="a-btn-secondary py-1.5">OK</button>
                  </form>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
