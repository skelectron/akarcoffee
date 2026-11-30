"use server";
import { cookies } from "next/headers";
import { run } from "@/lib/db";
import { REGION_COOKIE, type Region } from "@/lib/i18n";
import { createOrder, orderPath } from "@/lib/orders";
import { getRegion } from "@/lib/region";
import { quoteInternational, type ShipQuote } from "@/lib/shipping";

export async function setRegion(region: Region) {
  if (region !== "id" && region !== "intl") return;
  (await cookies()).set(REGION_COOKIE, region, { path: "/", sameSite: "lax", maxAge: 60 * 60 * 24 * 365 });
}

const clean = (s: unknown, max = 300) => String(s ?? "").trim().slice(0, max);
type Line = { variantId: number; qty: number; grind: string };

/** Worldwide checkout: shipping options for a country and cart, from the rate table. */
export async function getShippingOptions(country: string, items: { variantId: number; qty: number }[]): Promise<ShipQuote> {
  return quoteInternational(clean(country, 2), (items ?? []).slice(0, 50).map((i) => ({ variantId: Number(i.variantId), qty: Number(i.qty) })));
}

export type PlaceOrderResult = { ok: true; number: string; path: string } | { ok: false; error: string };

/** Website checkout: prices, stock and shipping come from the database; the order is saved and stock reserved. */
export async function placeOrder(input: {
  items: Line[];
  customer: { name: string; phone: string; email?: string; address: string; city: string; state?: string; postalCode?: string; country?: string };
  notes?: string;
  countryCode?: string;
  shippingService?: string;
}): Promise<PlaceOrderResult> {
  const region = await getRegion();
  const c = input.customer;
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
  if (!id && ((!customer.country && !input.countryCode) || !customer.email)) return { ok: false, error: "Please fill in your email and country." };
  try {
    const o = await createOrder({
      channel: "website",
      region,
      customer,
      items: input.items,
      notes: clean(input.notes, 500),
      countryCode: id ? undefined : clean(input.countryCode, 2) || undefined,
      shippingService: id ? undefined : clean(input.shippingService, 20) || undefined,
      user: "Pembeli (website)",
    });
    return { ok: true, number: o.number, path: orderPath(o) };
  } catch (e) {
    return { ok: false, error: (e as Error).message };
  }
}

export type InquiryResult = { ok: true; id: number } | { ok: false; error: string };

/** Wholesale quote request (green-bean sacks, roasted coffee in bulk). Saved for the back office. */
export async function submitInquiry(input: {
  name: string; company?: string; email?: string; phone?: string; country?: string; terms?: string; message?: string;
  items: { productId: number; name: string; kg: number }[];
}): Promise<InquiryResult> {
  const region = await getRegion();
  const id = region === "id";
  const name = clean(input.name, 120);
  const email = clean(input.email, 160);
  const phone = clean(input.phone, 40);
  if (!name || (!email && !phone)) return { ok: false, error: id ? "Isi nama dan email atau nomor WhatsApp." : "Please add your name and an email or phone number." };
  const items = (input.items ?? [])
    .slice(0, 30)
    .map((i) => ({ productId: Number(i.productId) || 0, name: clean(i.name, 120), kg: Math.max(0, Math.round(Number(i.kg) || 0)) }))
    .filter((i) => i.name && i.kg > 0);
  const message = clean(input.message, 2000);
  if (!items.length && !message) return { ok: false, error: id ? "Pilih lot dan jumlah kg, atau tulis pesan." : "Choose a lot and quantity, or write a message." };
  const { id: inquiryId } = await run(
    "INSERT INTO wholesale_inquiries(name, company, email, phone, country, terms, items, message, region) VALUES(?, ?, ?, ?, ?, ?, ?, ?, ?)",
    name, clean(input.company, 160) || null, email || null, phone || null, clean(input.country, 80) || null, clean(input.terms, 40) || null,
    JSON.stringify(items), message || null, region,
  );
  return { ok: true, id: inquiryId };
}
