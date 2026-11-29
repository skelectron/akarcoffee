import Link from "next/link";
import { BeanMark } from "@/components/Logo";
import { ContactBand } from "@/components/store/Footer";
import { ProductArt } from "@/components/store/ProductCard";
import { listBrands, listProducts } from "@/lib/catalog";
import { tx } from "@/lib/i18n";
import { getDict } from "@/lib/region";

export const metadata = { title: "Roasters" };

export default async function BrandsPage() {
  const [{ region, t }, brands, products] = await Promise.all([getDict(), listBrands(), listProducts()]);
  return (
    <>
      <section className="container-x pb-10 pt-14">
        <p className="eyebrow mb-3">{t.brands}</p>
        <h1 className="font-display text-5xl text-bark md:text-6xl">{t.brandsPageTitle}</h1>
        <p className="mt-4 max-w-xl text-lg text-muted">{t.brandsPageText}</p>
      </section>
      <section className="container-x space-y-6 pb-20">
        {brands.map((b) => {
          const items = products.filter((p) => p.brand.id === b.id);
          return (
            <Link
              key={b.slug}
              href={`/brands/${b.slug}`}
              className={`group grid items-center gap-8 overflow-hidden rounded-[2rem] p-8 transition md:grid-cols-[1fr_1.2fr] md:p-10 ${b.own ? "bg-bark text-cream" : "border border-linen bg-white/40 hover:bg-white/80"}`}
            >
              <div>
                {b.own ? (
                  <BeanMark className="h-14 w-12 text-ochre" />
                ) : (
                  <span className="grid h-12 w-12 place-items-center rounded-full font-logo text-lg text-cream" style={{ background: b.color }}>{b.name[0]}</span>
                )}
                <h2 className={`mt-5 font-display text-4xl ${b.own ? "" : "text-bark group-hover:text-ochre"}`}>{b.name}</h2>
                <p className={`text-xs uppercase tracking-wider ${b.own ? "text-clay" : "text-muted"}`}>
                  {b.city}{b.since ? ` · ${t.since} ${b.since}` : ""}
                </p>
                <p className={`mt-4 max-w-md leading-relaxed ${b.own ? "text-linen/85" : "text-muted"}`}>{tx(b.story, region)}</p>
                <p className="mt-5 text-sm text-ochre">{t.coffees(items.length)} →</p>
              </div>
              <div className="grid grid-cols-3 gap-3">
                {items.slice(0, 3).map((p) => (
                  <div key={p.slug} className={`grid aspect-[4/5] place-items-center rounded-2xl ${b.own ? "bg-cream/10" : "bg-sand"}`}>
                    <ProductArt p={p} className="h-[80%]" />
                  </div>
                ))}
              </div>
            </Link>
          );
        })}
      </section>
      <ContactBand />
    </>
  );
}
