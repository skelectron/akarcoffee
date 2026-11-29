import "server-only";
import { cookies, headers } from "next/headers";
import { DICTS, REGION_COOKIE, type Region } from "./i18n";

/** Saved choice first; otherwise Indonesian browsers start in "id", everyone else in "intl". */
export async function getRegion(): Promise<Region> {
  const saved = (await cookies()).get(REGION_COOKIE)?.value;
  if (saved === "id" || saved === "intl") return saved;
  const accept = (await headers()).get("accept-language") ?? "";
  return /^(id|ms)\b/i.test(accept.trim()) ? "id" : "intl";
}

export async function getDict() {
  const region = await getRegion();
  return { region, t: DICTS[region] };
}
