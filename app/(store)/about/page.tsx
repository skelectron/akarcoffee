import Link from "next/link";
import { BeanMark } from "@/components/Logo";
import { ContactBand } from "@/components/store/Footer";
import { getDict } from "@/lib/region";

export const metadata = { title: "About" };

export default async function AboutPage() {
  const { t } = await getDict();
  return (
    <>
      <section className="container-x grid items-center gap-12 py-16 md:grid-cols-[1.2fr_1fr] md:py-24">
        <div>
          <p className="eyebrow mb-3">{t.aboutEyebrow}</p>
          <h1 className="font-display text-5xl leading-tight text-bark md:text-6xl">{t.aboutTitle}</h1>
          <div className="prose-akar mt-8 max-w-xl text-lg text-ink/85">
            <p>{t.aboutP1}</p>
            <p>{t.aboutP2}</p>
            <p className="font-display text-2xl italic text-ochre">{t.aboutP3}</p>
          </div>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/brands/akar-coffee" className="btn-primary">{t.ownCta}</Link>
            <Link href="/brands" className="btn-outline">{t.meetRoasters}</Link>
          </div>
        </div>
        <div className="grid aspect-square place-items-center rounded-[2rem] bg-bark">
          <BeanMark className="h-2/3 w-1/2 text-ochre" />
        </div>
      </section>
      <ContactBand />
    </>
  );
}
