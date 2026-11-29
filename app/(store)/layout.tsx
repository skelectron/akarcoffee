import { CartProvider } from "@/components/store/cart";
import { CartDrawer } from "@/components/store/CartDrawer";
import { Footer } from "@/components/store/Footer";
import { Header } from "@/components/store/Header";
import { RegionProvider } from "@/components/store/region";
import { getRegion } from "@/lib/region";
import { getSite } from "@/lib/site-server";

export const dynamic = "force-dynamic";

export default async function StoreLayout({ children }: { children: React.ReactNode }) {
  const [region, site] = await Promise.all([getRegion(), getSite()]);
  return (
    <RegionProvider region={region} site={site}>
      <CartProvider>
        <Header />
        <main className="min-h-[60vh]">{children}</main>
        <Footer />
        <CartDrawer />
      </CartProvider>
    </RegionProvider>
  );
}
