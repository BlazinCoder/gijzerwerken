import type { Metadata } from "next";
import { getDict, type Lang } from "@/i18n";
import { pageMetadata } from "@/i18n/metadata";
import ProcesContent from "./ProcesContent";

// /proces in één taal; gebruikt door app/(nl)/proces/page.tsx en app/en/proces/page.tsx.

export function procesMetadata(lang: Lang): Metadata {
  const dict = getDict(lang);
  const t = dict.process;
  return pageMetadata(lang, "/proces", {
    title: t.metaTitle,
    description: t.metaDescription,
    ogTitle: t.ogTitle,
    ogDescription: t.ogDescription,
    ogImage: dict.site.ogImage,
    ogImageAlt: t.ogImageAlt,
  });
}

export default function ProcesView({ lang }: { lang: Lang }) {
  return <ProcesContent lang={lang} />;
}
