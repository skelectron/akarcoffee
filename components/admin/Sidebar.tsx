"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { BeanMark } from "../Logo";

type Item = { href: string; label: string; icon: string; adminOnly?: boolean };
const GROUPS: { title?: string; items: Item[] }[] = [
  { items: [{ href: "/admin", label: "Dashboard", icon: "M4 13h6V4H4v9Zm0 7h6v-5H4v5Zm10 0h6v-9h-6v9Zm0-16v5h6V4h-6Z" }] },
  {
    title: "Penjualan",
    items: [
      { href: "/admin/orders", label: "Pesanan", icon: "M6 6h15l-1.5 9h-12L6 6Zm0 0L5 3H2m6 18a1 1 0 1 0 0-2 1 1 0 0 0 0 2Zm10 0a1 1 0 1 0 0-2 1 1 0 0 0 0 2Z" },
      { href: "/admin/orders/new", label: "Pesanan manual", icon: "M12 5v14M5 12h14" },
      { href: "/admin/wholesale", label: "Permintaan grosir", icon: "M4 6h16v12H4V6Zm0 0 8 7 8-7" },
    ],
  },
  {
    title: "Katalog",
    items: [
      { href: "/admin/products", label: "Produk", icon: "M21 8 12 3 3 8v8l9 5 9-5V8ZM3 8l9 5 9-5M12 13v8" },
      { href: "/admin/brands", label: "Roaster", icon: "M12 3c4 0 7 3.6 7 8s-3 10-7 10-7-5.6-7-10 3-8 7-8Zm0 0c-2 3 2 6 0 9s2 6 0 9" },
      { href: "/admin/stock", label: "Stok & Riwayat", icon: "M4 19V9m6 10V5m6 14v-7m4 7H2" },
    ],
  },
  {
    items: [
      { href: "/admin/shipping", label: "Ongkir internasional", adminOnly: true, icon: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Zm-9-9h18M12 3c2.5 2.5 3.8 5.5 3.8 9s-1.3 6.5-3.8 9c-2.5-2.5-3.8-5.5-3.8-9S9.5 5.5 12 3Z" },
      { href: "/admin/settings", label: "Pengaturan", adminOnly: true, icon: "M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm7.4-3a7.4 7.4 0 0 0-.1-1.3l2-1.6-2-3.4-2.4 1a7.5 7.5 0 0 0-2.2-1.3L14.4 3h-4l-.4 2.4a7.5 7.5 0 0 0-2.2 1.3l-2.4-1-2 3.4 2 1.6a7.4 7.4 0 0 0 0 2.6l-2 1.6 2 3.4 2.4-1c.7.6 1.4 1 2.2 1.3l.4 2.4h4l.4-2.4c.8-.3 1.5-.7 2.2-1.3l2.4 1 2-3.4-2-1.6c.1-.4.1-.9.1-1.3Z" },
    ],
  },
];

export function Sidebar({ user }: { user: { name: string; email: string; role: string } }) {
  const admin = user.role === "admin";
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const isActive = (href: string) =>
    href === "/admin" ? path === "/admin" : href === "/admin/orders" ? path === href || /^\/admin\/orders\/\d/.test(path) : path.startsWith(href);

  const nav = (
    <nav className="flex h-full flex-col">
      <Link href="/admin" className="flex items-center gap-2.5 px-5 py-5">
        <BeanMark className="h-9 w-8 text-ochre" />
        <span className="leading-tight">
          <span className="block font-logo text-[15px] tracking-wide text-bark">Akar Coffee</span>
          <span className="block text-[10px] uppercase tracking-[0.2em] text-stone-500">Back Office</span>
        </span>
      </Link>
      <div className="flex-1 space-y-5 overflow-y-auto px-3 pb-4">
        {GROUPS.map((g, i) => (
          <div key={i}>
            {g.title && <p className="mb-1 px-3 text-[10px] font-semibold uppercase tracking-[0.15em] text-stone-400">{g.title}</p>}
            {g.items
              .filter((it) => admin || !it.adminOnly)
              .map((it) => (
                <Link
                  key={it.href}
                  href={it.href}
                  onClick={() => setOpen(false)}
                  className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition ${isActive(it.href) ? "bg-bark text-white" : "text-stone-700 hover:bg-stone-100"}`}
                >
                  <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
                    <path d={it.icon} />
                  </svg>
                  {it.label}
                </Link>
              ))}
          </div>
        ))}
        <p className="px-3 text-[11px] leading-relaxed text-stone-400">Segera: Konsinyasi, Keuangan, Etsy</p>
      </div>
      <div className="border-t border-stone-200 p-4">
        <p className="truncate text-sm font-medium text-stone-800">{user.name}</p>
        <p className="truncate text-xs text-stone-500">{user.email} · {admin ? "Admin" : "Staff"}</p>
        <div className="mt-3 flex gap-2">
          <Link href="/" target="_blank" className="a-btn-secondary flex-1 py-1.5 text-xs">Lihat Toko</Link>
          <form action="/admin/logout" method="post" className="flex-1">
            <button className="a-btn-secondary w-full py-1.5 text-xs">Keluar</button>
          </form>
        </div>
      </div>
    </nav>
  );

  return (
    <>
      <div className="sticky top-0 z-30 flex items-center justify-between border-b border-stone-200 bg-white px-4 py-3 lg:hidden print:hidden">
        <button onClick={() => setOpen(true)} className="rounded-lg p-1.5 hover:bg-stone-100" aria-label="Menu">
          <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.7"><path d="M4 7h16M4 12h16M4 17h16" /></svg>
        </button>
        <span className="font-logo text-sm text-bark">Akar Coffee</span>
        <span className="w-9" />
      </div>
      <aside className="fixed inset-y-0 left-0 hidden w-64 border-r border-stone-200 bg-white lg:block print:hidden">{nav}</aside>
      {open && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-black/30" onClick={() => setOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-72 bg-white shadow-xl">{nav}</aside>
        </div>
      )}
    </>
  );
}
