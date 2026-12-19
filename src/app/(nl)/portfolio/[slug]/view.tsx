import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getPortfolioItemBySlug, type PortfolioItem } from "@/data/portfolio";
import { HTML_LANG, SITE_URL, absoluteUrl, getDict, type Lang } from "@/i18n";
import { pageMetadata } from "@/i18n/metadata";
import PortfolioDetailContent from "./PortfolioDetailContent";

// Detailpagina van een werk in één taal; gebruikt door app/(nl)/portfolio/[slug]/page.tsx en
// app/en/portfolio/[slug]/page.tsx. De slug is in beide talen gelijk.

function buildDescription(item: PortfolioItem, lang: Lang): string {
  if (item.description) {
    // Alinea-scheidingen ("\n\n") horen niet in een meta-description.
    const trimmed = item.description.replace(/\s+/g, " ").trim();
    return trimmed.length > 140 ? `${trimmed.slice(0, 140)}…` : trimmed;
  }
  const dict = getDict(lang);
  return dict.detail.fallbackDescription(item.title, dict.portfolio.categories[item.category]);
}

function absoluteImage(path: string): string {
  return `${SITE_URL}${path}`;
}

export function detailMetadata(slug: string, lang: Lang): Metadata {
  const item = getPortfolioItemBySlug(slug, lang);
  if (!item) return {};

  const dict = getDict(lang);
  const ogTitle = `${item.title} | Gijzerwerken`;
  return pageMetadata(lang, `/portfolio/${slug}`, {
    title: dict.detail.metaTitle(item.title, dict.portfolio.categories[item.category]),
    description: buildDescription(item, lang),
    ogTitle,
    ogDescription: buildDescription(item, lang),
    ogImage: absoluteImage((item.images && item.images[0]) || item.imageSrc),
    ogImageAlt: item.title,
    ogType: "article",
    twitter: true,
  });
}

export default function DetailView({ slug, lang }: { slug: string; lang: Lang }) {
  const item = getPortfolioItemBySlug(slug, lang);
  if (!item) notFound();

  const dict = getDict(lang);
  const images = item.images && item.images.length > 0 ? item.images : [item.imageSrc];

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "CreativeWork",
    name: item.title,
    description: item.description,
    image: images.map(absoluteImage),
    creator: {
      "@type": "Person",
      name: "Gijs Gonlag",
      url: SITE_URL,
    },
    material: item.material,
    genre: dict.portfolio.categories[item.category],
    url: absoluteUrl(lang, `/portfolio/${slug}`),
    inLanguage: HTML_LANG[lang],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <PortfolioDetailContent item={item} lang={lang} />
    </>
  );
}
