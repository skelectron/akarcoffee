import "server-only";
import { createHmac } from "node:crypto";
import { GRINDS, type Grind, type Roast } from "./coffee";
import { all, get, run, tx } from "./db";
import { env } from "./env";
import type { Region } from "./i18n";
import { countryName, isCountry } from "./countries";
import { pickShipping } from "./shipping";
import { getSite } from "./site-server";
import { moveStock } from "./stock";

export type OrderStatus = "pending" | "confirmed" | "shipped" | "completed" | "cancelled";
export const STATUS_LABEL: Record<OrderStatus, string> = {
  pending: "Baru",
  confirmed: "Diproses",
  shipped: "Dikirim",
  completed: "Selesai",
  cancelled: "Dibatalkan",
};
export const CHANNEL_LABEL: Record<string, string> = { website: "Website", manual: "Manual", etsy: "Etsy" };

export type Order = {
  id: number; number: string; channel: string; region: Region; currency: "IDR" | "USD";
  customer_name: string; phone: string | null; email: string | null; address: string | null; city: string | null;
  state: string | null; postal_code: string | null; country: string | null; notes: string | null;
  status: OrderStatus; payment_status: "unpaid" | "paid"; payment_method: string | null;
  subtotal: number; shipping: number; shipping_set: number; discount: number; total: number;
  country_code: string | null; shipping_service: string | null; shipping_grams: number | null;
  courier: string | null; tracking_number: string | null; created_by: string | null;
  created_at: string; paid_at: string | null; shipped_at: string | null; completed_at: string | null; cancelled_at: string | null;
};
export type OrderItem = {
  id: number; order_id: number; variant_id: number | null; product_id: number | null; brand_id: number | null; name: string; brand_name: string;
  sku: string | null; grams: number; grind: Grind; qty: number; price: number; cost_idr: number; supply_mode: string; commission_pct: number;
};
/** Extra fields for drawing the bag illustration next to an order line. */
export type ItemArt = { color: string; own: number; roast: Roast; origin: string };
export type OrderEvent ={ id: number; type: string; note: string | null; user_name: string | null; created_at: string };

const NOW = `to_char(now() AT TIME ZONE 'Asia/Jakarta', 'YYYY-MM-DD HH24:MI:SS')`;
const round2 = (n: number) => Math.round(n * 100) / 100;

// ---------- buyer link ----------

/** Short signature so only someone with the link can view the order page. */
export function orderToken(id: number) {
  return createHmac("sha256", env("SESSION_SECRET") || "dev-only-secret-change-me").update(`order:${id}`).digest("base64url").slice(0, 16);
}
export const orderPath = (o: { id: number; number: string }) => `/order/${o.number}?k=${orderToken(o.id)}`;

// ---------- reads ----------

export async function getOrder(id: number) {
  const order = await get<Order>("SELECT * FROM orders WHERE id = ?", id);
  if (!order) return null;
  const [items, events] = await Promise.all([
    all<OrderItem & ItemArt>(
      `SELECT i.*, COALESCE(b.color, '#7a5a3a') AS color, COALESCE(b.own, 0) AS own, COALESCE(p.roast, 'medium') AS roast, COALESCE(p.origin, '') AS origin
       FROM order_items i LEFT JOIN products p ON p.id = i.product_id LEFT JOIN brands b ON b.id = i.brand_id WHERE i.order_id = ? ORDER BY i.id`,
      id,
    ),
    all<OrderEvent>("SELECT id, type, note, user_name, created_at FROM order_events WHERE order_id = ? ORDER BY id", id),
  ]);
  return { order, items, events };
}

export async function getOrderByNumber(number: string) {
  const o = await get<{ id: number }>("SELECT id FROM orders WHERE number = ?", number);
  return o ? getOrder(o.id) : null;
}

export async function logEvent(orderId: number, type: string, note: string | null, user: string) {
  await run("INSERT INTO order_events(order_id, type, note, user_name) VALUES(?, ?, ?, ?)", orderId, type, note, user);
}

// ---------- create ----------

export type NewOrder = {
  channel: "website" | "manual" | "etsy";
  region: Region;
  customer: { name: string; phone?: string; email?: string; address?: string; city?: string; state?: string; postalCode?: string; country?: string };
  items: { variantId: number; qty: number; grind: string }[];
  notes?: string;
  /** worldwide: ISO-2 country and chosen service; the price is recomputed from the rate table */
  countryCode?: string;
  shippingService?: string;
  /** manual orders: known shipping cost and discount, in the order currency */
  shipping?: number | null;
  discount?: number;
  paid?: boolean;
  paymentMethod?: string;
  user: string;
};

/**
 * Creates an order with prices from the database and reserves the stock.
 * Throws a readable error when something is unavailable or out of stock.
 */
export async function createOrder(input: NewOrder): Promise<{ id: number; number: string }> {
  const currency = input.region === "id" ? "IDR" : "USD";
  const lines = input.items.filter((i) => Number.isInteger(i.variantId) && Number.isInteger(i.qty) && i.qty > 0 && i.qty <= 100);
  if (!lines.length) throw new Error("Keranjang kosong / cart is empty");
  const site = await getSite();
  const countryCode = currency === "USD" && input.countryCode && isCountry(input.countryCode) ? input.countryCode.toUpperCase() : null;
  // international rate from the table (null → shipping is confirmed by hand later)
  const ship = countryCode && input.shippingService && input.shipping == null ? await pickShipping(countryCode, input.shippingService, lines) : null;
  if (input.channel === "website" && input.shippingService && !ship) throw new Error("Shipping option is no longer available — please choose again");

  return tx(async () => {
    const rows: Omit<OrderItem, "id" | "order_id">[] = [];
    for (const l of lines) {
      const v = await get<{
        id: number; sku: string; grams: number; stock: number; price_idr: number; price_usd: number; cost_idr: number; active: number;
        product_id: number; name: string; brand_id: number; brand_name: string; supply_mode: string; commission_pct: number; kind: string;
      }>(
        `SELECT v.id, v.sku, v.grams, v.stock, v.price_idr, v.price_usd::float AS price_usd, v.cost_idr, v.active * p.active * b.active AS active,
                p.id AS product_id, p.name, p.kind, b.id AS brand_id, b.name AS brand_name,
                COALESCE(p.supply_mode, b.supply_mode) AS supply_mode, b.commission_pct
         FROM variants v JOIN products p ON p.id = v.product_id JOIN brands b ON b.id = p.brand_id
         WHERE v.id = ? FOR UPDATE OF v`,
        l.variantId,
      );
      if (!v || (!v.active && input.channel === "website")) throw new Error("Ada produk yang sudah tidak tersedia / an item is no longer available");
      const already = rows.filter((r) => r.variant_id === v.id).reduce((n, r) => n + r.qty, 0);
      if (v.stock < already + l.qty) throw new Error(`Stok ${v.name} ${v.grams} g tinggal ${v.stock} / only ${v.stock} left`);
      rows.push({
        variant_id: v.id, product_id: v.product_id, brand_id: v.brand_id, name: v.name, brand_name: v.brand_name, sku: v.sku, grams: v.grams,
        grind: v.kind !== "green" && (GRINDS as readonly string[]).includes(l.grind) ? (l.grind as Grind) : "whole", qty: l.qty,
        price: currency === "IDR" ? v.price_idr : round2(Number(v.price_usd)),
        cost_idr: v.cost_idr, supply_mode: v.supply_mode, commission_pct: Number(v.commission_pct),
      });
    }
    const subtotal = round2(rows.reduce((n, r) => n + r.price * r.qty, 0));
    // website: free domestic shipping above the threshold; otherwise shipping is confirmed later
    let shipping = 0;
    let shippingSet = 0;
    if (input.shipping != null) [shipping, shippingSet] = [round2(input.shipping), 1];
    else if (ship) [shipping, shippingSet] = [ship.price, 1];
    else if (currency === "IDR" && site.freeShippingIdr > 0 && subtotal >= site.freeShippingIdr) shippingSet = 1;
    const discount = round2(Math.min(input.discount ?? 0, subtotal));
    const c = input.customer;

    const tmp = `TMP-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const { id } = await run(
      `INSERT INTO orders(number, channel, region, currency, customer_name, phone, email, address, city, state, postal_code, country, notes,
         subtotal, shipping, shipping_set, discount, total, created_by, payment_method, country_code, shipping_service, shipping_grams)
       VALUES(?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      tmp, input.channel, input.region, currency, c.name, c.phone || null, c.email || null, c.address || null, c.city || null, c.state || null,
      c.postalCode || null, input.region === "id" ? "Indonesia" : (countryCode && countryName(countryCode)) || c.country || null, input.notes || null,
      subtotal, shipping, shippingSet, discount, round2(subtotal + shipping - discount), input.user,
      input.paymentMethod || (currency === "IDR" ? "Transfer bank" : "PayPal / kartu"),
      countryCode, ship?.code ?? null, ship?.grams ?? null,
    );
    const d = (await get<{ d: string }>(`SELECT to_char(now() AT TIME ZONE 'Asia/Jakarta', 'YYMMDD') AS d`))!.d;
    const number = `AK${d}-${String(id).padStart(4, "0")}`;
    await run("UPDATE orders SET number = ? WHERE id = ?", number, id);

    for (const r of rows) {
      await run(
        `INSERT INTO order_items(order_id, variant_id, product_id, brand_id, name, brand_name, sku, grams, grind, qty, price, cost_idr, supply_mode, commission_pct)
         VALUES(?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        id, r.variant_id, r.product_id, r.brand_id, r.name, r.brand_name, r.sku, r.grams, r.grind, r.qty, r.price, r.cost_idr, r.supply_mode, r.commission_pct,
      );
      await moveStock(r.variant_id!, -r.qty, "sale", number, input.user);
    }
    await logEvent(id, "created", `${CHANNEL_LABEL[input.channel]} · ${currency}${ship ? ` · ${ship.name.en} ${ship.grams} g` : ""}`, input.user);
    if (input.paid) await markPaid(id, input.paymentMethod ?? null, input.user);
    return { id, number };
  });
}

// ---------- status changes ----------

async function load(id: number) {
  const o = await get<Order>("SELECT * FROM orders WHERE id = ? FOR UPDATE", id);
  if (!o) throw new Error("Pesanan tidak ditemukan");
  return o;
}

export async function setShipping(id: number, amount: number, user: string) {
  await tx(async () => {
    const o = await load(id);
    if (o.status === "cancelled" || o.status === "completed") throw new Error("Pesanan sudah ditutup");
    const shipping = round2(Math.max(amount, 0));
    await run("UPDATE orders SET shipping = ?, shipping_set = 1, total = subtotal + ? - discount WHERE id = ?", shipping, shipping, id);
    await logEvent(id, "shipping", `Ongkir ${o.currency} ${shipping}`, user);
  });
}

export async function markPaid(id: number, method: string | null, user: string) {
  await tx(async () => {
    const o = await load(id);
    if (o.status === "cancelled") throw new Error("Pesanan sudah dibatalkan");
    if (o.payment_status === "paid") return;
    await run(
      `UPDATE orders SET payment_status = 'paid', paid_at = ${NOW}, payment_method = COALESCE(?, payment_method),
         status = CASE WHEN status = 'pending' THEN 'confirmed' ELSE status END WHERE id = ?`,
      method || null, id,
    );
    await logEvent(id, "paid", method, user);
  });
}

export async function shipOrder(id: number, courier: string, tracking: string, user: string) {
  await tx(async () => {
    const o = await load(id);
    if (o.status === "cancelled" || o.status === "completed") throw new Error("Pesanan sudah ditutup");
    await run(`UPDATE orders SET status = 'shipped', courier = ?, tracking_number = ?, shipped_at = COALESCE(shipped_at, ${NOW}) WHERE id = ?`, courier || null, tracking || null, id);
    await logEvent(id, "shipped", [courier, tracking].filter(Boolean).join(" · ") || null, user);
  });
}

export async function completeOrder(id: number, user: string) {
  await tx(async () => {
    const o = await load(id);
    if (o.status !== "shipped") throw new Error("Hanya pesanan yang sudah dikirim yang bisa diselesaikan");
    await run(`UPDATE orders SET status = 'completed', completed_at = ${NOW} WHERE id = ?`, id);
    await logEvent(id, "completed", null, user);
  });
}

/** Cancels and puts the reserved stock back. */
export async function cancelOrder(id: number, reason: string, user: string) {
  await tx(async () => {
    const o = await load(id);
    if (o.status === "cancelled") return;
    if (o.status === "shipped" || o.status === "completed") throw new Error("Pesanan sudah dikirim — tidak bisa dibatalkan");
    const items = await all<OrderItem>("SELECT * FROM order_items WHERE order_id = ?", id);
    for (const it of items) if (it.variant_id) await moveStock(it.variant_id, it.qty, "return", `Batal ${o.number}`, user);
    await run(`UPDATE orders SET status = 'cancelled', cancelled_at = ${NOW} WHERE id = ?`, id);
    await logEvent(id, "cancelled", reason || null, user);
  });
}
