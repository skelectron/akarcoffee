import Link from "next/link";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { ChannelBadge, money, PaidBadge, StatusBadge } from "@/components/admin/OrderBadges";
import { PageHeader } from "@/components/admin/ui";
import { isAdmin, requireUser } from "@/lib/auth";
import { grams } from "@/lib/format";
import { DICTS } from "@/lib/i18n";
import { getOrder, orderPath } from "@/lib/orders";
import { serviceName } from "@/lib/shipping";
import { SUPPLY_LABEL, type SupplyMode } from "@/lib/catalog";
import {
  cancelOrderAction,
  completeOrderAction,
  markPaidAction,
  orderNoteAction,
  setShippingAction,
  shipOrderAction,
} from "../../actions";

export const metadata = { title: "Pesanan" };

const EVENT_LABEL: Record<string, string> = {
  created: "Dibuat",
  shipping: "Ongkir",
  paid: "Lunas",
  shipped: "Dikirim",
  completed: "Selesai",
  cancelled: "Dibatalkan",
  note: "Catatan",
};

/** wa.me number from what the buyer typed: 08… → 628…, keep other country codes. */
const waNumber = (phone: string | null) => {
  const d = (phone ?? "").replace(/[^\d+]/g, "");
  if (d.startsWith("+")) return d.slice(1);
  if (d.startsWith("0")) return "62" + d.slice(1);
  return d;
};

export default async function OrderDetail({ params }: { params: Promise<{ id: string }> }) {
  const admin = isAdmin(await requireUser());
  const data = await getOrder(Number((await params).id) || 0);
  if (!data) notFound();
  const { order: o, items, events } = data;
  const m = (n: number) => money(n, o.currency);
  const t = DICTS[o.region];
  const open = o.status !== "cancelled" && o.status !== "completed";

  const h = await headers();
  const buyerUrl = `${h.get("x-forwarded-proto") ?? "https"}://${h.get("x-forwarded-host") ?? h.get("host")}${orderPath(o)}`;
  const id = o.region === "id";
  const waText =
    o.status === "shipped"
      ? id
        ? `Halo ${o.customer_name}, pesanan ${o.number} sudah dikirim${o.courier ? ` via ${o.courier}` : ""}${o.tracking_number ? `, resi ${o.tracking_number}` : ""}. Terima kasih! ${buyerUrl}`
        : `Hi ${o.customer_name}, your order ${o.number} has shipped${o.courier ? ` with ${o.courier}` : ""}${o.tracking_number ? ` (tracking ${o.tracking_number})` : ""}. Thank you! ${buyerUrl}`
      : id
        ? `Halo ${o.customer_name}, terima kasih atas pesanan ${o.number}. Total ${m(o.total)}${o.shipping_set ? " sudah termasuk ongkir" : ""}. Detail & rekening pembayaran: ${buyerUrl}`
        : `Hi ${o.customer_name}, thank you for order ${o.number}. Total${o.shipping_set ? " including shipping" : ""}: ${m(o.total)}. Payment link: [PayPal link]. Order details: ${buyerUrl}`;
  const cost = items.reduce((s, i) => s + i.cost_idr * i.qty, 0);
  const shipName = await serviceName(o.shipping_service);

  return (
    <>
      <PageHeader
        title={o.number}
        subtitle={<Link href="/admin/orders" className="hover:underline">← Semua pesanan</Link>}
        actions={
          <>
            <a href={buyerUrl} target="_blank" rel="noreferrer" className="a-btn-secondary">Halaman pembeli</a>
            {o.phone && (
              <a href={`https://wa.me/${waNumber(o.phone)}?text=${encodeURIComponent(waText)}`} target="_blank" rel="noreferrer" className="a-btn-primary">
                WhatsApp pembeli
              </a>
            )}
          </>
        }
      />
      <div className="mb-6 flex flex-wrap items-center gap-2 text-sm">
        <StatusBadge status={o.status} />
        <PaidBadge paid={o.payment_status === "paid"} />
        <ChannelBadge channel={o.channel} />
        <span className="text-stone-500">{o.currency} · {o.region === "id" ? "Indonesia" : "Worldwide"} · {o.created_at.slice(0, 16)} · oleh {o.created_by}</span>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <div className="a-card overflow-x-auto p-0">
            <table className="a-table">
              <thead>
                <tr><th>Produk</th><th>Gilingan</th><th className="text-right">Qty</th><th className="text-right">Harga</th><th className="text-right">Jumlah</th>{admin && <th className="text-right">Modal</th>}</tr>
              </thead>
              <tbody>
                {items.map((i) => (
                  <tr key={i.id}>
                    <td>
                      {i.product_id ? <Link href={`/admin/products/${i.product_id}`} className="font-medium hover:underline">{i.name}</Link> : i.name} · {grams(i.grams)}
                      <span className="block text-xs text-stone-500">
                        {i.brand_name} · {i.sku}
                        {admin && ` · ${SUPPLY_LABEL[i.supply_mode as SupplyMode] ?? i.supply_mode}`}
                      </span>
                    </td>
                    <td>{t[i.grind]}</td>
                    <td className="text-right tabular-nums">{i.qty}</td>
                    <td className="text-right tabular-nums">{m(i.price)}</td>
                    <td className="text-right tabular-nums">{m(i.price * i.qty)}</td>
                    {admin && <td className="text-right tabular-nums text-stone-500">Rp{(i.cost_idr * i.qty).toLocaleString("id-ID")}</td>}
                  </tr>
                ))}
              </tbody>
            </table>
            <dl className="space-y-1 border-t border-stone-200 px-5 py-4 text-sm">
              <div className="flex justify-between"><dt className="text-stone-500">Subtotal</dt><dd className="tabular-nums">{m(o.subtotal)}</dd></div>
              {Number(o.discount) > 0 && <div className="flex justify-between"><dt className="text-stone-500">Diskon</dt><dd className="tabular-nums">−{m(o.discount)}</dd></div>}
              <div className="flex justify-between">
                <dt className="text-stone-500">
                  Ongkir
                  {shipName && <span className="ml-1 text-xs">· {shipName}{o.shipping_grams ? ` · ${(o.shipping_grams / 1000).toFixed(2)} kg` : ""}</span>}
                </dt>
                <dd className="tabular-nums">{o.shipping_set ? m(o.shipping) : <span className="text-amber-700">belum diisi</span>}</dd>
              </div>
              <div className="flex justify-between text-base font-semibold"><dt>Total</dt><dd className="tabular-nums">{m(o.total)}</dd></div>
              {admin && o.currency === "IDR" && (
                <div className="flex justify-between text-xs text-stone-500"><dt>Modal / bagian roaster</dt><dd className="tabular-nums">Rp{cost.toLocaleString("id-ID")} · margin {m(Number(o.subtotal) - Number(o.discount) - cost)}</dd></div>
              )}
              {admin && o.currency === "USD" && (
                <div className="flex justify-between text-xs text-stone-500"><dt>Modal / bagian roaster</dt><dd className="tabular-nums">Rp{cost.toLocaleString("id-ID")}</dd></div>
              )}
            </dl>
          </div>

          <div className="a-card">
            <h2 className="mb-3 font-semibold text-stone-900">Riwayat</h2>
            <ol className="space-y-2 text-sm">
              {events.map((e) => (
                <li key={e.id} className="flex gap-3">
                  <span className="w-32 shrink-0 text-xs text-stone-500">{e.created_at.slice(0, 16)}</span>
                  <span>
                    <strong className="font-medium">{EVENT_LABEL[e.type] ?? e.type}</strong>
                    {e.note && <span className="text-stone-600"> — {e.note}</span>}
                    <span className="text-xs text-stone-400"> · {e.user_name}</span>
                  </span>
                </li>
              ))}
            </ol>
            <form action={orderNoteAction} className="mt-4 flex gap-2">
              <input type="hidden" name="id" value={o.id} />
              <input name="note" required placeholder="Tambah catatan internal…" className="a-input" />
              <button className="a-btn-secondary">Simpan</button>
            </form>
          </div>
        </div>

        <div className="space-y-4">
          <div className="a-card text-sm">
            <h2 className="mb-2 font-semibold text-stone-900">Pembeli</h2>
            <p className="font-medium">{o.customer_name}</p>
            {o.phone && <p>{o.phone}</p>}
            {o.email && <p>{o.email}</p>}
            <p className="mt-2 whitespace-pre-line text-stone-600">{o.address}</p>
            <p className="text-stone-600">{[o.city, o.state, o.postal_code, o.country].filter(Boolean).join(", ")}</p>
            {o.notes && <p className="mt-2 rounded-lg bg-amber-50 p-2 text-amber-900">Catatan: {o.notes}</p>}
          </div>

          {open && (
            <form action={setShippingAction} className="a-card space-y-2">
              <input type="hidden" name="id" value={o.id} />
              <label className="a-label">Ongkir ({o.currency})</label>
              <div className="flex gap-2">
                <input name="shipping" inputMode="decimal" defaultValue={o.shipping_set ? Number(o.shipping) : ""} required className="a-input" />
                <button className="a-btn-secondary">Simpan</button>
              </div>
              <p className="text-xs text-stone-500">Total dihitung ulang. Isi 0 untuk gratis ongkir.</p>
            </form>
          )}

          {open && o.payment_status !== "paid" && (
            <form action={markPaidAction} className="a-card space-y-2">
              <input type="hidden" name="id" value={o.id} />
              <label className="a-label">Metode pembayaran</label>
              <input name="method" defaultValue={o.payment_method ?? ""} list="methods" className="a-input" />
              <datalist id="methods">
                {["Transfer BCA", "Transfer Mandiri", "QRIS", "Tunai", "PayPal", "Wise", "Kartu"].map((x) => <option key={x} value={x} />)}
              </datalist>
              <button className="a-btn-primary w-full" data-confirm={`Tandai ${o.number} lunas (${m(o.total)})?`}>Tandai lunas</button>
            </form>
          )}

          {open && (
            <form action={shipOrderAction} className="a-card space-y-2">
              <input type="hidden" name="id" value={o.id} />
              <label className="a-label">Kurir</label>
              <input name="courier" defaultValue={o.courier ?? ""} list="couriers" className="a-input" />
              <datalist id="couriers">
                {["JNE", "J&T", "SiCepat", "AnterAja", "Lion Parcel", "Pos Indonesia", "DHL", "FedEx", "EMS"].map((x) => <option key={x} value={x} />)}
              </datalist>
              <label className="a-label">Nomor resi</label>
              <input name="tracking" defaultValue={o.tracking_number ?? ""} className="a-input" />
              <button className="a-btn-primary w-full">{o.status === "shipped" ? "Perbarui resi" : "Tandai dikirim"}</button>
              {o.payment_status !== "paid" && <p className="text-xs text-amber-700">Pesanan ini belum lunas.</p>}
            </form>
          )}

          {o.status === "shipped" && (
            <form action={completeOrderAction} className="a-card">
              <input type="hidden" name="id" value={o.id} />
              <button className="a-btn-secondary w-full">Tandai selesai (sudah diterima)</button>
            </form>
          )}

          {(o.status === "pending" || o.status === "confirmed") && (
            <form action={cancelOrderAction} className="a-card space-y-2">
              <input type="hidden" name="id" value={o.id} />
              <input name="reason" placeholder="Alasan batal" className="a-input" />
              <button className="a-btn-danger w-full" data-confirm={`Batalkan ${o.number}? Stok akan dikembalikan.`}>Batalkan pesanan</button>
            </form>
          )}
        </div>
      </div>
    </>
  );
}
