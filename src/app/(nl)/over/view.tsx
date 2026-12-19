import type { Metadata } from "next";
import { getDict, type Lang } from "@/i18n";
import { pageMetadata } from "@/i18n/metadata";
import OverContent from "./OverContent";

// /over in één taal; gebruikt door app/(nl)/over/page.tsx en app/en/over/page.tsx.

export function overMetadata(lang: Lang): Metadata {
  const dict = getDict(lang);
  const t = dict.about;
  return pageMetadata(lang, "/over", {
    title: t.metaTitle,
    description: t.metaDescription,
    ogTitle: t.ogTitle,
    ogDescription: t.ogDescription,
    ogImage: dict.site.ogImage,
    ogImageAlt: t.ogImageAlt,
  });
}

export default function OverView({ lang }: { lang: Lang }) {
  return <OverContent lang={lang} />;
}
