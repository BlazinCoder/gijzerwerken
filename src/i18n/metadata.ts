import type { Metadata } from "next";
import { OG_LOCALE, absoluteUrl, otherLang, type Lang } from "./config";

/**
 * hreflang-paren van een pagina: nl, en en x-default (→ Nederlands), als absolute URL's.
 * `path` is het taalloze pad ("/over"); beide taalversies krijgen exact dezelfde drie regels,
 * dus de verwijzingen zijn altijd wederkerig.
 */
export function languageAlternates(path: string): Record<string, string> {
  return {
    nl: absoluteUrl("nl", path),
    en: absoluteUrl("en", path),
    "x-default": absoluteUrl("nl", path),
  };
}

interface PageMeta {
  title: string;
  description: string;
  ogTitle: string;
  ogDescription: string;
  /** Pad onder de site ("/og-image.png") of absolute URL. */
  ogImage: string;
  ogImageAlt: string;
  ogType?: "website" | "article";
  /** Eigen twitter-kaart; zonder deze erft de pagina de kaart van de root layout. */
  twitter?: boolean;
}

/**
 * Metadata van één pagina in één taal: title, description, canonical van die taal, hreflang
 * naar beide talen, en OpenGraph met og:locale. Elke pagina (behalve de 404's) gebruikt dit,
 * zodat geen pagina zonder hreflang of canonical kan bestaan.
 */
export function pageMetadata(lang: Lang, path: string, meta: PageMeta): Metadata {
  const url = absoluteUrl(lang, path);
  return {
    title: meta.title,
    description: meta.description,
    alternates: {
      canonical: url,
      languages: languageAlternates(path),
    },
    openGraph: {
      title: meta.ogTitle,
      description: meta.ogDescription,
      url,
      locale: OG_LOCALE[lang],
      alternateLocale: [OG_LOCALE[otherLang(lang)]],
      ...(meta.ogType ? { type: meta.ogType } : {}),
      images: [
        {
          url: meta.ogImage,
          width: 1200,
          height: 630,
          alt: meta.ogImageAlt,
        },
      ],
    },
    ...(meta.twitter
      ? {
          twitter: {
            card: "summary_large_image" as const,
            title: meta.ogTitle,
            description: meta.ogDescription,
            images: [meta.ogImage],
          },
        }
      : {}),
  };
}
