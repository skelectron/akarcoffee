# Akar Coffee — Indonesian specialty coffee shop

Online shop for coffee beans: **Akar Coffee**'s own roasts plus independent Indonesian roasters, for buyers in Indonesia and worldwide. Same stack and design language as Rumah Sangkala (Next.js 16, Tailwind CSS v4, Cormorant Garamond + DM Sans), retuned to coffee colours.

## Shopping modes

The top bar switch picks the mode, and the choice is saved in a cookie. On a first visit, Indonesian browsers start in Indonesia mode and everyone else in Worldwide mode.

| | Indonesia | Worldwide |
|---|---|---|
| Language | Bahasa Indonesia | English |
| Prices | IDR | USD |
| Shipping | Free above Rp300.000, otherwise confirmed on WhatsApp | Quoted after the order |
| Payment | Bank transfer (accounts in `lib/site.ts`) | PayPal / card link sent on WhatsApp |

Text lives in `lib/i18n.ts`. Bilingual product text is stored as `{ id, en }`.

## Pages

| Route | What it shows |
|---|---|
| `/` | Hero, best sellers, Akar Coffee section, roasters, shop by origin, new arrivals |
| `/shop` | Filters for roaster, origin, roast level and process, plus search and sort |
| `/shop/[slug]` | Tasting notes, roast meter, origin details, weight (200 g / 500 g / 1 kg) and grind options |
| `/brands`, `/brands/[slug]` | Roaster pages. `/brands/akar-coffee` is the own brand. |
| `/cart`, `/checkout` | Cart is stored in localStorage. Checkout sends the order to the shop's WhatsApp. |
| `/wholesale` | Cafés, offices, roasters who want to be listed, importers |
| `/about` | Story |

## Catalog

The catalog is static in `lib/catalog.ts` (`BRANDS`, `PRODUCTS`). **Only Akar Coffee is real. The other roasters and their products are sample data.** Replace them with the brands you actually carry. Each product has its own IDR and USD price per size.

Until product photos are added, products show an illustrated coffee bag (`components/store/BagArt.tsx`) in the roaster's label colour.

## Run

Needs Node.js 22+.

```bash
npm install
cp .env.example .env.local   # WhatsApp number, email, Instagram
npm run dev                  # http://localhost:3000
```

## Deploy

Live at **https://akarcoffee.binjesoft.online** (Vercel project `akarcoffee`, team binjesoft; DNS for binjesoft.online is on Vercel).
Deploys are **manual** — pushing to GitHub does not update the site:

```bash
npx vercel --prod
```

## Next steps
- Real brands, products and photos
- Database + admin (orders, stock per roaster, consignment payouts). The Rumah Sangkala back office can be ported.
- Online payment: Midtrans for Indonesia, PayPal/Stripe for worldwide
- Shipping rates: RajaOngkir/Biteship for domestic, a courier API for international
