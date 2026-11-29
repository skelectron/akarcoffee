import Link from "next/link";
import { inStock, minPrice, type Product } from "@/lib/catalog";
import { ROASTS } from "@/lib/coffee";
import { money } from "@/lib/format";
import { DICTS, type Region } from "@/lib/i18n";
import { BagArt } from "./BagArt";

export const artOrigin = (p: Pick<Product, "origin" | "region">) => (p.origin === "Blend" ? p.region.split(" · ")[0] + " +" : p.origin);

export function ProductArt({ p, className = "" }: { p: Product; className?: string }) {
  return <BagArt name={p.name} brand={p.brand.name} color={p.brand.color} roast={p.roast} origin={artOrigin(p)} own={p.brand.own} className={className} />;
}

export function ProductCard({ p, region }: { p: Product; region: Region }) {
  const t = DICTS[region];
  const notes = region === "id" ? p.notes.id : p.notes.en;
  return (
    <Link href={`/shop/${p.slug}`} className="group block">
      <div className="relative grid aspect-[4/5] place-items-center overflow-hidden rounded-2xl bg-gradient-to-br from-sand to-linen/70">
        <ProductArt p={p} className="h-[78%] transition duration-700 group-hover:-rotate-2 group-hover:scale-105" />
        {p.badge && (
          <span className="absolute left-3 top-3 rounded-full bg-cream/95 px-3 py-1 text-[11px] font-medium tracking-wide text-bark">
            {p.badge === "new" ? t.badgeNew : t.badgeBest}
          </span>
        )}
        {p.brand.own && !p.badge && (
          <span className="absolute left-3 top-3 rounded-full bg-bark px-3 py-1 text-[11px] font-medium tracking-wide text-cream">{t.ownBrand}</span>
        )}
        {!inStock(p) && <span className="absolute inset-x-3 bottom-3 rounded-full bg-ink/80 py-1.5 text-center text-xs text-cream">{t.soldOut}</span>}
      </div>
      <div className="mt-4 space-y-1 px-1">
        <p className="text-[11px] uppercase tracking-[0.18em] text-ochre">{p.brand.name}</p>
        <h3 className="font-display text-xl leading-tight text-bark group-hover:text-ochre">{p.name}</h3>
        <p className="text-xs text-muted">{notes.join(" · ")}</p>
        <p className="pt-1 text-sm text-bark">
          <span className="text-muted">{t.from} </span>
          {money(minPrice(p), region)}
        </p>
      </div>
    </Link>
  );
}

export function RoastMeter({ roast, region }: { roast: Product["roast"]; region: Region }) {
  const t = DICTS[region];
  const idx = ROASTS.indexOf(roast);
  return (
    <div>
      <div className="flex gap-1">
        {ROASTS.map((l, i) => (
          <span key={l} className={`h-1.5 flex-1 rounded-full ${i <= idx ? "bg-ochre" : "bg-linen"}`} />
        ))}
      </div>
      <div className="mt-1.5 grid grid-cols-4 gap-1 text-[11px] text-muted">
        {ROASTS.map((l) => (
          <span key={l} className={l === roast ? "font-medium text-bark" : ""}>{t[l]}</span>
        ))}
      </div>
    </div>
  );
}
