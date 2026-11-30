/**
 * Starting international shipping table, inserted once (lib/seed.ts). Edit in /admin/shipping.
 * The USD prices are PLACEHOLDERS — replace with your Pos Indonesia (EMS) and DHL rate cards.
 */

export const DEFAULT_SERVICES = [
  { code: "economy", name_en: "Economy (Pos Indonesia EMS)", name_id: "Ekonomi (Pos Indonesia EMS)", eta_en: "7–21 days", eta_id: "7–21 hari" },
  { code: "express", name_en: "Express (DHL)", name_id: "Ekspres (DHL)", eta_en: "3–5 days", eta_id: "3–5 hari" },
];

/** Upper weight of each bracket, in grams (chargeable weight incl. packaging). */
export const DEFAULT_BRACKETS = [500, 1000, 2000, 3000, 5000, 10000, 20000];

/** "*" = every country not listed in another zone. */
export const DEFAULT_ZONES: { name: string; countries: string; economy: number[] }[] = [
  { name: "ASEAN", countries: "SG,MY,TH,PH,VN,BN,KH,LA,MM,TL", economy: [14, 18, 26, 34, 48, 85, 160] },
  { name: "East Asia", countries: "JP,KR,CN,HK,TW,MO", economy: [16, 21, 31, 41, 58, 105, 195] },
  { name: "Oceania", countries: "AU,NZ", economy: [18, 24, 35, 46, 66, 120, 225] },
  {
    name: "Middle East & South Asia",
    countries: "AE,SA,QA,KW,BH,OM,JO,IL,TR,IN,PK,BD,LK,NP,MV",
    economy: [19, 25, 37, 49, 70, 128, 240],
  },
  {
    name: "Europe & UK",
    countries: "GB,IE,FR,DE,NL,BE,LU,AT,CH,IT,ES,PT,DK,SE,NO,FI,IS,PL,CZ,SK,HU,SI,HR,RO,BG,GR,EE,LV,LT,CY,MT",
    economy: [22, 29, 43, 57, 82, 150, 285],
  },
  { name: "North America", countries: "US,CA,MX", economy: [24, 32, 47, 62, 90, 165, 310] },
  { name: "Rest of world", countries: "*", economy: [28, 37, 55, 72, 105, 195, 365] },
];

/** Placeholder express price derived from economy. */
export const expressFromEconomy = (usd: number) => Math.round(usd * 1.9 + 8);
