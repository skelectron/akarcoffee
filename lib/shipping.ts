import "server-only";
import { all, get, getSettings } from "./db";
import { isCountry } from "./countries";

/**
 * International shipping from the zone × weight table (/admin/shipping).
 * Chargeable weight = coffee grams × (1 + packaging %) + packaging base grams.
 * No quote (→ shipping confirmed by hand after the order) when the country has no zone, the parcel is heavier
 * than the largest bracket, or the parcel contains green beans (import rules for raw coffee differ per country).
 */

export type ShipOption = { code: string; name: { en: string; id: string }; eta: { en: string; id: string }; price: number };
export type ShipQuote = { grams: number; zone?: string; options: ShipOption[]; reason?: "no-zone" | "too-heavy" | "green" | "empty" };

type Zone = { id: number; name: string; countries: string; sort: number };

export async function packaging() {
  const s = await getSettings();
  return { baseGrams: Number(s.pack_base_grams ?? 200) || 0, pct: Number(s.pack_pct ?? 10) || 0 };
}

export const chargeableGrams = (netGrams: number, pack: { baseGrams: number; pct: number }) =>
  netGrams > 0 ? Math.ceil(netGrams * (1 + pack.pct / 100) + pack.baseGrams) : 0;

/** Zone for an ISO-2 country: an explicit listing wins over the "*" catch-all. */
export async function zoneFor(country: string): Promise<Zone | undefined> {
  const code = country.trim().toUpperCase();
  if (!isCountry(code)) return undefined;
  const zones = await all<Zone>("SELECT * FROM ship_zones ORDER BY sort, id");
  const list = (z: Zone) => z.countries.split(/[\s,]+/).map((c) => c.trim().toUpperCase()).filter(Boolean);
  return zones.find((z) => list(z).includes(code)) ?? zones.find((z) => list(z).includes("*"));
}

/** Quote for a cart. Weights and kinds come from the database, never from the browser. */
export async function quoteInternational(country: string, lines: { variantId: number; qty: number }[]): Promise<ShipQuote> {
  const ids = lines.filter((l) => Number.isInteger(l.variantId) && l.qty > 0).map((l) => l.variantId);
  if (!ids.length) return { grams: 0, options: [], reason: "empty" };
  const rows = await all<{ id: number; grams: number; kind: string }>(
    `SELECT v.id, v.grams, p.kind FROM variants v JOIN products p ON p.id = v.product_id WHERE v.id IN (${ids.map(() => "?").join(", ")})`,
    ...ids,
  );
  const byId = new Map(rows.map((r) => [r.id, r]));
  const net = lines.reduce((n, l) => n + (byId.get(l.variantId)?.grams ?? 0) * Math.min(Math.max(l.qty, 0), 100), 0);
  const grams = chargeableGrams(net, await packaging());
  if (rows.some((r) => r.kind === "green")) return { grams, options: [], reason: "green" };
  return quoteByGrams(country, grams);
}

/** Options for a parcel of this chargeable weight (also used by the admin rate tester). */
export async function quoteByGrams(country: string, grams: number): Promise<ShipQuote> {
  const zone = await zoneFor(country);
  if (!zone) return { grams, options: [], reason: "no-zone" };

  const rates = await all<{ code: string; name_en: string; name_id: string; eta_en: string; eta_id: string; max_grams: number; price_usd: number }>(
    `SELECT s.code, s.name_en, s.name_id, s.eta_en, s.eta_id, r.max_grams, r.price_usd::float AS price_usd
     FROM ship_rates r JOIN ship_services s ON s.id = r.service_id
     WHERE r.zone_id = ? AND s.active = 1 AND r.max_grams >= ?
     ORDER BY s.sort, s.id, r.max_grams`,
    zone.id, grams,
  );
  const options: ShipOption[] = [];
  for (const r of rates) {
    if (options.some((o) => o.code === r.code)) continue; // first (smallest) bracket that fits
    options.push({ code: r.code, name: { en: r.name_en, id: r.name_id }, eta: { en: r.eta_en, id: r.eta_id }, price: Math.round(Number(r.price_usd) * 100) / 100 });
  }
  return { grams, zone: zone.name, options, reason: options.length ? undefined : "too-heavy" };
}

/** The chosen service from a fresh quote, or null when that service is not available. */
export async function pickShipping(country: string, service: string, lines: { variantId: number; qty: number }[]) {
  const q = await quoteInternational(country, lines);
  const opt = q.options.find((o) => o.code === service);
  return opt ? { ...opt, grams: q.grams } : null;
}

export async function serviceName(code: string | null) {
  if (!code) return null;
  return (await get<{ name_en: string }>("SELECT name_en FROM ship_services WHERE code = ?", code))?.name_en ?? code;
}
