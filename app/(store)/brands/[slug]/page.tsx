import Link from "next/link";
import { notFound } from "next/navigation";
import { BeanMark } from "@/components/Logo";
import { ContactBand } from "@/components/store/Footer";
import { ProductCard } from "@/components/store/ProductCard";
import { getBrand, listProducts } from "@/lib/catalog";
import { tx } from "@/lib/i18n";
import { getDict } from "@/lib/region";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const b = await getBrand((await params).slug);
  return b ? { title: b.name, description: b.story.en } : {};
}

export default async function BrandPage({ params }: { params: Promise<{ slug: string }> }) {
  const b = await getBrand((await params).slug);
  if (!b || !b.active) notFound();
  const { region, t } = await getDict();
  const items = await listProducts({ brand: b.slug });

  return (
    <>
      <section className={b.own ? "bg-bark text-cream" : "border-b border-linen bg-sand/60"}>
        <div className="container-x py-16 md:py-20">
          <Link href="/brands" className={`text-sm ${b.own ? "text-clay hover:text-cream" : "text-muted hover:text-bark"}`}>← {t.brands}</Link>
          <div className="mt-6 flex items-center gap-5">
            {b.own ? (
              <BeanMark className="h-20 w-16 text-ochre" />
            ) : (
              <span className="grid h-16 w-16 place-items-center rounded-full font-logo text-2xl text-cream" style={{ background: b.color }}>{b.name[0]}</span>
            )}
            <div>
              <h1 className={`text-5xl md:text-6xl ${b.own ? "font-logo tracking-wide" : "font-display text-bark"}`}>{b.name}</h1>
              <p className={`mt-1 text-xs uppercase tracking-[0.25em] ${b.own ? "text-clay" : "text-muted"}`}>
                {t.basedIn} {b.city}{b.since ? ` · ${t.since} ${b.since}` : ""}
              </p>
            </div>
          </div>
          <p className={`mt-8 max-w-2xl font-display text-2xl leading-snug md:text-3xl ${b.own ? "text-linen" : "text-bark"}`}>{tx(b.tagline, region)}</p>
          <p className={`mt-4 max-w-2xl leading-relaxed ${b.own ? "text-linen/80" : "text-muted"}`}>{tx(b.story, region)}</p>
        </div>
      </section>
      <section className="container-x py-14">
        <p className="mb-8 text-sm text-muted">{t.coffees(items.length)}</p>
        <div className="grid grid-cols-2 gap-x-4 gap-y-12 md:grid-cols-3 md:gap-x-6 lg:grid-cols-4">
          {items.map((p) => (
            <ProductCard key={p.slug} p={p} region={region} />
          ))}
        </div>
      </section>
      <ContactBand />
    </>
  );
}
