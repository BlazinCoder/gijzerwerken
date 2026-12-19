import type { Metadata } from "next";
import { HTML_LANG, SITE_URL, absoluteUrl, getDict, type Lang } from "@/i18n";
import { pageMetadata } from "@/i18n/metadata";
import PortfolioContent from "./PortfolioContent";

// /portfolio in één taal; gebruikt door app/(nl)/portfolio/page.tsx en app/en/portfolio/page.tsx.

export function portfolioMetadata(lang: Lang): Metadata {
  const dict = getDict(lang);
  const t = dict.portfolio;
  return pageMetadata(lang, "/portfolio", {
    title: t.metaTitle,
    description: t.metaDescription,
    ogTitle: t.ogTitle,
    ogDescription: t.ogDescription,
    ogImage: dict.site.ogImage,
    ogImageAlt: t.ogImageAlt,
  });
}

export default function PortfolioView({ lang }: { lang: Lang }) {
  const dict = getDict(lang);

  const galleryJsonLd = {
    "@context": "https://schema.org",
    "@type": "ImageGallery",
    name: dict.portfolio.galleryName,
    description: dict.portfolio.galleryDescription,
    url: absoluteUrl(lang, "/portfolio"),
    inLanguage: HTML_LANG[lang],
    author: {
      "@type": "Person",
      name: "Gijs Gonlag",
    },
  };

  // De film in het filmvak (components/sections/WerkplaatsFilm.tsx). Eén film voor beide talen
  // (de Engelse ondertitels staan vast in het beeld), dus hier geen inLanguage.
  const videoJsonLd = {
    "@context": "https://schema.org",
    "@type": "VideoObject",
    name: dict.film.title,
    description: dict.film.description,
    thumbnailUrl: `${SITE_URL}/images/video/gijs-film-poster.jpg`,
    contentUrl: `${SITE_URL}/videos/gijs-film.mp4`,
    uploadDate: "2026-12-19T12:00:00+01:00",
    duration: "PT1M41S",
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(galleryJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(videoJsonLd) }}
      />
      <PortfolioContent lang={lang} />
    </>
  );
}
