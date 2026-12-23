"use client";

import { useState, useEffect, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  getPortfolioItems,
  CATEGORIES,
  type Category,
  type PortfolioItem,
} from "@/data/portfolio";
import { getDict, type Lang } from "@/i18n";
import PortfolioCard from "@/components/ui/PortfolioCard";
import Lightbox from "@/components/ui/Lightbox";
import NewestWork from "@/components/sections/NewestWork";
import WerkplaatsFilm from "@/components/sections/WerkplaatsFilm";
import Announcement from "@/components/sections/Announcement";
import IdeaCta from "@/components/sections/IdeaCta";
import { imageAspect } from "@/components/ui/ResponsivePicture";

const APPLE_EASE = [0.25, 0.46, 0.45, 0.94] as const;

type FilterCategory = Category | "all";

type GridConfig = { classes: string; isLarge: boolean };

/**
 * `sizes` voor een rastertegel, uit de geometrie van het grid hieronder: max-w-7xl (1280) binnen px-6,
 * 2/3/4 kolommen, gap 12 (mobiel) / 20 (md+), rijen van 260px (md+) en 200px (mobiel, min-h).
 * De foto staat met object-cover in de cel: is hij verhoudingsgewijs breder dan de cel, dan bepaalt
 * de celhoogte de benodigde breedte (hoogte × r). Per bereik de zwaarste cel, zodat niets wazig wordt.
 * `mobileRowH`: hogere mobiele rij dan 200px (de tegel naast het citaatblok) → vaste px-waarde onder md.
 */
function tileSizes(classes: string, r = 1, mobileRowH?: number): string {
  const colSpan = /(^|\s)col-span-2/.test(classes) ? 2 : 1; // geldt op elk breakpoint
  const rowSpan = classes.includes("md:row-span-2") ? 2 : 1; // alleen vanaf md
  const cellW = (vw: number, cols: number, gap: number) => {
    const col = (Math.min(vw - 48, 1280) - gap * (cols - 1)) / cols;
    return col * colSpan + gap * (colSpan - 1);
  };
  const need = (w: number, h: number) => Math.ceil(Math.max(w, h * r));
  const mdH = 260 * rowSpan + 20 * (rowSpan - 1);
  const lg = need(cellW(1328, 4, 20), mdH); // grootste lg-cel: container op zijn max (1280)
  const md = need(cellW(1023, 3, 20), mdH);
  const mobileVws = [320, 375, 430, 767];
  const mobile = mobileRowH
    ? `${Math.max(...mobileVws.map((vw) => need(cellW(vw, 2, 12), mobileRowH)))}px`
    : `${Math.ceil(Math.max(...mobileVws.map((vw) => need(cellW(vw, 2, 12), 200) / vw)) * 100)}vw`;
  return `(min-width: 1024px) ${lg}px, (min-width: 768px) ${md}px, ${mobile}`;
}

// Hoogte van het citaatblok op mobiel, per taal: de hoogste waarde op 320–414px breed.
// Nederlands (gemeten 30-11-2026): 355px tot 390px breed, lager daarboven. Engels (gemeten
// 19-12-2026): het citaat is tot 360px breed een regel langer, 384px; vanaf 375px 355px.
// Het rekt de rij op, dus de tegel ernaast heeft met object-cover meer breedte nodig.
// Verandert de tekst van het citaat (portfolio.quote in de woordenlijst), meet dan opnieuw.
const QUOTE_MOBILE_H: Record<Lang, number> = { nl: 355, en: 384 };
const QUOTE_AFTER_INDEX = 7;

/**
 * Index van de tegel die op mobiel naast het citaatblok staat, of -1. Simuleert de plaatsing van het
 * mobiele grid (2 kolommen, grid-flow-dense: elk item op de eerste plek vanaf het begin waar het past;
 * col-span-2 = hele rij). Zo krijgt alleen de echte buurman de hogere rij, ook als de volgorde wijzigt.
 */
function quoteNeighbourOnMobile(items: PortfolioItem[]): number {
  if (items.length <= QUOTE_AFTER_INDEX + 1) return -1;
  const rows: (number | "quote" | null)[][] = [];
  const place = (id: number | "quote", span: 1 | 2): number => {
    for (let r = 0; ; r++) {
      const row = (rows[r] ??= [null, null]);
      if (span === 2 ? row[0] === null && row[1] === null : row.includes(null)) {
        if (span === 2) row[0] = row[1] = id;
        else row[row.indexOf(null)] = id;
        return r;
      }
    }
  };
  let quoteRow = -1;
  items.forEach((item, i) => {
    place(i, /(^|\s)col-span-2/.test(getGridConfig(item, i).classes) ? 2 : 1);
    if (i === QUOTE_AFTER_INDEX) quoteRow = place("quote", 1);
  });
  const other = rows[quoteRow]?.find((x) => x !== "quote");
  return typeof other === "number" ? other : -1;
}

function getGridConfig(item: PortfolioItem, index: number): GridConfig {
  if (item.category === "bloemen" && item.featured) {
    if (item.gridCell === "large") {
      return {
        classes: "col-span-2 md:col-span-2 md:row-span-2",
        isLarge: true,
      };
    }
    if (item.gridCell === "wide") {
      return {
        classes: "col-span-2 md:col-span-2",
        isLarge: true,
      };
    }
    if (item.gridCell === "tall") {
      return {
        classes: "md:row-span-2",
        isLarge: true,
      };
    }
    if (index === 0) {
      return {
        classes: "col-span-2 md:col-span-2 md:row-span-2",
        isLarge: true,
      };
    }
    if (index === 1) {
      return {
        classes: "col-span-2 md:col-span-2",
        isLarge: true,
      };
    }
    return {
      classes: "md:row-span-2",
      isLarge: true,
    };
  }

  if (item.gridSize === "tall") {
    return {
      classes: "md:row-span-2",
      isLarge: true,
    };
  }

  if (item.category === "bloemen") {
    return {
      classes: "md:row-span-2",
      isLarge: true,
    };
  }

  return {
    classes: "col-span-1 row-span-1",
    isLarge: false,
  };
}

function QuoteCard({ quote }: { quote: string }) {
  return (
    <motion.div
      className="col-span-1 row-span-1 min-h-[200px] md:min-h-0 flex h-full flex-col items-center justify-center rounded-lg border border-iron-700 bg-iron-800 p-8 text-center"
      initial={{ opacity: 0 }}
      whileInView={{ opacity: 1 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{ duration: 0.6, ease: APPLE_EASE }}
    >
      <svg
        width="24"
        height="24"
        viewBox="0 0 24 24"
        fill="none"
        className="mb-4 text-copper"
        aria-hidden="true"
      >
        <path
          d="M12 2L14.4 8.4L21 10L16 14.4L17.2 21L12 17.6L6.8 21L8 14.4L3 10L9.6 8.4L12 2Z"
          fill="currentColor"
          opacity="0.6"
        />
      </svg>
      <p className="font-playfair text-lg italic leading-relaxed text-cream/90 md:text-xl">
        &ldquo;{quote}&rdquo;
      </p>
      <span className="mt-3 text-xs uppercase tracking-widest text-copper">
        — Gijs Gonlag
      </span>
    </motion.div>
  );
}

export default function PortfolioContent({ lang }: { lang: Lang }) {
  const t = getDict(lang).portfolio;
  const filterOptions: { value: FilterCategory; label: string }[] = [
    { value: "all", label: t.filterAll },
    ...CATEGORIES.map((cat) => ({
      value: cat as FilterCategory,
      label: t.categories[cat],
    })),
  ];
  const [activeCategory, setActiveCategory] = useState<FilterCategory>("all");
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const filteredItems = useMemo(() => {
    const items = getPortfolioItems(lang);
    return activeCategory === "all"
      ? items
      : items.filter((item) => item.category === activeCategory);
  }, [activeCategory, lang]);
  const quoteNeighbour = useMemo(() => quoteNeighbourOnMobile(filteredItems), [filteredItems]);

  // Close lightbox when filter changes
  useEffect(() => {
    setLightboxIndex(null);
  }, [activeCategory]);

  return (
    <div className="min-h-screen page-top px-6">
      {/* Page header */}
      <div className="text-center">
        <motion.h1
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: APPLE_EASE }}
          className="font-playfair text-4xl md:text-6xl text-cream"
        >
          {t.heading}
        </motion.h1>
        <motion.p
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.1, ease: APPLE_EASE }}
          className="mt-4 text-sm tracking-widest uppercase text-cream/50 max-w-xl mx-auto [text-wrap:balance]"
        >
          {t.subtitle}
        </motion.p>
      </div>

      {/* Filmvak: de film start vanzelf, met geluid als de browser dat toestaat */}
      <WerkplaatsFilm lang={lang} />

      {/* Bericht van Gijs (verdwijnt vanzelf, zie data/announcement.ts) */}
      <Announcement lang={lang} />

      {/* Nieuwste werk spotlight */}
      <NewestWork lang={lang} />

      {/* Filter pills */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.3, ease: APPLE_EASE }}
        className="mt-10 -mx-6 flex justify-start md:justify-center gap-2 md:gap-3 overflow-x-auto scrollbar-hide px-6 pb-2"
      >
        {filterOptions.map((option) => (
          <button
            key={option.value}
            type="button"
            onClick={() => setActiveCategory(option.value)}
            aria-pressed={activeCategory === option.value}
            className={`relative shrink-0 px-4 py-2 text-sm tracking-widest uppercase transition-all duration-300 active:scale-[0.97] ${
              activeCategory === option.value
                ? "text-copper"
                : "text-cream/50 hover:text-cream/70"
            }`}
          >
            {activeCategory === option.value && (
              <motion.div
                layoutId="activeFilter"
                className="absolute inset-0 rounded-full border border-copper/40 bg-copper/10"
                transition={{ type: "spring", stiffness: 400, damping: 30 }}
              />
            )}
            <span className="relative">{option.label}</span>
          </button>
        ))}
      </motion.div>

      {/* Portfolio grid — bento variatie */}
      <div className="mt-12 grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 grid-flow-dense gap-3 md:gap-5 max-w-7xl mx-auto md:auto-rows-[260px]">
        <AnimatePresence mode="popLayout">
          {filteredItems.flatMap((item, index) => {
            const cfg = getGridConfig(item, index);
            const mobileRowH = index === quoteNeighbour ? QUOTE_MOBILE_H[lang] : undefined;
            const elements = [
              <motion.div
                key={item.id}
                className={`col-span-1 row-span-1 min-h-[200px] md:min-h-0 ${cfg.classes}`}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{
                  duration: 0.6,
                  delay: Math.min(index * 0.08, 0.5),
                  ease: APPLE_EASE,
                }}
              >
                <PortfolioCard
                  item={item}
                  lang={lang}
                  isLarge={cfg.isLarge}
                  sizes={tileSizes(cfg.classes, imageAspect(item.imageSrc), mobileRowH)}
                  linkToDetail
                  showPreviewButton
                  onClick={() => setLightboxIndex(index)}
                />
              </motion.div>,
            ];
            if (index === QUOTE_AFTER_INDEX && filteredItems.length > QUOTE_AFTER_INDEX + 1) {
              elements.push(<QuoteCard key="quote-card" quote={t.quote} />);
            }
            return elements;
          })}
        </AnimatePresence>
      </div>

      {/* Eigen idee? (zelfde blok als onder het proces) */}
      <div className="mt-8 md:mt-12">
        <IdeaCta lang={lang} />
      </div>

      {/* Lightbox */}
      <AnimatePresence>
        {lightboxIndex !== null && (
          <Lightbox
            items={filteredItems}
            currentIndex={lightboxIndex}
            lang={lang}
            onClose={() => setLightboxIndex(null)}
            onNavigate={setLightboxIndex}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
