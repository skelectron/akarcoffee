import Link from "next/link";
import { notFound } from "next/navigation";
import { ContactBand } from "@/components/store/Footer";
import { ProductBuy } from "@/components/store/ProductBuy";
import { artOrigin, ProductArt, ProductCard, RoastMeter } from "@/components/store/ProductCard";
import { getProduct, listProducts } from "@/lib/catalog";
import { tx } from "@/lib/i18n";
import { money, rupiah } from "@/lib/format";
import { getDict } from "@/lib/region";
import { getSite } from "@/lib/site-server";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const p = await getProduct((await params).slug);
  if (!p) return {};
  const b = p.brand;
  return { title: b.own ? p.name : `${p.name} — ${b.name}`, description: p.description.en.slice(0, 160) };
}

export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const p = await getProduct((await params).slug);
  if (!p) notFound();
  const { region, t } = await getDict();
  const b = p.brand;
  const site = await getSite();
  const notes = region === "id" ? p.notes.id : p.notes.en;
  const g = p.green;
  const all = await listProducts({ kind: g ? "green" : undefined });
  const related = [
    ...all.filter((x) => x.origin === p.origin),
    ...(g ? all : [...all.filter((x) => x.brand.id === b.id), ...all.filter((x) => x.roast === p.roast)]),
  ]
    .filter((x, i, arr) => x.slug !== p.slug && arr.findIndex((y) => y.slug === x.slug) === i)
    .slice(0, 4);

  const details: [string, string][] = [
    [t.origin, p.origin === "Blend" ? t.blend : p.origin],
    [t.region, p.region],
    [t.altitude, p.altitude],
    [t.process, p.process],
    [t.varietal, p.varietal],
    [t.type, g ? t.greenBeans : p.kind === "single" ? t.singleOrigin : t.blend],
    ...(g
      ? ([
          [t.grade, [g.grade, g.screen && `screen ${g.screen}`].filter(Boolean).join(" · ")],
          [t.moisture, g.moisture != null ? `${g.moisture}%` : ""],
          [t.cupScore, g.cup != null ? String(g.cup) : ""],
          [t.crop, g.crop],
          [t.sackPrice, g.bulkPrice ? `${money(g.bulkPrice, region)} · ${t.moq} ${g.moqKg ?? g.sackKg ?? 60} kg` : ""],
        ] as [string, string][])
      : []),
  ].filter(([, v]) => v) as [string, string][];

  return (
    <>
      <div className="container-x pt-8 text-sm text-muted">
        <Link href="/shop" className="hover:text-bark">{t.shop}</Link>
        <span className="mx-2">/</span>
        <Link href={`/brands/${b.slug}`} className="hover:text-bark">{b.name}</Link>
        <span className="mx-2">/</span>
        <span className="text-bark">{p.name}</span>
      </div>

      <section className="container-x grid gap-10 py-10 lg:grid-cols-[1.15fr_1fr] lg:gap-16">
        <div className="min-w-0">
          <div className="grid aspect-[4/5] place-items-center overflow-hidden rounded-[1.5rem] bg-gradient-to-br from-sand via-linen/70 to-clay/50">
            <ProductArt p={p} className="h-[78%] drop-shadow-xl" />
          </div>
        </div>
        <div className="lg:sticky lg:top-28 lg:self-start">
          <Link href={`/brands/${b.slug}`} className="eyebrow hover:text-ochre-dark">
            {g ? t.suppliedBy : t.roastedBy} {b.name}
          </Link>
          <h1 className="mt-3 font-display text-5xl leading-tight text-bark">{p.name}</h1>
          <div className="mt-4 flex flex-wrap gap-2">
            {notes.map((n) => (
              <span key={n} className="rounded-full border border-linen bg-white/50 px-3 py-1 text-sm text-bark">{n}</span>
            ))}
          </div>
          {g ? (
            <p className="mt-6 max-w-md text-sm text-muted">{t.greenNote}</p>
          ) : (
            <div className="mt-6 max-w-xs">
              <p className="label">{t.roast}</p>
              <RoastMeter roast={p.roast} region={region} />
            </div>
          )}
          <div className="mt-8">
            <ProductBuy
              product={{ slug: p.slug, name: p.name, brand: b.name, brandColor: b.color, own: b.own, roast: p.roast, origin: artOrigin(p), green: !!g, sizes: p.sizes.map((s) => ({ id: s.id, grams: s.grams, price: s.price, stock: s.stock })) }}
            />
            {g && (
              <Link href="/wholesale#green" className="mt-4 inline-block text-sm text-bark underline underline-offset-4 hover:text-ochre">
                {t.needSacks}
              </Link>
            )}
          </div>

          <div className="mt-10 space-y-6 border-t border-linen pt-8">
            <div className="prose-akar text-[15px] text-ink/85">
              <p>{tx(p.description, region)}</p>
            </div>
            <div>
              <h2 className="label">{t.details}</h2>
              <dl className="grid grid-cols-2 gap-x-6 gap-y-3 text-[15px]">
                {details.map(([k, v]) => (
                  <div key={k}>
                    <dt className="text-xs text-muted">{k}</dt>
                    <dd className="text-bark">{v}</dd>
                  </div>
                ))}
              </dl>
            </div>
            <div className="rounded-2xl bg-sand p-5 text-sm text-muted">
              {!g && <p>{t.roastedNote}</p>}
              <p className="mt-1">{t.shippingNote(region === "id" && site.freeShippingIdr ? rupiah(site.freeShippingIdr) : "")}</p>
            </div>
          </div>
        </div>
      </section>

      {related.length > 0 && (
        <section className="container-x border-t border-linen py-16">
          <h2 className="mb-8 font-display text-4xl text-bark">{t.youMayLike}</h2>
          <div className="grid grid-cols-2 gap-x-4 gap-y-10 md:gap-x-6 lg:grid-cols-4">
            {related.map((r) => (
              <ProductCard key={r.slug} p={r} region={region} />
            ))}
          </div>
        </section>
      )}
      <ContactBand />
    </>
  );
}
