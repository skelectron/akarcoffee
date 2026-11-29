"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { Grind, Roast } from "@/lib/coffee";
import type { Price } from "@/lib/format";

export type CartItem = {
  /** `${variantId}:${grind}` */
  id: string;
  variantId: number;
  slug: string;
  name: string;
  brand: string;
  brandColor: string;
  own: boolean;
  roast: Roast;
  origin: string;
  grams: number;
  grind: Grind;
  price: Price;
  qty: number;
  maxQty: number;
};

type CartCtx = {
  items: CartItem[];
  count: number;
  subtotal: Price;
  ready: boolean;
  add: (item: CartItem) => void;
  setQty: (id: string, qty: number) => void;
  remove: (id: string) => void;
  clear: () => void;
  drawerOpen: boolean;
  setDrawerOpen: (v: boolean) => void;
};

const Ctx = createContext<CartCtx | null>(null);
const KEY = "akar_cart_v2"; // v2: items carry variantId

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [ready, setReady] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) setItems(JSON.parse(raw));
    } catch {
      /* storage unavailable */
    }
    setReady(true);
  }, []);
  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem(KEY, JSON.stringify(items));
    } catch {
      /* storage unavailable */
    }
  }, [items, ready]);

  const add = useCallback((item: CartItem) => {
    setItems((prev) => {
      const found = prev.find((i) => i.id === item.id);
      if (found) return prev.map((i) => (i.id === item.id ? { ...i, qty: Math.min(i.qty + item.qty, item.maxQty) } : i));
      return [...prev, { ...item, qty: Math.min(item.qty, item.maxQty) }];
    });
    setDrawerOpen(true);
  }, []);
  const setQty = useCallback((id: string, qty: number) => {
    setItems((prev) => prev.map((i) => (i.id === id ? { ...i, qty: Math.max(1, Math.min(qty, i.maxQty)) } : i)));
  }, []);
  const remove = useCallback((id: string) => setItems((prev) => prev.filter((i) => i.id !== id)), []);
  const clear = useCallback(() => setItems([]), []);

  const value = useMemo(
    () => ({
      items,
      count: items.reduce((s, i) => s + i.qty, 0),
      subtotal: {
        idr: items.reduce((s, i) => s + i.qty * i.price.idr, 0),
        usd: Math.round(items.reduce((s, i) => s + i.qty * i.price.usd, 0) * 100) / 100,
      },
      ready,
      add,
      setQty,
      remove,
      clear,
      drawerOpen,
      setDrawerOpen,
    }),
    [items, ready, add, setQty, remove, clear, drawerOpen],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useCart() {
  const c = useContext(Ctx);
  if (!c) throw new Error("useCart must be inside CartProvider");
  return c;
}
