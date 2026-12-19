import type { Metadata } from "next";
import PortfolioContent from "./PortfolioContent";

export const metadata: Metadata = {
  title: "Portfolio",
  description:
    "Het portfolio van Gijzerwerken: handgemaakte stalen sculpturen, koperen tulpen, cortenstaal rozen, industriële meubels en maatwerk smeedwerk uit Schiedam.",
  alternates: {
    canonical: "https://gijzerwerken.com/portfolio",
  },
  openGraph: {
    title: "Portfolio | Gijzerwerken",
    description:
      "Upcycled metaalkunst uit Schiedam. Sculpturen, bloemen en maatwerk.",
    url: "https://gijzerwerken.com/portfolio",
    images: [
      {
        url: "/og-image.png",
        width: 1200,
        height: 630,
        alt: "Portfolio Gijzerwerken — Upcycled Metaalkunst",
      },
    ],
  },
};

const galleryJsonLd = {
  "@context": "https://schema.org",
  "@type": "ImageGallery",
  name: "Portfolio Gijzerwerken",
  description: "Handgemaakte metaalkunst, sculpturen en maatwerk meubels",
  url: "https://gijzerwerken.com/portfolio",
  author: {
    "@type": "Person",
    name: "Gijs Gonlag",
  },
};

// De film in het filmvak (components/sections/WerkplaatsFilm.tsx)
const videoJsonLd = {
  "@context": "https://schema.org",
  "@type": "VideoObject",
  name: "In de werkplaats van Gijs",
  description:
    "Metaalkunstenaar Gijs Gonlag uit Schiedam laat zien hoe hij van gerecycled koper en staal bloemen en sculpturen maakt.",
  thumbnailUrl: "https://gijzerwerken.com/images/video/gijs-film-poster.jpg",
  contentUrl: "https://gijzerwerken.com/videos/gijs-film.mp4",
  uploadDate: "2026-12-19T12:00:00+01:00",
  duration: "PT1M41S",
};

export default function PortfolioPage() {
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
      <PortfolioContent />
    </>
  );
}
