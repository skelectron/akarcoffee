"use server";
import { redirect } from "next/navigation";
import { isAdmin, requireUser } from "@/lib/auth";
import { all, get, run, setSetting, tx } from "@/lib/db";
import { hashPassword, verifyPassword } from "@/lib/password";
import { cancelOrder, completeOrder, createOrder, logEvent, markPaid, setShipping, shipOrder } from "@/lib/orders";
import { moveStock, setStock } from "@/lib/stock";

const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const int = (f: FormData, k: string) => Math.round(Number(str(f, k).replace(/[^\d.-]/g, "")) || 0);
const num = (f: FormData, k: string) => Number(str(f, k).replace(/[^\d.-]/g, "")) || 0;
const slugify = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^\w\s-]/g, "")
    .trim()
    .replace(/[\s_-]+/g, "-")
    .replace(/^-|-$/g, "");
const back = (path: string, msg: { ok?: string; err?: string }) =>
  redirect(`${path}${path.includes("?") ? "&" : "?"}${msg.err ? `err=${encodeURIComponent(msg.err)}` : `ok=${encodeURIComponent(msg.ok ?? "Tersimpan")}`}`);
const pgUnique = (e: unknown) => (e as { code?: string })?.code === "23505";

// ---------- roasters ----------

export async function saveBrandAction(form: FormData) {
  const user = await requireUser();
  const admin = isAdmin(user);
  const id = int(form, "id");
  const name = str(form, "name");
  if (!name) back(id ? `/admin/brands/${id}` : "/admin/brands/new", { err: "Nama roaster wajib diisi" });
  const slug = slugify(str(form, "slug") || name);
  const fields: [string, string | number | null][] = [
    ["slug", slug],
    ["name", name],
    ["city", str(form, "city")],
    ["since", int(form, "since") || null],
    ["color", /^#[0-9a-f]{6}$/i.test(str(form, "color")) ? str(form, "color") : "#3b2418"],
    ["tagline_id", str(form, "tagline_id")],
    ["tagline_en", str(form, "tagline_en")],
    ["story_id", str(form, "story_id")],
    ["story_en", str(form, "story_en")],
    ["active", form.get("active") ? 1 : 0],
    ["sort", int(form, "sort")],
  ];
  if (admin) {
    const mode = str(form, "supply_mode");
    fields.push(
      ["supply_mode", ["own", "purchase", "consignment"].includes(mode) ? mode : "purchase"],
      ["own", mode === "own" ? 1 : 0],
      ["commission_pct", mode === "consignment" ? num(form, "commission_pct") : 0],
      ["contact_name", str(form, "contact_name") || null],
      ["contact_phone", str(form, "contact_phone") || null],
      ["bank_account", str(form, "bank_account") || null],
      ["notes", str(form, "notes") || null],
    );
  }
  let newId = id;
  try {
    if (id) {
      await run(`UPDATE brands SET ${fields.map(([k]) => `${k} = ?`).join(", ")} WHERE id = ?`, ...fields.map(([, v]) => v), id);
    } else {
      newId = (await run(`INSERT INTO brands(${fields.map(([k]) => k).join(", ")}) VALUES(${fields.map(() => "?").join(", ")})`, ...fields.map(([, v]) => v))).id;
    }
  } catch (e) {
    if (pgUnique(e)) back(id ? `/admin/brands/${id}` : "/admin/brands/new", { err: `Slug "${slug}" sudah dipakai` });
    throw e;
  }
  back(`/admin/brands/${newId}`, { ok: "Roaster tersimpan" });
}

// ---------- products ----------

type SizeInput = { id?: number; grams: number; sku: string; price_idr: number; price_usd: number; cost_idr?: number; reorder_level: number; active: boolean; stock?: number };

export async function saveProductAction(form: FormData) {
  const user = await requireUser();
  const admin = isAdmin(user);
  const id = int(form, "id");
  const here = id ? `/admin/products/${id}` : "/admin/products/new";
  const name = str(form, "name");
  const brandId = int(form, "brand_id");
  if (!name || !brandId) back(here, { err: "Nama dan roaster wajib diisi" });
  const slug = slugify(str(form, "slug") || name);
  let sizes: SizeInput[] = [];
  try {
    sizes = JSON.parse(str(form, "sizes_json") || "[]");
  } catch {
    back(here, { err: "Data ukuran tidak valid" });
  }
  sizes = sizes.filter((s) => s.grams > 0);
  if (!sizes.length) back(here, { err: "Tambahkan minimal satu ukuran (gram)" });

  const supply = str(form, "supply_mode");
  const fields: [string, string | number | null][] = [
    ["slug", slug],
    ["name", name],
    ["brand_id", brandId],
    ["kind", str(form, "kind") === "blend" ? "blend" : "single"],
    ["origin", str(form, "origin")],
    ["region", str(form, "region")],
    ["altitude", str(form, "altitude")],
    ["process", str(form, "process")],
    ["varietal", str(form, "varietal")],
    ["roast", str(form, "roast") || "medium"],
    ["notes_id", str(form, "notes_id")],
    ["notes_en", str(form, "notes_en")],
    ["description_id", str(form, "description_id")],
    ["description_en", str(form, "description_en")],
    ["badge", ["new", "best"].includes(str(form, "badge")) ? str(form, "badge") : null],
    ["active", form.get("active") ? 1 : 0],
    ["sort", int(form, "sort")],
    ["added", /^\d{4}-\d{2}-\d{2}$/.test(str(form, "added")) ? str(form, "added") : new Date().toISOString().slice(0, 10)],
  ];
  if (admin) fields.push(["supply_mode", ["purchase", "consignment"].includes(supply) ? supply : null]);

  // consignment with no cost entered: the roaster's share = price minus our commission
  const brand = await get<{ supply_mode: string; commission_pct: number }>("SELECT supply_mode, commission_pct FROM brands WHERE id = ?", brandId);
  const mode = admin && ["purchase", "consignment"].includes(supply) ? supply : brand?.supply_mode;
  if (mode === "consignment" && brand)
    for (const s of sizes) if (!s.cost_idr) s.cost_idr = Math.round((s.price_idr * (1 - Number(brand.commission_pct) / 100)) / 100) * 100;

  let productId = id;
  try {
    await tx(async () => {
      if (id) {
        await run(`UPDATE products SET ${fields.map(([k]) => `${k} = ?`).join(", ")} WHERE id = ?`, ...fields.map(([, v]) => v), id);
      } else {
        productId = (await run(`INSERT INTO products(${fields.map(([k]) => k).join(", ")}) VALUES(${fields.map(() => "?").join(", ")})`, ...fields.map(([, v]) => v))).id;
      }
      const existing = await all<{ id: number }>("SELECT id FROM variants WHERE product_id = ?", productId);
      const keep = new Set<number>();
      for (const s of sizes) {
        const sku = (s.sku || `${slug.toUpperCase().replace(/[^A-Z0-9]+/g, "-")}-${s.grams}`).trim().toUpperCase();
        const priceUsd = Math.round(Number(s.price_usd) * 100) / 100;
        if (s.id && existing.some((e) => e.id === s.id)) {
          keep.add(s.id);
          await run(
            `UPDATE variants SET grams = ?, sku = ?, price_idr = ?, price_usd = ?, reorder_level = ?, active = ?${admin ? ", cost_idr = ?" : ""} WHERE id = ?`,
            ...[s.grams, sku, Math.round(s.price_idr), priceUsd, Math.round(s.reorder_level), s.active ? 1 : 0, ...(admin ? [Math.round(s.cost_idr ?? 0)] : []), s.id],
          );
        } else {
          const v = await run(
            "INSERT INTO variants(product_id, sku, grams, price_idr, price_usd, cost_idr, reorder_level, active) VALUES(?, ?, ?, ?, ?, ?, ?, ?)",
            productId, sku, s.grams, Math.round(s.price_idr), priceUsd, admin ? Math.round(s.cost_idr ?? 0) : 0, Math.round(s.reorder_level), s.active ? 1 : 0,
          );
          keep.add(v.id);
          if (s.stock && s.stock > 0) await moveStock(v.id, Math.round(s.stock), "initial", "Stok awal", user.name);
        }
      }
      // removed sizes: delete when they have no history beyond the initial stock, otherwise just hide them
      for (const e of existing) {
        if (keep.has(e.id)) continue;
        const used = await get<{ n: number }>("SELECT COUNT(*)::int AS n FROM stock_moves WHERE variant_id = ? AND type <> 'initial'", e.id);
        if (used?.n) await run("UPDATE variants SET active = 0 WHERE id = ?", e.id);
        else await run("DELETE FROM variants WHERE id = ?", e.id);
      }
    });
  } catch (e) {
    if (pgUnique(e)) back(here, { err: `Slug atau SKU sudah dipakai produk lain` });
    throw e;
  }
  back(`/admin/products/${productId}`, { ok: "Produk tersimpan" });
}

export async function deleteProductAction(form: FormData) {
  await requireUser("admin");
  const id = int(form, "id");
  const used = await get<{ n: number }>(
    "SELECT COUNT(*)::int AS n FROM stock_moves m JOIN variants v ON v.id = m.variant_id WHERE v.product_id = ? AND m.type <> 'initial'",
    id,
  );
  if (used?.n) back(`/admin/products/${id}`, { err: "Produk sudah punya riwayat stok — nonaktifkan saja" });
  await run("DELETE FROM products WHERE id = ?", id);
  back("/admin/products", { ok: "Produk dihapus" });
}

// ---------- stock ----------

export async function adjustStockAction(form: FormData) {
  const user = await requireUser();
  const variantId = int(form, "variant_id");
  const mode = str(form, "mode");
  const qty = int(form, "qty");
  const note = str(form, "note") || null;
  const to = str(form, "back") || "/admin/stock";
  if (mode === "count") {
    if (qty < 0) back(to, { err: "Jumlah tidak boleh negatif" });
    await setStock(variantId, qty, note, user.name);
  } else {
    if (!qty) back(to, { err: "Isi jumlahnya" });
    await moveStock(variantId, qty, mode === "receive" ? "receive" : "adjust", note, user.name);
  }
  back(to, { ok: "Stok diperbarui" });
}

// ---------- settings & users ----------

export async function saveSettingsAction(form: FormData) {
  await requireUser("admin");
  const wa = str(form, "whatsapp").replace(/\D/g, "").replace(/^0/, "62");
  await setSetting("whatsapp", wa);
  for (const k of ["email", "instagram", "announcement_id", "announcement_en"]) await setSetting(k, str(form, k));
  await setSetting("banks", String(form.get("banks") ?? "").trim());
  await setSetting("free_shipping_idr", String(int(form, "free_shipping_idr")));
  back("/admin/settings", { ok: "Pengaturan tersimpan" });
}

export async function addUserAction(form: FormData) {
  await requireUser("admin");
  const email = str(form, "email").toLowerCase();
  const password = str(form, "password");
  if (!email || password.length < 8) back("/admin/settings", { err: "Email wajib, password minimal 8 karakter" });
  try {
    await run("INSERT INTO users(name, email, password_hash, role) VALUES(?, ?, ?, ?)", str(form, "name") || email, email, hashPassword(password), str(form, "role") === "admin" ? "admin" : "staff");
  } catch (e) {
    if (pgUnique(e)) back("/admin/settings", { err: "Email sudah terdaftar" });
    throw e;
  }
  back("/admin/settings", { ok: "Pengguna ditambahkan" });
}

export async function deleteUserAction(form: FormData) {
  const me = await requireUser("admin");
  const id = int(form, "id");
  if (id === me.id) back("/admin/settings", { err: "Tidak bisa menghapus akun sendiri" });
  await run("DELETE FROM users WHERE id = ?", id);
  back("/admin/settings", { ok: "Pengguna dihapus" });
}

export async function changePasswordAction(form: FormData) {
  const me = await requireUser();
  const row = await get<{ password_hash: string }>("SELECT password_hash FROM users WHERE id = ?", me.id);
  const next = str(form, "new");
  if (!row || !verifyPassword(str(form, "current"), row.password_hash)) back("/admin/settings?tab=akun", { err: "Password lama salah" });
  if (next && next.length < 8) back("/admin/settings?tab=akun", { err: "Password baru minimal 8 karakter" });
  const email = str(form, "email").toLowerCase();
  try {
    await run(
      "UPDATE users SET password_hash = ?, name = ?, email = ? WHERE id = ?",
      next ? hashPassword(next) : row!.password_hash, str(form, "name") || me.name, email || me.email, me.id,
    );
  } catch (e) {
    if (pgUnique(e)) back("/admin/settings?tab=akun", { err: "Email sudah dipakai pengguna lain" });
    throw e;
  }
  back("/admin/settings?tab=akun", { ok: "Akun diperbarui" });
}

// ---------- orders ----------

async function orderStep(form: FormData, fn: (id: number, user: string) => Promise<void>, ok: string) {
  const user = await requireUser();
  const id = int(form, "id");
  try {
    await fn(id, user.name);
  } catch (e) {
    back(`/admin/orders/${id}`, { err: (e as Error).message });
  }
  back(`/admin/orders/${id}`, { ok });
}

export async function setShippingAction(form: FormData) {
  await orderStep(form, (id, u) => setShipping(id, num(form, "shipping"), u), "Ongkir disimpan");
}
export async function markPaidAction(form: FormData) {
  await orderStep(form, (id, u) => markPaid(id, str(form, "method") || null, u), "Ditandai lunas");
}
export async function shipOrderAction(form: FormData) {
  await orderStep(form, (id, u) => shipOrder(id, str(form, "courier"), str(form, "tracking"), u), "Ditandai dikirim");
}
export async function completeOrderAction(form: FormData) {
  await orderStep(form, (id, u) => completeOrder(id, u), "Pesanan selesai");
}
export async function cancelOrderAction(form: FormData) {
  await orderStep(form, (id, u) => cancelOrder(id, str(form, "reason"), u), "Pesanan dibatalkan, stok dikembalikan");
}
export async function orderNoteAction(form: FormData) {
  await orderStep(form, (id, u) => logEvent(id, "note", str(form, "note") || null, u), "Catatan ditambahkan");
}

/** Manual order (Instagram / WhatsApp / offline buyers). */
export async function createManualOrderAction(form: FormData) {
  const user = await requireUser();
  let items: { variantId: number; qty: number; grind: string }[] = [];
  try {
    items = JSON.parse(str(form, "items_json") || "[]");
  } catch {
    back("/admin/orders/new", { err: "Item tidak valid" });
  }
  if (!str(form, "name")) back("/admin/orders/new", { err: "Nama pembeli wajib diisi" });
  const shippingRaw = str(form, "shipping");
  let created: { id: number } | null = null;
  try {
    created = await createOrder({
      channel: "manual",
      region: str(form, "region") === "intl" ? "intl" : "id",
      customer: {
        name: str(form, "name"),
        phone: str(form, "phone"),
        email: str(form, "email"),
        address: str(form, "address"),
        city: str(form, "city"),
        state: str(form, "state"),
        postalCode: str(form, "postal"),
        country: str(form, "country"),
      },
      items,
      notes: str(form, "notes"),
      shipping: shippingRaw === "" ? null : num(form, "shipping"),
      discount: num(form, "discount"),
      paid: !!form.get("paid"),
      paymentMethod: str(form, "method") || undefined,
      user: user.name,
    });
  } catch (e) {
    back("/admin/orders/new", { err: (e as Error).message });
  }
  back(`/admin/orders/${created!.id}`, { ok: "Pesanan dibuat, stok dipotong" });
}
