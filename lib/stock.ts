import "server-only";
import { get, run, tx } from "./db";

export const MOVE_LABEL: Record<string, string> = {
  initial: "Stok awal",
  receive: "Terima barang",
  adjust: "Penyesuaian",
  count: "Stock opname",
  sale: "Penjualan",
  return: "Retur",
};

/** Changes a variant's stock by delta and records the move with the resulting balance. */
export async function moveStock(variantId: number, delta: number, type: string, note: string | null, user: string) {
  if (!delta) return;
  await tx(async () => {
    const v = await get<{ stock: number }>("UPDATE variants SET stock = stock + ? WHERE id = ? RETURNING stock", delta, variantId);
    if (!v) throw new Error("Varian tidak ditemukan");
    await run("INSERT INTO stock_moves(variant_id, qty, type, note, balance, user_name) VALUES(?, ?, ?, ?, ?, ?)", variantId, delta, type, note, v.stock, user);
  });
}

/** Stock count: sets the stock to the counted number. */
export async function setStock(variantId: number, counted: number, note: string | null, user: string) {
  await tx(async () => {
    const v = await get<{ stock: number }>("SELECT stock FROM variants WHERE id = ? FOR UPDATE", variantId);
    if (!v) throw new Error("Varian tidak ditemukan");
    await moveStock(variantId, counted - v.stock, "count", note, user);
  });
}
