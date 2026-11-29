import Link from "next/link";
import { getDict } from "@/lib/region";
import { waLink } from "@/lib/site";
import { getSite } from "@/lib/site-server";
import { BeanMark } from "../Logo";
import { WhatsAppIcon } from "./Icons";

const PAY_ID = ["BCA", "Mandiri", "BNI", "BRI", "QRIS", "GoPay", "OVO"];
const PAY_INTL = ["PayPal", "Visa", "Mastercard", "Wise"];

export async function ContactBand() {
  const [{ t }, site] = await Promise.all([getDict(), getSite()]);
  return (
    <section className="border-t border-linen bg-sand">
      <div className="container-x flex flex-col items-center justify-between gap-6 py-14 text-center md:flex-row md:text-left">
        <div>
          <p className="eyebrow mb-2">{t.helpEyebrow}</p>
          <h2 className="font-display text-4xl text-bark">{t.helpTitle}</h2>
          <p className="mt-2 text-muted">{t.helpText}</p>
        </div>
        <a href={waLink(site.whatsapp)} target="_blank" rel="noreferrer" className="btn-primary">
          <WhatsAppIcon /> {t.whatsappUs}
        </a>
      </div>
    </section>
  );
}

export async function Footer() {
  const [{ region, t }, site] = await Promise.all([getDict(), getSite()]);
  return (
    <footer className="bg-ink text-linen">
      <div className="container-x grid gap-10 py-14 md:grid-cols-4">
        <div className="md:col-span-2">
          <div className="flex items-center gap-3">
            <BeanMark className="h-12 w-10 text-ochre" />
            <span className="font-logo text-2xl tracking-wide text-cream">Akar Coffee</span>
          </div>
          <p className="mt-4 max-w-sm font-display text-xl italic text-clay">
            {t.heroTitle1} {t.heroTitle2}
          </p>
        </div>
        <div>
          <h3 className="mb-4 text-xs uppercase tracking-[0.25em] text-clay">{t.shop}</h3>
          <ul className="space-y-2 text-sm">
            <li><Link href="/shop" className="hover:text-cream">{t.allCoffee}</Link></li>
            <li><Link href="/brands/akar-coffee" className="hover:text-cream">{t.ourCoffee}</Link></li>
            <li><Link href="/brands" className="hover:text-cream">{t.brands}</Link></li>
            <li><Link href="/wholesale" className="hover:text-cream">{t.wholesale}</Link></li>
            <li><Link href="/about" className="hover:text-cream">{t.about}</Link></li>
          </ul>
        </div>
        <div>
          <h3 className="mb-4 text-xs uppercase tracking-[0.25em] text-clay">{t.contact}</h3>
          <ul className="space-y-2 text-sm">
            <li><a href={`mailto:${site.email}`} className="hover:text-cream">{site.email}</a></li>
            <li><a href={waLink(site.whatsapp)} target="_blank" rel="noreferrer" className="hover:text-cream">WhatsApp</a></li>
            <li><a href={site.instagram} target="_blank" rel="noreferrer" className="hover:text-cream">Instagram</a></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="container-x flex flex-col gap-4 py-6 md:flex-row md:items-center md:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            {(region === "id" ? PAY_ID : PAY_INTL).map((p) => (
              <span key={p} className="rounded border border-white/15 px-2 py-0.5 text-[11px] tracking-wide text-linen/80">{p}</span>
            ))}
          </div>
          <p className="text-xs text-clay">© {new Date().getFullYear()} Akar Coffee · Indonesia</p>
        </div>
      </div>
    </footer>
  );
}
