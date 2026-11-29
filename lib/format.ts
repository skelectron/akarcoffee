import type { Region } from "./i18n";

export const rupiah = (n: number) => "Rp" + Math.round(n).toLocaleString("id-ID");
export const usd = (n: number) => "$" + n.toFixed(2);

export type Price = { idr: number; usd: number };

/** Price in the shopper's currency: IDR for Indonesia, USD for worldwide. */
export const money = (p: Price, region: Region) => (region === "id" ? rupiah(p.idr) : usd(p.usd));
export const amount = (p: Price, region: Region) => (region === "id" ? p.idr : p.usd);
export const formatAmount = (n: number, region: Region) => (region === "id" ? rupiah(n) : usd(n));

export const grams = (g: number) => (g >= 1000 ? `${g / 1000} kg` : `${g} g`);
