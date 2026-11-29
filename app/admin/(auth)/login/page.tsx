import { redirect } from "next/navigation";
import { BeanMark } from "@/components/Logo";
import { createSession, currentUser } from "@/lib/auth";
import { get } from "@/lib/db";
import { verifyPassword } from "@/lib/password";

export const metadata = { title: "Masuk Admin" };
export const dynamic = "force-dynamic";

async function login(form: FormData) {
  "use server";
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const password = String(form.get("password") ?? "");
  const user = await get<{ id: number; password_hash: string }>("SELECT id, password_hash FROM users WHERE lower(email) = ?", email);
  if (!user || !verifyPassword(password, user.password_hash)) redirect("/admin/login?err=1");
  await createSession(user.id);
  redirect("/admin");
}

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ err?: string }> }) {
  if (await currentUser()) redirect("/admin");
  const { err } = await searchParams;
  return (
    <div className="grid min-h-screen place-items-center bg-cream p-4">
      <form action={login} className="w-full max-w-sm rounded-3xl border border-linen bg-white p-8 shadow-sm">
        <div className="mb-8 text-center">
          <BeanMark className="mx-auto h-14 w-12 text-ochre" />
          <h1 className="mt-3 font-display text-3xl text-bark">Akar Back Office</h1>
          <p className="text-sm text-muted">Katalog · Roaster · Stok</p>
        </div>
        <label className="a-label" htmlFor="email">Email</label>
        <input id="email" name="email" type="email" required className="a-input mb-4" autoComplete="username" />
        <label className="a-label" htmlFor="password">Password</label>
        <input id="password" name="password" type="password" required className="a-input mb-6" autoComplete="current-password" />
        {err && <p className="mb-4 rounded-lg bg-red-50 p-2.5 text-sm text-red-700">Email atau password salah.</p>}
        <button className="a-btn-primary w-full py-2.5">Masuk</button>
      </form>
    </div>
  );
}
