import { Empty, PageHeader, Pill, Tabs } from "@/components/admin/ui";
import { requireUser } from "@/lib/auth";
import { countryName } from "@/lib/countries";
import { all } from "@/lib/db";
import { inquiryStatusAction } from "../actions";

export const metadata = { title: "Permintaan grosir" };

const STATUS: Record<string, string> = { new: "Baru", replied: "Dibalas", won: "Deal", lost: "Batal" };
const PILL: Record<string, string> = { new: "low", replied: "purchase", won: "active", lost: "inactive" };
const TERMS: Record<string, string> = { exw: "Ambil di Jakarta (EXW)", fob: "FOB Jakarta", delivered: "Dikirim ke alamat" };

type Inquiry = {
  id: number; name: string; company: string | null; email: string | null; phone: string | null; country: string | null; terms: string | null;
  items: string; message: string | null; region: string; status: string; created_at: string;
};

const waNumber = (phone: string | null) => {
  const d = (phone ?? "").replace(/[^\d+]/g, "");
  return d.startsWith("+") ? d.slice(1) : d.startsWith("0") ? "62" + d.slice(1) : d;
};

export default async function WholesaleInquiries({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  await requireUser();
  const status = (await searchParams).status ?? "open";
  const rows = await all<Inquiry>(
    `SELECT * FROM wholesale_inquiries ${status === "open" ? "WHERE status IN ('new', 'replied')" : status === "all" ? "" : "WHERE status = ?"} ORDER BY id DESC LIMIT 200`,
    ...(status === "open" || status === "all" ? [] : [status]),
  );

  return (
    <>
      <PageHeader title="Permintaan grosir" subtitle="Permintaan penawaran dari halaman /wholesale (green bean karungan, kopi sangrai grosir)." />
      <Tabs
        current={status}
        tabs={[
          { key: "open", label: "Aktif", href: "/admin/wholesale" },
          ...Object.entries(STATUS).map(([k, l]) => ({ key: k, label: l, href: `/admin/wholesale?status=${k}` })),
          { key: "all", label: "Semua", href: "/admin/wholesale?status=all" },
        ]}
      />
      {rows.length === 0 ? (
        <Empty>Belum ada permintaan.</Empty>
      ) : (
        <div className="space-y-3">
          {rows.map((r) => {
            const items = (() => {
              try {
                return JSON.parse(r.items) as { name: string; kg: number }[];
              } catch {
                return [];
              }
            })();
            const total = items.reduce((n, i) => n + i.kg, 0);
            const id = r.region === "id";
            const reply = id
              ? `Halo ${r.name}, terima kasih atas permintaan penawaran #${r.id} dari Akar Coffee.`
              : `Hi ${r.name}, thank you for your quote request #${r.id} with Akar Coffee.`;
            return (
              <div key={r.id} className="a-card grid gap-4 md:grid-cols-[1fr_1.3fr_auto]">
                <div className="text-sm">
                  <p className="flex items-center gap-2">
                    <span className="font-medium text-stone-900">#{r.id} {r.name}</span>
                    <Pill kind={PILL[r.status] ?? "inactive"}>{STATUS[r.status] ?? r.status}</Pill>
                  </p>
                  {r.company && <p>{r.company}</p>}
                  <p className="text-stone-600">{[r.email, r.phone].filter(Boolean).join(" · ")}</p>
                  <p className="text-stone-500">{[r.country && (countryName(r.country) || r.country), r.terms && (TERMS[r.terms] ?? r.terms)].filter(Boolean).join(" · ")}</p>
                  <p className="mt-1 text-xs text-stone-400">{r.created_at.slice(0, 16)} · {id ? "Indonesia" : "Worldwide"}</p>
                </div>
                <div className="text-sm">
                  {items.length > 0 && (
                    <ul className="space-y-0.5">
                      {items.map((i, k) => (
                        <li key={k} className="flex justify-between gap-4"><span>{i.name}</span><span className="tabular-nums">{i.kg} kg</span></li>
                      ))}
                      {items.length > 1 && <li className="flex justify-between gap-4 border-t border-stone-100 pt-0.5 font-medium"><span>Total</span><span className="tabular-nums">{total} kg</span></li>}
                    </ul>
                  )}
                  {r.message && <p className="mt-2 whitespace-pre-line rounded-lg bg-stone-50 p-2 text-stone-700">{r.message}</p>}
                </div>
                <div className="flex flex-col gap-2">
                  {r.phone && (
                    <a href={`https://wa.me/${waNumber(r.phone)}?text=${encodeURIComponent(reply)}`} target="_blank" rel="noreferrer" className="a-btn-primary text-xs">
                      WhatsApp
                    </a>
                  )}
                  {r.email && <a href={`mailto:${r.email}?subject=${encodeURIComponent(`Akar Coffee quote #${r.id}`)}`} className="a-btn-secondary text-xs">Email</a>}
                  <form action={inquiryStatusAction} className="flex gap-1">
                    <input type="hidden" name="id" value={r.id} />
                    <select name="status" defaultValue={r.status} className="a-input py-1 text-xs">
                      {Object.entries(STATUS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
                    </select>
                    <button className="a-btn-secondary px-2 py-1 text-xs">OK</button>
                  </form>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </>
  );
}
