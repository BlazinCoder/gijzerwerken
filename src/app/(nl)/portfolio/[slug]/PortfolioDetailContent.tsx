"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  getPortfolioItems,
  splitParagraphs,
  type PortfolioItem,
} from "@/data/portfolio";
import { getDict, localePath, type Lang } from "@/i18n";
import PortfolioCard from "@/components/ui/PortfolioCard";
import SectionHeader from "@/components/ui/SectionHeader";
import MaakProces from "@/components/sections/MaakProces";
import Loupe from "@/components/ui/Loupe";
import ResponsivePicture, { imageAspect } from "@/components/ui/ResponsivePicture";

const APPLE_EASE = [0.25, 0.46, 0.45, 0.94] as const;

interface PortfolioDetailContentProps {
  /** Het werk, al in de taal van de pagina (getPortfolioItemBySlug(slug, lang)). */
  item: PortfolioItem;
  lang: Lang;
}

/**
 * "Meer werk": de lijst vanaf het huidige werk verder en aan het einde weer vooraan, zodat elke
 * pagina andere werken toont en elk werk ergens terugkomt. Volgorde: zelfde categorie en nog te
 * koop, zelfde categorie en verkocht, dan de rest. Vast bij de build (geen willekeur).
 */
function pickRelated(current: PortfolioItem, lang: Lang, max = 3): PortfolioItem[] {
  const all = getPortfolioItems(lang);
  const at = all.findIndex((i) => i.id === current.id);
  const next = [...all.slice(at + 1), ...all.slice(0, at)];
  const rank = (i: PortfolioItem) =>
    (i.category === current.category ? 0 : 2) + (i.isSold ? 1 : 0);
  return [0, 1, 2, 3].flatMap((r) => next.filter((i) => rank(i) === r)).slice(0, max);
}

export default function PortfolioDetailContent({ item, lang }: PortfolioDetailContentProps) {
  const dict = getDict(lang);
  const t = dict.detail;
  const images = useMemo(
    () => (item.images && item.images.length > 0 ? item.images : [item.imageSrc]),
    [item.images, item.imageSrc],
  );
  const [activeIdx, setActiveIdx] = useState(0);
  const [imgError, setImgError] = useState(false);
  const imgRef = useRef<HTMLImageElement>(null);
  const related = useMemo(() => pickRelated(item, lang, 3), [item, lang]);

  useEffect(() => {
    setActiveIdx(0);
    setImgError(false);
  }, [item.id]);

  const handleKey = useCallback(
    (e: KeyboardEvent) => {
      if (images.length <= 1) return;
      if (e.key === "ArrowRight") {
        setActiveIdx((i) => (i + 1) % images.length);
      } else if (e.key === "ArrowLeft") {
        setActiveIdx((i) => (i - 1 + images.length) % images.length);
      }
    },
    [images.length],
  );

  useEffect(() => {
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [handleKey]);

  // De parameternamen en de onderwerpen zijn in beide talen gelijk (zie ContactForm); `stuk` is de
  // titel in de taal van de pagina. Verkocht = vraag om iets op maat, anders een vraag over dit werk.
  const contactHref = `${localePath(lang, "/contact")}?onderwerp=${item.isSold ? "Maatwerk" : "Kunstwerk"}&stuk=${encodeURIComponent(item.title)}`;

  // Het kader volgt de foto (geen lege balken naast een staande foto): hooguit 70% van de
  // schermhoogte hoog en nooit breder dan de kolom. De ruimte staat vast vóór de foto er is.
  const photoAspect = imageAspect(images[activeIdx]);

  return (
    <div className="min-h-screen bg-iron-900 px-4 page-top pb-24 md:pb-32">
      <div className="mx-auto max-w-6xl">
        <Link
          href={localePath(lang, "/portfolio")}
          className="-my-3 inline-flex items-center py-3 text-sm uppercase tracking-widest text-copper hover:text-copper-light transition-colors"
        >
          {t.back}
        </Link>

        <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-2 lg:gap-12">
          {/* Foto-sectie */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: APPLE_EASE }}
          >
            <Loupe
              src={images[activeIdx]}
              imgRef={imgRef}
              disabled={imgError}
              lang={lang}
              className="rounded-lg ring-1 ring-iron-700 bg-iron-800"
              style={photoAspect ? { width: `min(100%, calc(70vh * ${photoAspect}))` } : undefined}
            >
              <AnimatePresence mode="wait">
                {imgError ? (
                  <div className="h-[60vh] w-full bg-gradient-to-br from-iron-700 via-iron-800 to-copper-dark" />
                ) : (
                  // Kolom: lg = (max-w-6xl − px-4 − gap-12) / 2 = 552px, daaronder vrijwel de volle breedte
                  <ResponsivePicture
                    key={images[activeIdx]}
                    src={images[activeIdx]}
                    sizes="(min-width: 1024px) 552px, 100vw"
                  >
                    <motion.img
                      ref={imgRef}
                      src={images[activeIdx]}
                      alt={t.photoAlt(item.title, activeIdx + 1, images.length)}
                      loading="eager"
                      fetchPriority="high"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.2 }}
                      style={{ aspectRatio: imageAspect(images[activeIdx]) }}
                      className="mx-auto max-h-[70vh] w-full object-contain"
                      onError={() => setImgError(true)}
                    />
                  </ResponsivePicture>
                )}
              </AnimatePresence>
            </Loupe>

            {images.length > 1 && (
              <div className="mt-4 flex flex-wrap gap-2">
                {images.map((src, idx) => (
                  <button
                    key={src}
                    type="button"
                    onClick={() => setActiveIdx(idx)}
                    aria-label={t.showPhoto(idx + 1)}
                    className={`h-16 w-16 md:h-20 md:w-20 overflow-hidden rounded-md transition-all ${
                      idx === activeIdx
                        ? "ring-2 ring-copper"
                        : "ring-1 ring-iron-700 opacity-70 hover:opacity-100"
                    }`}
                  >
                    <ResponsivePicture src={src} sizes="80px">
                      <img
                        src={src}
                        alt=""
                        loading="lazy"
                        className="h-full w-full object-cover"
                      />
                    </ResponsivePicture>
                  </button>
                ))}
              </div>
            )}
          </motion.div>

          {/* Info-sectie */}
          <div className="flex flex-col">
            <motion.h1
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.1, ease: APPLE_EASE }}
              className="font-playfair text-3xl md:text-4xl lg:text-5xl text-cream"
            >
              {item.title}
            </motion.h1>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.18, ease: APPLE_EASE }}
              className="mt-4 flex flex-wrap items-center gap-3"
            >
              <span className="inline-block rounded-full border border-copper/30 bg-copper/10 px-4 py-1 text-sm text-copper">
                {dict.portfolio.categories[item.category]}
              </span>
              {item.showNewBadge && (
                <span className="inline-block rounded-sm bg-copper/90 px-2.5 py-1 text-[10px] md:text-xs font-medium uppercase tracking-[0.2em] text-iron-900 shadow-md backdrop-blur-[2px]">
                  {dict.portfolio.newBadge}
                </span>
              )}
              {item.isSold && (
                <span className="inline-block rounded-sm bg-rust/90 px-2.5 py-1 text-[10px] md:text-xs font-medium uppercase tracking-[0.2em] text-cream shadow-md backdrop-blur-[2px]">
                  {dict.portfolio.sold}
                </span>
              )}
              {item.auction && (
                <span className="inline-block rounded-sm bg-iron-900/80 px-2.5 py-1 text-[10px] md:text-xs font-medium uppercase tracking-[0.2em] text-copper-light ring-1 ring-copper/50 shadow-md backdrop-blur-[2px]">
                  {item.auction.chip}
                </span>
              )}
            </motion.div>

            {item.description && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 0.26, ease: APPLE_EASE }}
                className="mt-6 max-w-prose space-y-4 text-base md:text-lg leading-relaxed text-cream/80"
              >
                {splitParagraphs(item.description).map((para) => (
                  <p key={para}>{para}</p>
                ))}
              </motion.div>
            )}

            <motion.dl
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.34, ease: APPLE_EASE }}
              className="mt-8 space-y-3"
            >
              <div>
                <dt className="text-xs uppercase tracking-widest text-copper">
                  {t.material}
                </dt>
                <dd className="mt-1 text-sm text-cream/70">{item.material}</dd>
              </div>
              {item.dimensions && (
                <div>
                  <dt className="text-xs uppercase tracking-widest text-copper">
                    {t.dimensions}
                  </dt>
                  <dd className="mt-1 text-sm text-cream/70">{item.dimensions}</dd>
                </div>
              )}
            </motion.dl>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.42, ease: APPLE_EASE }}
              className="mt-10"
            >
              {item.auction ? (
                <>
                  <p className="text-sm md:text-base text-cream/70">
                    {item.auction.status}
                  </p>
                  {!item.auction.url && (
                    <Link
                      href={contactHref}
                      className="mt-4 inline-flex items-center rounded-lg bg-copper px-6 py-3 font-semibold text-iron-900 transition-colors hover:bg-copper-light"
                    >
                      {t.auctionCta(item.title)}
                    </Link>
                  )}
                  {item.auction.url && (
                    <a
                      href={item.auction.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-4 inline-flex items-center rounded-lg bg-copper px-6 py-3 font-semibold text-iron-900 transition-colors hover:bg-copper-light"
                    >
                      {t.bidOrDonate}
                    </a>
                  )}
                </>
              ) : item.isSold ? (
                <>
                  <p className="text-sm md:text-base text-cream/70">
                    {t.soldText}
                  </p>
                  <Link
                    href={contactHref}
                    className="mt-4 inline-flex items-center rounded-lg bg-copper px-6 py-3 font-semibold text-iron-900 transition-colors hover:bg-copper-light"
                  >
                    {t.soldCta}
                  </Link>
                </>
              ) : (
                <Link
                  href={contactHref}
                  className="inline-flex items-center rounded-lg bg-copper px-6 py-3 font-semibold text-iron-900 transition-colors hover:bg-copper-light"
                >
                  {t.cta}
                </Link>
              )}
            </motion.div>
          </div>
        </div>

        {/* Maakproces */}
        {item.process && item.process.length > 0 && (
          <div className="mt-24 md:mt-32">
            <MaakProces steps={item.process} lang={lang} />
          </div>
        )}

        {/* Meer werk */}
        {related.length > 0 && (
          <section className="mt-24 md:mt-32">
            <SectionHeader title={t.moreWork} centered={false} />
            <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-3">
              {related.map((rel) => (
                <div key={rel.id} className="aspect-square">
                  <PortfolioCard item={rel} lang={lang} linkToDetail />
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
