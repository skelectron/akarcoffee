import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createHmac, timingSafeEqual } from "node:crypto";
import { get } from "./db";
import { env } from "./env";

const COOKIE = "akar_session";
const MAX_AGE = 60 * 60 * 24 * 7; // 7 days

function secret() {
  const s = env("SESSION_SECRET");
  if (!s && process.env.NODE_ENV === "production") throw new Error("SESSION_SECRET is not set");
  return s || "dev-only-secret-change-me";
}

function sign(payload: string) {
  return createHmac("sha256", secret()).update(payload).digest("base64url");
}

export type SessionUser = { id: number; name: string; email: string; role: string };

export async function createSession(userId: number) {
  const exp = Math.floor(Date.now() / 1000) + MAX_AGE;
  const payload = `${userId}.${exp}`;
  (await cookies()).set(COOKIE, `${payload}.${sign(payload)}`, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: MAX_AGE,
  });
}

export async function destroySession() {
  (await cookies()).delete(COOKIE);
}

export async function currentUser(): Promise<SessionUser | null> {
  const raw = (await cookies()).get(COOKIE)?.value;
  if (!raw) return null;
  const [uid, exp, sig] = raw.split(".");
  if (!uid || !exp || !sig) return null;
  const expected = Buffer.from(sign(`${uid}.${exp}`));
  const given = Buffer.from(sig);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null;
  if (Number(exp) < Date.now() / 1000) return null;
  return (await get<SessionUser>("SELECT id, name, email, role FROM users WHERE id = ?", Number(uid))) ?? null;
}

export const isAdmin = (u: { role: string } | null | undefined) => u?.role === "admin";

/** For admin-only pages (finance, reports, HPP): staff are sent back to the dashboard. */
export async function requireAdminPage(): Promise<SessionUser> {
  const user = await currentUser();
  if (!user) redirect("/admin/login");
  if (user.role !== "admin") redirect(`/admin?err=${encodeURIComponent("Halaman ini hanya untuk admin")}`);
  return user;
}

/** Use in every admin page/action. Redirects to login when not signed in. */
export async function requireUser(role?: "admin"): Promise<SessionUser> {
  const user = await currentUser();
  if (!user) redirect("/admin/login");
  if (role === "admin" && user.role !== "admin") throw new Error("Hanya admin yang boleh melakukan ini");
  return user;
}
