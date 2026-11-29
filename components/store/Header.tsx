"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { waLink } from "@/lib/site";
import { Logo } from "../Logo";
import { useCart } from "./cart";
import { BagIcon, CloseIcon, MenuIcon, WhatsAppIcon } from "./Icons";
import { RegionSwitch, useRegion } from "./region";

export function Header() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const { count, setDrawerOpen, ready } = useCart();
  const { t } = useRegion();
  const NAV = [
    { href: "/", label: t.home },
    { href: "/shop", label: t.shop },
    { href: "/brands/akar-coffee", label: t.ourCoffee },
    { href: "/brands", label: t.brands },
    { href: "/wholesale", label: t.wholesale },
    { href: "/about", label: t.about },
  ];
  const active = (href: string) =>
    href === "/" ? pathname === "/" : href === "/brands" ? pathname === "/brands" || (pathname.startsWith("/brands/") && !pathname.startsWith("/brands/akar-coffee")) : pathname.startsWith(href);

  return (
    <>
      <div className="bg-bark text-cream">
        <div className="container-x flex h-9 items-center justify-between gap-4 text-xs tracking-wide">
          <span className="hidden min-w-0 truncate sm:block">{t.announcement}</span>
          <span className="flex w-full shrink-0 items-center justify-between gap-4 sm:w-auto sm:justify-end">
            <RegionSwitch className="hover:text-linen" />
            <a href={waLink()} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 hover:text-linen">
              <WhatsAppIcon className="h-3.5 w-3.5" /> <span className="hidden sm:inline">{t.whatsappUs}</span>
            </a>
          </span>
        </div>
      </div>
      <header className="sticky top-0 z-40 border-b border-linen/70 bg-cream/90 backdrop-blur">
        <div className="container-x flex h-20 items-center justify-between gap-6">
          <button className="-ml-2 p-2 text-bark lg:hidden" onClick={() => setOpen(true)} aria-label={t.menu}>
            <MenuIcon />
          </button>
          <Link href="/" aria-label="Akar Coffee">
            <Logo />
          </Link>
          <nav className="hidden items-center gap-8 lg:flex">
            {NAV.map((n) => (
              <Link key={n.href} href={n.href} className={`text-sm tracking-wide transition hover:text-ochre ${active(n.href) ? "text-ochre" : "text-bark"}`}>
                {n.label}
              </Link>
            ))}
          </nav>
          <button onClick={() => setDrawerOpen(true)} className="relative -mr-2 rounded-full p-2.5 text-bark hover:bg-sand" aria-label={t.cart}>
            <BagIcon />
            {ready && count > 0 && (
              <span className="absolute right-0.5 top-0.5 grid h-4 min-w-4 place-items-center rounded-full bg-ochre px-1 text-[10px] text-white">{count}</span>
            )}
          </button>
        </div>
      </header>

      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-ink/40" onClick={() => setOpen(false)} />
          <div className="absolute inset-y-0 left-0 flex w-80 max-w-[85%] flex-col bg-cream p-6">
            <div className="mb-8 flex items-center justify-between">
              <Logo />
              <button onClick={() => setOpen(false)} aria-label={t.close} className="p-1 text-bark">
                <CloseIcon />
              </button>
            </div>
            <nav className="flex flex-col">
              {NAV.map((n) => (
                <Link
                  key={n.href}
                  href={n.href}
                  onClick={() => setOpen(false)}
                  className={`border-b border-linen py-4 font-display text-2xl ${active(n.href) ? "text-ochre" : "text-bark"}`}
                >
                  {n.label}
                </Link>
              ))}
            </nav>
            <div className="mt-6 text-sm text-bark">
              <p className="label">{t.regionLabel}</p>
              <RegionSwitch className="rounded-full border border-linen px-4 py-2" />
            </div>
          </div>
        </div>
      )}
    </>
  );
}
