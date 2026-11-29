"use client";
import Link from "next/link";
import { grams, money } from "@/lib/format";
import { BagArt } from "./BagArt";
import { useCart, type CartItem } from "./cart";
import { CloseIcon } from "./Icons";
import { useRegion } from "./region";

export function QtyStepper({ value, max, onChange }: { value: number; max: number; onChange: (n: number) => void }) {
  return (
    <div className="inline-flex items-center rounded-full border border-linen">
      <button className="px-3 py-1 text-bark disabled:opacity-30" disabled={value <= 1} onClick={() => onChange(value - 1)} aria-label="−">
        −
      </button>
      <span className="w-7 text-center text-sm tabular-nums">{value}</span>
      <button className="px-3 py-1 text-bark disabled:opacity-30" disabled={value >= max} onClick={() => onChange(value + 1)} aria-label="+">
        +
      </button>
    </div>
  );
}

export function ItemThumb({ it, className = "h-24 w-20" }: { it: CartItem; className?: string }) {
  return (
    <div className={`grid shrink-0 place-items-center overflow-hidden rounded-lg bg-sand ${className}`}>
      <BagArt name={it.name} brand={it.brand} color={it.brandColor} roast={it.roast} origin={it.origin} own={it.own} className="h-[88%]" />
    </div>
  );
}

export function CartDrawer() {
  const { items, subtotal, drawerOpen, setDrawerOpen, setQty, remove } = useCart();
  const { region, t, shippingNote } = useRegion();
  if (!drawerOpen) return null;
  return (
    <div className="fixed inset-0 z-50">
      <div className="absolute inset-0 bg-ink/40" onClick={() => setDrawerOpen(false)} />
      <aside className="absolute inset-y-0 right-0 flex w-full max-w-md flex-col bg-cream shadow-2xl">
        <div className="flex items-center justify-between border-b border-linen px-6 py-5">
          <h2 className="font-display text-2xl text-bark">{t.cart}</h2>
          <button onClick={() => setDrawerOpen(false)} aria-label={t.close} className="text-bark">
            <CloseIcon />
          </button>
        </div>
        {items.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-4 p-8 text-center">
            <p className="font-display text-xl italic text-muted">{t.emptyBag}</p>
            <Link href="/shop" onClick={() => setDrawerOpen(false)} className="btn-outline">{t.browse}</Link>
          </div>
        ) : (
          <>
            <ul className="flex-1 divide-y divide-linen overflow-y-auto px-6">
              {items.map((it) => (
                <li key={it.id} className="flex gap-4 py-5">
                  <ItemThumb it={it} />
                  <div className="flex flex-1 flex-col">
                    <div className="flex justify-between gap-2">
                      <div>
                        <p className="text-[11px] uppercase tracking-wider text-muted">{it.brand}</p>
                        <p className="font-medium text-bark">{it.name}</p>
                        <p className="text-xs text-muted">{grams(it.grams)} · {t[it.grind]}</p>
                      </div>
                      <button onClick={() => remove(it.id)} className="self-start text-xs text-muted underline hover:text-bark">{t.remove}</button>
                    </div>
                    <div className="mt-auto flex items-center justify-between pt-2">
                      <QtyStepper value={it.qty} max={it.maxQty} onChange={(n) => setQty(it.id, n)} />
                      <span className="text-sm font-medium">{money({ idr: it.price.idr * it.qty, usd: it.price.usd * it.qty }, region)}</span>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
            <div className="space-y-4 border-t border-linen px-6 py-5">
              <div className="flex justify-between text-sm">
                <span className="text-muted">{t.subtotal}</span>
                <span className="font-medium">{money(subtotal, region)}</span>
              </div>
              <p className="text-xs text-muted">{shippingNote}</p>
              <Link href="/checkout" onClick={() => setDrawerOpen(false)} className="btn-primary w-full">{t.checkout}</Link>
              <Link href="/cart" onClick={() => setDrawerOpen(false)} className="btn-ghost w-full">{t.viewBag}</Link>
            </div>
          </>
        )}
      </aside>
    </div>
  );
}
