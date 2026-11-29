import Link from "next/link";
import { BagArt } from "@/components/store/BagArt";
import { artOrigin } from "@/components/store/ProductCard";
import { PageHeader, Pill } from "@/components/admin/ui";
import { isAdmin, requireUser } from "@/lib/auth";
import { SUPPLY_LABEL, listBrands, listProducts } from "@/lib/catalog";
import { grams, rupiah, usd } from "@/lib/format";

export const metadata = { title: "Produk" };

export default async function ProductsAdmin({ searchParams }: { searchParams: Promise<{ brand?: string; q?: string }> }) {
  const sp = await searchParams;
  const admin = isAdmin(await requireUser());
  const [all, brands] = await Promise.all([listProducts({ includeInactive: true }), listBrands({ includeInactive: true })]);
  const q = sp.q?.toLowerCase().trim();
  const products = all
    .filter((p) => !sp.brand || String(p.brand.id) === sp.brand)
    .filter((p) => !q || `${p.name} ${p.origin} ${p.brand.name} ${p.sizes.map((s) => s.sku).join(" ")}`.toLowerCase().includes(q))
    .sort((a, b) => Number(b.active) - Number(a.active) || Number(b.brand.own) - Number(a.brand.own) || a.brand.name.localeCompare(b.brand.name) || a.name.localeCompare(b.name));

  return (
    <>
      <PageHeader title="Produk" subtitle={`${products.length} produk`} actions={<Link href="/admin/products/new" className="a-btn-primary">+ Produk baru</Link>} />
      <form className="mb-4 flex flex-wrap gap-2">
        <input name="q" defaultValue={sp.q} placeholder="Cari nama, asal, SKU…" className="a-input w-64" />
        <select name="brand" defaultValue={sp.brand ?? ""} className="a-input w-auto">
          <option value="">Semua roaster</option>
          {brands.map((b) => (
            <option key={b.id} value={b.id}>{b.name}</option>
          ))}
        </select>
        <button className="a-btn-secondary">Filter</button>
      </form>
      <div className="a-card overflow-x-auto p-0">
        <table className="a-table">
          <thead>
            <tr>
              <th>Produk</th>
              <th>Roaster</th>
              <th>Ukuran · harga</th>
              <th className="text-right">Stok</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {products.map((p) => {
              const sizes = p.sizes.filter((s) => s.active);
              const stock = sizes.reduce((n, s) => n + s.stock, 0);
              const low = sizes.some((s) => s.stock <= s.reorderLevel);
              return (
                <tr key={p.id} className={p.active ? "" : "opacity-50"}>
                  <td>
                    <Link href={`/admin/products/${p.id}`} className="flex items-center gap-3 hover:underline">
                      <span className="grid h-12 w-10 shrink-0 place-items-center rounded-md bg-stone-100">
                        <BagArt name={p.name} brand={p.brand.name} color={p.brand.color} roast={p.roast} origin={artOrigin(p)} own={p.brand.own} className="h-11" />
                      </span>
                      <span>
                        <span className="font-medium">{p.name}</span>
                        <span className="block text-xs text-stone-500">{p.origin} · {p.process}</span>
                      </span>
                    </Link>
                  </td>
                  <td>
                    {p.brand.name}
                    {admin && <span className="block"><Pill kind={p.supplyMode}>{SUPPLY_LABEL[p.supplyMode]}</Pill></span>}
                  </td>
                  <td className="text-xs text-stone-600">
                    {sizes.map((s) => (
                      <span key={s.id} className="block tabular-nums">
                        {grams(s.grams)} · {rupiah(s.price.idr)} · {usd(s.price.usd)}
                      </span>
                    ))}
                  </td>
                  <td className="text-right tabular-nums">
                    {stock}
                    {low && <span className="block"><Pill kind={sizes.some((s) => s.stock <= 0) ? "out" : "low"}>menipis</Pill></span>}
                  </td>
                  <td>{p.active ? <Pill kind="active">Tampil</Pill> : <Pill kind="inactive">Nonaktif</Pill>}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </>
  );
}
