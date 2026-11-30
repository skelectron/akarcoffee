"use client";
import { useState } from "react";
import type { Size } from "@/lib/catalog";
import { GRINDS, type Grind, type Roast } from "@/lib/coffee";
import { grams, money } from "@/lib/format";
import { useCart } from "./cart";
import { QtyStepper } from "./CartDrawer";
import { useRegion } from "./region";

type BuySize = Pick<Size, "id" | "grams" | "price" | "stock">;

export function ProductBuy({
  product,
}: {
  product: { slug: string; name: string; brand: string; brandColor: string; own: boolean; roast: Roast; origin: string; sizes: BuySize[]; green?: boolean };
}) {
  const { add } = useCart();
  const { region, t } = useRegion();
  const first = product.sizes.find((s) => s.stock > 0) ?? product.sizes[0];
  const [sizeId, setSizeId] = useState(first.id);
  const [grind, setGrind] = useState<Grind>("whole");
  const [qty, setQty] = useState(1);
  const size = product.sizes.find((s) => s.id === sizeId) ?? first;

  return (
    <div className="space-y-7">
      <p className="text-2xl text-bark">{money(size.price, region)}</p>

      <div>
        <p className="label">{t.weight}</p>
        <div className="flex flex-wrap gap-2">
          {product.sizes.map((s) => (
            <button
              key={s.id}
              onClick={() => {
                setSizeId(s.id);
                setQty(1);
              }}
              aria-pressed={size.id === s.id}
              className={`min-w-20 rounded-full border px-5 py-2.5 text-sm transition ${size.id === s.id ? "border-bark bg-bark text-cream" : "border-linen hover:border-bark"} ${s.stock <= 0 ? "text-clay line-through" : ""}`}
            >
              {grams(s.grams)}
            </button>
          ))}
        </div>
      </div>

      {!product.green && <div>
        <p className="label">{t.grind}</p>
        <div className="flex flex-wrap gap-2">
          {GRINDS.map((gr) => (
            <button
              key={gr}
              onClick={() => setGrind(gr)}
              aria-pressed={grind === gr}
              className={`rounded-full border px-4 py-2 text-sm transition ${grind === gr ? "border-bark bg-sand text-bark" : "border-linen text-muted hover:border-bark"}`}
            >
              {t[gr]}
            </button>
          ))}
        </div>
      </div>}

      <p className="text-sm text-muted">
        {size.stock > 0 ? (size.stock <= 3 ? <span className="text-ochre-dark">{t.lowStock(size.stock)}</span> : t.inStock) : t.soldOut}
      </p>

      <div className="flex flex-wrap items-center gap-3">
        <QtyStepper value={qty} max={Math.max(size.stock, 1)} onChange={setQty} />
        <button
          className="btn-primary min-w-48 flex-1 whitespace-nowrap"
          disabled={size.stock <= 0}
          onClick={() =>
            add({
              id: `${size.id}:${grind}`,
              variantId: size.id,
              slug: product.slug,
              name: product.name,
              brand: product.brand,
              brandColor: product.brandColor,
              own: product.own,
              roast: product.roast,
              origin: product.origin,
              grams: size.grams,
              grind,
              price: size.price,
              qty,
              maxQty: size.stock,
            })
          }
        >
          {size.stock > 0 ? t.addToBag : t.soldOut}
        </button>
      </div>
    </div>
  );
}
