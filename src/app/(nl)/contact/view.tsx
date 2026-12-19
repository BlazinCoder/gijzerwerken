import type { Metadata } from "next";
import { Suspense } from "react";
import { getDict, type Lang } from "@/i18n";
import { pageMetadata } from "@/i18n/metadata";
import ContactContent from "./ContactContent";

// /contact in één taal; gebruikt door app/(nl)/contact/page.tsx en app/en/contact/page.tsx.

export function contactMetadata(lang: Lang): Metadata {
  const dict = getDict(lang);
  const t = dict.contact;
  return pageMetadata(lang, "/contact", {
    title: t.metaTitle,
    description: t.metaDescription,
    ogTitle: t.ogTitle,
    ogDescription: t.ogDescription,
    ogImage: dict.site.ogImage,
    ogImageAlt: t.ogImageAlt,
  });
}

function ContactFallback() {
  return (
    <div className="mt-12 grid grid-cols-1 lg:grid-cols-5 gap-12 lg:gap-16">
      <div className="lg:col-span-3 space-y-4">
        <div className="h-10 w-full rounded bg-iron-800 animate-pulse" />
        <div className="h-10 w-full rounded bg-iron-800 animate-pulse" />
        <div className="h-32 w-full rounded bg-iron-800 animate-pulse" />
      </div>
      <div className="lg:col-span-2 space-y-4">
        <div className="h-6 w-3/4 rounded bg-iron-800 animate-pulse" />
        <div className="h-6 w-2/3 rounded bg-iron-800 animate-pulse" />
        <div className="h-6 w-1/2 rounded bg-iron-800 animate-pulse" />
      </div>
    </div>
  );
}

export default function ContactView({ lang }: { lang: Lang }) {
  const t = getDict(lang).contact;

  return (
    <>
      <div className="min-h-screen page-top pb-16 px-6">
        <div className="max-w-6xl mx-auto">
          <div className="text-center">
            <h1 className="font-playfair text-3xl md:text-5xl text-cream">
              {t.heading}
            </h1>
            <div className="w-16 h-0.5 bg-copper mt-4 mx-auto" />
            <p className="mt-4 text-cream/70 text-lg max-w-2xl mx-auto">
              {t.intro}
            </p>
          </div>
          <Suspense fallback={<ContactFallback />}>
            <ContactContent lang={lang} />
          </Suspense>
        </div>
      </div>
    </>
  );
}
