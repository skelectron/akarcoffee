import { CartProvider } from "@/components/store/cart";
import { CartDrawer } from "@/components/store/CartDrawer";
import { Footer } from "@/components/store/Footer";
import { Header } from "@/components/store/Header";
import { RegionProvider } from "@/components/store/region";
import { getRegion } from "@/lib/region";

export default async function StoreLayout({ children }: { children: React.ReactNode }) {
  return (
    <RegionProvider region={await getRegion()}>
      <CartProvider>
        <Header />
        <main className="min-h-[60vh]">{children}</main>
        <Footer />
        <CartDrawer />
      </CartProvider>
    </RegionProvider>
  );
}
