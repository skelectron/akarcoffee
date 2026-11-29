import { Suspense } from "react";
import { Flash } from "@/components/admin/Flash";
import { Sidebar } from "@/components/admin/Sidebar";
import { requireUser } from "@/lib/auth";

export const dynamic = "force-dynamic";
export const metadata = { title: { default: "Back Office", template: "%s · Akar Back Office" }, robots: { index: false } };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  return (
    <div className="min-h-screen bg-stone-50 font-sans text-stone-800">
      <Sidebar user={user} />
      <div className="lg:pl-64 print:pl-0">
        <main className="mx-auto max-w-7xl p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
      <Suspense>
        <Flash />
      </Suspense>
    </div>
  );
}
