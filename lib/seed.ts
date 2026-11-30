import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { get, run, setSetting } from "./db";
import { env } from "./env";
import { hashPassword } from "./password";
import { BRANDS, PRODUCTS, type Brand, type Product } from "./seed-data";
import { DEFAULT_BRACKETS, DEFAULT_SERVICES, DEFAULT_ZONES, expressFromEconomy } from "./shipping-defaults";

/** Supply terms on first insert; partner roasters start as "beli putus" — change per roaster in /admin. */
const SUPPLY: Record<string, { mode: string; commission: number }> = {
  "akar-coffee": { mode: "own", commission: 0 },
};

/**
 * Recovery: with ADMIN_RESET=1, the next cold start (re)creates the admin from ADMIN_EMAIL / ADMIN_PASSWORD
 * and removes accounts whose email has stray characters. Runs once per email/password value.
 */
export async function resetAdmin() {
  const email = env("ADMIN_EMAIL").toLowerCase();
  const password = env("ADMIN_PASSWORD");
  if (!email || password.length < 8) return console.warn("[akar] ADMIN_RESET needs ADMIN_EMAIL and an ADMIN_PASSWORD of 8+ characters");
  // one-shot per email/password value, so a forgotten ADMIN_RESET can't undo later password changes
  const key = createHash("sha256").update(`${email}\n${password}`).digest("hex");
  if ((await get<{ value: string }>("SELECT value FROM settings WHERE key = 'admin_reset_key'"))?.value === key) return;
  await setSetting("admin_reset_key", key);
  await run("DELETE FROM users WHERE email !~ '^[a-z0-9._%+-]+@[a-z0-9.-]+$'");
  const existing = await get<{ id: number }>("SELECT id FROM users WHERE email = ?", email);
  if (existing) await run("UPDATE users SET password_hash = ?, role = 'admin' WHERE id = ?", hashPassword(password), existing.id);
  else await run("INSERT INTO users(name, email, password_hash, role) VALUES('Admin', ?, ?, 'admin')", email, hashPassword(password));
  console.warn(`[akar] ADMIN_RESET: admin ${email} reset — remove ADMIN_RESET from the environment now`);
}

/** Runs once, inside the init transaction, when the database has no users yet. */
export async function seed() {
  const email = (env("ADMIN_EMAIL") || "admin@akarcoffee.com").toLowerCase();
  const password = env("ADMIN_PASSWORD") || randomBytes(9).toString("base64url");
  if (!env("ADMIN_PASSWORD")) console.warn(`[akar] ADMIN_PASSWORD not set — first admin ${email} / ${password}`);
  await run("INSERT INTO users(name, email, password_hash, role) VALUES(?, ?, ?, 'admin')", "Admin", email, hashPassword(password));

  const defaults: Record<string, string> = {
    whatsapp: process.env.NEXT_PUBLIC_WHATSAPP || "6281234567890",
    email: process.env.NEXT_PUBLIC_EMAIL || "hello@akarcoffee.com",
    instagram: process.env.NEXT_PUBLIC_INSTAGRAM || "https://instagram.com/akarcoffee",
    free_shipping_idr: "300000",
    banks: "BCA | 000 000 0000 | Akar Coffee\nMandiri | 000 000 000 0000 | Akar Coffee",
    announcement_id: "",
    announcement_en: "",
  };
  for (const [k, v] of Object.entries(defaults)) await setSetting(k, v);

  const brandIds: Record<string, number> = {};
  for (const [i, b] of BRANDS.entries()) brandIds[b.slug] = await insertBrand(b, i);
  for (const [i, p] of PRODUCTS.entries()) await insertProduct(p, brandIds[p.brand], i);
  await seedShipping();
  await setSetting("catalog_v2", "1");
}

async function insertBrand(b: Brand, sort: number) {
  const s = SUPPLY[b.slug] ?? { mode: "purchase", commission: 0 };
  const { id } = await run(
    `INSERT INTO brands(slug, name, city, since, own, color, tagline_id, tagline_en, story_id, story_en, supply_mode, commission_pct, sort)
     VALUES(?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    b.slug, b.name, b.city, b.since ?? null, b.own ? 1 : 0, b.color, b.tagline.id, b.tagline.en, b.story.id, b.story.en, s.mode, s.commission, sort,
  );
  return id;
}

async function insertProduct(p: Product, brandId: number, sort: number) {
  const s = SUPPLY[p.brand] ?? { mode: "purchase", commission: 0 };
  const g = p.green;
  const { id } = await run(
    `INSERT INTO products(slug, name, brand_id, kind, origin, region, altitude, process, varietal, roast, notes_id, notes_en,
       description_id, description_en, badge, added, sort,
       grade, screen_size, moisture_pct, cup_score, crop_year, bulk_price_idr_kg, bulk_price_usd_kg, moq_kg, bulk_kg_available, sack_kg)
     VALUES(?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    p.slug, p.name, brandId, p.kind, p.origin, p.region, p.altitude, p.process, p.varietal, p.roast,
    p.notes.id.join(", "), p.notes.en.join(", "), p.description.id, p.description.en, p.badge ?? null, p.added, sort,
    g?.grade ?? null, g?.screen ?? null, g?.moisture ?? null, g?.cup ?? null, g?.crop ?? null,
    g?.bulkIdrKg ?? null, g?.bulkUsdKg ?? null, g?.moqKg ?? null, g?.kgAvailable ?? null, g?.sackKg ?? null,
  );
  for (const size of p.sizes) {
    // demo costs: own roast ≈ 45 % of price, green ≈ 65 %, bought beans ≈ 60 %, consignment = price minus our commission
    const ratio = p.kind === "green" ? 0.65 : s.mode === "own" ? 0.45 : s.mode === "consignment" ? 1 - s.commission / 100 : 0.6;
    const cost = Math.round((size.price.idr * ratio) / 500) * 500;
    const sku = `${p.slug.toUpperCase().replace(/[^A-Z0-9]+/g, "-")}-${size.grams}`;
    const v = await run(
      "INSERT INTO variants(product_id, sku, grams, price_idr, price_usd, cost_idr, stock) VALUES(?, ?, ?, ?, ?, ?, ?)",
      id, sku, size.grams, size.price.idr, size.price.usd, cost, size.stock,
    );
    if (size.stock) await run("INSERT INTO stock_moves(variant_id, qty, type, note, balance, user_name) VALUES(?, ?, 'initial', 'Stok awal', ?, 'system')", v.id, size.stock, size.stock);
  }
}

/** Starting international shipping table, only when there is none yet. */
async function seedShipping() {
  if ((await get<{ n: number }>("SELECT COUNT(*)::int AS n FROM ship_zones"))?.n) return;
  const services: Record<string, number> = {};
  for (const [i, s] of DEFAULT_SERVICES.entries()) {
    const existing = await get<{ id: number }>("SELECT id FROM ship_services WHERE code = ?", s.code);
    services[s.code] =
      existing?.id ??
      (await run("INSERT INTO ship_services(code, name_en, name_id, eta_en, eta_id, sort) VALUES(?, ?, ?, ?, ?, ?)", s.code, s.name_en, s.name_id, s.eta_en, s.eta_id, i)).id;
  }
  for (const [i, z] of DEFAULT_ZONES.entries()) {
    const { id } = await run("INSERT INTO ship_zones(name, countries, sort) VALUES(?, ?, ?)", z.name, z.countries, i);
    for (const [j, max] of DEFAULT_BRACKETS.entries()) {
      await run("INSERT INTO ship_rates(zone_id, service_id, max_grams, price_usd) VALUES(?, ?, ?, ?)", id, services.economy, max, z.economy[j]);
      await run("INSERT INTO ship_rates(zone_id, service_id, max_grams, price_usd) VALUES(?, ?, ?, ?)", id, services.express, max, expressFromEconomy(z.economy[j]));
    }
  }
  if (!(await get("SELECT 1 FROM settings WHERE key = 'pack_base_grams'"))) await setSetting("pack_base_grams", "200");
  if (!(await get("SELECT 1 FROM settings WHERE key = 'pack_pct'"))) await setSetting("pack_pct", "10");
}

/** The made-up roasters from the first version, hidden (not deleted: orders may reference them). */
const OLD_SAMPLE_BRANDS = ["lereng-roastery", "tanah-tinggi", "sumbu-coffee-lab", "pagi-kopi"];

/**
 * One-time update of an existing database: hides the sample roasters, adds the real partner roasters,
 * the green-bean lots and the international shipping table. Runs inside init(); guarded by `catalog_v2`.
 */
export async function catalogV2() {
  if (await get("SELECT 1 FROM settings WHERE key = 'catalog_v2'")) return;
  if (!(await get<{ n: number }>("SELECT COUNT(*)::int AS n FROM users"))?.n) return; // fresh database: seed() does it
  await run(`UPDATE brands SET active = 0 WHERE slug IN (${OLD_SAMPLE_BRANDS.map(() => "?").join(", ")})`, ...OLD_SAMPLE_BRANDS);

  const brandIds: Record<string, number> = {};
  const maxSort = async (table: string) => (await get<{ n: number }>(`SELECT COALESCE(MAX(sort), 0)::int AS n FROM ${table}`))!.n;
  let sort = await maxSort("brands");
  for (const b of BRANDS) {
    const row = await get<{ id: number }>("SELECT id FROM brands WHERE slug = ?", b.slug);
    brandIds[b.slug] = row?.id ?? (await insertBrand(b, ++sort));
  }
  sort = await maxSort("products");
  for (const p of PRODUCTS) {
    if (await get("SELECT 1 FROM products WHERE slug = ?", p.slug)) continue;
    await insertProduct(p, brandIds[p.brand], ++sort);
  }
  await seedShipping();
  await setSetting("catalog_v2", "1");
  console.warn("[akar] catalog v2: sample roasters hidden, partner roasters, green beans and shipping table added");
}
