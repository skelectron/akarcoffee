/** Shop-wide settings. Override contact details with NEXT_PUBLIC_* env vars (see .env.example). */
export const SITE = {
  name: "Akar Coffee",
  whatsapp: process.env.NEXT_PUBLIC_WHATSAPP || "6281234567890",
  email: process.env.NEXT_PUBLIC_EMAIL || "hello@akarcoffee.com",
  instagram: process.env.NEXT_PUBLIC_INSTAGRAM || "https://instagram.com/akarcoffee",
  /** Bank accounts shown after checkout for Indonesian orders. */
  banks: [
    { bank: "BCA", number: "000 000 0000", holder: "Akar Coffee" },
    { bank: "Mandiri", number: "000 000 000 0000", holder: "Akar Coffee" },
  ],
  /** Free domestic shipping above this subtotal (IDR). */
  freeShippingIdr: 300_000,
};

export const waLink = (text?: string) =>
  `https://wa.me/${SITE.whatsapp}${text ? `?text=${encodeURIComponent(text)}` : ""}`;
