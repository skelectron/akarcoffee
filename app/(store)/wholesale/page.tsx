import { BeanIcon, FlameIcon, GlobeIcon, WhatsAppIcon } from "@/components/store/Icons";
import { getDict } from "@/lib/region";
import { waLink } from "@/lib/site";
import { getSite } from "@/lib/site-server";

export const metadata = { title: "Wholesale" };

export default async function WholesalePage() {
  const [{ t }, site] = await Promise.all([getDict(), getSite()]);
  const cards = [
    { icon: <FlameIcon />, t: t.ws1t, d: t.ws1d },
    { icon: <BeanIcon />, t: t.ws2t, d: t.ws2d },
    { icon: <GlobeIcon />, t: t.ws3t, d: t.ws3d },
  ];
  return (
    <>
      <section className="container-x py-16 md:py-20">
        <p className="eyebrow mb-3">{t.wsEyebrow}</p>
        <h1 className="max-w-3xl font-display text-5xl leading-tight text-bark md:text-6xl">{t.wsTitle}</h1>
        <p className="mt-6 max-w-2xl text-lg leading-relaxed text-muted">{t.wsText}</p>
        <div className="mt-12 grid gap-5 md:grid-cols-3">
          {cards.map((c) => (
            <div key={c.t} className="rounded-2xl border border-linen bg-white/40 p-7">
              <span className="grid h-11 w-11 place-items-center rounded-full bg-sand text-ochre">{c.icon}</span>
              <h2 className="mt-5 font-display text-2xl text-bark">{c.t}</h2>
              <p className="mt-2 text-sm leading-relaxed text-muted">{c.d}</p>
            </div>
          ))}
        </div>
      </section>
      <section className="bg-bark text-cream">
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
