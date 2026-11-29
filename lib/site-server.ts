import "server-only";
import { cache } from "react";
import { getSettings } from "./db";
import { parseBanks, type Site } from "./site";

/** Shop settings for this request (cached per request). */
export const getSite = cache(async (): Promise<Site> => {
  const s = await getSettings();
  return {
    whatsapp: (s.whatsapp || "6281234567890").replace(/\D/g, ""),
    email: s.email || "hello@akarcoffee.com",
    instagram: s.instagram || "https://instagram.com/akarcoffee",
    freeShippingIdr: Number(s.free_shipping_idr) || 0,
    banks: parseBanks(s.banks ?? ""),
    announcement: { id: s.announcement_id ?? "", en: s.announcement_en ?? "" },
  };
});
