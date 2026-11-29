"use client";
import { useRouter } from "next/navigation";
import { createContext, useContext, useTransition } from "react";
import { rupiah } from "@/lib/format";
import { DICTS, type Region } from "@/lib/i18n";
import { waLink, type Site } from "@/lib/site";
import { setRegion } from "@/app/(store)/actions";
import { GlobeIcon } from "./Icons";

const Ctx = createContext<{ region: Region; site: Site } | null>(null);

export function RegionProvider({ region, site, children }: { region: Region; site: Site; children: React.ReactNode }) {
  return <Ctx.Provider value={{ region, site }}>{children}</Ctx.Provider>;
}

/** Current shopping mode, its dictionary and the shop settings, for client components. */
export function useRegion() {
  const c = useContext(Ctx);
  if (!c) throw new Error("useRegion must be inside RegionProvider");
  const { region, site } = c;
  const t = DICTS[region];
  const min = site.freeShippingIdr ? rupiah(site.freeShippingIdr) : "";
  return {
    region,
    t,
    site,
    wa: (text?: string) => waLink(site.whatsapp, text),
    announcement: (region === "id" ? site.announcement.id : site.announcement.en) || t.announcement(min),
    shippingNote: t.shippingNote(min),
  };
}

/** "Indonesia · IDR" / "Worldwide · USD" toggle. */
export function RegionSwitch({ className = "" }: { className?: string }) {
  const { region, t } = useRegion();
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <label className={`inline-flex items-center gap-1.5 ${pending ? "opacity-60" : ""} ${className}`}>
      <GlobeIcon className="h-3.5 w-3.5" />
      <span className="sr-only">{t.regionLabel}</span>
      <select
        value={region}
        disabled={pending}
        onChange={(e) =>
          start(async () => {
            await setRegion(e.target.value as Region);
            router.refresh();
          })
        }
        className="cursor-pointer appearance-none bg-transparent pr-1 outline-none [&>option]:text-ink"
      >
        <option value="id">🇮🇩 {t.regionId}</option>
        <option value="intl">🌏 {t.regionIntl}</option>
      </select>
    </label>
  );
}
