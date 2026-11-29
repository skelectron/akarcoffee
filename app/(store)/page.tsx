import Link from "next/link";
import { BeanMark } from "@/components/Logo";
import { ContactBand } from "@/components/store/Footer";
import { BeanIcon, FlameIcon, GlobeIcon } from "@/components/store/Icons";
import { ProductArt, ProductCard } from "@/components/store/ProductCard";
import { listBrands, listProducts } from "@/lib/catalog";
import { tx } from "@/lib/i18n";
import { getDict } from "@/lib/region";
import { getSite } from "@/lib/site-server";

export default async function HomePage() {
  const [{ region, t }, site, products, brands] = await Promise.all([getDict(), getSite(), listProducts(), listBrands()]);
  const ORIGINS = [...new Set(products.map((p) => p.origin).filter(Boolean))];
  const productsOf = (slug: string) => products.filter((p) => p.brand.slug === slug);
  const own = products.filter((p) => p.brand.own);
  const best = products.filter((p) => p.badge === "best").slice(0, 4);
  const fresh = [...products].sort((a, b) => b.added.localeCompare(a.added)).slice(0, 4);
  // hero: our two newest/best own roasts, falling back to anything for sale
  const heroes = own.length ? own : products;
  const hero1 = heroes.find((p) => p.badge === "best") ?? heroes[0];
  const hero2 = heroes.find((p) => p !== hero1 && p.badge === "new") ?? heroes.find((p) => p !== hero1) ?? hero1;
  const igHandle = site.instagram.match(/instagram\.com\/([A-Za-z0-9._]+)/)?.[1] ?? "akarcoffee";
  const partners = brands.filter((b) => !b.own);
  const ownBrand = brands.find((b) => b.own);

  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="container-x grid items-center gap-10 py-12 md:grid-cols-2 md:py-20">
          <div className="order-2 md:order-1">
            <p className="eyebrow mb-5">{t.heroEyebrow}</p>
            <h1 className="font-display text-5xl leading-[1.05] text-bark sm:text-6xl lg:text-7xl">
              {t.heroTitle1}
              <br />
              <em className="text-ochre">{t.heroTitle2}</em>
            </h1>
            <p className="mt-6 max-w-md text-lg leading-relaxed text-muted">{t.heroText}</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/shop" className="btn-primary">{t.shopNow}</Link>
              <Link href="/brands" className="btn-outline">{t.meetRoasters}</Link>
            </div>
          </div>
          {hero1 && <div className="relative order-1 md:order-2">
            <div className="relative ml-auto grid aspect-[4/5] w-full max-w-md place-items-center overflow-hidden rounded-[2rem] bg-gradient-to-br from-sand via-linen/80 to-clay/60">
              <BeanMark className="absolute -right-10 -top-6 h-72 w-64 text-cream/40" />
              <Link href={`/shop/${hero1.slug}`} className="relative w-[62%] transition hover:-rotate-2">
                <ProductArt p={hero1} className="w-full drop-shadow-xl" />
              </Link>
            </div>
            <Link
              href={`/shop/${hero2.slug}`}
              className="absolute -bottom-6 left-0 hidden aspect-square w-44 place-items-center overflow-hidden rounded-[1.5rem] border-8 border-cream bg-sand shadow-lg sm:grid md:-left-4 lg:w-52"
            >
              <ProductArt p={hero2} className="h-[82%]" />
            </Link>
          </div>}
        </div>
      </section>

      {/* Values */}
      <section className="border-y border-linen bg-sand/60">
        <div className="container-x grid gap-6 py-8 sm:grid-cols-3">
          {[
            { icon: <FlameIcon />, t: t.v1t, d: t.v1d },
            { icon: <BeanIcon />, t: t.v2t, d: t.v2d },
            { icon: <GlobeIcon />, t: t.v3t, d: t.v3d },
          ].map((v) => (
            <div key={v.t} className="flex items-center gap-4">
              <span className="grid h-11 w-11 place-items-center rounded-full bg-cream text-ochre">{v.icon}</span>
              <div>
                <p className="font-medium text-bark">{v.t}</p>
                <p className="text-sm text-muted">{v.d}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Best sellers */}
      {best.length > 0 && <section className="container-x py-20">
        <div className="mb-10 flex items-end justify-between gap-4">
          <div>
            <p className="eyebrow mb-2">{t.bestEyebrow}</p>
            <h2 className="font-display text-4xl text-bark md:text-5xl">{t.bestTitle}</h2>
          </div>
          <Link href="/shop" className="text-sm text-bark underline underline-offset-4 hover:text-ochre">{t.seeAll}</Link>
        </div>
        <div className="grid grid-cols-2 gap-x-4 gap-y-10 md:gap-x-6 lg:grid-cols-4">
          {best.map((p) => (
            <ProductCard key={p.slug} p={p} region={region} />
          ))}
        </div>
      </section>}

      {/* Own brand */}
      {ownBrand && <section className="bg-bark text-cream">
        <div className="container-x grid items-center gap-12 py-20 md:grid-cols-[1fr_1.2fr]">
          <div>
            <p className="mb-4 text-xs uppercase tracking-[0.25em] text-clay">{t.ownEyebrow}</p>
            <div className="flex items-center gap-4">
              <BeanMark className="h-16 w-14 text-ochre" />
              <h2 className="font-logo text-4xl tracking-wide md:text-5xl">{t.ownTitle}</h2>
            </div>
            <p className="mt-6 max-w-md font-display text-2xl leading-snug text-linen md:text-3xl">{t.ownText}</p>
            <Link href={`/brands/${ownBrand.slug}`} className="btn mt-8 border border-cream/60 text-cream hover:bg-cream hover:text-bark">
              {t.ownCta}
            </Link>
          </div>
          <div className="grid grid-cols-3 gap-3 sm:gap-4">
            {own.slice(0, 3).map((p) => (
              <Link key={p.slug} href={`/shop/${p.slug}`} className="group">
                <div className="grid aspect-[4/5] place-items-center rounded-2xl bg-cream/10 transition group-hover:bg-cream/15">
                  <ProductArt p={p} className="h-[82%] transition group-hover:-rotate-2" />
                </div>
                <p className="mt-3 text-center font-display text-lg leading-tight">{p.name}</p>
                <p className="text-center text-xs text-clay">{p.origin}</p>
              </Link>
            ))}
          </div>
        </div>
      </section>}

      {/* Roasters */}
      <section className="container-x py-20">
        <div className="mb-10 flex items-end justify-between gap-4">
          <div>
            <p className="eyebrow mb-2">{t.brandsEyebrow}</p>
            <h2 className="font-display text-4xl text-bark md:text-5xl">{t.brandsTitle}</h2>
          </div>
          <Link href="/brands" className="text-sm text-bark underline underline-offset-4 hover:text-ochre">{t.seeAll}</Link>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {partners.map((b) => (
            <Link key={b.slug} href={`/brands/${b.slug}`} className="group rounded-2xl border border-linen bg-white/40 p-6 transition hover:bg-white/80">
              <span className="grid h-12 w-12 place-items-center rounded-full font-logo text-lg text-cream" style={{ background: b.color }}>
                {b.name[0]}
              </span>
              <h3 className="mt-5 font-display text-2xl text-bark group-hover:text-ochre">{b.name}</h3>
              <p className="text-xs uppercase tracking-wider text-muted">{b.city}</p>
              <p className="mt-3 text-sm leading-relaxed text-muted">{tx(b.tagline, region)}</p>
              <p className="mt-4 text-xs text-ochre">{t.coffees(productsOf(b.slug).length)} →</p>
            </Link>
          ))}
        </div>
      </section>

      {/* Origins */}
      <section className="border-y border-linen bg-sand/50">
        <div className="container-x py-16 text-center">
          <p className="eyebrow mb-2">{t.originEyebrow}</p>
          <h2 className="font-display text-4xl text-bark md:text-5xl">{t.originTitle}</h2>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            {ORIGINS.map((o) => (
              <Link key={o} href={`/shop?origin=${encodeURIComponent(o)}`} className="rounded-full border border-linen bg-cream px-6 py-3 font-display text-xl text-bark transition hover:border-bark hover:bg-bark hover:text-cream">
                {o}
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* New arrivals */}
      <section className="container-x py-20">
        <div className="mb-10">
          <p className="eyebrow mb-2">{t.newEyebrow}</p>
          <h2 className="font-display text-4xl text-bark md:text-5xl">{t.newTitle}</h2>
        </div>
        <div className="grid grid-cols-2 gap-x-4 gap-y-10 md:gap-x-6 lg:grid-cols-4">
          {fresh.map((p) => (
            <ProductCard key={p.slug} p={p} region={region} />
          ))}
        </div>
      </section>

      {/* Instagram */}
      <section className="border-t border-linen">
        <div className="container-x flex flex-col items-center justify-between gap-6 py-16 text-center md:flex-row md:text-left">
          <div>
            <p className="eyebrow mb-2">{t.igEyebrow}</p>
            <h2 className="font-display text-4xl text-bark md:text-5xl">@{igHandle}</h2>
            <p className="mt-2 text-muted">{t.igText}</p>
          </div>
          <a href={site.instagram} target="_blank" rel="noopener noreferrer" className="btn-outline">{t.follow}</a>
        </div>
      </section>

      <ContactBand />
    </>
  );
}
