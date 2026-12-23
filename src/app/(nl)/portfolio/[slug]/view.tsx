import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getPortfolioItemBySlug, type PortfolioItem } from "@/data/portfolio";
import { HTML_LANG, SITE_URL, absoluteUrl, getDict, type Lang } from "@/i18n";
import { pageMetadata } from "@/i18n/metadata";
import PortfolioDetailContent from "./PortfolioDetailContent";

// Detailpagina van een werk in één taal; gebruikt door app/(nl)/portfolio/[slug]/page.tsx en
// app/en/portfolio/[slug]/page.tsx. De slug is in beide talen gelijk.

const MAX_DESCRIPTION = 155;

/**
 * Omschrijving voor Google en gedeelde links: zoveel hele zinnen als er passen. Is de eerste zin al
 * te lang (of blijft er heel weinig over), dan tot en met het laatste hele woord, met een beletselteken.
 */
function shorten(text: string): string {
  if (text.length <= MAX_DESCRIPTION) return text;
  let whole = "";
  for (const sentence of text.match(/[^.!?]+[.!?]+/g) ?? []) {
    if ((whole + sentence).trim().length > MAX_DESCRIPTION) break;
    whole += sentence;
  }
  if (whole.trim().length >= 70) return whole.trim();
  const cut = text.slice(0, MAX_DESCRIPTION - 1);
  return `${cut.slice(0, cut.lastIndexOf(" ")).replace(/[\s,;:.—–-]+$/, "")}…`;
}

function buildDescription(item: PortfolioItem, lang: Lang): string {
  if (item.metaDescription) return item.metaDescription;
  // Alinea-scheidingen ("\n\n") horen niet in een meta-description.
  if (item.description) return shorten(item.description.replace(/\s+/g, " ").trim());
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
    // Deelkaart van 1200×630 met foto en titel; de build maakt hem (scripts/generate-og-cards.ts)
    ogImage: absoluteImage(`/og/${item.id}${lang === "nl" ? "" : `-${lang}`}.jpg`),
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
