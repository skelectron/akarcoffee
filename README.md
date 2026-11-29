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
| `/cart`, `/checkout` | Cart is stored in localStorage. Checkout saves the order (prices and stock checked on the server, stock reserved) |
| `/order/[number]?k=…` | Buyer's order page with a signed link: status, totals, bank details or "shipping quote coming", tracking, and a button to send the order on WhatsApp |
| `/wholesale` | Cafés, offices, roasters who want to be listed, importers |
| `/about` | Story |

## Back office (`/admin`)

Log in at **/admin**. The first admin account is created from `ADMIN_EMAIL` / `ADMIN_PASSWORD` the first time the database is empty. Change the password in Pengaturan → Akun saya.

| Menu | What it does |
|---|---|
| Dashboard | New orders, ready to ship, unpaid, paid sales in the last 30 days (IDR + USD), low stock, stock value (owned vs consignment) |
| Pesanan | Website and manual orders. New → Diproses (paid) → Dikirim → Selesai, or Dibatalkan. Set shipping (international quote or domestic), mark paid, ship with courier and tracking, cancel (stock returned), WhatsApp the buyer with their order link |
| Pesanan manual | Orders from Instagram, WhatsApp or offline: pick sizes and grind, IDR or USD, shipping, discount, already paid |
| Produk | Roaster, origin, process, roast, tasting notes and description in ID + EN, label, and sizes with IDR + USD price, cost and minimum stock |
| Roaster | Roaster page text, label colour, and supply model: own roast, **beli putus** (bought outright) or **konsinyasi** (consignment, with a commission %) |
| Stok & Riwayat | Receive goods, adjust stock, stock count, and the history of every move |
| Pengaturan | WhatsApp number, email, Instagram, bank accounts, free-shipping limit, top-bar text, users |

**Roles.** *Admin* sees everything. *Staff* can manage products and stock but never sees costs, commissions or settings.

**Stock and orders.** Stock is reserved when an order is created (website or manual) and returned when it is cancelled. Each order line stores a snapshot of its cost, supply model and commission, for consignment payouts.

**Consignment.** A size's *modal* (cost) is what we pay the roaster. When it is left empty on a consignment product, it is set to price minus the roaster's commission. A product can override its roaster's supply model.

The tables are created automatically on the first request (`lib/db.ts`). The first run also fills the catalog from `lib/seed-data.ts`: Akar Coffee plus **sample** partner roasters with made-up products. Replace or hide the sample roasters in the admin.

Until product photos are added, products show an illustrated coffee bag (`components/store/BagArt.tsx`) in the roaster's label colour.

## Run

Needs Node.js 22+. Local development uses an embedded Postgres (PGlite) in `data/`, so no database server is needed.

```bash
npm install
cp .env.example .env.local   # PGlite database + local admin login
npm run dev                  # http://localhost:3000, admin at /admin
```

## Deploy

Live at **https://akarcoffee.binjesoft.online** (Vercel project `akarcoffee`, team binjesoft; DNS for binjesoft.online is on Vercel).
Deploys are **manual** — pushing to GitHub does not update the site:

```bash
npx vercel --prod
```

## Next steps
- Real brands, products and photos
- Consignment payout report per roaster, accounting (ported from Rumah Sangkala)
- Etsy: listings and order sync
- Product photo upload (Vercel Blob)
- Online payment: Midtrans for Indonesia, PayPal/Stripe for worldwide
- Shipping rates: RajaOngkir/Biteship for domestic, a courier API for international
