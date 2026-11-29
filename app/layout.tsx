import type { Metadata } from "next";
import { Cormorant_Garamond, DM_Sans, Rammetto_One } from "next/font/google";
import { lang } from "@/lib/i18n";
import { getRegion } from "@/lib/region";
import "./globals.css";

const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  style: ["normal", "italic"],
  variable: "--font-cormorant",
});
const dmSans = DM_Sans({ subsets: ["latin"], variable: "--font-dmsans" });
const rammetto = Rammetto_One({ subsets: ["latin"], weight: "400", variable: "--font-rammetto" });

export const metadata: Metadata = {
  title: { default: "Akar Coffee — Indonesian specialty coffee", template: "%s | Akar Coffee" },
  description: "Indonesian specialty coffee beans from Akar Coffee and independent local roasters. Shipping across Indonesia and worldwide.",
  icons: { icon: "/icon.svg" },
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang={lang(await getRegion())} className={`${cormorant.variable} ${dmSans.variable} ${rammetto.variable}`}>
      <body>{children}</body>
    </html>
  );
}
