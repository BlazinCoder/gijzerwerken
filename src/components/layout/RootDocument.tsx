import type { Metadata, Viewport } from "next";
import { Playfair_Display, Inter } from "next/font/google";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import ForgeSparks from "@/components/three/ForgeSparks";
import { HTML_LANG, OG_LOCALE, SITE_URL, absoluteUrl, getDict, otherLang, type Lang } from "@/i18n";
import { HOME_LANGUAGE_SCRIPT } from "@/i18n/home-language-script";
import "@/app/globals.css";

// Gedeeld door de twee root layouts: app/(nl)/layout.tsx (Nederlands) en app/en/layout.tsx (Engels).
// Er is bewust geen app/layout.tsx: alleen zo krijgt elke taal zijn eigen <html lang>.

const playfair = Playfair_Display({
  subsets: ["latin"],
  variable: "--font-playfair",
  display: "swap",
});

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const rootViewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#0a0a0a",
};

/**
 * Sitebrede metadata van een taal. Canonical en hreflang staan hier bewust niet: die zet elke
 * pagina zelf (i18n/metadata.ts), zodat een foutpagina er nooit een erft.
 */
export function rootMetadata(lang: Lang): Metadata {
  const t = getDict(lang).site;
  return {
    metadataBase: new URL(SITE_URL),
    title: {
      default: t.defaultTitle,
      template: "%s | Gijzerwerken",
    },
    description: t.description,
    keywords: [...t.keywords],
    authors: [{ name: "Gijs Gonlag" }],
    creator: "Gijzerwerken",
    openGraph: {
      title: t.defaultTitle,
      description: t.ogDescription,
      url: absoluteUrl(lang, "/"),
      siteName: "Gijzerwerken",
      locale: OG_LOCALE[lang],
      alternateLocale: [OG_LOCALE[otherLang(lang)]],
      type: "website",
      images: [
        {
          url: t.ogImage,
          width: 1200,
          height: 630,
          alt: t.ogImageAlt,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: t.defaultTitle,
      description: t.ogDescription,
      images: [t.ogImage],
    },
    robots: {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
        "max-video-preview": -1,
        "max-image-preview": "large",
        "max-snippet": -1,
      },
    },
    icons: {
      icon: [
        { url: "/icon.svg", type: "image/svg+xml" },
        { url: "/favicon.ico", sizes: "any" },
      ],
      apple: [{ url: "/apple-icon.png", sizes: "180x180" }],
    },
  };
}

export default function RootDocument({
  lang,
  children,
}: Readonly<{
  lang: Lang;
  children: React.ReactNode;
}>) {
  const t = getDict(lang).site;

  // Sitewide: staat via de root layout precies één keer op elke pagina.
  const localBusinessJsonLd = {
    "@context": "https://schema.org",
    "@type": "LocalBusiness",
    name: "Gijzerwerken",
    description: t.businessDescription,
    url: absoluteUrl(lang, "/"),
    image: `${SITE_URL}${t.ogImage}`,
    address: {
      "@type": "PostalAddress",
      addressLocality: "Schiedam",
      addressRegion: "Zuid-Holland",
      addressCountry: "NL",
    },
    email: "info@gijzerwerken.com",
    sameAs: ["https://www.instagram.com/gijzerwerken"],
    priceRange: "€€",
  };

  return (
    <html lang={HTML_LANG[lang]} className={`${playfair.variable} ${inter.variable} bg-iron-900`}>
      <body className="font-inter antialiased bg-iron-900 text-cream">
        {/* Automatische taalkeuze: alleen in de Nederlandse layout en het script doet alleen iets op "/". */}
        {lang === "nl" && <script dangerouslySetInnerHTML={{ __html: HOME_LANGUAGE_SCRIPT }} />}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(localBusinessJsonLd) }}
        />
        {/* Alleen zichtbaar bij Tab. Bewust `absolute` en niet `fixed`: bovenaan ligt nooit een vaste
            laag boven de menubalk (zie "Statusbalk op iPhone" in CLAUDE.md). */}
        <a
          href="#inhoud"
          className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-[60] focus:rounded-lg focus:bg-copper focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-iron-900"
        >
          {t.skipToContent}
        </a>
        <ForgeSparks />
        <Navbar lang={lang} />
        <main id="inhoud" tabIndex={-1} className="relative z-[1] focus:outline-none">
          {children}
        </main>
        <div className="relative z-[1]">
          <Footer lang={lang} />
        </div>
      </body>
    </html>
  );
}
