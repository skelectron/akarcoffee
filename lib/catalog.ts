/**
 * Catalog — static for now. The partner roasters below are SAMPLE brands with made-up products;
 * replace them with the real brands you carry (or move this into a database + admin later).
 */
import type { Price } from "./format";

export type Roast = "light" | "medium" | "medium-dark" | "dark";
export const ROASTS: Roast[] = ["light", "medium", "medium-dark", "dark"];
export const GRINDS = ["whole", "espresso", "moka", "filter", "french"] as const;
export type Grind = (typeof GRINDS)[number];

type Bi = { id: string; en: string };

export type Brand = {
  slug: string;
  name: string;
  city: string;
  since: number;
  own?: boolean;
  /** label colour used on the placeholder bag art */
  color: string;
  tagline: Bi;
  story: Bi;
};

export type Size = { grams: number; price: Price; stock: number };

export type Product = {
  slug: string;
  name: string;
  brand: string;
  kind: "single" | "blend";
  origin: string; // shop filter, e.g. "Gayo"
  region: string; // e.g. "Aceh Tengah, Sumatra"
  altitude: string;
  process: string;
  varietal: string;
  roast: Roast;
  notes: { id: string[]; en: string[] };
  description: Bi;
  badge?: "new" | "best";
  added: string; // YYYY-MM-DD, for "newest" sort
  sizes: Size[];
};

export const BRANDS: Brand[] = [
  {
    slug: "akar-coffee",
    name: "Akar Coffee",
    city: "Jakarta",
    since: 2026,
    own: true,
    color: "#3b2418",
    tagline: { id: "Kopi yang berakar.", en: "Coffee with roots." },
    story: {
      id: "Lini sangraian kami sendiri. Green bean dibeli langsung dari petani di Gayo, Kintamani, Toraja dan Flores, disangrai dalam batch kecil setiap minggu.",
      en: "Our own roasting line. Green beans bought directly from farmers in Gayo, Kintamani, Toraja and Flores, roasted in small batches every week.",
    },
  },
  {
    slug: "lereng-roastery",
    name: "Lereng Roastery",
    city: "Bandung",
    since: 2019,
    color: "#5d6b3a",
    tagline: { id: "Kopi dari lereng gunung Jawa Barat.", en: "Coffee from the slopes of West Java." },
    story: {
      id: "Roaster kecil di kaki Gunung Malabar yang fokus pada kopi Priangan dengan proses eksperimental.",
      en: "A small roaster at the foot of Mount Malabar focused on Preanger coffee and experimental processing.",
    },
  },
  {
    slug: "tanah-tinggi",
    name: "Tanah Tinggi Coffee",
    city: "Medan",
    since: 2016,
    color: "#7a3b2a",
    tagline: { id: "Karakter Sumatra yang tebal dan earthy.", en: "Bold, earthy Sumatran character." },
    story: {
      id: "Dari Medan, Tanah Tinggi menyangrai kopi Mandailing dan Lintong dengan profil klasik yang tebal.",
      en: "Based in Medan, Tanah Tinggi roasts Mandheling and Lintong coffees with a classic, full-bodied profile.",
    },
  },
  {
    slug: "sumbu-coffee-lab",
    name: "Sumbu Coffee Lab",
    city: "Yogyakarta",
    since: 2021,
    color: "#2f5d62",
    tagline: { id: "Kopi timur Indonesia, diseduh dengan rasa ingin tahu.", en: "Eastern Indonesian coffee, roasted with curiosity." },
    story: {
      id: "Laboratorium sangrai kecil yang mengangkat kopi dari Papua, Flores dan Temanggung.",
      en: "A small roasting lab championing coffees from Papua, Flores and Temanggung.",
    },
  },
  {
    slug: "pagi-kopi",
    name: "Pagi Kopi",
    city: "Malang",
    since: 2018,
    color: "#b5762a",
    tagline: { id: "Kopi harian untuk pagi yang baik.", en: "Everyday coffee for good mornings." },
    story: {
      id: "Blend dan robusta fine dari Jawa Timur — pas untuk espresso, susu, dan kopi tubruk.",
      en: "Blends and fine robusta from East Java — made for espresso, milk drinks and kopi tubruk.",
    },
  },
];

/** Standard 200 g / 500 g / 1 kg sizes from the 200 g price. */
function sizes(idr200: number, usd200: number, stock = [24, 12, 6]): Size[] {
  return [
    { grams: 200, price: { idr: idr200, usd: usd200 }, stock: stock[0] },
    { grams: 500, price: { idr: Math.round((idr200 * 2.3) / 1000) * 1000, usd: Math.round(usd200 * 2.3) - 0.01 }, stock: stock[1] },
    { grams: 1000, price: { idr: Math.round((idr200 * 4.2) / 1000) * 1000, usd: Math.round(usd200 * 4.2) - 0.01 }, stock: stock[2] },
  ];
}

export const PRODUCTS: Product[] = [
  // ---------- Akar Coffee (own brand) ----------
  {
    slug: "akar-gayo-wine",
    name: "Gayo Wine",
    brand: "akar-coffee",
    kind: "single",
    origin: "Gayo",
    region: "Aceh Tengah, Sumatra",
    altitude: "1.400–1.600 m",
    process: "Natural",
    varietal: "Ateng, Tim Tim",
    roast: "light",
    notes: { id: ["Anggur merah", "Cokelat hitam", "Rempah"], en: ["Red wine", "Dark chocolate", "Spice"] },
    description: {
      id: "Ceri kopi difermentasi lebih lama sebelum dijemur, menghasilkan rasa buah yang dalam seperti anggur merah dengan akhir cokelat yang manis. Cocok untuk V60 dan Aeropress.",
      en: "Cherries are fermented longer before drying, giving deep red-wine fruit and a sweet chocolate finish. Lovely as pour over or Aeropress.",
    },
    badge: "best",
    added: "2026-10-01",
    sizes: sizes(135_000, 15.99),
  },
  {
    slug: "akar-kintamani-honey",
    name: "Kintamani Honey",
    brand: "akar-coffee",
    kind: "single",
    origin: "Kintamani",
    region: "Bangli, Bali",
    altitude: "1.200–1.500 m",
    process: "Honey",
    varietal: "Kopyol, S795",
    roast: "light",
    notes: { id: ["Jeruk", "Madu", "Teh hitam"], en: ["Orange", "Honey", "Black tea"] },
    description: {
      id: "Ditanam berdampingan dengan pohon jeruk di dataran tinggi Batur. Proses honey memberi rasa manis madu dan keasaman jeruk yang bersih.",
      en: "Grown among citrus trees on the Batur highlands. Honey processing brings out honeyed sweetness and clean citrus acidity.",
    },
    badge: "new",
    added: "2026-11-20",
    sizes: sizes(125_000, 14.99),
  },
  {
    slug: "akar-toraja-sapan",
    name: "Toraja Sapan",
    brand: "akar-coffee",
    kind: "single",
    origin: "Toraja",
    region: "Tana Toraja, Sulawesi",
    altitude: "1.500–1.900 m",
    process: "Full washed",
    varietal: "Typica, S795",
    roast: "medium",
    notes: { id: ["Karamel", "Kacang", "Rempah manis"], en: ["Caramel", "Nutty", "Sweet spice"] },
    description: {
      id: "Dari desa Sapan di ketinggian hampir 2.000 m. Bersih, manis, dan seimbang — kopi yang ramah untuk semua metode seduh.",
      en: "From Sapan village at nearly 2,000 m. Clean, sweet and balanced — a coffee that works with every brew method.",
    },
    added: "2026-09-12",
    sizes: sizes(130_000, 15.49),
  },
  {
    slug: "akar-flores-bajawa",
    name: "Flores Bajawa",
    brand: "akar-coffee",
    kind: "single",
    origin: "Flores",
    region: "Ngada, Nusa Tenggara Timur",
    altitude: "1.300–1.600 m",
    process: "Washed",
    varietal: "Lini S, Typica",
    roast: "medium",
    notes: { id: ["Cokelat susu", "Vanila", "Apel"], en: ["Milk chocolate", "Vanilla", "Apple"] },
    description: {
      id: "Tumbuh di tanah vulkanik sekitar Gunung Inerie. Body lembut, manis cokelat dan vanila dengan sedikit kesegaran apel.",
      en: "Grown on volcanic soil around Mount Inerie. Smooth body, chocolate and vanilla sweetness with a hint of fresh apple.",
    },
    added: "2026-08-30",
    sizes: sizes(120_000, 14.49),
  },
  {
    slug: "akar-tunjang-espresso",
    name: "Akar Tunjang Espresso",
    brand: "akar-coffee",
    kind: "blend",
    origin: "Blend",
    region: "Gayo · Toraja · Temanggung",
    altitude: "900–1.600 m",
    process: "Washed & natural",
    varietal: "Arabica 80%, robusta fine 20%",
    roast: "medium-dark",
    notes: { id: ["Gula aren", "Cokelat hitam", "Hazelnut"], en: ["Palm sugar", "Dark chocolate", "Hazelnut"] },
    description: {
      id: "Blend andalan kami untuk espresso dan kopi susu. Tebal, manis gula aren, dan crema yang pekat.",
      en: "Our house blend for espresso and milk drinks. Full-bodied, palm-sugar sweet, with a thick crema.",
    },
    badge: "best",
    added: "2026-07-01",
    sizes: sizes(110_000, 12.99, [40, 20, 15]),
  },

  // ---------- partner roasters (sample data) ----------
  {
    slug: "lereng-malabar-natural",
    name: "Malabar Natural",
    brand: "lereng-roastery",
    kind: "single",
    origin: "Jawa",
    region: "Pangalengan, Jawa Barat",
    altitude: "1.400–1.700 m",
    process: "Natural",
    varietal: "Sigararutang, Lini S",
    roast: "light",
    notes: { id: ["Stroberi", "Kakao", "Gula merah"], en: ["Strawberry", "Cacao", "Brown sugar"] },
    description: {
      id: "Kopi Priangan klasik dengan proses natural — manis buah beri yang jelas dan body sedang.",
      en: "Classic Preanger coffee, naturally processed — clear berry sweetness and a medium body.",
    },
    badge: "new",
    added: "2026-11-15",
    sizes: sizes(115_000, 13.99),
  },
  {
    slug: "lereng-puntang-honey",
    name: "Puntang Honey",
    brand: "lereng-roastery",
    kind: "single",
    origin: "Jawa",
    region: "Gunung Puntang, Jawa Barat",
    altitude: "1.300–1.500 m",
    process: "Honey",
    varietal: "Typica, Ateng",
    roast: "medium",
    notes: { id: ["Jeruk nipis", "Karamel", "Bunga"], en: ["Lime", "Caramel", "Floral"] },
    description: {
      id: "Cerah dan floral dengan manis karamel. Seimbang untuk filter maupun espresso.",
      en: "Bright and floral with caramel sweetness. Balanced as filter or espresso.",
    },
    added: "2026-09-01",
    sizes: sizes(118_000, 13.99),
  },
  {
    slug: "tanah-tinggi-mandailing",
    name: "Mandailing Grade 1",
    brand: "tanah-tinggi",
    kind: "single",
    origin: "Sumatra",
    region: "Mandailing Natal, Sumatra Utara",
    altitude: "1.100–1.500 m",
    process: "Giling basah (wet-hulled)",
    varietal: "Sigararutang, Typica",
    roast: "dark",
    notes: { id: ["Tanah", "Tembakau", "Cokelat hitam"], en: ["Earthy", "Tobacco", "Dark chocolate"] },
    description: {
      id: "Kopi Sumatra yang tebal dan rendah asam, dengan karakter earthy khas giling basah.",
      en: "A heavy-bodied, low-acid Sumatran with the earthy character of wet-hulling.",
    },
    badge: "best",
    added: "2026-06-10",
    sizes: sizes(105_000, 12.99),
  },
  {
    slug: "tanah-tinggi-lintong",
    name: "Lintong Nihuta",
    brand: "tanah-tinggi",
    kind: "single",
    origin: "Sumatra",
    region: "Humbang Hasundutan, Sumatra Utara",
    altitude: "1.300–1.500 m",
    process: "Giling basah (wet-hulled)",
    varietal: "Ateng, Sigararutang",
    roast: "medium-dark",
    notes: { id: ["Cedar", "Gula aren", "Rempah"], en: ["Cedar", "Palm sugar", "Spice"] },
    description: {
      id: "Dari dataran tinggi selatan Danau Toba. Herbal, manis, dan berempah.",
      en: "From the highlands south of Lake Toba. Herbal, sweet and spicy.",
    },
    added: "2026-08-01",
    sizes: sizes(110_000, 12.99),
  },
  {
    slug: "sumbu-wamena",
    name: "Papua Wamena",
    brand: "sumbu-coffee-lab",
    kind: "single",
    origin: "Papua",
    region: "Lembah Baliem, Papua",
    altitude: "1.500–2.000 m",
    process: "Washed",
    varietal: "Typica",
    roast: "medium",
    notes: { id: ["Cokelat", "Rempah", "Buah kering"], en: ["Chocolate", "Spice", "Dried fruit"] },
    description: {
      id: "Kopi Typica tua dari Lembah Baliem, ditanam tanpa pupuk kimia. Langka, manis, dan bersih.",
      en: "Heirloom Typica from the Baliem Valley, grown without chemical fertilisers. Rare, sweet and clean.",
    },
    badge: "new",
    added: "2026-11-25",
    sizes: sizes(150_000, 17.99, [10, 5, 2]),
  },
  {
    slug: "sumbu-temanggung-robusta",
    name: "Temanggung Fine Robusta",
    brand: "sumbu-coffee-lab",
    kind: "single",
    origin: "Jawa",
    region: "Temanggung, Jawa Tengah",
    altitude: "700–900 m",
    process: "Natural",
    varietal: "Robusta",
    roast: "medium-dark",
    notes: { id: ["Kacang panggang", "Cokelat", "Gula aren"], en: ["Roasted peanut", "Chocolate", "Palm sugar"] },
    description: {
      id: "Robusta petik merah yang diproses dengan teliti — manis dan tebal, jauh dari pahit gosong.",
      en: "Red-cherry-picked robusta, carefully processed — sweet and heavy, nothing like burnt bitterness.",
    },
    added: "2026-07-20",
    sizes: sizes(85_000, 10.99),
  },
  {
    slug: "pagi-kopi-house-blend",
    name: "Pagi House Blend",
    brand: "pagi-kopi",
    kind: "blend",
    origin: "Blend",
    region: "Dampit · Ijen",
    altitude: "600–1.400 m",
    process: "Washed & natural",
    varietal: "Arabica 60%, robusta 40%",
    roast: "dark",
    notes: { id: ["Cokelat", "Karamel gosong", "Kacang"], en: ["Chocolate", "Burnt caramel", "Nutty"] },
    description: {
      id: "Blend harian untuk kopi susu gula aren dan tubruk. Tebal, manis, dan konsisten.",
      en: "An everyday blend for iced palm-sugar lattes and kopi tubruk. Bold, sweet and consistent.",
    },
    badge: "best",
    added: "2026-05-05",
    sizes: sizes(80_000, 9.99, [50, 30, 20]),
  },
  {
    slug: "pagi-kopi-ijen-raung",
    name: "Ijen Raung",
    brand: "pagi-kopi",
    kind: "single",
    origin: "Jawa",
    region: "Bondowoso, Jawa Timur",
    altitude: "1.100–1.500 m",
    process: "Washed",
    varietal: "Lini S, Typica",
    roast: "medium",
    notes: { id: ["Gula kelapa", "Jeruk", "Kayu manis"], en: ["Coconut sugar", "Citrus", "Cinnamon"] },
    description: {
      id: "Dari kebun di antara Gunung Ijen dan Raung. Manis, bersih, dan sedikit berempah.",
      en: "From farms between Mount Ijen and Mount Raung. Sweet, clean and gently spiced.",
    },
    added: "2026-10-18",
    sizes: sizes(100_000, 11.99, [20, 8, 0]),
  },
];

// ---------- queries ----------

export const getBrand = (slug: string) => BRANDS.find((b) => b.slug === slug);
export const getProduct = (slug: string) => PRODUCTS.find((p) => p.slug === slug);
export const brandOf = (p: Product) => getBrand(p.brand)!;
export const productsOf = (brand: string) => PRODUCTS.filter((p) => p.brand === brand);
export const ORIGINS = [...new Set(PRODUCTS.map((p) => p.origin))];
export const PROCESSES = [...new Set(PRODUCTS.map((p) => p.process.split(" (")[0]))];
export const minPrice = (p: Product) => p.sizes[0].price;
export const inStock = (p: Product) => p.sizes.some((s) => s.stock > 0);

export type Filter = { brand?: string; origin?: string; roast?: string; process?: string; q?: string; sort?: string };

export function listProducts(f: Filter = {}): Product[] {
  const q = f.q?.trim().toLowerCase();
  let list = PRODUCTS.filter(
    (p) =>
      (!f.brand || p.brand === f.brand) &&
      (!f.origin || p.origin === f.origin) &&
      (!f.roast || p.roast === f.roast) &&
      (!f.process || p.process.startsWith(f.process)) &&
      (!q ||
        [p.name, p.origin, p.region, p.process, p.varietal, brandOf(p).name, ...p.notes.en, ...p.notes.id]
          .join(" ")
          .toLowerCase()
          .includes(q)),
  );
  const own = (p: Product) => (brandOf(p).own ? 0 : 1);
  switch (f.sort) {
    case "new":
      list = [...list].sort((a, b) => b.added.localeCompare(a.added));
      break;
    case "name":
      list = [...list].sort((a, b) => a.name.localeCompare(b.name));
      break;
    case "price_asc":
      list = [...list].sort((a, b) => minPrice(a).idr - minPrice(b).idr);
      break;
    case "price_desc":
      list = [...list].sort((a, b) => minPrice(b).idr - minPrice(a).idr);
      break;
    default: // featured: our own roasts first, then best sellers
      list = [...list].sort((a, b) => own(a) - own(b) || Number(b.badge === "best") - Number(a.badge === "best"));
  }
  return list;
}
