"use client";
import Link from "next/link";
import { ItemThumb, QtyStepper } from "@/components/store/CartDrawer";
import { useCart } from "@/components/store/cart";
import { useRegion } from "@/components/store/region";
import { grams, money } from "@/lib/format";

export default function CartPage() {
  const { items, subtotal, ready, setQty, remove } = useCart();
  const { region, t, shippingNote } = useRegion();

  if (ready && items.length === 0) {
    return (
      <section className="container-x py-24 text-center">
        <p className="font-display text-2xl italic text-muted">{t.emptyBag}</p>
        <Link href="/shop" className="btn-primary mt-6">{t.browse}</Link>
      </section>
    );
  }

  return (
    <section className="container-x py-14">
      <h1 className="mb-10 font-display text-5xl text-bark">{t.cart}</h1>
      <div className="grid gap-10 lg:grid-cols-[1fr_360px]">
        <ul className="divide-y divide-linen border-y border-linen">
          {items.map((it) => (
            <li key={it.id} className="flex gap-5 py-6">
              <Link href={`/shop/${it.slug}`}>
                <ItemThumb it={it} className="h-32 w-28" />
              </Link>
              <div className="flex flex-1 flex-col">
                <div className="flex justify-between gap-3">
                  <div>
                    <p className="text-[11px] uppercase tracking-wider text-ochre">{it.brand}</p>
                    <Link href={`/shop/${it.slug}`} className="font-display text-2xl text-bark hover:text-ochre">{it.name}</Link>
                    <p className="text-sm text-muted">{grams(it.grams)} · {t[it.grind]}</p>
                  </div>
                  <p className="font-medium">{money({ idr: it.price.idr * it.qty, usd: it.price.usd * it.qty }, region)}</p>
                </div>
                <div className="mt-auto flex items-center gap-4 pt-3">
                  <QtyStepper value={it.qty} max={it.maxQty} onChange={(n) => setQty(it.id, n)} />
                  <button onClick={() => remove(it.id)} className="text-sm text-muted underline hover:text-bark">{t.remove}</button>
                </div>
              </div>
            </li>
          ))}
        </ul>
        <aside className="h-fit space-y-4 rounded-2xl bg-sand p-6">
          <div className="flex justify-between">
            <span className="text-muted">{t.subtotal}</span>
            <span className="font-medium">{money(subtotal, region)}</span>
          </div>
          <p className="text-xs text-muted">{shippingNote}</p>
          <Link href="/checkout" className="btn-primary w-full">{t.checkout}</Link>
          <Link href="/shop" className="btn-ghost w-full">{t.keepShopping}</Link>
        </aside>
      </div>
    </section>
  );
}
