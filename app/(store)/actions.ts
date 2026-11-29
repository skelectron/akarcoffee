"use server";
import { cookies } from "next/headers";
import { REGION_COOKIE, type Region } from "@/lib/i18n";
import { createOrder, orderPath } from "@/lib/orders";
import { getRegion } from "@/lib/region";

export async function setRegion(region: Region) {
  if (region !== "id" && region !== "intl") return;
  (await cookies()).set(REGION_COOKIE, region, { path: "/", sameSite: "lax", maxAge: 60 * 60 * 24 * 365 });
}

export type PlaceOrderResult = { ok: true; number: string; path: string } | { ok: false; error: string };

/** Website checkout: prices and stock come from the database; the order is saved and stock reserved. */
export async function placeOrder(input: {
  items: { variantId: number; qty: number; grind: string }[];
  customer: { name: string; phone: string; email?: string; address: string; city: string; state?: string; postalCode?: string; country?: string };
  notes?: string;
}): Promise<PlaceOrderResult> {
  const region = await getRegion();
  const c = input.customer;
  const clean = (s: unknown, max = 300) => String(s ?? "").trim().slice(0, max);
  const customer = {
    name: clean(c.name, 120),
    phone: clean(c.phone, 40),
    email: clean(c.email, 160),
    address: clean(c.address, 500),
    city: clean(c.city, 120),
    state: clean(c.state, 120),
    postalCode: clean(c.postalCode, 20),
    country: clean(c.country, 80),
  };
  const id = region === "id";
  if (!customer.name || !customer.phone || !customer.address || !customer.city)
    return { ok: false, error: id ? "Mohon lengkapi nama, nomor WhatsApp, alamat dan kota." : "Please fill in your name, phone, address and city." };
  if (!id && (!customer.country || !customer.email)) return { ok: false, error: "Please fill in your email and country." };
  try {
    const o = await createOrder({ channel: "website", region, customer, items: input.items, notes: clean(input.notes, 500), user: "Pembeli (website)" });
    return { ok: true, number: o.number, path: orderPath(o) };
  } catch (e) {
    return { ok: false, error: (e as Error).message };
  }
}
