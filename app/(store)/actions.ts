"use server";
import { cookies } from "next/headers";
import { REGION_COOKIE, type Region } from "@/lib/i18n";

export async function setRegion(region: Region) {
  if (region !== "id" && region !== "intl") return;
  (await cookies()).set(REGION_COOKIE, region, { path: "/", sameSite: "lax", maxAge: 60 * 60 * 24 * 365 });
}
