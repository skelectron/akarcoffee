import Link from "next/link";
import { notFound } from "next/navigation";
import { BagArt } from "@/components/store/BagArt";
import { PageHeader, Pill } from "@/components/admin/ui";
import { isAdmin, requireUser } from "@/lib/auth";
import { SUPPLY_LABEL, listBrands, ROASTS } from "@/lib/catalog";
import { all, get } from "@/lib/db";
import { grams } from "@/lib/format";
import { MOVE_LABEL } from "@/lib/stock";
import { adjustStockAction, deleteProductAction, saveProductAction } from "../../actions";
import { SizeRows, type SizeRow } from "./SizeRows";

export const metadata = { title: "Produk" };

type Row = {
  id: number; slug: string; name: string; brand_id: number; kind: string; origin: string; region: string; altitude: string; process: string;
  varietal: string; roast: string; notes_id: string; notes_en: string; description_id: string; description_en: string; badge: string | null;
  supply_mode: string | null; active: number; sort: number; added: string;
  grade: string | null; screen_size: string | null; moisture_pct: number | null; cup_score: number | null; crop_year: string | null;
  bulk_price_idr_kg: number | null; bulk_price_usd_kg: number | null; moq_kg: number | null; bulk_kg_available: number | null; sack_kg: number | null;
};

export default async function ProductEdit({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ brand?: string; kind?: string }> }) {
  const admin = isAdmin(await requireUser());
  const { id } = await params;
  const sp = await searchParams;
  const p = id === "new" ? null : await get<Row>("SELECT * FROM products WHERE id = ?", Number(id) || 0);
  if (id !== "new" && !p) notFound();
  const brands = await listBrands({ includeInactive: true });
  const variants = p
    ? await all<SizeRow & { id: number }>(
        "SELECT id, grams, sku, price_idr, price_usd::float AS price_usd, cost_idr, reorder_level, active = 1 AS active, stock FROM variants WHERE product_id = ? ORDER BY grams",
        p.id,
      )
    : [];
  const moves = p
    ? await all<{ id: number; grams: number; qty: number; type: string; note: string | null; balance: number; user_name: string; created_at: string }>(
        "SELECT m.*, v.grams FROM stock_moves m JOIN variants v ON v.id = m.variant_id WHERE v.product_id = ? ORDER BY m.id DESC LIMIT 30",
        p.id,
      )
    : [];
  const brand = brands.find((b) => b.id === (p?.brand_id ?? Number(sp.brand))) ?? brands[0];
  const ORIGINS = ["Gayo", "Kintamani", "Toraja", "Flores", "Jawa", "Sumatra", "Papua", "Sulawesi", "Bali", "Blend"];

  return (
    <>
      <PageHeader
        title={p ? p.name : "Produk baru"}
        subtitle={<Link href="/admin/products" className="hover:underline">← Semua produk</Link>}
        actions={p && <Link href={`/shop/${p.slug}`} target="_blank" className="a-btn-secondary">Lihat di toko</Link>}
      />
      <form action={saveProductAction} className="grid gap-4 lg:grid-cols-3">
        {p && <input type="hidden" name="id" value={p.id} />}
        <div className="space-y-4 lg:col-span-2">
          <div className="a-card grid gap-4 sm:grid-cols-2">
            <div>
              <label className="a-label">Nama produk *</label>
              <input name="name" required defaultValue={p?.name} className="a-input" />
            </div>
            <div>
              <label className="a-label">Roaster *</label>
              <select name="brand_id" defaultValue={brand?.id} className="a-input">
                {brands.map((b) => (
                  <option key={b.id} value={b.id}>{b.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="a-label">Asal (filter toko)</label>
              <input name="origin" list="origins" defaultValue={p?.origin} className="a-input" />
              <datalist id="origins">{ORIGINS.map((o) => <option key={o} value={o} />)}</datalist>
            </div>
            <div>
              <label className="a-label">Daerah</label>
              <input name="region" defaultValue={p?.region} placeholder="Aceh Tengah, Sumatra" className="a-input" />
            </div>
            <div>
              <label className="a-label">Proses</label>
              <input name="process" list="processes" defaultValue={p?.process} className="a-input" />
              <datalist id="processes">{["Natural", "Honey", "Washed", "Full washed", "Giling basah (wet-hulled)", "Anaerobic", "Washed & natural"].map((o) => <option key={o} value={o} />)}</datalist>
            </div>
            <div>
              <label className="a-label">Varietas</label>
              <input name="varietal" defaultValue={p?.varietal} className="a-input" />
            </div>
            <div>
              <label className="a-label">Ketinggian</label>
              <input name="altitude" defaultValue={p?.altitude} placeholder="1.400–1.600 m" className="a-input" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="a-label">Sangrai</label>
                <select name="roast" defaultValue={p?.roast ?? "medium"} className="a-input">
                  {ROASTS.map((r) => <option key={r} value={r}>{r}</option>)}
                </select>
              </div>
              <div>
                <label className="a-label">Jenis</label>
                <select name="kind" defaultValue={p?.kind ?? (sp.kind === "green" ? "green" : "single")} className="a-input">
                  <option value="single">Single origin</option>
                  <option value="blend">Blend</option>
                  <option value="green">Green bean</option>
                </select>
              </div>
            </div>
          </div>

          <div className="a-card grid gap-4 sm:grid-cols-2">
            <div>
              <label className="a-label">Catatan rasa (Indonesia), pisahkan dengan koma</label>
              <input name="notes_id" defaultValue={p?.notes_id} placeholder="Cokelat, Jeruk, Madu" className="a-input" />
            </div>
            <div>
              <label className="a-label">Tasting notes (English)</label>
              <input name="notes_en" defaultValue={p?.notes_en} placeholder="Chocolate, Orange, Honey" className="a-input" />
            </div>
            <div>
              <label className="a-label">Deskripsi (Indonesia)</label>
              <textarea name="description_id" rows={5} defaultValue={p?.description_id} className="a-input" />
            </div>
            <div>
              <label className="a-label">Description (English)</label>
              <textarea name="description_en" rows={5} defaultValue={p?.description_en} className="a-input" />
            </div>
          </div>

          <details className="a-card" open={p?.kind === "green" || sp.kind === "green"}>
            <summary className="cursor-pointer font-semibold text-stone-900">Green bean — spesifikasi & harga karung</summary>
            <p className="mt-1 text-xs text-stone-500">Hanya disimpan bila Jenis = Green bean. Ukuran di bawah = kemasan sampel (mis. 1 kg, 5 kg) yang dijual di toko; karungan via permintaan penawaran di /wholesale.</p>
            <div className="mt-4 grid gap-4 sm:grid-cols-3">
              {(
                [
                  ["grade", "Grade", p?.grade, "Grade 1"],
                  ["screen_size", "Screen", p?.screen_size, "16+"],
                  ["crop_year", "Panen", p?.crop_year, "2026"],
                  ["moisture_pct", "Kadar air (%)", p?.moisture_pct, "12"],
                  ["cup_score", "Skor cupping", p?.cup_score, "84"],
                  ["sack_kg", "Isi karung (kg)", p?.sack_kg, "60"],
                  ["bulk_price_idr_kg", "Harga karung Rp/kg", p?.bulk_price_idr_kg, "165000"],
                  ["bulk_price_usd_kg", "Harga karung USD/kg", p?.bulk_price_usd_kg, "10.50"],
                  ["moq_kg", "Minimal order (kg)", p?.moq_kg, "60"],
                  ["bulk_kg_available", "Stok karungan (kg)", p?.bulk_kg_available, "1000"],
                ] as [string, string, string | number | null | undefined, string][]
              ).map(([name, label, value, ph]) => (
                <div key={name}>
                  <label className="a-label">{label}</label>
                  <input name={name} defaultValue={value == null ? "" : String(value)} placeholder={ph} className="a-input" />
                </div>
              ))}
            </div>
          </details>

          <div className="a-card">
            <h2 className="mb-3 font-semibold text-stone-900">Ukuran & harga</h2>
            <SizeRows initial={variants.map((v) => ({ ...v, active: !!v.active, cost_idr: admin ? v.cost_idr : 0 }))} admin={admin} />
          </div>
        </div>

        <div className="space-y-4">
          <div className="a-card grid place-items-center bg-stone-50">
            {brand && (
              <BagArt name={p?.name || "Nama produk"} brand={brand.name} color={brand.color} roast={(p?.roast ?? "medium") as "medium"} origin={p?.origin || "Asal"} own={brand.own} className="h-48" />
            )}
          </div>
          <div className="a-card space-y-4">
            <div>
              <label className="a-label">Label</label>
              <select name="badge" defaultValue={p?.badge ?? ""} className="a-input">
                <option value="">—</option>
                <option value="new">Baru</option>
                <option value="best">Best seller</option>
              </select>
            </div>
            {admin && (
              <div>
                <label className="a-label">Model pasokan</label>
                <select name="supply_mode" defaultValue={p?.supply_mode ?? ""} className="a-input">
                  <option value="">Ikuti roaster{brand ? ` (${SUPPLY_LABEL[brand.supplyMode]})` : ""}</option>
                  <option value="purchase">Beli putus</option>
                  <option value="consignment">Konsinyasi</option>
                </select>
              </div>
            )}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="a-label">Tanggal masuk</label>
                <input name="added" type="date" defaultValue={p?.added} className="a-input" />
              </div>
              <div>
                <label className="a-label">Urutan</label>
                <input name="sort" inputMode="numeric" defaultValue={p?.sort ?? 0} className="a-input" />
              </div>
            </div>
            <div>
              <label className="a-label">Slug URL</label>
              <input name="slug" defaultValue={p?.slug} placeholder="otomatis dari nama" className="a-input" />
            </div>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" name="active" defaultChecked={p ? !!p.active : true} className="accent-bark" /> Tampilkan di toko
            </label>
            <button className="a-btn-primary w-full">Simpan produk</button>
          </div>
        </div>
      </form>

      {p && variants.length > 0 && (
        <div className="mt-6 grid gap-4 lg:grid-cols-3">
          <div className="a-card lg:col-span-1">
            <h2 className="mb-3 font-semibold text-stone-900">Sesuaikan stok</h2>
            <form action={adjustStockAction} className="space-y-3">
              <input type="hidden" name="back" value={`/admin/products/${p.id}`} />
              <select name="variant_id" className="a-input">
                {variants.map((v) => (
                  <option key={v.id} value={v.id}>{grams(v.grams)} — stok {v.stock}</option>
                ))}
              </select>
              <select name="mode" className="a-input">
                <option value="receive">Terima barang (+)</option>
                <option value="adjust">Penyesuaian (+/−)</option>
                <option value="count">Stock opname (set jumlah)</option>
              </select>
              <input name="qty" inputMode="numeric" required placeholder="Jumlah pack" className="a-input" />
              <input name="note" placeholder="Catatan (mis. roast batch 12 Des)" className="a-input" />
              <button className="a-btn-primary w-full">Simpan stok</button>
            </form>
          </div>
          <div className="a-card overflow-x-auto p-0 lg:col-span-2">
            <h2 className="px-5 pt-4 font-semibold text-stone-900">Riwayat stok</h2>
            <table className="a-table mt-2">
              <thead>
                <tr><th>Waktu</th><th>Ukuran</th><th>Jenis</th><th className="text-right">Qty</th><th className="text-right">Saldo</th><th>Oleh</th></tr>
              </thead>
              <tbody>
                {moves.map((m) => (
                  <tr key={m.id}>
                    <td className="whitespace-nowrap text-xs text-stone-500">{m.created_at.slice(0, 16)}</td>
                    <td>{grams(m.grams)}</td>
                    <td>{MOVE_LABEL[m.type] ?? m.type}{m.note && <span className="block text-xs text-stone-500">{m.note}</span>}</td>
                    <td className={`text-right tabular-nums ${m.qty > 0 ? "text-emerald-700" : "text-red-700"}`}>{m.qty > 0 ? `+${m.qty}` : m.qty}</td>
                    <td className="text-right tabular-nums">{m.balance}</td>
                    <td className="text-xs text-stone-500">{m.user_name}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {p && admin && (
        <form action={deleteProductAction} className="mt-6 text-right">
          <input type="hidden" name="id" value={p.id} />
          <button className="a-btn-danger" data-confirm={`Hapus ${p.name}? Ini tidak bisa dibatalkan.`}>Hapus produk</button>
        </form>
      )}
      {p && !p.active && <p className="mt-2 text-right text-xs text-stone-500"><Pill kind="inactive">Nonaktif</Pill> tidak tampil di toko</p>}
    </>
  );
}
