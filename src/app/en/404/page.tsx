import type { Metadata } from "next";
import NotFoundView from "@/components/sections/NotFoundView";
import { getDict } from "@/i18n";

// De Engelse 404 als gewone pagina: de build schrijft hem naar out/en/404.html en Cloudflare Pages
// serveert bij een onbekend adres onder /en/ de dichtstbijzijnde 404.html, met status 404.
// Het adres /en/404 zelf geeft status 200; daarom noindex, zonder canonical en hreflang, en niet
// in de sitemap. scripts/postbuild.mjs controleert dat.
export const metadata: Metadata = {
  title: getDict("en").notFound.metaTitle,
  robots: { index: false, follow: false },
  alternates: {},
};

export default function EnglishNotFoundPage() {
  return <NotFoundView lang="en" />;
}
