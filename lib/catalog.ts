import "server-only";
import { all, get } from "./db";
import type { Price } from "./format";

import type { Roast } from "./coffee";
export { GRINDS, ROASTS, type Grind, type Roast } from "./coffee";
export type SupplyMode = "own" | "purchase" | "consignment";

type Bi = { id: string; en: string };

export type Brand = {
  id: number;
  slug: string;
  name: string;
  city: string;
  since: number | null;
  own: boolean;
  color: string;
  tagline: Bi;
  story: Bi;
  supplyMode: SupplyMode;
  commissionPct: number;
  active: boolean;
};

export type Kind = "single" | "blend" | "green";

/** Green-bean lot specs (kind = "green"). Sacks are sold per kg on quote; sample bags are normal sizes. */
export type GreenSpec = {
  grade: string; screen: string; moisture: number | null; cup: number | null; crop: string;
  bulkPrice: Price | null; moqKg: number | null; kgAvailable: number | null; sackKg: number | null;
};

export type Size = { id: number; sku: string; grams: number; price: Price; cost: number; stock: number; reorderLevel: number; active: boolean };

export type Product = {
  id: number;
  slug: string;
  name: string;
  brand: Brand;
  kind: Kind;
  green: GreenSpec | null;
  origin: string;
  region: string;
  altitude: string;
  process: string;
  varietal: string;
  roast: Roast;
  notes: { id: string[]; en: string[] };
  description: Bi;
  badge: "new" | "best" | null;
  supplyMode: SupplyMode; // product override, else the roaster's
  active: boolean;
  added: string;
  sizes: Size[]; // active sizes only, unless includeInactive
};

type BrandRow = {
  id: number; slug: string; name: string; city: string; since: number | null; own: number; color: string;
  tagline_id: string; tagline_en: string; story_id: string; story_en: string; supply_mode: SupplyMode; commission_pct: number; active: number;
};
type ProductRow = {
  id: number; slug: string; name: string; brand_id: number; kind: Kind; origin: string; region: string; altitude: string;
  process: string; varietal: string; roast: Roast; notes_id: string; notes_en: string; description_id: string; description_en: string;
  badge: "new" | "best" | null; supply_mode: SupplyMode | null; active: number; added: string;
  grade: string | null; screen_size: string | null; moisture_pct: number | null; cup_score: number | null; crop_year: string | null;
  bulk_price_idr_kg: number | null; bulk_price_usd_kg: number | null; moq_kg: number | null; bulk_kg_available: number | null; sack_kg: number | null;
};
type VariantRow = { id: number; product_id: number; sku: string; grams: number; price_idr: number; price_usd: number; cost_idr: number; stock: number; reorder_level: number; active: number };

const toBrand = (r: BrandRow): Brand => ({
  id: r.id, slug: r.slug, name: r.name, city: r.city, since: r.since, own: !!r.own, color: r.color,
  tagline: { id: r.tagline_id, en: r.tagline_en }, story: { id: r.story_id, en: r.story_en },
  supplyMode: r.supply_mode, commissionPct: Number(r.commission_pct), active: !!r.active,
});
const num = (v: unknown) => (v == null ? null : Number(v));
const toGreen = (r: ProductRow): GreenSpec => ({
  grade: r.grade ?? "", screen: r.screen_size ?? "", moisture: num(r.moisture_pct), cup: num(r.cup_score), crop: r.crop_year ?? "",
  bulkPrice: r.bulk_price_idr_kg || r.bulk_price_usd_kg ? { idr: Number(r.bulk_price_idr_kg ?? 0), usd: Number(r.bulk_price_usd_kg ?? 0) } : null,
  moqKg: num(r.moq_kg), kgAvailable: num(r.bulk_kg_available), sackKg: num(r.sack_kg),
});
const splitNotes = (s: string) => s.split(",").map((x) => x.trim()).filter(Boolean);

// ---------- brands ----------

export async function listBrands(opts: { includeInactive?: boolean } = {}): Promise<Brand[]> {
  const rows = await all<BrandRow>(`SELECT * FROM brands ${opts.includeInactive ? "" : "WHERE active = 1"} ORDER BY own DESC, sort, name`);
  return rows.map(toBrand);
}

export async function getBrand(slug: string): Promise<Brand | undefined> {
  const r = await get<BrandRow>("SELECT * FROM brands WHERE slug = ?", slug);
  return r && toBrand(r);
}

// ---------- products ----------

/** kind: "green" = green beans only, "all" = everything; default = roasted coffee only (admin with includeInactive sees all). */
export type Filter = { brand?: string; origin?: string; roast?: string; process?: string; kind?: string; q?: string; sort?: string; includeInactive?: boolean };

export async function listProducts(f: Filter = {}): Promise<Product[]> {
  const inactive = !!f.includeInactive;
  const [brands, rows, variants] = await Promise.all([
    listBrands({ includeInactive: inactive }),
    all<ProductRow>(`SELECT * FROM products ${inactive ? "" : "WHERE active = 1"} ORDER BY sort, id`),
    all<VariantRow>(`SELECT * FROM variants ${inactive ? "" : "WHERE active = 1"} ORDER BY grams`),
  ]);
  const byBrand = new Map(brands.map((b) => [b.id, b]));
  const byProduct = new Map<number, Size[]>();
  for (const v of variants) {
    const list = byProduct.get(v.product_id) ?? [];
    list.push({
      id: v.id, sku: v.sku, grams: v.grams, price: { idr: v.price_idr, usd: Number(v.price_usd) }, cost: v.cost_idr,
      stock: v.stock, reorderLevel: v.reorder_level, active: !!v.active,
    });
    byProduct.set(v.product_id, list);
  }
  let list: Product[] = [];
  for (const r of rows) {
    const brand = byBrand.get(r.brand_id);
    const sizes = byProduct.get(r.id) ?? [];
    if (!brand || (!inactive && !sizes.length)) continue; // hidden roaster, or nothing to sell
    list.push({
      id: r.id, slug: r.slug, name: r.name, brand, kind: r.kind, green: r.kind === "green" ? toGreen(r) : null, origin: r.origin, region: r.region, altitude: r.altitude,
      process: r.process, varietal: r.varietal, roast: r.roast,
      notes: { id: splitNotes(r.notes_id), en: splitNotes(r.notes_en) },
      description: { id: r.description_id, en: r.description_en },
      badge: r.badge, supplyMode: r.supply_mode ?? brand.supplyMode, active: !!r.active, added: r.added, sizes,
    });
  }

  const kind = f.kind === "green" || f.kind === "all" ? f.kind : inactive ? "all" : "roasted";
  const q = f.q?.trim().toLowerCase();
  list = list.filter(
    (p) =>
      (kind === "all" || (kind === "green" ? p.kind === "green" : p.kind !== "green")) &&
      (!f.brand || p.brand.slug === f.brand) &&
      (!f.origin || p.origin === f.origin) &&
      (!f.roast || p.roast === f.roast) &&
      (!f.process || p.process.startsWith(f.process)) &&
      (!q ||
        [p.name, p.origin, p.region, p.process, p.varietal, p.brand.name, ...p.notes.en, ...p.notes.id].join(" ").toLowerCase().includes(q)),
  );
  const own = (p: Product) => (p.brand.own ? 0 : 1);
  const min = (p: Product) => minPrice(p).idr;
  switch (f.sort) {
    case "new":
      return list.sort((a, b) => b.added.localeCompare(a.added));
    case "name":
      return list.sort((a, b) => a.name.localeCompare(b.name));
    case "price_asc":
      return list.sort((a, b) => min(a) - min(b));
    case "price_desc":
      return list.sort((a, b) => min(b) - min(a));
    default: // featured: our own roasts first, then best sellers
      return list.sort((a, b) => own(a) - own(b) || Number(b.badge === "best") - Number(a.badge === "best"));
  }
}

export async function getProduct(slug: string): Promise<Product | undefined> {
  return (await listProducts({ kind: "all" })).find((p) => p.slug === slug);
}

/** Green-bean lots for the wholesale catalog, including lots whose sample bags are sold out. */
export async function listGreenLots(): Promise<Product[]> {
  return (await listProducts({ kind: "green", includeInactive: true }))
    .filter((p) => p.active && p.brand.active)
    .map((p) => ({ ...p, sizes: p.sizes.filter((s) => s.active) }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

/** Filter options built from what is actually for sale. */
export async function facets(kind?: string) {
  const products = await listProducts({ kind });
  return {
    origins: [...new Set(products.map((p) => p.origin).filter(Boolean))],
    processes: [...new Set(products.map((p) => p.process.split(" (")[0]).filter(Boolean))],
  };
}

export const minPrice = (p: Product): Price => {
  const s = [...p.sizes].sort((a, b) => a.price.idr - b.price.idr)[0];
  return s?.price ?? { idr: 0, usd: 0 };
};
export const inStock = (p: Product) => p.sizes.some((s) => s.stock > 0);

export const SUPPLY_LABEL: Record<SupplyMode, string> = { own: "Sangraian sendiri", purchase: "Beli putus", consignment: "Konsinyasi" };
