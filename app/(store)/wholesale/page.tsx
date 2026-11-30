import Link from "next/link";
import { BeanIcon, FlameIcon, GlobeIcon, WhatsAppIcon } from "@/components/store/Icons";
import { PrintButton, QuoteForm } from "@/components/store/QuoteForm";
import { listBrands, listGreenLots, listProducts } from "@/lib/catalog";
import { grams, money } from "@/lib/format";
import { tx } from "@/lib/i18n";
import { getDict } from "@/lib/region";
import { waLink } from "@/lib/site";
import { getSite } from "@/lib/site-server";

export const metadata = { title: "Wholesale", description: "Indonesian green coffee and roasted coffee in bulk — offer list and quote requests." };

export default async function WholesalePage({ searchParams }: { searchParams: Promise<{ lot?: string }> }) {
  const [{ region, t }, site, lots, brands, roasted, sp] = await Promise.all([getDict(), getSite(), listGreenLots(), listBrands(), listProducts(), searchParams]);
  const cards = [
    { icon: <FlameIcon />, t: t.ws1t, d: t.ws1d },
    { icon: <BeanIcon />, t: t.ws2t, d: t.ws2d },
    { icon: <GlobeIcon />, t: t.ws3t, d: t.ws3d },
  ];
  const count = (brandId: number) => roasted.filter((p) => p.brand.id === brandId).length;
  const kg = (n: number | null) => (n == null ? "—" : `${n.toLocaleString(region === "id" ? "id-ID" : "en-US")} kg`);

  return (
    <>
      <section className="container-x py-16 md:py-20 print:py-6">
        <p className="eyebrow mb-3">{t.wsEyebrow}</p>
        <h1 className="max-w-3xl font-display text-5xl leading-tight text-bark md:text-6xl print:text-4xl">{t.wsTitle}</h1>
        <p className="mt-6 max-w-2xl text-lg leading-relaxed text-muted print:hidden">{t.wsText}</p>
        <div className="mt-12 grid gap-5 md:grid-cols-3 print:hidden">
          {cards.map((c) => (
            <div key={c.t} className="rounded-2xl border border-linen bg-white/40 p-7">
              <span className="grid h-11 w-11 place-items-center rounded-full bg-sand text-ochre">{c.icon}</span>
              <h2 className="mt-5 font-display text-2xl text-bark">{c.t}</h2>
              <p className="mt-2 text-sm leading-relaxed text-muted">{c.d}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Green bean offer list */}
      {lots.length > 0 && (
        <section id="green" className="scroll-mt-28 border-y border-linen bg-sand/50 print:border-0 print:bg-transparent">
          <div className="container-x py-16 print:py-4">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="eyebrow mb-2">{t.wsGreenEyebrow}</p>
                <h2 className="font-display text-4xl text-bark md:text-5xl">{t.wsGreenTitle}</h2>
                <p className="mt-3 max-w-2xl text-muted">{t.wsGreenText}</p>
              </div>
              <PrintButton label={t.wsPrint} />
            </div>

            <div className="mt-8 overflow-x-auto rounded-2xl border border-linen bg-cream print:overflow-visible print:rounded-none">
              <table className="w-full min-w-[860px] text-left text-sm print:min-w-0 print:text-xs">
                <thead className="border-b border-linen text-xs uppercase tracking-wider text-muted">
                  <tr>
                    <th className="px-4 py-3 font-medium">{t.wsLot}</th>
                    <th className="px-3 py-3 font-medium">{t.process}</th>
                    <th className="px-3 py-3 font-medium">{t.grade}</th>
                    <th className="px-3 py-3 text-right font-medium">{t.moisture}</th>
                    <th className="px-3 py-3 text-right font-medium">{t.cupScore}</th>
                    <th className="px-3 py-3 text-right font-medium">{t.sackPrice}</th>
                    <th className="px-3 py-3 text-right font-medium">{t.available}</th>
                    <th className="px-3 py-3 font-medium">{t.sampleBag}</th>
                    <th className="px-4 py-3 print:hidden" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-linen">
                  {lots.map((p) => {
                    const g = p.green!;
                    const notes = region === "id" ? p.notes.id : p.notes.en;
                    return (
                      <tr key={p.id} className="align-top">
                        <td className="px-4 py-3">
                          <Link href={`/shop/${p.slug}`} className="font-display text-lg leading-tight text-bark hover:text-ochre">{p.name}</Link>
                          <span className="block text-xs text-muted">{p.region}{p.altitude ? ` · ${p.altitude}` : ""}</span>
                          <span className="block text-xs text-muted">{notes.join(" · ")}</span>
                        </td>
                        <td className="px-3 py-3">{p.process}<span className="block text-xs text-muted">{p.varietal}</span></td>
                        <td className="px-3 py-3">{g.grade}{g.screen && <span className="block text-xs text-muted">screen {g.screen}</span>}</td>
                        <td className="px-3 py-3 text-right tabular-nums">{g.moisture != null ? `${g.moisture}%` : "—"}</td>
                        <td className="px-3 py-3 text-right tabular-nums">{g.cup ?? "—"}</td>
                        <td className="px-3 py-3 text-right tabular-nums">
                          {g.bulkPrice ? money(g.bulkPrice, region) : "—"}
                          <span className="block text-xs text-muted">{t.moq} {kg(g.moqKg)}</span>
                        </td>
                        <td className="px-3 py-3 text-right tabular-nums">{kg(g.kgAvailable)}<span className="block text-xs text-muted">{g.crop}</span></td>
                        <td className="px-3 py-3 text-xs">
                          {p.sizes.map((s) => (
                            <span key={s.id} className={`block whitespace-nowrap ${s.stock > 0 ? "" : "text-clay line-through"}`}>
                              {grams(s.grams)} · {money(s.price, region)}
                            </span>
                          ))}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-right print:hidden">
                          <Link href={`/shop/${p.slug}`} className="chip">{t.wsBuySample}</Link>{" "}
                          <Link href={`/wholesale?lot=${p.id}#quote`} scroll={false} className="chip-on">{t.wsQuote}</Link>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <p className="mt-3 text-xs text-muted">{t.wsPriceNote}</p>
          </div>
        </section>
      )}

      {/* Roasted coffee in bulk */}
      <section className="container-x py-16 print:hidden">
        <p className="eyebrow mb-2">{t.wsRoastedEyebrow}</p>
        <h2 className="font-display text-4xl text-bark md:text-5xl">{t.wsRoastedTitle}</h2>
        <p className="mt-3 max-w-2xl text-muted">{t.wsRoastedText}</p>
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {brands.map((b) => (
            <Link key={b.id} href={`/brands/${b.slug}`} className="group rounded-2xl border border-linen bg-white/40 p-5 transition hover:bg-white/80">
              <span className="grid h-11 w-11 place-items-center rounded-full font-logo text-lg text-cream" style={{ background: b.color }}>{b.name[0]}</span>
              <h3 className="mt-4 font-display text-xl text-bark group-hover:text-ochre">{b.name}</h3>
              {b.city && <p className="text-xs uppercase tracking-wider text-muted">{b.city}</p>}
              <p className="mt-2 text-sm leading-relaxed text-muted">{tx(b.tagline, region)}</p>
              <p className="mt-3 text-xs text-ochre">{t.coffees(count(b.id))} →</p>
            </Link>
          ))}
        </div>
      </section>

      {/* Quote request */}
      <section id="quote" className="scroll-mt-28 border-t border-linen print:hidden">
        <div className="container-x grid gap-10 py-16 lg:grid-cols-[1fr_1.4fr]">
          <div>
            <h2 className="font-display text-4xl text-bark md:text-5xl">{t.wsFormTitle}</h2>
            <p className="mt-3 max-w-md text-muted">{t.wsFormText}</p>
          </div>
          <QuoteForm
            key={sp.lot ?? ""}
            lots={[
              ...lots.map((p) => ({ id: p.id, name: `${p.name} (${t.greenBeans})` })),
              ...roasted.map((p) => ({ id: p.id, name: `${p.brand.name} — ${p.name}` })),
            ]}
            initialLot={Number(sp.lot) || 0}
          />
        </div>
      </section>

      <section className="bg-bark text-cream print:hidden">
        <div className="container-x flex flex-col items-center justify-between gap-6 py-14 text-center md:flex-row md:text-left">
          <h2 className="font-display text-4xl">{t.wsCta}</h2>
          <div className="flex flex-wrap justify-center gap-3">
            <a href={waLink(site.whatsapp, t.wsTitle)} target="_blank" rel="noreferrer" className="btn bg-cream text-bark hover:bg-sand">
              <WhatsAppIcon /> WhatsApp
            </a>
            <a href={`mailto:${site.email}?subject=Wholesale`} className="btn border border-cream/60 text-cream hover:bg-cream hover:text-bark">
              {site.email}
            </a>
          </div>
        </div>
      </section>
    </>
  );
}
