import Link from "next/link";
import { ContactBand } from "@/components/store/Footer";
import { SearchIcon } from "@/components/store/Icons";
import { ProductCard } from "@/components/store/ProductCard";
import { facets, listBrands, listProducts, ROASTS } from "@/lib/catalog";
import { getDict } from "@/lib/region";

export const metadata = { title: "Shop" };

type SP = Record<string, string | undefined>;

export default async function ShopPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const { region, t } = await getDict();
  const [products, brands, { origins, processes }] = await Promise.all([listProducts(sp), listBrands(), facets(sp.kind)]);
  const keys = ["kind", "brand", "origin", "roast", "process", "q", "sort"] as const;
  const green = sp.kind === "green";
  const qs = (patch: SP) => {
    const p = new URLSearchParams();
    const merged: SP = { ...Object.fromEntries(keys.map((k) => [k, sp[k]])), ...patch };
    for (const [k, v] of Object.entries(merged)) if (v) p.set(k, v);
    const s = p.toString();
    return s ? `/shop?${s}` : "/shop";
  };
  const filtered = keys.some((k) => k !== "sort" && sp[k]);
  const title = sp.brand
    ? brands.find((b) => b.slug === sp.brand)?.name
    : (sp.origin ?? (sp.roast && !green ? t[sp.roast as (typeof ROASTS)[number]] : green ? t.greenBeans : undefined));

  const SORTS = [
    { v: "", l: t.sortFeatured },
    { v: "new", l: t.sortNew },
    { v: "name", l: t.sortName },
    { v: "price_asc", l: t.sortPriceAsc },
    { v: "price_desc", l: t.sortPriceDesc },
  ];
  const groups: { key: keyof SP; label: string; all?: string; options: { v: string; l: string }[] }[] = [
    { key: "kind", label: t.type, all: t.roastedCoffee, options: [{ v: "green", l: t.greenBeans }] },
    { key: "brand", label: t.brand, options: brands.map((b) => ({ v: b.slug, l: b.name })) },
    { key: "origin", label: t.origin, options: origins.map((o) => ({ v: o, l: o })) },
    ...(green ? [] : [{ key: "roast", label: t.roast, options: ROASTS.map((r) => ({ v: r, l: t[r] })) }]),
    { key: "process", label: t.process, options: processes.map((p) => ({ v: p, l: p })) },
  ];

  return (
    <>
      <section className="container-x pb-6 pt-14">
        <p className="eyebrow mb-3">{t.shop}</p>
        <h1 className="font-display text-5xl text-bark md:text-6xl">{title ?? t.allCoffee}</h1>
      </section>

      <section className="container-x">
        <div className="space-y-4 border-y border-linen py-5">
          {groups.map((g) => (
            <div key={g.key} className="flex flex-wrap items-center gap-2">
              <span className="w-20 shrink-0 text-xs font-medium uppercase tracking-wider text-muted">{g.label}</span>
              <Link href={qs({ [g.key]: undefined })} className={!sp[g.key] ? "chip-on" : "chip"}>{g.all ?? t.all}</Link>
              {g.options.map((o) => (
                <Link key={o.v} href={qs({ [g.key]: o.v })} className={sp[g.key] === o.v ? "chip-on" : "chip"}>{o.l}</Link>
              ))}
            </div>
          ))}
          <form className="flex flex-wrap items-center gap-3 pt-2" action="/shop">
            {(["kind", "brand", "origin", "roast", "process"] as const).map((k) => sp[k] && <input key={k} type="hidden" name={k} value={sp[k]} />)}
            <label className="relative">
              <span className="sr-only">{t.search}</span>
              <SearchIcon className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
              <input name="q" defaultValue={sp.q} placeholder={t.search} className="field w-56 rounded-full py-2 pl-10" />
            </label>
            <label className="flex items-center gap-2 text-sm text-muted">
              {t.sortBy}
              <select name="sort" defaultValue={sp.sort ?? ""} className="field w-auto rounded-full py-2">
                {SORTS.map((s) => (
                  <option key={s.v} value={s.v}>{s.l}</option>
                ))}
              </select>
            </label>
            <button className="btn-outline py-2">{t.apply}</button>
            {filtered && <Link href="/shop" className="text-sm text-muted underline underline-offset-4 hover:text-bark">{t.clear}</Link>}
          </form>
        </div>
      </section>

      <section className="container-x py-12">
        {products.length === 0 ? (
          <div className="py-20 text-center">
            <p className="font-display text-2xl italic text-muted">{t.noProducts}</p>
            <Link href="/shop" className="btn-outline mt-6">{t.clear}</Link>
          </div>
        ) : (
          <>
            <p className="mb-8 text-sm text-muted">{products.length} {t.products}</p>
            <div className="grid grid-cols-2 gap-x-4 gap-y-12 md:grid-cols-3 md:gap-x-6 lg:grid-cols-4">
              {products.map((p) => (
                <ProductCard key={p.slug} p={p} region={region} />
              ))}
            </div>
          </>
        )}
      </section>
      <ContactBand />
    </>
  );
}
