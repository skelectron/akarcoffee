import Link from "next/link";
import { PageHeader, Pill } from "@/components/admin/ui";
import { isAdmin, requireUser } from "@/lib/auth";
import { SUPPLY_LABEL, listBrands, listProducts } from "@/lib/catalog";

export const metadata = { title: "Roaster" };

export default async function BrandsAdmin() {
  const admin = isAdmin(await requireUser());
  const [brands, products] = await Promise.all([listBrands({ includeInactive: true }), listProducts({ includeInactive: true })]);
  return (
    <>
      <PageHeader
        title="Roaster"
        subtitle="Akar Coffee dan brand partner. Beli putus = biji dibeli di depan; konsinyasi = dibayar ke roaster setelah terjual."
        actions={<Link href="/admin/brands/new" className="a-btn-primary">+ Roaster baru</Link>}
      />
      <div className="a-card overflow-x-auto p-0">
        <table className="a-table">
          <thead>
            <tr>
              <th>Roaster</th>
              <th>Kota</th>
              <th>Model</th>
              <th className="text-right">Produk</th>
              <th className="text-right">Stok</th>
              {admin && <th className="text-right">Nilai stok (modal)</th>}
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {brands.map((b) => {
              const items = products.filter((p) => p.brand.id === b.id);
              const sizes = items.flatMap((p) => p.sizes.filter((s) => s.active));
              const stock = sizes.reduce((n, s) => n + Math.max(s.stock, 0), 0);
              const value = sizes.reduce((n, s) => n + Math.max(s.stock, 0) * s.cost, 0);
              return (
                <tr key={b.id} className={b.active ? "" : "opacity-50"}>
                  <td>
                    <Link href={`/admin/brands/${b.id}`} className="flex items-center gap-3 font-medium hover:underline">
                      <span className="h-6 w-6 shrink-0 rounded-full" style={{ background: b.color }} />
                      {b.name}
                    </Link>
                  </td>
                  <td>{b.city}</td>
                  <td>
                    <Pill kind={b.supplyMode}>{SUPPLY_LABEL[b.supplyMode]}</Pill>
                    {b.supplyMode === "consignment" && <span className="ml-1.5 text-xs text-stone-500">komisi {b.commissionPct}%</span>}
                  </td>
                  <td className="text-right tabular-nums">{items.length}</td>
                  <td className="text-right tabular-nums">{stock}</td>
                  {admin && <td className="text-right tabular-nums">Rp{value.toLocaleString("id-ID")}</td>}
                  <td>{b.active ? <Pill kind="active">Tampil</Pill> : <Pill kind="inactive">Disembunyikan</Pill>}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </>
  );
}
