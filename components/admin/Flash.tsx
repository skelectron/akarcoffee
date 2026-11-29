"use client";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";

/** Shows ?ok= / ?err= messages set by server actions, plus confirm() for buttons with data-confirm. */
export function Flash() {
  const sp = useSearchParams();
  const router = useRouter();
  const path = usePathname();
  const ok = sp.get("ok");
  const err = sp.get("err");
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const btn = (e.target as HTMLElement).closest("[data-confirm]") as HTMLElement | null;
      if (btn && !window.confirm(btn.dataset.confirm)) {
        e.preventDefault();
        e.stopPropagation();
      }
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, []);

  useEffect(() => {
    if (!ok && !err) return;
    const t = setTimeout(() => {
      const p = new URLSearchParams(sp.toString());
      p.delete("ok");
      p.delete("err");
      router.replace(p.size ? `${path}?${p}` : path, { scroll: false });
    }, err ? 9000 : 3500);
    return () => clearTimeout(t);
  }, [ok, err, sp, path, router]);

  if (!mounted || (!ok && !err)) return null;
  return (
    <div
      role="status"
      className={`fixed right-4 top-4 z-50 max-w-md rounded-xl border px-4 py-3 text-sm shadow-lg ${err ? "border-red-200 bg-red-50 text-red-800" : "border-emerald-200 bg-emerald-50 text-emerald-800"}`}
    >
      {err ?? ok}
    </div>
  );
}
