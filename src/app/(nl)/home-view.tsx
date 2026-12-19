import type { Metadata } from "next";
import { HTML_LANG, absoluteUrl, getDict, type Lang } from "@/i18n";
import { pageMetadata } from "@/i18n/metadata";
import HomeIntro from "./HomeIntro";

// Homepage in één taal; gebruikt door app/(nl)/page.tsx en app/en/page.tsx.

export function homeMetadata(lang: Lang): Metadata {
  const dict = getDict(lang);
  const t = dict.home;
  return pageMetadata(lang, "/", {
    title: t.metaTitle,
    description: t.metaDescription,
    ogTitle: t.ogTitle,
    ogDescription: t.ogDescription,
    ogImage: dict.site.ogImage,
    ogImageAlt: t.ogImageAlt,
  });
}

export default function HomeView({ lang }: { lang: Lang }) {
  const webSiteJsonLd = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: "Gijzerwerken",
    url: absoluteUrl(lang, "/"),
    inLanguage: HTML_LANG[lang],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(webSiteJsonLd) }}
      />
      <HomeIntro lang={lang} />
    </>
  );
}
