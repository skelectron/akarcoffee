import "server-only";
import { randomBytes } from "node:crypto";
import { run, setSetting } from "./db";
import { hashPassword } from "./password";
import { BRANDS, PRODUCTS } from "./seed-data";

/** Sample supply terms for the demo roasters: "both" models are represented. */
const SUPPLY: Record<string, { mode: string; commission: number }> = {
  "akar-coffee": { mode: "own", commission: 0 },
  "lereng-roastery": { mode: "consignment", commission: 25 },
  "sumbu-coffee-lab": { mode: "consignment", commission: 30 },
  "tanah-tinggi": { mode: "purchase", commission: 0 },
  "pagi-kopi": { mode: "purchase", commission: 0 },
};

/** Runs once, inside the init transaction, when the database has no users yet. */
export async function seed() {
  const email = (process.env.ADMIN_EMAIL || "admin@akarcoffee.com").toLowerCase();
  const password = process.env.ADMIN_PASSWORD || randomBytes(9).toString("base64url");
  if (!process.env.ADMIN_PASSWORD) console.warn(`[akar] ADMIN_PASSWORD not set — first admin ${email} / ${password}`);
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
  for (const [i, b] of BRANDS.entries()) {
    const s = SUPPLY[b.slug] ?? { mode: "purchase", commission: 0 };
    const { id } = await run(
      `INSERT INTO brands(slug, name, city, since, own, color, tagline_id, tagline_en, story_id, story_en, supply_mode, commission_pct, sort)
       VALUES(?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      b.slug, b.name, b.city, b.since, b.own ? 1 : 0, b.color, b.tagline.id, b.tagline.en, b.story.id, b.story.en, s.mode, s.commission, i,
    );
    brandIds[b.slug] = id;
  }

  for (const [i, p] of PRODUCTS.entries()) {
    const s = SUPPLY[p.brand] ?? { mode: "purchase", commission: 0 };
    const { id } = await run(
      `INSERT INTO products(slug, name, brand_id, kind, origin, region, altitude, process, varietal, roast, notes_id, notes_en,
         description_id, description_en, badge, added, sort)
       VALUES(?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      p.slug, p.name, brandIds[p.brand], p.kind, p.origin, p.region, p.altitude, p.process, p.varietal, p.roast,
      p.notes.id.join(", "), p.notes.en.join(", "), p.description.id, p.description.en, p.badge ?? null, p.added, i,
    );
    for (const size of p.sizes) {
      // demo costs: own roast ≈ 45 % of price, bought beans ≈ 60 %, consignment = price minus our commission
      const ratio = s.mode === "own" ? 0.45 : s.mode === "consignment" ? 1 - s.commission / 100 : 0.6;
      const cost = Math.round((size.price.idr * ratio) / 500) * 500;
      const sku = `${p.slug.toUpperCase().replace(/[^A-Z0-9]+/g, "-")}-${size.grams}`;
      const v = await run(
        "INSERT INTO variants(product_id, sku, grams, price_idr, price_usd, cost_idr, stock) VALUES(?, ?, ?, ?, ?, ?, ?)",
        id, sku, size.grams, size.price.idr, size.price.usd, cost, size.stock,
      );
      if (size.stock) await run("INSERT INTO stock_moves(variant_id, qty, type, note, balance, user_name) VALUES(?, ?, 'initial', 'Stok awal', ?, 'system')", v.id, size.stock, size.stock);
    }
  }
}
