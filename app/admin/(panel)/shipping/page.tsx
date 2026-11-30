import { PageHeader, Tabs } from "@/components/admin/ui";
import { requireUser } from "@/lib/auth";
import { countryName } from "@/lib/countries";
import { all, getSettings } from "@/lib/db";
import { chargeableGrams, quoteByGrams } from "@/lib/shipping";
import { deleteZoneAction, saveRatesAction, saveServicesAction, saveShippingPackAction, saveZoneAction } from "../actions";

export const metadata = { title: "Ongkir internasional" };

type Service = { id: number; code: string; name_en: string; name_id: string; eta_en: string; eta_id: string; active: number };
type Zone = { id: number; name: string; countries: string; sort: number };

export default async function ShippingPage({ searchParams }: { searchParams: Promise<{ service?: string; c?: string; g?: string }> }) {
  await requireUser("admin");
  const sp = await searchParams;
  const [services, zones, rates, s] = await Promise.all([
    all<Service>("SELECT * FROM ship_services ORDER BY sort, id"),
    all<Zone>("SELECT * FROM ship_zones ORDER BY sort, id"),
    all<{ zone_id: number; service_id: number; max_grams: number; price_usd: number }>("SELECT zone_id, service_id, max_grams, price_usd::float AS price_usd FROM ship_rates"),
    getSettings(),
  ]);
  const service = services.find((x) => String(x.id) === sp.service) ?? services[0];
  const mine = rates.filter((r) => r.service_id === service?.id);
  const brackets = [...new Set(mine.map((r) => r.max_grams))].sort((a, b) => a - b);
  const cell = (zoneId: number, g: number) => mine.find((r) => r.zone_id === zoneId && r.max_grams === g)?.price_usd;
  const pack = { baseGrams: Number(s.pack_base_grams ?? 200) || 0, pct: Number(s.pack_pct ?? 10) || 0 };

  // rate tester: country + net coffee grams
  const testCountry = (sp.c ?? "").toUpperCase();
  const testNet = Number(sp.g) || 0;
  const test = testCountry && testNet ? await quoteByGrams(testCountry, chargeableGrams(testNet, pack)) : null;

  return (
    <>
      <PageHeader
        title="Ongkir internasional"
        subtitle="Ongkir Worldwide dihitung otomatis di checkout: berat kopi + kemasan → zona negara → tarif per layanan. Tarif awal hanya contoh — ganti dengan tarif Pos Indonesia EMS & DHL."
      />

      <div className="grid gap-4 lg:grid-cols-3">
        <form action={saveShippingPackAction} className="a-card space-y-3">
          <h2 className="font-semibold text-stone-900">Kemasan</h2>
          <p className="text-xs text-stone-500">Berat dihitung = berat kopi × (1 + %) + berat dasar.</p>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="a-label">Berat dasar (g)</label>
              <input name="pack_base_grams" inputMode="numeric" defaultValue={pack.baseGrams} className="a-input" />
            </div>
            <div>
              <label className="a-label">Tambahan (%)</label>
              <input name="pack_pct" inputMode="decimal" defaultValue={pack.pct} className="a-input" />
            </div>
          </div>
          <button className="a-btn-secondary">Simpan</button>
        </form>

        <form className="a-card space-y-3" action="/admin/shipping">
          <h2 className="font-semibold text-stone-900">Cek tarif</h2>
          {service && <input type="hidden" name="service" value={service.id} />}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="a-label">Kode negara</label>
              <input name="c" defaultValue={testCountry} placeholder="US" maxLength={2} className="a-input uppercase" />
            </div>
            <div>
              <label className="a-label">Berat kopi (g)</label>
              <input name="g" inputMode="numeric" defaultValue={testNet || ""} placeholder="400" className="a-input" />
            </div>
          </div>
          <button className="a-btn-secondary">Hitung</button>
          {test && (
            <div className="rounded-lg bg-stone-50 p-3 text-sm">
              <p className="text-xs text-stone-500">
                {countryName(testCountry) || testCountry} · zona {test.zone ?? "—"} · {(test.grams / 1000).toFixed(2)} kg
              </p>
              {test.options.length ? (
                test.options.map((o) => (
                  <p key={o.code} className="flex justify-between"><span>{o.name.id}</span><strong className="tabular-nums">${o.price.toFixed(2)}</strong></p>
                ))
              ) : (
                <p className="text-amber-700">{test.reason === "no-zone" ? "Negara tidak masuk zona mana pun" : "Terlalu berat — dihitung manual"}</p>
              )}
            </div>
          )}
        </form>

        <form action={saveServicesAction} className="a-card space-y-3">
          <h2 className="font-semibold text-stone-900">Layanan</h2>
          {services.map((x) => (
            <fieldset key={x.id} className="space-y-2 rounded-lg border border-stone-200 p-3">
              <input type="hidden" name="service_id" value={x.id} />
              <label className="flex items-center gap-2 text-sm font-medium">
                <input type="checkbox" name={`active_${x.id}`} defaultChecked={!!x.active} className="accent-bark" /> {x.code}
              </label>
              <div className="grid grid-cols-2 gap-2">
                <input name={`name_id_${x.id}`} defaultValue={x.name_id} placeholder="Nama (ID)" className="a-input" />
                <input name={`name_en_${x.id}`} defaultValue={x.name_en} placeholder="Name (EN)" className="a-input" />
                <input name={`eta_id_${x.id}`} defaultValue={x.eta_id} placeholder="Estimasi (ID)" className="a-input" />
                <input name={`eta_en_${x.id}`} defaultValue={x.eta_en} placeholder="ETA (EN)" className="a-input" />
              </div>
            </fieldset>
          ))}
          <button className="a-btn-secondary">Simpan layanan</button>
        </form>
      </div>

      <div className="mt-6">
        <Tabs tabs={services.map((x) => ({ key: String(x.id), label: `Tarif ${x.name_id}`, href: `/admin/shipping?service=${x.id}` }))} current={String(service?.id ?? "")} />
        {service && (
          <form action={saveRatesAction} className="a-card space-y-4">
            <input type="hidden" name="service_id" value={service.id} />
            <div>
              <label className="a-label">Batas berat (gram, pisahkan koma) — tambah angka baru lalu simpan untuk menambah baris</label>
              <input name="brackets" defaultValue={brackets.join(", ")} className="a-input font-mono text-xs" />
            </div>
            <div className="overflow-x-auto">
              <table className="a-table">
                <thead>
                  <tr>
                    <th>s/d berat</th>
                    {zones.map((z) => <th key={z.id} className="text-right">{z.name}</th>)}
                  </tr>
                </thead>
                <tbody>
                  {brackets.map((g) => (
                    <tr key={g}>
                      <td className="whitespace-nowrap tabular-nums">{(g / 1000).toLocaleString("id-ID")} kg</td>
                      {zones.map((z) => (
                        <td key={z.id} className="text-right">
                          <input name={`r_${z.id}_${g}`} defaultValue={cell(z.id, g) ?? ""} inputMode="decimal" placeholder="—" className="a-input w-20 text-right tabular-nums" />
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="text-xs text-stone-500">Harga dalam USD per paket. Kosong = layanan tidak tersedia untuk berat itu. Lebih berat dari baris terakhir → ongkir diisi manual setelah pesanan masuk.</p>
            <button className="a-btn-primary">Simpan tarif</button>
          </form>
        )}
      </div>

      <div className="mt-6 a-card">
        <h2 className="mb-1 font-semibold text-stone-900">Zona</h2>
        <p className="mb-4 text-xs text-stone-500">Kode negara ISO 2 huruf, dipisah koma. <code>*</code> = semua negara lain. Pesanan berisi green bean ke luar negeri selalu dihitung manual.</p>
        <div className="space-y-3">
          {[...zones, null].map((z) => (
            <div key={z?.id ?? "new"} className="flex flex-wrap items-start gap-2 border-b border-stone-100 pb-3 last:border-0">
              <form action={saveZoneAction} className="flex flex-1 flex-wrap items-start gap-2">
                {z && <input type="hidden" name="id" value={z.id} />}
                <input name="name" defaultValue={z?.name} placeholder="Zona baru" className="a-input w-48" />
                <textarea name="countries" defaultValue={z?.countries} rows={1} placeholder="SG, MY, TH" className="a-input min-w-64 flex-1 font-mono text-xs" />
                <input name="sort" defaultValue={z?.sort ?? zones.length} inputMode="numeric" className="a-input w-16" aria-label="Urutan" />
                <button className="a-btn-secondary">{z ? "Simpan" : "Tambah"}</button>
              </form>
              {z && (
                <form action={deleteZoneAction}>
                  <input type="hidden" name="id" value={z.id} />
                  <button className="a-btn-danger" data-confirm={`Hapus zona ${z.name} beserta tarifnya?`}>Hapus</button>
                </form>
              )}
            </div>
          ))}
        </div>
      </div>
    </>
  );
}
