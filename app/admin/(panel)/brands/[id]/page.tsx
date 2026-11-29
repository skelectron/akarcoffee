import Link from "next/link";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/admin/ui";
import { isAdmin, requireUser } from "@/lib/auth";
import { listProducts } from "@/lib/catalog";
import { get } from "@/lib/db";
import { saveBrandAction } from "../../actions";

export const metadata = { title: "Roaster" };

type Row = {
  id: number; slug: string; name: string; city: string; since: number | null; color: string; tagline_id: string; tagline_en: string;
  story_id: string; story_en: string; supply_mode: string; commission_pct: number; contact_name: string | null; contact_phone: string | null;
  bank_account: string | null; notes: string | null; active: number; sort: number;
};

export default async function BrandEdit({ params }: { params: Promise<{ id: string }> }) {
  const admin = isAdmin(await requireUser());
  const { id } = await params;
  const b = id === "new" ? null : await get<Row>("SELECT * FROM brands WHERE id = ?", Number(id) || 0);
  if (id !== "new" && !b) notFound();
  const products = b ? (await listProducts({ includeInactive: true })).filter((p) => p.brand.id === b.id) : [];

  return (
    <>
      <PageHeader
        title={b ? b.name : "Roaster baru"}
        subtitle={<Link href="/admin/brands" className="hover:underline">← Semua roaster</Link>}
        actions={b && <Link href={`/brands/${b.slug}`} target="_blank" className="a-btn-secondary">Lihat di toko</Link>}
      />
      <form action={saveBrandAction} className="grid gap-4 lg:grid-cols-3">
        {b && <input type="hidden" name="id" value={b.id} />}
        <div className="space-y-4 lg:col-span-2">
          <div className="a-card grid gap-4 sm:grid-cols-2">
            <div>
              <label className="a-label">Nama *</label>
              <input name="name" required defaultValue={b?.name} className="a-input" />
            </div>
            <div>
              <label className="a-label">Slug URL</label>
              <input name="slug" defaultValue={b?.slug} placeholder="otomatis dari nama" className="a-input" />
            </div>
            <div>
              <label className="a-label">Kota</label>
              <input name="city" defaultValue={b?.city} className="a-input" />
            </div>
            <div>
              <label className="a-label">Berdiri sejak (tahun)</label>
              <input name="since" inputMode="numeric" defaultValue={b?.since ?? ""} className="a-input" />
            </div>
          </div>
          <div className="a-card grid gap-4 sm:grid-cols-2">
            <div>
              <label className="a-label">Tagline (Indonesia)</label>
              <input name="tagline_id" defaultValue={b?.tagline_id} className="a-input" />
            </div>
            <div>
              <label className="a-label">Tagline (English)</label>
              <input name="tagline_en" defaultValue={b?.tagline_en} className="a-input" />
            </div>
            <div>
              <label className="a-label">Cerita (Indonesia)</label>
              <textarea name="story_id" rows={5} defaultValue={b?.story_id} className="a-input" />
            </div>
            <div>
              <label className="a-label">Story (English)</label>
              <textarea name="story_en" rows={5} defaultValue={b?.story_en} className="a-input" />
            </div>
          </div>
        </div>

        <div className="space-y-4">
          {admin && (
            <div className="a-card space-y-4">
              <h2 className="font-semibold text-stone-900">Kerja sama</h2>
              <div>
                <label className="a-label">Model</label>
                <select name="supply_mode" defaultValue={b?.supply_mode ?? "purchase"} className="a-input">
                  <option value="own">Sangraian sendiri (Akar Coffee)</option>
                  <option value="purchase">Beli putus — biji dibeli di depan</option>
                  <option value="consignment">Konsinyasi — bayar roaster setelah terjual</option>
                </select>
              </div>
              <div>
                <label className="a-label">Komisi konsinyasi (%)</label>
                <input name="commission_pct" inputMode="decimal" defaultValue={b?.commission_pct ?? 25} className="a-input" />
                <p className="mt-1 text-xs text-stone-500">Bila modal per ukuran dikosongkan, bagian roaster = harga − komisi.</p>
              </div>
              <div>
                <label className="a-label">Kontak</label>
                <input name="contact_name" defaultValue={b?.contact_name ?? ""} placeholder="Nama" className="a-input mb-2" />
                <input name="contact_phone" defaultValue={b?.contact_phone ?? ""} placeholder="No. WhatsApp" className="a-input" />
              </div>
              <div>
                <label className="a-label">Rekening pembayaran</label>
                <input name="bank_account" defaultValue={b?.bank_account ?? ""} placeholder="BCA 123… a.n. …" className="a-input" />
              </div>
              <div>
                <label className="a-label">Catatan internal</label>
                <textarea name="notes" rows={3} defaultValue={b?.notes ?? ""} className="a-input" />
              </div>
            </div>
          )}
          <div className="a-card space-y-4">
            <div>
              <label className="a-label">Warna label kemasan</label>
              <input name="color" type="color" defaultValue={b?.color ?? "#5d6b3a"} className="h-10 w-20 cursor-pointer rounded border border-stone-300" />
            </div>
            <div>
              <label className="a-label">Urutan</label>
              <input name="sort" inputMode="numeric" defaultValue={b?.sort ?? 0} className="a-input" />
            </div>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" name="active" defaultChecked={b ? !!b.active : true} className="accent-bark" /> Tampilkan di toko
            </label>
            <button className="a-btn-primary w-full">Simpan</button>
          </div>
          {b && (
            <div className="a-card">
              <h2 className="mb-2 font-semibold text-stone-900">Produk ({products.length})</h2>
              <ul className="space-y-1 text-sm">
                {products.map((p) => (
                  <li key={p.id}>
                    <Link href={`/admin/products/${p.id}`} className={`hover:underline ${p.active ? "" : "text-stone-400"}`}>{p.name}</Link>
                  </li>
                ))}
              </ul>
              <Link href={`/admin/products/new?brand=${b.id}`} className="a-btn-secondary mt-3 w-full">+ Produk untuk roaster ini</Link>
            </div>
          )}
        </div>
      </form>
    </>
  );
}
