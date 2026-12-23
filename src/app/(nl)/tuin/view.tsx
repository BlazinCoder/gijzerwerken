import type { Metadata } from "next";
import { Playfair_Display } from "next/font/google";
import TuinContent from "@/components/tuin/TuinContent";
import { getDict, type Lang } from "@/i18n";
import { pageMetadata } from "@/i18n/metadata";

// /tuin in één taal; gebruikt door app/(nl)/tuin/page.tsx en app/en/tuin/page.tsx.

// Cursief voor de Latijnse namen op de bordjes; alleen op deze pagina geladen.
const latin = Playfair_Display({
  subsets: ["latin"],
  style: "italic",
  weight: "400",
  variable: "--font-latijn",
  display: "swap",
});

export function tuinMetadata(lang: Lang): Metadata {
  const t = getDict(lang).garden;
  return pageMetadata(lang, "/tuin", {
    title: t.metaTitle,
    description: t.metaDescription,
    ogTitle: t.ogTitle,
    ogDescription: t.metaDescription,
    ogImage: "/images/tuin/tuin-delen.jpg",
    ogImageAlt: t.ogImageAlt,
    twitter: true,
  });
}

export default function TuinView({ lang }: { lang: Lang }) {
  return (
    <div className={latin.variable}>
      <TuinContent lang={lang} />
    </div>
  );
}
