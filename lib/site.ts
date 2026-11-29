/** Shop settings (edited in /admin/settings). This file is safe to import from client components. */
export type Site = {
  whatsapp: string;
  email: string;
  instagram: string;
  freeShippingIdr: number;
  banks: { bank: string; number: string; holder: string }[];
  announcement: { id: string; en: string };
};

export const waLink = (number: string, text?: string) => `https://wa.me/${number}${text ? `?text=${encodeURIComponent(text)}` : ""}`;

/** "BCA | 123 | Name" per line → bank list */
export function parseBanks(s: string): Site["banks"] {
  return s
    .split("\n")
    .map((l) => l.split("|").map((x) => x.trim()))
    .filter((p) => p[0])
    .map(([bank, number = "", holder = ""]) => ({ bank, number, holder }));
}
