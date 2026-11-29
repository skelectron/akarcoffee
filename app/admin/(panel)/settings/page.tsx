import { PageHeader, Pill, Tabs } from "@/components/admin/ui";
import { isAdmin, requireUser } from "@/lib/auth";
import { all, getSettings } from "@/lib/db";
import { addUserAction, changePasswordAction, deleteUserAction, saveSettingsAction } from "../actions";

export const metadata = { title: "Pengaturan" };

export default async function SettingsPage({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const me = await requireUser();
  const admin = isAdmin(me);
  const tab = !admin || (await searchParams).tab === "akun" ? "akun" : "toko";
  const tabs = [
    ...(admin ? [{ key: "toko", label: "Toko & pengguna", href: "/admin/settings" }] : []),
    { key: "akun", label: "Akun saya", href: "/admin/settings?tab=akun" },
  ];

  if (tab === "akun") {
    return (
      <>
        <PageHeader title="Pengaturan" />
        <Tabs tabs={tabs} current={tab} />
        <form action={changePasswordAction} className="a-card max-w-md space-y-4">
          <div>
            <label className="a-label">Nama</label>
            <input name="name" defaultValue={me.name} className="a-input" />
          </div>
          <div>
            <label className="a-label">Email login</label>
            <input name="email" type="email" defaultValue={me.email} className="a-input" />
          </div>
          <div>
            <label className="a-label">Password baru (kosongkan bila tidak diganti)</label>
            <input name="new" type="password" autoComplete="new-password" className="a-input" />
          </div>
          <div>
            <label className="a-label">Password saat ini *</label>
            <input name="current" type="password" required autoComplete="current-password" className="a-input" />
          </div>
          <button className="a-btn-primary">Simpan</button>
        </form>
      </>
    );
  }

  const [s, users] = await Promise.all([getSettings(), all<{ id: number; name: string; email: string; role: string }>("SELECT id, name, email, role FROM users ORDER BY id")]);
  return (
    <>
      <PageHeader title="Pengaturan" />
      <Tabs tabs={tabs} current={tab} />
      <div className="grid gap-6 lg:grid-cols-2">
        <form action={saveSettingsAction} className="a-card space-y-4">
          <h2 className="font-semibold text-stone-900">Toko</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="a-label">No. WhatsApp penerima pesanan</label>
              <input name="whatsapp" defaultValue={s.whatsapp} placeholder="6281234567890" className="a-input" />
            </div>
            <div>
              <label className="a-label">Email</label>
              <input name="email" type="email" defaultValue={s.email} className="a-input" />
            </div>
            <div>
              <label className="a-label">Instagram (link)</label>
              <input name="instagram" defaultValue={s.instagram} className="a-input" />
            </div>
            <div>
              <label className="a-label">Gratis ongkir mulai (Rp, 0 = tidak ada)</label>
              <input name="free_shipping_idr" inputMode="numeric" defaultValue={s.free_shipping_idr} className="a-input" />
            </div>
          </div>
          <div>
            <label className="a-label">Rekening bank (satu per baris: Bank | Nomor | Atas nama)</label>
            <textarea name="banks" rows={3} defaultValue={s.banks} className="a-input font-mono text-xs" />
          </div>
          <div>
            <label className="a-label">Pengumuman bar atas — Indonesia (kosong = otomatis)</label>
            <input name="announcement_id" defaultValue={s.announcement_id} className="a-input" />
          </div>
          <div>
            <label className="a-label">Top bar announcement — English (empty = default)</label>
            <input name="announcement_en" defaultValue={s.announcement_en} className="a-input" />
          </div>
          <button className="a-btn-primary">Simpan pengaturan</button>
        </form>

        <div className="space-y-6">
          <div className="a-card p-0">
            <h2 className="px-5 pt-4 font-semibold text-stone-900">Pengguna</h2>
            <table className="a-table mt-2">
              <tbody>
                {users.map((u) => (
                  <tr key={u.id}>
                    <td>
                      {u.name}
                      <span className="block text-xs text-stone-500">{u.email}</span>
                    </td>
                    <td><Pill kind={u.role}>{u.role === "admin" ? "Admin" : "Staff"}</Pill></td>
                    <td className="text-right">
                      {u.id !== me.id && (
                        <form action={deleteUserAction}>
                          <input type="hidden" name="id" value={u.id} />
                          <button className="text-xs text-red-700 hover:underline" data-confirm={`Hapus ${u.email}?`}>Hapus</button>
                        </form>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <form action={addUserAction} className="a-card space-y-3">
            <h2 className="font-semibold text-stone-900">Tambah pengguna</h2>
            <p className="text-xs text-stone-500">Staff bisa mengelola produk dan stok, tapi tidak melihat modal, komisi, atau pengaturan.</p>
            <div className="grid gap-3 sm:grid-cols-2">
              <input name="name" placeholder="Nama" className="a-input" />
              <input name="email" type="email" required placeholder="Email" className="a-input" />
              <input name="password" type="text" required minLength={8} placeholder="Password (min. 8)" className="a-input" />
              <select name="role" className="a-input">
                <option value="staff">Staff</option>
                <option value="admin">Admin</option>
              </select>
            </div>
            <button className="a-btn-primary">Tambah</button>
          </form>
        </div>
      </div>
    </>
  );
}
