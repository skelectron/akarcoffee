import Link from "next/link";
import { PageHeader } from "@/components/admin/ui";
import { requireUser } from "@/lib/auth";
import { listProducts } from "@/lib/catalog";
import { COUNTRIES } from "@/lib/countries";
import { all } from "@/lib/db";
import { grams } from "@/lib/format";
import { createManualOrderAction } from "../../actions";
import { ItemPicker } from "./ItemPicker";

export const metadata = { title: "Pesanan manual" };

export default async function NewOrder() {
  await requireUser();
  const [products, services] = await Promise.all([
    listProducts({ includeInactive: true }),
    all<{ code: string; name_id: string }>("SELECT code, name_id FROM ship_services WHERE active = 1 ORDER BY sort, id"),
  ]);
  const variants = products
    .filter((p) => p.active)
    .flatMap((p) =>
      p.sizes
        .filter((s) => s.active)
        .map((s) => ({ id: s.id, label: `${p.brand.name} — ${p.name} ${grams(s.grams)}`, stock: s.stock, idr: s.price.idr, usd: s.price.usd })),
    );

  return (
    <>
      <PageHeader title="Pesanan manual" subtitle={<Link href="/admin/orders" className="hover:underline">← Semua pesanan</Link>} />
      <form action={createManualOrderAction} className="grid gap-4 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <div className="a-card">
            <h2 className="mb-3 font-semibold text-stone-900">Item</h2>
            <ItemPicker variants={variants} />
          </div>
          <div className="a-card grid gap-4 sm:grid-cols-2">
            <div>
              <label className="a-label">Nama pembeli *</label>
              <input name="name" required className="a-input" />
            </div>
            <div>
              <label className="a-label">No. WhatsApp</label>
              <input name="phone" className="a-input" />
            </div>
            <div>
              <label className="a-label">Email</label>
              <input name="email" type="email" className="a-input" />
            </div>
            <div>
              <label className="a-label">Negara (worldwide)</label>
              <select name="country_code" defaultValue="" className="a-input">
                <option value="">—</option>
                {COUNTRIES.map((c) => <option key={c.code} value={c.code}>{c.name}</option>)}
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="a-label">Alamat</label>
              <textarea name="address" rows={2} className="a-input" />
            </div>
            <div>
              <label className="a-label">Kota</label>
              <input name="city" className="a-input" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="a-label">Provinsi</label>
                <input name="state" className="a-input" />
              </div>
              <div>
                <label className="a-label">Kode pos</label>
                <input name="postal" className="a-input" />
              </div>
            </div>
            <div className="sm:col-span-2">
              <label className="a-label">Catatan</label>
              <input name="notes" placeholder="mis. order dari Instagram" className="a-input" />
            </div>
          </div>
        </div>
        <div className="a-card h-fit space-y-4">
          <div>
            <label className="a-label">Ongkir (kosong = isi nanti / dari tabel)</label>
            <input name="shipping" inputMode="decimal" className="a-input" />
          </div>
          <div>
            <label className="a-label">Layanan internasional (hitung dari tabel)</label>
            <select name="ship_service" defaultValue="" className="a-input">
              <option value="">— tidak —</option>
              {services.map((s) => <option key={s.code} value={s.code}>{s.name_id}</option>)}
            </select>
            <p className="mt-1 text-xs text-stone-500">Untuk pasar Worldwide: kosongkan ongkir, pilih negara dan layanan — ongkir dihitung dari berat.</p>
          </div>
          <div>
            <label className="a-label">Diskon</label>
            <input name="discount" inputMode="decimal" className="a-input" />
          </div>
          <div>
            <label className="a-label">Metode pembayaran</label>
            <input name="method" list="methods" className="a-input" />
            <datalist id="methods">
              {["Transfer BCA", "Transfer Mandiri", "QRIS", "Tunai", "PayPal", "Wise"].map((x) => <option key={x} value={x} />)}
            </datalist>
          </div>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" name="paid" className="accent-bark" /> Sudah lunas
          </label>
          <button className="a-btn-primary w-full">Buat pesanan</button>
          <p className="text-xs text-stone-500">Stok langsung dipotong. Harga diambil dari katalog sesuai pasar (IDR/USD).</p>
        </div>
      </form>
    </>
  );
}
