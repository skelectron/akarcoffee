import Link from "next/link";
import { ChannelBadge, money, PaidBadge, StatusBadge } from "@/components/admin/OrderBadges";
import { Empty, PageHeader, Tabs } from "@/components/admin/ui";
import { requireUser } from "@/lib/auth";
import { all } from "@/lib/db";
import type { Order } from "@/lib/orders";

export const metadata = { title: "Pesanan" };

const TABS = [
  { key: "open", label: "Perlu diproses" },
  { key: "pending", label: "Baru" },
  { key: "confirmed", label: "Diproses" },
  { key: "shipped", label: "Dikirim" },
  { key: "completed", label: "Selesai" },
  { key: "cancelled", label: "Batal" },
  { key: "all", label: "Semua" },
];

export default async function OrdersPage({ searchParams }: { searchParams: Promise<{ s?: string; q?: string }> }) {
  await requireUser();
  const sp = await searchParams;
  const tab = TABS.some((t) => t.key === sp.s) ? sp.s! : "open";
  const where: string[] = [];
  const params: string[] = [];
  if (tab === "open") where.push("status IN ('pending', 'confirmed')");
  else if (tab !== "all") (where.push("status = ?"), params.push(tab));
  const q = sp.q?.trim();
  if (q) {
    where.push("(number ILIKE ? OR customer_name ILIKE ? OR phone ILIKE ? OR email ILIKE ?)");
    params.push(...Array(4).fill(`%${q}%`));
  }
  const orders = await all<Order & { items: number }>(
    `SELECT o.*, (SELECT COALESCE(SUM(qty), 0) FROM order_items i WHERE i.order_id = o.id)::int AS items FROM orders o
     ${where.length ? "WHERE " + where.join(" AND ") : ""} ORDER BY o.id DESC LIMIT 300`,
    ...params,
  );
  const counts = await all<{ status: string; n: number }>("SELECT status, COUNT(*)::int AS n FROM orders GROUP BY status");
  const count = (k: string) =>
    k === "all" ? counts.reduce((s, c) => s + c.n, 0) : k === "open" ? counts.filter((c) => c.status === "pending" || c.status === "confirmed").reduce((s, c) => s + c.n, 0) : counts.find((c) => c.status === k)?.n ?? 0;
  const qs = (s: string) => `/admin/orders?s=${s}${q ? `&q=${encodeURIComponent(q)}` : ""}`;

  return (
    <>
      <PageHeader title="Pesanan" subtitle="Pesanan website dan manual. Stok dipotong saat pesanan dibuat, dikembalikan bila dibatalkan." actions={<Link href="/admin/orders/new" className="a-btn-primary">+ Pesanan manual</Link>} />
      <Tabs tabs={TABS.map((t) => ({ key: t.key, label: `${t.label} (${count(t.key)})`, href: qs(t.key) }))} current={tab} />
      <form className="mb-4 flex gap-2">
        <input type="hidden" name="s" value={tab} />
        <input name="q" defaultValue={q} placeholder="Cari nomor, nama, telepon, email…" className="a-input w-72" />
        <button className="a-btn-secondary">Cari</button>
      </form>
      {orders.length === 0 ? (
        <Empty>Belum ada pesanan di sini.</Empty>
      ) : (
        <div className="a-card overflow-x-auto p-0">
          <table className="a-table">
            <thead>
              <tr><th>Nomor</th><th>Pembeli</th><th>Kanal</th><th className="text-right">Item</th><th className="text-right">Total</th><th>Status</th><th>Bayar</th></tr>
            </thead>
            <tbody>
              {orders.map((o) => (
                <tr key={o.id}>
                  <td>
                    <Link href={`/admin/orders/${o.id}`} className="font-medium hover:underline">{o.number}</Link>
                    <span className="block text-xs text-stone-500">{o.created_at.slice(0, 16)}</span>
                  </td>
                  <td>
                    {o.customer_name}
                    <span className="block text-xs text-stone-500">{[o.city, o.region === "intl" ? o.country : null].filter(Boolean).join(", ")}</span>
                  </td>
                  <td><ChannelBadge channel={o.channel} /> <span className="text-xs text-stone-500">{o.currency}</span></td>
                  <td className="text-right tabular-nums">{o.items}</td>
                  <td className="text-right tabular-nums">
                    {money(o.total, o.currency)}
                    {!o.shipping_set && <span className="block text-xs text-amber-700">+ ongkir belum diisi</span>}
                  </td>
                  <td><StatusBadge status={o.status} /></td>
                  <td><PaidBadge paid={o.payment_status === "paid"} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
