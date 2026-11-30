import "server-only";
import { AsyncLocalStorage } from "node:async_hooks";
import { Pool, types } from "pg";
import { env } from "./env";
import { catalogV2, resetAdmin, seed } from "./seed";

// COUNT/SUM return int8/numeric as strings by default — amounts here fit in JS numbers.
types.setTypeParser(20, (v) => Number(v));
types.setTypeParser(1700, (v) => Number(v));

type Param = string | number | null | boolean;

const NOW = `to_char(now() AT TIME ZONE 'Asia/Jakarta', 'YYYY-MM-DD HH24:MI:SS')`;

const SCHEMA = /* sql */ `
CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'admin',
  created_at TEXT NOT NULL DEFAULT ${NOW}
);

CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value TEXT
);

-- Roasters. supply_mode: 'own' (Akar's roasts), 'purchase' (we buy the beans), 'consignment' (we sell, then pay the roaster)
CREATE TABLE IF NOT EXISTS brands (
  id SERIAL PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  city TEXT NOT NULL DEFAULT '',
  since INTEGER,
  own INTEGER NOT NULL DEFAULT 0,
  color TEXT NOT NULL DEFAULT '#3b2418',
  tagline_id TEXT NOT NULL DEFAULT '',
  tagline_en TEXT NOT NULL DEFAULT '',
  story_id TEXT NOT NULL DEFAULT '',
  story_en TEXT NOT NULL DEFAULT '',
  supply_mode TEXT NOT NULL DEFAULT 'purchase',
  commission_pct NUMERIC NOT NULL DEFAULT 0,
  contact_name TEXT,
  contact_phone TEXT,
  bank_account TEXT,
  notes TEXT,
  active INTEGER NOT NULL DEFAULT 1,
  sort INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT ${NOW}
);

CREATE TABLE IF NOT EXISTS products (
  id SERIAL PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  brand_id INTEGER NOT NULL REFERENCES brands(id),
  kind TEXT NOT NULL DEFAULT 'single',
  origin TEXT NOT NULL DEFAULT '',
  region TEXT NOT NULL DEFAULT '',
  altitude TEXT NOT NULL DEFAULT '',
  process TEXT NOT NULL DEFAULT '',
  varietal TEXT NOT NULL DEFAULT '',
  roast TEXT NOT NULL DEFAULT 'medium',
  notes_id TEXT NOT NULL DEFAULT '',
  notes_en TEXT NOT NULL DEFAULT '',
  description_id TEXT NOT NULL DEFAULT '',
  description_en TEXT NOT NULL DEFAULT '',
  badge TEXT,
  supply_mode TEXT,
  images TEXT NOT NULL DEFAULT '[]',
  active INTEGER NOT NULL DEFAULT 1,
  sort INTEGER NOT NULL DEFAULT 0,
  added TEXT NOT NULL DEFAULT to_char(now() AT TIME ZONE 'Asia/Jakarta', 'YYYY-MM-DD'),
  created_at TEXT NOT NULL DEFAULT ${NOW}
);

-- Sellable sizes (200 g / 500 g / 1 kg …). cost_idr = purchase cost, or the payout to the roaster for consignment.
CREATE TABLE IF NOT EXISTS variants (
  id SERIAL PRIMARY KEY,
  product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  sku TEXT NOT NULL UNIQUE,
  grams INTEGER NOT NULL,
  price_idr INTEGER NOT NULL DEFAULT 0,
  price_usd NUMERIC(10,2) NOT NULL DEFAULT 0,
  cost_idr INTEGER NOT NULL DEFAULT 0,
  stock INTEGER NOT NULL DEFAULT 0,
  reorder_level INTEGER NOT NULL DEFAULT 3,
  active INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS stock_moves (
  id SERIAL PRIMARY KEY,
  variant_id INTEGER NOT NULL REFERENCES variants(id) ON DELETE CASCADE,
  qty INTEGER NOT NULL,
  type TEXT NOT NULL,
  note TEXT,
  balance INTEGER NOT NULL DEFAULT 0,
  user_name TEXT,
  created_at TEXT NOT NULL DEFAULT ${NOW}
);
CREATE INDEX IF NOT EXISTS stock_moves_variant ON stock_moves(variant_id);

-- Orders. currency IDR (Indonesia) or USD (worldwide); amounts are in the order's currency.
-- status: pending → confirmed → shipped → completed, or cancelled. Stock is reserved when the order is created.
CREATE TABLE IF NOT EXISTS orders (
  id SERIAL PRIMARY KEY,
  number TEXT NOT NULL UNIQUE,
  channel TEXT NOT NULL DEFAULT 'website',
  region TEXT NOT NULL DEFAULT 'id',
  currency TEXT NOT NULL DEFAULT 'IDR',
  customer_name TEXT NOT NULL,
  phone TEXT,
  email TEXT,
  address TEXT,
  city TEXT,
  state TEXT,
  postal_code TEXT,
  country TEXT,
  notes TEXT,
  status TEXT NOT NULL DEFAULT 'pending',
  payment_status TEXT NOT NULL DEFAULT 'unpaid',
  payment_method TEXT,
  subtotal NUMERIC(14,2) NOT NULL DEFAULT 0,
  shipping NUMERIC(14,2) NOT NULL DEFAULT 0,
  shipping_set INTEGER NOT NULL DEFAULT 0,
  discount NUMERIC(14,2) NOT NULL DEFAULT 0,
  total NUMERIC(14,2) NOT NULL DEFAULT 0,
  courier TEXT,
  tracking_number TEXT,
  created_by TEXT,
  created_at TEXT NOT NULL DEFAULT ${NOW},
  paid_at TEXT,
  shipped_at TEXT,
  completed_at TEXT,
  cancelled_at TEXT
);
CREATE INDEX IF NOT EXISTS orders_status ON orders(status);

-- One line per size+grind. Cost, supply model and commission are snapshots for consignment payouts.
CREATE TABLE IF NOT EXISTS order_items (
  id SERIAL PRIMARY KEY,
  order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  variant_id INTEGER REFERENCES variants(id) ON DELETE SET NULL,
  product_id INTEGER,
  brand_id INTEGER,
  name TEXT NOT NULL,
  brand_name TEXT NOT NULL,
  sku TEXT,
  grams INTEGER NOT NULL,
  grind TEXT NOT NULL DEFAULT 'whole',
  qty INTEGER NOT NULL,
  price NUMERIC(14,2) NOT NULL,
  cost_idr INTEGER NOT NULL DEFAULT 0,
  supply_mode TEXT NOT NULL DEFAULT 'purchase',
  commission_pct NUMERIC NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS order_items_order ON order_items(order_id);

CREATE TABLE IF NOT EXISTS order_events (
  id SERIAL PRIMARY KEY,
  order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  type TEXT NOT NULL,
  note TEXT,
  user_name TEXT,
  created_at TEXT NOT NULL DEFAULT ${NOW}
);
`;

// Later schema changes go here, idempotent (ADD COLUMN IF NOT EXISTS …). Runs on every cold start.
const MIGRATIONS = /* sql */ `
-- international shipping: zones of countries, services (economy / express) and a weight table per zone × service
CREATE TABLE IF NOT EXISTS ship_zones (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  countries TEXT NOT NULL DEFAULT '', -- ISO-2 codes, comma separated
  sort INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS ship_services (
  id SERIAL PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,
  name_en TEXT NOT NULL,
  name_id TEXT NOT NULL,
  eta_en TEXT NOT NULL DEFAULT '',
  eta_id TEXT NOT NULL DEFAULT '',
  active INTEGER NOT NULL DEFAULT 1,
  sort INTEGER NOT NULL DEFAULT 0
);
-- price_usd for a parcel up to max_grams (chargeable weight incl. packaging)
CREATE TABLE IF NOT EXISTS ship_rates (
  id SERIAL PRIMARY KEY,
  zone_id INTEGER NOT NULL REFERENCES ship_zones(id) ON DELETE CASCADE,
  service_id INTEGER NOT NULL REFERENCES ship_services(id) ON DELETE CASCADE,
  max_grams INTEGER NOT NULL,
  price_usd NUMERIC(10,2) NOT NULL,
  UNIQUE (zone_id, service_id, max_grams)
);
ALTER TABLE orders ADD COLUMN IF NOT EXISTS country_code TEXT;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS shipping_service TEXT;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS shipping_grams INTEGER;

-- green beans: products with kind = 'green'; sample bags are normal variants, sacks are quoted per kg
ALTER TABLE products ADD COLUMN IF NOT EXISTS grade TEXT;
ALTER TABLE products ADD COLUMN IF NOT EXISTS screen_size TEXT;
ALTER TABLE products ADD COLUMN IF NOT EXISTS moisture_pct NUMERIC(4,1);
ALTER TABLE products ADD COLUMN IF NOT EXISTS cup_score NUMERIC(4,1);
ALTER TABLE products ADD COLUMN IF NOT EXISTS crop_year TEXT;
ALTER TABLE products ADD COLUMN IF NOT EXISTS bulk_price_idr_kg INTEGER;
ALTER TABLE products ADD COLUMN IF NOT EXISTS bulk_price_usd_kg NUMERIC(10,2);
ALTER TABLE products ADD COLUMN IF NOT EXISTS moq_kg INTEGER;
ALTER TABLE products ADD COLUMN IF NOT EXISTS bulk_kg_available INTEGER;
ALTER TABLE products ADD COLUMN IF NOT EXISTS sack_kg INTEGER;

-- wholesale quote requests from /wholesale. status: new → replied → won / lost
CREATE TABLE IF NOT EXISTS wholesale_inquiries (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  company TEXT,
  email TEXT,
  phone TEXT,
  country TEXT,
  terms TEXT,
  items TEXT NOT NULL DEFAULT '[]', -- [{ productId, name, kg }]
  message TEXT,
  region TEXT NOT NULL DEFAULT 'intl',
  status TEXT NOT NULL DEFAULT 'new',
  created_at TEXT NOT NULL DEFAULT ${NOW}
);
`;

// ---------- connection ----------
type Result = { rows: Record<string, unknown>[]; rowCount: number | null };
type Runner = { query(sql: string, params?: unknown[]): Promise<Result> };
type Client = Runner & { release(): void };
type PoolLike = Runner & { connect(): Promise<Client> };

declare global {
  // eslint-disable-next-line no-var
  var __akarPool: Promise<PoolLike> | undefined;
  // eslint-disable-next-line no-var
  var __akarReady: Promise<void> | null | undefined;
}

/**
 * Local development without a Postgres server: DATABASE_URL=pglite:./data/pglite runs an embedded
 * Postgres (PGlite) in-process. Single connection, so transactions are serialized with a lock.
 */
async function pglite(dir: string): Promise<PoolLike> {
  const { PGlite } = await import("@electric-sql/pglite");
  (await import("node:fs")).mkdirSync(dir, { recursive: true });
  const db = new PGlite(dir, { parsers: { 20: (v: string) => Number(v), 1700: (v: string) => Number(v) } });
  let lock: Promise<void> = Promise.resolve();
  const exec = async (sql: string, params: unknown[] = []) => {
    if (params.length) {
      const r = await db.query<Record<string, unknown>>(sql, params as never[]);
      return { rows: r.rows, rowCount: r.affectedRows ?? r.rows.length };
    }
    const results = await db.exec(sql);
    const last = results.at(-1);
    return { rows: (last?.rows ?? []) as Record<string, unknown>[], rowCount: last?.affectedRows ?? 0 };
  };
  return {
    async query(sql, params) {
      await lock;
      return exec(sql, params);
    },
    async connect() {
      let release!: () => void;
      const prev = lock;
      lock = new Promise<void>((r) => (release = r));
      await prev;
      return { query: exec, release };
    },
  };
}

function pool(): Promise<PoolLike> {
  if (!globalThis.__akarPool) {
    const url = process.env.DATABASE_URL || process.env.POSTGRES_URL;
    if (!url) throw new Error("DATABASE_URL is not set (Vercel env or .env.local)");
    globalThis.__akarPool = url.startsWith("pglite:")
      ? pglite(url.slice("pglite:".length) || "./data/pglite")
      : Promise.resolve(new Pool({ connectionString: url, max: 5, idleTimeoutMillis: 10_000 }) as unknown as PoolLike);
  }
  return globalThis.__akarPool;
}

/** Inside tx() every query uses the same client; skipReady avoids waiting on init from within init. */
const ctx = new AsyncLocalStorage<{ client: Client; skipReady: boolean }>();

async function init() {
  const client = await (await pool()).connect();
  try {
    await client.query("BEGIN");
    await client.query("SELECT pg_advisory_xact_lock(25421)"); // only one instance migrates/seeds at a time
    await client.query(SCHEMA);
    await client.query(MIGRATIONS);
    const { rows } = await client.query("SELECT COUNT(*)::int AS n FROM users");
    if (rows[0].n === 0) await ctx.run({ client, skipReady: true }, () => seed());
    else if (env("ADMIN_RESET") === "1") await ctx.run({ client, skipReady: true }, () => resetAdmin());
    // one-time catalog update (real roasters, green beans, shipping table); no-op once done
    await ctx.run({ client, skipReady: true }, () => catalogV2());
    await client.query("COMMIT");
  } catch (e) {
    await client.query("ROLLBACK").catch(() => {});
    throw e;
  } finally {
    client.release();
  }
}

function ready(): Promise<void> {
  if (!globalThis.__akarReady) {
    globalThis.__akarReady = init().catch((e) => {
      globalThis.__akarReady = null;
      throw e;
    });
  }
  return globalThis.__akarReady;
}

/** `?` placeholders → Postgres `$1, $2…` */
function toPg(sql: string) {
  let i = 0;
  return sql.replace(/\?/g, () => `$${++i}`);
}

async function query(sql: string, params: Param[]) {
  const store = ctx.getStore();
  if (!store?.skipReady) await ready();
  const runner: Runner = store?.client ?? (await pool());
  return runner.query(toPg(sql), params);
}

// ---------- public helpers ----------
export async function all<T = Record<string, unknown>>(sql: string, ...params: Param[]): Promise<T[]> {
  return (await query(sql, params)).rows as T[];
}

export async function get<T = Record<string, unknown>>(sql: string, ...params: Param[]): Promise<T | undefined> {
  return (await query(sql, params)).rows[0] as T | undefined;
}

const NO_ID_TABLES = /INSERT\s+INTO\s+(settings)\b/i;

/** Executes a statement. INSERTs automatically return the new row id. */
export async function run(sql: string, ...params: Param[]) {
  let text = sql;
  if (/^\s*INSERT/i.test(sql) && !/RETURNING/i.test(sql) && !NO_ID_TABLES.test(sql)) text += " RETURNING id";
  const r = await query(text, params);
  return { changes: r.rowCount ?? 0, id: Number(r.rows[0]?.id ?? 0) };
}

/** Runs fn in a transaction; nested calls join the outer transaction. */
export async function tx<T>(fn: () => Promise<T>): Promise<T> {
  if (ctx.getStore()) return fn();
  await ready();
  const client = await (await pool()).connect();
  try {
    await client.query("BEGIN");
    const result = await ctx.run({ client, skipReady: true }, fn);
    await client.query("COMMIT");
    return result;
  } catch (e) {
    await client.query("ROLLBACK").catch(() => {});
    throw e;
  } finally {
    client.release();
  }
}

export async function getSettings(): Promise<Record<string, string>> {
  const rows = await all<{ key: string; value: string }>("SELECT key, value FROM settings");
  return Object.fromEntries(rows.map((r) => [r.key, r.value ?? ""]));
}

export async function setSetting(key: string, value: string) {
  await run("INSERT INTO settings(key, value) VALUES(?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value", key, value);
}
