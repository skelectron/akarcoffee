/**
 * Initial catalog, inserted into the database on first start (lib/seed.ts), and added to existing
 * databases once by catalogV2(). After that, edit in /admin.
 *
 * Partner roasters (Awi Coffee, Excelso, Rosso, Sakha) are real partners, but their city, story and
 * products here are PLACEHOLDERS — replace them with the roasters' real line-up in /admin.
 * Green-bean lots and their prices are SAMPLES too.
 */
import type { Price } from "./format";
import type { Roast } from "./coffee";


type Bi = { id: string; en: string };

export type Brand = {
  slug: string;
  name: string;
  city: string;
  since?: number;
  own?: boolean;
  /** label colour used on the placeholder bag art */
  color: string;
  tagline: Bi;
  story: Bi;
};

export type Size = { grams: number; price: Price; stock: number };

/** Green-bean lot specs; sacks are sold per kg on quote, sample bags through the normal sizes. */
export type GreenSpec = {
  grade: string;
  screen: string;
  moisture: number;
  cup: number;
  crop: string;
  bulkIdrKg: number;
  bulkUsdKg: number;
  moqKg: number;
  kgAvailable: number;
  sackKg: number;
};

export type Product = {
  slug: string;
  name: string;
  brand: string;
  kind: "single" | "blend" | "green";
  green?: GreenSpec;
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
  // ---------- partner roasters: city / story are placeholders, fill in /admin ----------
  {
    slug: "awi-coffee",
    name: "Awi Coffee",
    city: "",
    color: "#6b4a2b",
    tagline: { id: "Roaster partner Akar Coffee.", en: "An Akar Coffee partner roaster." },
    story: {
      id: "Profil roaster ini belum diisi. Lengkapi cerita, kota dan tahun berdiri di back office.",
      en: "This roaster's profile is still to come. Add their story, city and founding year in the back office.",
    },
  },
  {
    slug: "excelso",
    name: "Excelso",
    city: "",
    color: "#8a2f2a",
    tagline: { id: "Roaster partner Akar Coffee.", en: "An Akar Coffee partner roaster." },
    story: {
      id: "Profil roaster ini belum diisi. Lengkapi cerita, kota dan tahun berdiri di back office.",
      en: "This roaster's profile is still to come. Add their story, city and founding year in the back office.",
    },
  },
  {
    slug: "rosso",
    name: "Rosso",
    city: "",
    color: "#a0302f",
    tagline: { id: "Roaster partner Akar Coffee.", en: "An Akar Coffee partner roaster." },
    story: {
      id: "Profil roaster ini belum diisi. Lengkapi cerita, kota dan tahun berdiri di back office.",
      en: "This roaster's profile is still to come. Add their story, city and founding year in the back office.",
    },
  },
  {
    slug: "sakha",
    name: "Sakha",
    city: "",
    color: "#2f5a4a",
    tagline: { id: "Roaster partner Akar Coffee.", en: "An Akar Coffee partner roaster." },
    story: {
      id: "Profil roaster ini belum diisi. Lengkapi cerita, kota dan tahun berdiri di back office.",
      en: "This roaster's profile is still to come. Add their story, city and founding year in the back office.",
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

  // ---------- partner roasters: PLACEHOLDER products, replace with the real line-up ----------
  partner("awi-coffee", "awi-house-blend", "Awi House Blend", "blend", "Blend", "Gayo · Jawa", "Washed & natural", "Arabica, robusta fine", "medium-dark",
    ["Cokelat", "Gula aren", "Kacang"], ["Chocolate", "Palm sugar", "Nutty"], 105_000, 12.49, "best"),
  partner("awi-coffee", "awi-java-preanger", "Java Preanger", "single", "Jawa", "Jawa Barat", "Washed", "Sigararutang, Lini S", "medium",
    ["Gula merah", "Jeruk", "Teh"], ["Brown sugar", "Citrus", "Tea"], 115_000, 13.49),
  partner("excelso", "excelso-toraja", "Toraja", "single", "Toraja", "Tana Toraja, Sulawesi", "Washed", "Typica, S795", "medium",
    ["Karamel", "Rempah", "Cokelat"], ["Caramel", "Spice", "Chocolate"], 125_000, 14.49),
  partner("excelso", "excelso-espresso-blend", "Espresso Blend", "blend", "Blend", "Sumatra · Jawa", "Washed & wet-hulled", "Arabica", "dark",
    ["Cokelat hitam", "Karamel gosong", "Kayu"], ["Dark chocolate", "Burnt caramel", "Woody"], 110_000, 12.99),
  partner("rosso", "rosso-espresso", "Rosso Espresso", "blend", "Blend", "Gayo · Temanggung", "Washed & natural", "Arabica 70%, robusta fine 30%", "dark",
    ["Cokelat", "Hazelnut", "Gula aren"], ["Chocolate", "Hazelnut", "Palm sugar"], 100_000, 11.99, "best"),
  partner("rosso", "rosso-bali-kintamani", "Bali Kintamani", "single", "Kintamani", "Bangli, Bali", "Natural", "Kopyol, S795", "medium",
    ["Jeruk", "Madu", "Buah merah"], ["Orange", "Honey", "Red fruit"], 120_000, 13.99, "new"),
  partner("sakha", "sakha-gayo-natural", "Gayo Natural", "single", "Gayo", "Aceh Tengah, Sumatra", "Natural", "Ateng, Tim Tim", "light",
    ["Stroberi", "Anggur", "Kakao"], ["Strawberry", "Grape", "Cacao"], 130_000, 14.99, "new"),
  partner("sakha", "sakha-flores-bajawa", "Flores Bajawa", "single", "Flores", "Ngada, Nusa Tenggara Timur", "Semi-washed", "Lini S, Typica", "medium",
    ["Cokelat susu", "Vanila", "Apel"], ["Milk chocolate", "Vanilla", "Apple"], 118_000, 13.99),

  // ---------- green beans (Akar Coffee, SAMPLE lots and prices) ----------
  green("green-gayo-grade-1", "Gayo Grade 1", "Gayo", "Aceh Tengah, Sumatra", "1.400–1.600 m", "Giling basah (wet-hulled)", "Ateng, Tim Tim, Bourbon",
    { grade: "Grade 1", screen: "16+", moisture: 12.5, cup: 84, bulkIdrKg: 165_000, bulkUsdKg: 10.5, kgAvailable: 1800 },
    ["Cokelat", "Rempah", "Herbal"], ["Chocolate", "Spice", "Herbal"],
    { id: "Gayo klasik dari koperasi petani di Bener Meriah dan Aceh Tengah. Body tebal, rendah asam, cocok untuk espresso dan blend.",
      en: "Classic Gayo from farmer co-ops in Bener Meriah and Central Aceh. Heavy body, low acidity — a workhorse for espresso and blends." }),
  green("green-gayo-natural", "Gayo Natural Specialty", "Gayo", "Aceh Tengah, Sumatra", "1.500–1.650 m", "Natural", "Ateng, Tim Tim",
    { grade: "Specialty", screen: "16+", moisture: 11.5, cup: 86, bulkIdrKg: 230_000, bulkUsdKg: 14.5, kgAvailable: 600 },
    ["Anggur", "Stroberi", "Cokelat hitam"], ["Wine", "Strawberry", "Dark chocolate"],
    { id: "Ceri dijemur utuh di para-para selama 3–4 minggu. Buah yang jelas dan manis, untuk filter dan espresso single origin.",
      en: "Whole cherries dried on raised beds for 3–4 weeks. Clear, sweet fruit for filter and single-origin espresso." }),
  green("green-mandheling-g1", "Mandheling G1 Triple-Picked", "Sumatra", "Tapanuli, Sumatra Utara", "1.100–1.500 m", "Giling basah (wet-hulled)", "Sigararutang, Typica",
    { grade: "Grade 1 TP", screen: "17+", moisture: 12.5, cup: 83, bulkIdrKg: 155_000, bulkUsdKg: 9.8, kgAvailable: 2400 },
    ["Tanah", "Cedar", "Cokelat hitam"], ["Earthy", "Cedar", "Dark chocolate"],
    { id: "Disortir tangan tiga kali untuk mengurangi cacat. Profil Sumatra yang tebal dan earthy.",
      en: "Hand-sorted three times to minimise defects. The heavy, earthy Sumatran profile importers ask for." }),
  green("green-java-preanger", "Java Preanger", "Jawa", "Pangalengan, Jawa Barat", "1.300–1.600 m", "Washed", "Sigararutang, Lini S, Typica",
    { grade: "Grade 1", screen: "16+", moisture: 12, cup: 84, bulkIdrKg: 175_000, bulkUsdKg: 11, kgAvailable: 900 },
    ["Gula merah", "Jeruk", "Teh hitam"], ["Brown sugar", "Citrus", "Black tea"],
    { id: "Kopi Priangan dari lereng Malabar. Bersih, manis, dan seimbang.",
      en: "Preanger coffee from the slopes of Mount Malabar. Clean, sweet and balanced." }),
  green("green-java-ijen", "Java Ijen", "Jawa", "Bondowoso, Jawa Timur", "1.200–1.500 m", "Washed", "Lini S, Typica",
    { grade: "Grade 1", screen: "16+", moisture: 12, cup: 83, bulkIdrKg: 150_000, bulkUsdKg: 9.5, kgAvailable: 1500 },
    ["Gula kelapa", "Kayu manis", "Kacang"], ["Coconut sugar", "Cinnamon", "Nutty"],
    { id: "Dari dataran tinggi Ijen–Raung. Manis, bersih, sedikit berempah — andal untuk house blend.",
      en: "From the Ijen–Raung plateau. Sweet, clean and gently spiced — a reliable house-blend base." }),
  green("green-bali-kintamani-natural", "Bali Kintamani Natural", "Kintamani", "Bangli, Bali", "1.200–1.500 m", "Natural", "Kopyol, S795",
    { grade: "Grade 1", screen: "16+", moisture: 11.5, cup: 85, bulkIdrKg: 190_000, bulkUsdKg: 12, kgAvailable: 700 },
    ["Jeruk", "Madu", "Buah tropis"], ["Orange", "Honey", "Tropical fruit"],
    { id: "Ditanam bersama jeruk di sistem subak abian Kintamani. Natural yang cerah dan manis.",
      en: "Grown among citrus under Kintamani's subak abian farming system. A bright, sweet natural." }),
  green("green-toraja-sapan", "Toraja Sapan", "Toraja", "Tana Toraja, Sulawesi", "1.500–1.800 m", "Washed", "S795, Typica",
    { grade: "Grade 1", screen: "16+", moisture: 12, cup: 85, bulkIdrKg: 200_000, bulkUsdKg: 12.5, kgAvailable: 800 },
    ["Karamel", "Rempah manis", "Kacang"], ["Caramel", "Sweet spice", "Nutty"],
    { id: "Dari desa Sapan di ketinggian hampir 2.000 m. Kompleks, manis, body sedang.",
      en: "From Sapan village at nearly 2,000 m. Complex and sweet with a medium body." }),
  green("green-flores-bajawa", "Flores Bajawa", "Flores", "Ngada, Nusa Tenggara Timur", "1.300–1.600 m", "Semi-washed", "Lini S, Typica",
    { grade: "Grade 1", screen: "16+", moisture: 12, cup: 84, bulkIdrKg: 170_000, bulkUsdKg: 10.8, kgAvailable: 1000 },
    ["Cokelat susu", "Vanila", "Apel"], ["Milk chocolate", "Vanilla", "Apple"],
    { id: "Tanah vulkanik Gunung Inerie. Body lembut, manis cokelat dan vanila.",
      en: "Volcanic soil around Mount Inerie. Smooth body with chocolate and vanilla sweetness." }),
  green("green-papua-wamena", "Papua Wamena", "Papua", "Lembah Baliem, Papua", "1.500–2.000 m", "Washed", "Typica",
    { grade: "Grade 1", screen: "16+", moisture: 12, cup: 85, bulkIdrKg: 220_000, bulkUsdKg: 13.8, kgAvailable: 400 },
    ["Cokelat", "Buah kering", "Rempah"], ["Chocolate", "Dried fruit", "Spice"],
    { id: "Typica tua dari Lembah Baliem, ditanam tanpa pupuk kimia. Jumlah terbatas.",
      en: "Heirloom Typica from the Baliem Valley, grown without chemical fertilisers. Limited volume." }),
  green("green-temanggung-fine-robusta", "Fine Robusta Temanggung", "Jawa", "Temanggung, Jawa Tengah", "700–900 m", "Natural", "Robusta",
    { grade: "Fine Robusta", screen: "16+", moisture: 12.5, cup: 82, bulkIdrKg: 75_000, bulkUsdKg: 4.8, kgAvailable: 3000 },
    ["Kacang panggang", "Cokelat", "Gula aren"], ["Roasted peanut", "Chocolate", "Palm sugar"],
    { id: "Robusta petik merah yang diproses teliti — manis dan tebal, untuk blend espresso dan kopi susu.",
      en: "Red-cherry-picked robusta, carefully processed — sweet and heavy, for espresso blends and milk coffee." }),
];

/** Placeholder product for a partner roaster (200 g / 500 g / 1 kg). */
function partner(
  brand: string, slug: string, name: string, kind: "single" | "blend", origin: string, region: string, process: string, varietal: string,
  roast: Roast, notesId: string[], notesEn: string[], idr200: number, usd200: number, badge?: "new" | "best",
): Product {
  return {
    slug, name, brand, kind, origin, region, altitude: "", process, varietal, roast,
    notes: { id: notesId, en: notesEn },
    description: {
      id: "Contoh produk — ganti dengan deskripsi asli dari roaster di back office.",
      en: "Sample listing — replace with the roaster's own description in the back office.",
    },
    badge, added: "2026-11-30", sizes: sizes(idr200, usd200, [12, 6, 3]),
  };
}

/** Green-bean lot: 1 kg and 5 kg sample bags in the cart; 60 kg sacks per kg on quote (MOQ 60 kg). */
function green(
  slug: string, name: string, origin: string, region: string, altitude: string, process: string, varietal: string,
  spec: Pick<GreenSpec, "grade" | "screen" | "moisture" | "cup" | "bulkIdrKg" | "bulkUsdKg" | "kgAvailable">,
  notesId: string[], notesEn: string[], description: Bi,
): Product {
  const idr = (kg: number, markup: number) => Math.round((spec.bulkIdrKg * kg * markup) / 1000) * 1000;
  const usd = (kg: number, markup: number) => Math.round(spec.bulkUsdKg * kg * markup) - 0.01;
  return {
    slug, name, brand: "akar-coffee", kind: "green", origin, region, altitude, process, varietal, roast: "light",
    green: { ...spec, crop: "2026", moqKg: 60, sackKg: 60 },
    notes: { id: notesId, en: notesEn }, description, added: "2026-11-30",
    sizes: [
      { grams: 1000, price: { idr: idr(1, 1.4), usd: usd(1, 1.4) }, stock: 20 },
      { grams: 5000, price: { idr: idr(5, 1.25), usd: usd(5, 1.25) }, stock: 8 },
    ],
  };
}
