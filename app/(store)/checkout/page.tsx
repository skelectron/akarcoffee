"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { placeOrder } from "../actions";
import { ItemThumb } from "@/components/store/CartDrawer";
import { useCart } from "@/components/store/cart";
import { WhatsAppIcon } from "@/components/store/Icons";
import { useRegion } from "@/components/store/region";
import { grams, money } from "@/lib/format";

/**
 * Checkout: the order is saved (prices + stock checked on the server), then the buyer lands on their
 * order page with bank details / shipping status and a button to send the order on WhatsApp.
 */
export default function CheckoutPage() {
  const { items, subtotal, ready, clear } = useCart();
  const { region, t, site } = useRegion();
  const router = useRouter();
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  const id = region === "id";
  const freeShip = id && site.freeShippingIdr > 0 && subtotal.idr >= site.freeShippingIdr;
  const shippingText = id ? (freeShip ? t.shippingFree : t.shippingLater) : t.shippingIntl;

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
    setError("");
    start(async () => {
      const r = await placeOrder({
        items: items.map((i) => ({ variantId: i.variantId, qty: i.qty, grind: i.grind })),
        customer: { name: f.name, phone: f.phone, email: f.email, address: f.address, city: f.city, state: f.state, postalCode: f.postal, country: f.country },
        notes: f.notes,
      });
      if (!r.ok) return setError(r.error);
      clear();
      router.push(r.path + "&new=1");
    });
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
          {error && <p className="rounded-xl bg-red-50 p-3 text-sm text-red-800">{error}</p>}
          <button className="btn-primary w-full" disabled={!ready || pending}><WhatsAppIcon /> {pending ? "…" : t.placeOrder}</button>
        </aside>
      </form>
    </section>
  );
}
