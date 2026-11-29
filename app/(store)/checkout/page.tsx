"use client";
import Link from "next/link";
import { useState } from "react";
import { ItemThumb } from "@/components/store/CartDrawer";
import { useCart } from "@/components/store/cart";
import { WhatsAppIcon } from "@/components/store/Icons";
import { useRegion } from "@/components/store/region";
import { formatAmount, grams, money } from "@/lib/format";
import { SITE, waLink } from "@/lib/site";

function orderNumber() {
  const d = new Date();
  const ymd = `${String(d.getFullYear()).slice(2)}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}`;
  return `AK-${ymd}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
}

/**
 * Checkout without a backend yet: the order is composed into a WhatsApp message to the shop.
 * Indonesia → bank transfer after shipping is confirmed. Worldwide → shipping quote + PayPal/card link.
 */
export default function CheckoutPage() {
  const { items, subtotal, ready, clear } = useCart();
  const { region, t } = useRegion();
  const [sent, setSent] = useState<{ number: string; link: string } | null>(null);
  const id = region === "id";
  const freeShip = id && subtotal.idr >= SITE.freeShippingIdr;
  const shippingText = id ? (freeShip ? t.shippingFree : t.shippingLater) : t.shippingIntl;

  if (sent) {
    return (
      <section className="container-x max-w-2xl py-20 text-center">
        <p className="eyebrow mb-3">{t.orderNumber} · {sent.number}</p>
        <h1 className="font-display text-5xl text-bark">{t.orderSent}</h1>
        <p className="mx-auto mt-4 max-w-md text-muted">{t.orderNext}</p>
        {id && (
          <div className="mx-auto mt-8 max-w-sm space-y-3 text-left">
            {SITE.banks.map((b) => (
              <div key={b.bank} className="rounded-2xl border border-linen bg-white/60 p-4">
                <p className="text-xs uppercase tracking-wider text-muted">{b.bank}</p>
                <p className="font-display text-2xl text-bark">{b.number}</p>
                <p className="text-sm text-muted">a.n. {b.holder}</p>
              </div>
            ))}
          </div>
        )}
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <a href={sent.link} target="_blank" rel="noreferrer" className="btn-primary"><WhatsAppIcon /> {t.openWhatsapp}</a>
          <Link href="/shop" className="btn-outline">{t.keepShopping}</Link>
        </div>
      </section>
    );
  }

  if (ready && items.length === 0) {
    return (
      <section className="container-x py-24 text-center">
        <p className="font-display text-2xl italic text-muted">{t.emptyBag}</p>
        <Link href="/shop" className="btn-primary mt-6">{t.browse}</Link>
      </section>
    );
  }

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    const number = orderNumber();
    const lines = items.map((i) => `• ${i.qty}× ${i.brand} — ${i.name} (${grams(i.grams)}, ${t[i.grind]}) = ${money({ idr: i.price.idr * i.qty, usd: i.price.usd * i.qty }, region)}`);
    const msg = [
      `${id ? "Halo Akar Coffee, saya mau pesan" : "Hi Akar Coffee, I'd like to order"} — ${number}`,
      "",
      ...lines,
      "",
      `${t.subtotal}: ${formatAmount(id ? subtotal.idr : subtotal.usd, region)}`,
      `${t.shipping}: ${shippingText}`,
      "",
      `${t.fullName}: ${f.name}`,
      `${t.phone}: ${f.phone}`,
      f.email && `${t.email}: ${f.email}`,
      `${t.address}: ${f.address}`,
      [f.city, f.state, f.postal].filter(Boolean).join(", "),
      !id && `${t.country}: ${f.country}`,
      f.notes && `${t.notes}: ${f.notes}`,
    ]
      .filter((l) => l !== false && l !== undefined)
      .join("\n");
    const link = waLink(msg);
    window.open(link, "_blank", "noopener");
    clear();
    setSent({ number, link });
  }

  return (
    <section className="container-x py-14">
      <h1 className="mb-3 font-display text-5xl text-bark">{t.checkout}</h1>
      <p className="mb-10 max-w-2xl text-sm text-muted">{t.orderHow}</p>
      <form onSubmit={submit} className="grid gap-10 lg:grid-cols-[1fr_380px]">
        <div className="space-y-8">
          <fieldset className="space-y-4">
            <legend className="mb-4 font-display text-2xl text-bark">{t.contact}</legend>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="label" htmlFor="name">{t.fullName} *</label>
                <input id="name" name="name" required className="field" autoComplete="name" />
              </div>
              <div>
                <label className="label" htmlFor="phone">{t.phone} *</label>
                <input id="phone" name="phone" required inputMode="tel" className="field" placeholder={id ? "08xxxxxxxxxx" : "+1 555 000 0000"} autoComplete="tel" />
              </div>
            </div>
            <div>
              <label className="label" htmlFor="email">{t.email}{id ? "" : " *"}</label>
              <input id="email" name="email" type="email" required={!id} className="field" autoComplete="email" />
            </div>
          </fieldset>
          <fieldset className="space-y-4">
            <legend className="mb-4 font-display text-2xl text-bark">{t.address}</legend>
            {!id && (
              <div>
                <label className="label" htmlFor="country">{t.country} *</label>
                <input id="country" name="country" required className="field" autoComplete="country-name" />
              </div>
            )}
            <div>
              <label className="label" htmlFor="address">{t.address} *</label>
              <textarea id="address" name="address" required rows={3} className="field" placeholder={t.addressPh} autoComplete="street-address" />
            </div>
            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label className="label" htmlFor="city">{t.city} *</label>
                <input id="city" name="city" required className="field" autoComplete="address-level2" />
              </div>
              <div>
                <label className="label" htmlFor="state">{t.state}</label>
                <input id="state" name="state" className="field" autoComplete="address-level1" />
              </div>
              <div>
                <label className="label" htmlFor="postal">{t.postal}</label>
                <input id="postal" name="postal" className="field" autoComplete="postal-code" />
              </div>
            </div>
            <div>
              <label className="label" htmlFor="notes">{t.notes}</label>
              <input id="notes" name="notes" className="field" />
            </div>
          </fieldset>
        </div>

        <aside className="h-fit space-y-5 rounded-2xl bg-sand p-6 lg:sticky lg:top-28">
          <ul className="space-y-4">
            {items.map((it) => (
              <li key={it.id} className="flex gap-3">
                <ItemThumb it={it} className="h-16 w-14" />
                <div className="flex-1 text-sm">
                  <p className="font-medium text-bark">{it.qty}× {it.name}</p>
                  <p className="text-xs text-muted">{it.brand} · {grams(it.grams)} · {t[it.grind]}</p>
                </div>
                <p className="text-sm">{money({ idr: it.price.idr * it.qty, usd: it.price.usd * it.qty }, region)}</p>
              </li>
            ))}
          </ul>
          <div className="space-y-2 border-t border-linen pt-4 text-sm">
            <div className="flex justify-between"><span className="text-muted">{t.subtotal}</span><span>{money(subtotal, region)}</span></div>
            <div className="flex justify-between"><span className="text-muted">{t.shipping}</span><span>{shippingText}</span></div>
            <div className="flex justify-between border-t border-linen pt-2 text-base font-medium text-bark"><span>{t.total}</span><span>{money(subtotal, region)}{freeShip || !ready ? "" : " +"}</span></div>
          </div>
          <button className="btn-primary w-full" disabled={!ready}><WhatsAppIcon /> {t.placeOrder}</button>
        </aside>
      </form>
    </section>
  );
}
