"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { getPortfolioItems, splitParagraphs } from "@/data/portfolio";
import Lightbox from "@/components/ui/Lightbox";
import ResponsivePicture, { imageAspect } from "@/components/ui/ResponsivePicture";
import { getDict, localePath, type Lang } from "@/i18n";

export default function NewestWork({ lang }: { lang: Lang }) {
  const t = getDict(lang).portfolio;
  const reducedMotion = useReducedMotion();
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [initialPhoto, setInitialPhoto] = useState(0);

  const newestItem = useMemo(
    () => getPortfolioItems(lang).find((item) => item.isNew),
    [lang]
  );

  if (!newestItem) return null;

  const photos =
    newestItem.images && newestItem.images.length > 0
      ? newestItem.images
      : [newestItem.imageSrc];

  // Met w-descriptors is de intrinsieke breedte van de img gelijk aan `sizes`. Vanaf md is de foto
  // maximaal een kolom (≤ 624px) breed en 500px hoog → min(640, 500 × r) is precies de weergavebreedte.
  const spotlightSizes = `(min-width: 768px) ${Math.min(640, Math.ceil(500 * (imageAspect(newestItem.imageSrc) ?? 4 / 3)))}px, 100vw`;

  const openLightbox = (photoIdx: number) => {
    setInitialPhoto(photoIdx);
    setLightboxOpen(true);
  };

  const fadeIn = reducedMotion
    ? { initial: false, animate: { opacity: 1 } }
    : {
        initial: { opacity: 0, y: 20 },
        whileInView: { opacity: 1, y: 0 },
        viewport: { once: true, margin: "-100px" },
        transition: { duration: 0.6 },
      };

  const slideLeft = reducedMotion
    ? { initial: false, animate: { opacity: 1, x: 0 } }
    : {
        initial: { opacity: 0, x: -30 },
        whileInView: { opacity: 1, x: 0 },
        viewport: { once: true, margin: "-100px" },
        transition: { duration: 0.8 },
      };

  const slideRight = reducedMotion
    ? { initial: false, animate: { opacity: 1, x: 0 } }
    : {
        initial: { opacity: 0, x: 30 },
        whileInView: { opacity: 1, x: 0 },
        viewport: { once: true, margin: "-100px" },
        transition: { duration: 0.8, delay: 0.2 },
      };

  return (
    // overflow-x-clip: het tekstblok schuift van rechts binnen en maakte de pagina op 1024–1280px even te breed
    <section className="max-w-7xl mx-auto overflow-x-clip py-8 md:py-10">
      <motion.div {...fadeIn} className="flex items-center gap-2 mb-6">
        <svg
          width="16"
          height="16"
          viewBox="0 0 16 16"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M8 1l1.8 4.6L14.4 7 10.7 10l1.1 5L8 12.4 4.2 15l1.1-5L1.6 7l4.6-1.4L8 1z"
            fill="#c47a2a"
          />
        </svg>
        <span className="text-sm tracking-widest uppercase text-copper font-inter">
          {t.newestWork}
        </span>
      </motion.div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-8 items-start">
        <motion.button
          {...slideLeft}
          type="button"
          onClick={() => openLightbox(0)}
          className="group relative block w-fit max-w-full justify-self-center bg-iron-800 rounded-lg overflow-hidden focus:outline-none focus:ring-2 focus:ring-copper"
          aria-label={t.openInLightbox(newestItem.title)}
        >
          {/* Hele foto in beeld: begrensd op kolombreedte én 500px hoogte, met behoud van
              verhouding — een staande foto wordt smaller in plaats van afgekapt. */}
          <ResponsivePicture src={newestItem.imageSrc} sizes={spotlightSizes}>
            <img
              src={newestItem.imageSrc}
              alt={newestItem.title}
              loading="eager"
              fetchPriority="high"
              className="block h-auto w-auto max-w-full max-h-[500px] rounded-lg transition-transform duration-700 ease-out group-hover:scale-[1.02]"
            />
          </ResponsivePicture>
          {/* Verkocht-chip — zelfde stijl als PortfolioCard */}
          {newestItem.isSold && (
            <span className="pointer-events-none absolute top-3 left-3 z-10 rounded-sm bg-rust/90 px-2.5 py-1 text-[10px] md:text-xs font-medium uppercase tracking-[0.2em] text-cream shadow-md backdrop-blur-[2px]">
              {t.sold}
            </span>
          )}
        </motion.button>

        <motion.div {...slideRight} className="flex flex-col">
          <h2 className="font-playfair text-2xl md:text-3xl text-cream">
            {newestItem.title}
          </h2>
          <p className="mt-2 text-sm tracking-widest uppercase text-copper">
            {newestItem.material}
          </p>
          {newestItem.auction && (
            <p className="mt-3 text-sm text-copper-light">
              {newestItem.auction.status}
              {newestItem.auction.url && (
                <>
                  {" · "}
                  <a
                    href={newestItem.auction.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="underline underline-offset-4 hover:text-cream"
                  >
                    {t.bidOrDonate}
                  </a>
                </>
              )}
            </p>
          )}
          {/* Onder md alleen de eerste alinea (anders duwt een lange tekst het grid ver omlaag);
              de volledige tekst staat achter "Bekijk details". Vanaf md alles. */}
          <div className="mt-4 space-y-3 text-sm text-cream/80 leading-relaxed">
            {splitParagraphs(newestItem.description).map((para, i) => (
              <p key={para} className={i > 0 ? "hidden md:block" : undefined}>
                {para}
              </p>
            ))}
          </div>

          {/* Naar de detailpagina; de foto en de miniaturen openen de lightbox */}
          <Link
            href={localePath(lang, `/portfolio/${newestItem.id}`)}
            className="mt-3 inline-flex items-center gap-2 self-start py-3 text-sm tracking-widest uppercase text-copper transition-colors hover:text-copper-light"
          >
            {t.viewDetails}
            <span aria-hidden="true">&rarr;</span>
          </Link>

          {photos.length > 1 && (
            <div className="mt-8 flex gap-3">
              {photos.slice(1).map((src, i) => {
                const photoIdx = i + 1;
                const thumbAnim = reducedMotion
                  ? { initial: false, animate: { opacity: 1 } }
                  : {
                      initial: { opacity: 0 },
                      whileInView: { opacity: 1 },
                      viewport: { once: true },
                      transition: { duration: 0.4, delay: 0.4 + i * 0.1 },
                    };
                return (
                  <motion.button
                    key={src}
                    {...thumbAnim}
                    type="button"
                    onClick={() => openLightbox(photoIdx)}
                    className="relative w-20 h-20 overflow-hidden rounded-md bg-iron-800 transition-all hover:scale-105 focus:outline-none focus:ring-2 focus:ring-copper"
                    aria-label={t.openPhotoOf(photoIdx + 1, newestItem.title)}
                  >
                    <ResponsivePicture src={src} sizes="80px">
                      <img
                        src={src}
                        alt=""
                        loading="lazy"
                        className="absolute inset-0 w-full h-full object-cover opacity-80 hover:opacity-100 transition-opacity"
                      />
                    </ResponsivePicture>
                  </motion.button>
                );
              })}
            </div>
          )}
        </motion.div>
      </div>

      <div className="mt-8 md:mt-10 h-px bg-gradient-to-r from-transparent via-copper/40 to-transparent" />

      {lightboxOpen && (
        <Lightbox
          items={[newestItem]}
          currentIndex={0}
          initialPhotoIndex={initialPhoto}
          lang={lang}
          onClose={() => setLightboxOpen(false)}
          onNavigate={() => {
            /* single item; no inter-item nav */
          }}
        />
      )}
    </section>
  );
}
