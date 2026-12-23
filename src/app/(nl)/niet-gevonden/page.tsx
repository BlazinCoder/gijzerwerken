import type { Metadata } from "next";
import NotFound from "../not-found";
import { getDict } from "@/i18n";

// De Nederlandse 404. Met twee root layouts (zonder app/layout.tsx) maakt Next zelf alleen een kale
// 404.html; scripts/postbuild.mjs kopieert daarom deze pagina naar out/404.html en haalt
// out/niet-gevonden.html weg. Niet vindbaar: noindex, geen canonical, geen hreflang, niet in de sitemap.
export const metadata: Metadata = {
  title: getDict("nl").notFound.metaTitle,
  robots: { index: false, follow: false },
  alternates: {},
};

export default function NietGevondenPage() {
  return <NotFound />;
}
