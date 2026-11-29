"use client";
import { useRouter } from "next/navigation";
import { createContext, useContext, useTransition } from "react";
import { DICTS, type Region } from "@/lib/i18n";
import { setRegion } from "@/app/(store)/actions";
import { GlobeIcon } from "./Icons";

const Ctx = createContext<Region>("intl");

export function RegionProvider({ region, children }: { region: Region; children: React.ReactNode }) {
  return <Ctx.Provider value={region}>{children}</Ctx.Provider>;
}

/** Current shopping mode + its dictionary, for client components. */
export function useRegion() {
  const region = useContext(Ctx);
  return { region, t: DICTS[region] };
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
