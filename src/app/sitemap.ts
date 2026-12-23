import type { MetadataRoute } from "next";
import { getAllPortfolioSlugs } from "@/data/portfolio";
import { LANGS, absoluteUrl } from "@/i18n/config";
import { languageAlternates } from "@/i18n/metadata";

// /sitemap.xml (robots.txt verwijst ernaar). Komt uit portfolio.ts, dus een nieuw werk staat er
// vanzelf in, in beide talen. Elke pagina staat er per taal één keer in, met hreflang-verwijzingen
// naar beide talen en x-default (→ Nederlands).
// Bewust zonder lastmod: er is geen echte wijzigingsdatum per pagina, en de builddatum op elke
// pagina zetten zou zoekmachines elke deploy vertellen dat alles is gewijzigd.
// De 404-pagina's (/niet-gevonden, /en/404) horen hier niet in.

const PAGES: { path: string; priority: number }[] = [
  { path: "/", priority: 1.0 },
  { path: "/portfolio", priority: 0.9 },
  { path: "/tuin", priority: 0.8 },
  { path: "/over", priority: 0.7 },
  { path: "/proces", priority: 0.6 },
  { path: "/contact", priority: 0.8 },
];

export default function sitemap(): MetadataRoute.Sitemap {
  const pages = [
    ...PAGES,
    ...getAllPortfolioSlugs().map((slug) => ({ path: `/portfolio/${slug}`, priority: 0.7 })),
  ];

  return pages.flatMap(({ path, priority }) =>
    LANGS.map((lang) => ({
      url: absoluteUrl(lang, path),
      changeFrequency: "monthly" as const,
      priority,
      alternates: { languages: languageAlternates(path) },
    })),
  );
}
