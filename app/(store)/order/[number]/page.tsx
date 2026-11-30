import Link from "next/link";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { BagArt } from "@/components/store/BagArt";
import { WhatsAppIcon } from "@/components/store/Icons";
import { grams, rupiah, usd } from "@/lib/format";
import { DICTS } from "@/lib/i18n";
import { getOrderByNumber, orderToken, type OrderStatus } from "@/lib/orders";
import { serviceName } from "@/lib/shipping";
import { waLink } from "@/lib/site";
import { getSite } from "@/lib/site-server";
import { timingSafeEqual } from "node:crypto";

export const metadata = { title: "Order", robots: { index: false } };

const STEPS: OrderStatus[] = ["pending", "confirmed", "shipped", "completed"];

export default async function OrderPage({ params, searchParams }: { params: Promise<{ number: string }>; searchParams: Promise<{ k?: string; new?: string }> }) {
  const [{ number }, sp] = await Promise.all([params, searchParams]);
  const data = await getOrderByNumber(decodeURIComponent(number));
  // only someone with the signed link may see the order
  const expected = data ? Buffer.from(orderToken(data.order.id)) : null;
  const given = Buffer.from(sp.k ?? "");
  if (!data || !expected || expected.length !== given.length || !timingSafeEqual(expected, given)) notFound();
  const { order: o, items } = data;
  const t = DICTS[o.region];
  const [site, shipName] = await Promise.all([getSite(), serviceName(o.shipping_service)]);
  const m =(n: number) => (o.currency === "IDR" ? rupiah(Number(n)) : usd(Number(n)));
  const step = STEPS.indexOf(o.status);

  const h = await headers();
  const origin = `${h.get("x-forwarded-proto") ?? "https"}://${h.get("x-forwarded-host") ?? h.get("host")}`;
  const link = `${origin}/order/${o.number}?k=${orderToken(o.id)}`;
  const waText = [
    `${t.orderWaGreeting}: ${o.number}`,
    "",
    ...items.map((i) => `• ${i.qty}× ${i.brand_name} — ${i.name} (${grams(i.grams)}, ${t[i.grind]})`),
    "",
    `${t.total}: ${m(o.total)}${o.shipping_set ? "" : ` + ${t.shipping.toLowerCase()}`}`,
    `${o.customer_name} · ${[o.city, o.country].filter(Boolean).join(", ")}`,
    "",
    link,
  ].join("\n");

  return (
    <section className="container-x max-w-4xl py-14">
      {sp.new && (
        <div className="mb-10 rounded-[2rem] bg-bark p-8 text-center text-cream md:p-10">
          <h1 className="font-display text-4xl md:text-5xl">{t.orderSent}</h1>
          <p className="mx-auto mt-3 max-w-md text-linen/85">{t.orderNext}</p>
          <a href={waLink(site.whatsapp, waText)} target="_blank" rel="noreferrer" className="btn mt-6 bg-cream text-bark hover:bg-sand">
            <WhatsAppIcon /> {t.openWhatsapp}
          </a>
        </div>
      )}

      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow mb-2">{t.orderNumber}</p>
          <h2 className="font-display text-4xl text-bark md:text-5xl">{o.number}</h2>
          <p className="mt-1 text-sm text-muted">{o.created_at.slice(0, 16)} WIB</p>
        </div>
        {!sp.new && (
          <a href={waLink(site.whatsapp, waText)} target="_blank" rel="noreferrer" className="btn-outline">
            <WhatsAppIcon /> {t.whatsappUs}
          </a>
        )}
      </div>

      {/* progress */}
      <div className="mt-8 rounded-2xl border border-linen bg-white/50 p-6">
        <p className="label">{t.orderStatus}</p>
        {o.status === "cancelled" ? (
          <p className="font-display text-2xl text-red-800">{t.st_cancelled}</p>
        ) : (
          <>
            <p className="font-display text-2xl text-bark">{t[`st_${o.status}`]}</p>
            <div className="mt-4 grid grid-cols-4 gap-1.5">
              {STEPS.map((s, i) => (
                <span key={s} className={`h-1.5 rounded-full ${i <= step ? "bg-ochre" : "bg-linen"}`} />
              ))}
            </div>
            {o.status === "shipped" || o.status === "completed" ? (
              <p className="mt-4 text-sm text-muted">
                {o.courier && <>{t.courier}: <strong className="text-bark">{o.courier}</strong> · </>}
                {o.tracking_number && <>{t.tracking}: <strong className="text-bark">{o.tracking_number}</strong></>}
              </p>
            ) : null}
          </>
        )}
      </div>

      <div className="mt-8 grid gap-8 md:grid-cols-[1fr_320px]">
        <div>
          <ul className="divide-y divide-linen border-y border-linen">
            {items.map((i) => (
              <li key={i.id} className="flex items-center gap-4 py-4">
                <span className="grid h-20 w-16 shrink-0 place-items-center rounded-lg bg-sand">
                  <BagArt name={i.name} brand={i.brand_name} color={i.color} roast={i.roast} origin={i.origin} own={!!i.own} className="h-[88%]" />
                </span>
                <div className="flex-1">
                  <p className="text-[11px] uppercase tracking-wider text-ochre">{i.brand_name}</p>
                  <p className="font-display text-xl text-bark">{i.name}</p>
                  <p className="text-xs text-muted">{grams(i.grams)} · {t[i.grind]} · {i.qty}×</p>
                </div>
                <p className="text-sm">{m(i.price * i.qty)}</p>
              </li>
            ))}
          </ul>
          <dl className="mt-4 space-y-1.5 text-sm">
            <div className="flex justify-between"><dt className="text-muted">{t.subtotal}</dt><dd>{m(o.subtotal)}</dd></div>
            {Number(o.discount) > 0 && <div className="flex justify-between"><dt className="text-muted">Diskon</dt><dd>−{m(o.discount)}</dd></div>}
            <div className="flex justify-between">
              <dt className="text-muted">{t.shipping}{shipName && <span className="block text-xs">{shipName}</span>}</dt>
              <dd>{o.shipping_set ? (Number(o.shipping) > 0 ? m(o.shipping) : t.shippingFree) : <span className="text-ochre-dark">{t.shippingPending}</span>}</dd>
            </div>
            <div className="flex justify-between border-t border-linen pt-2 text-base font-medium text-bark">
              <dt>{t.total}</dt>
              <dd>{m(o.total)}{o.shipping_set ? "" : " +"}</dd>
            </div>
          </dl>
        </div>

        <aside className="h-fit space-y-4 rounded-2xl bg-sand p-6 text-sm">
          {o.payment_status === "paid" ? (
            <p className="font-medium text-emerald-800">✓ {t.paidOn} {o.paid_at?.slice(0, 10)}</p>
          ) : o.status !== "cancelled" ? (
            <>
              <p className="label">{t.payNow}</p>
              {o.currency === "IDR" ? (
                <>
                  <p className="text-muted">{t.payId}</p>
                  {site.banks.map((b) => (
                    <div key={b.bank} className="rounded-xl border border-linen bg-cream p-3">
                      <p className="text-xs uppercase tracking-wider text-muted">{b.bank}</p>
                      <p className="font-display text-xl text-bark">{b.number}</p>
                      <p className="text-xs text-muted">a.n. {b.holder}</p>
                    </div>
                  ))}
                </>
              ) : (
                <p className="text-muted">{t.payIntl}</p>
              )}
            </>
          ) : null}
          <div className="border-t border-linen pt-4">
            <p className="label">{t.address}</p>
            <p className="text-bark">{o.customer_name}</p>
            <p className="text-muted">{o.address}</p>
            <p className="text-muted">{[o.city, o.state, o.postal_code, o.country].filter(Boolean).join(", ")}</p>
          </div>
          <Link href="/shop" className="btn-ghost w-full">{t.keepShopping}</Link>
        </aside>
      </div>
    </section>
  );
}
