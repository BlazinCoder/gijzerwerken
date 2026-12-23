"use client";

import { useEffect, useCallback, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import { splitParagraphs, type PortfolioItem, type Category } from "@/data/portfolio";
import Loupe from "@/components/ui/Loupe";
import ResponsivePicture from "@/components/ui/ResponsivePicture";
import { getDict, localePath, type Lang } from "@/i18n";

const APPLE_EASE = [0.25, 0.46, 0.45, 0.94] as const;

const CATEGORY_GRADIENTS: Record<Category, string> = {
  sculpturen: "from-iron-700 via-iron-800 to-copper-dark",
  bloemen: "from-copper via-copper-light to-ember-glow",
  maatwerk: "from-iron-800 via-iron-700 to-iron-600",
};

interface LightboxProps {
  items: PortfolioItem[];
  currentIndex: number;
  onClose: () => void;
  onNavigate: (index: number) => void;
  initialPhotoIndex?: number;
  /** Taal van de knoppen en labels; de werken in `items` zijn al in die taal. */
  lang: Lang;
}

export default function Lightbox({
  items,
  currentIndex,
  onClose,
  onNavigate,
  initialPhotoIndex = 0,
  lang,
}: LightboxProps) {
  const t = getDict(lang).lightbox;
  const item = items[currentIndex];
  const [imgError, setImgError] = useState(false);
  const [photoIndex, setPhotoIndex] = useState(initialPhotoIndex);
  const imgRef = useRef<HTMLImageElement>(null);
  const reducedMotion = useReducedMotion();
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  // Dialoog: focus naar de sluitknop, en bij sluiten terug naar waar de bezoeker vandaan kwam.
  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    closeRef.current?.focus({ preventScroll: true });
    return () => {
      if (opener?.isConnected) opener.focus({ preventScroll: true });
    };
  }, []);

  const photos =
    item?.images && item.images.length > 0 ? item.images : item ? [item.imageSrc] : [];
  const hasMultiplePhotos = photos.length > 1;
  const activePhoto = photos[photoIndex];
  const hasMultipleItems = items.length > 1;

  // Reset photo state when navigating to a different portfolio item.
  // Niet bij mount: dan zou initialPhotoIndex (spotlight-thumbnails) overschreven worden.
  const prevIndexRef = useRef(currentIndex);
  useEffect(() => {
    if (prevIndexRef.current === currentIndex) return;
    prevIndexRef.current = currentIndex;
    setPhotoIndex(0);
    setImgError(false);
  }, [currentIndex]);

  // Reset image-error when photo within item changes
  useEffect(() => {
    setImgError(false);
  }, [photoIndex]);

  const goItemPrev = useCallback(() => {
    onNavigate(currentIndex === 0 ? items.length - 1 : currentIndex - 1);
  }, [currentIndex, items.length, onNavigate]);

  const goItemNext = useCallback(() => {
    onNavigate(currentIndex === items.length - 1 ? 0 : currentIndex + 1);
  }, [currentIndex, items.length, onNavigate]);

  const goPhotoPrev = useCallback(() => {
    setPhotoIndex((i) => (i === 0 ? photos.length - 1 : i - 1));
  }, [photos.length]);

  const goPhotoNext = useCallback(() => {
    setPhotoIndex((i) => (i === photos.length - 1 ? 0 : i + 1));
  }, [photos.length]);

  // Keyboard navigation + body scroll lock
  useEffect(() => {
    document.body.classList.add("menu-open");

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
        return;
      }
      // Tab blijft binnen de lightbox
      if (e.key === "Tab" && dialogRef.current) {
        const stops = [
          ...Array.from(dialogRef.current.querySelectorAll<HTMLElement>("button, a[href]")),
        ].filter((el) => el.offsetParent !== null);
        if (stops.length === 0) return;
        const first = stops[0];
        const last = stops[stops.length - 1];
        const active = document.activeElement;
        const outside = !dialogRef.current.contains(active);
        if (e.shiftKey && (active === first || outside)) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && (active === last || outside)) {
          e.preventDefault();
          first.focus();
        }
        return;
      }
      if (e.key === "ArrowLeft") {
        if (e.shiftKey) {
          goItemPrev();
        } else if (hasMultiplePhotos) {
          goPhotoPrev();
        } else {
          goItemPrev();
        }
        return;
      }
      if (e.key === "ArrowRight") {
        if (e.shiftKey) {
          goItemNext();
        } else if (hasMultiplePhotos) {
          goPhotoNext();
        } else {
          goItemNext();
        }
      }
    };
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.classList.remove("menu-open");
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [onClose, goItemPrev, goItemNext, goPhotoPrev, goPhotoNext, hasMultiplePhotos]);

  if (!item || typeof document === "undefined") return null;

  const fadeDuration = reducedMotion ? 0 : 0.3;

  // Portal naar body: <main> is een eigen stacking context (z-[1]), waardoor z-[60] hierbinnen
  // onder de vaste navbar (z-50) viel en de bovenkant van de lightbox (sluitknop) bedekt werd.
  return createPortal(
    <motion.div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-label={t.dialog(item.title)}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.3, ease: APPLE_EASE }}
      className="fixed inset-0 z-[60] flex items-center justify-center overflow-y-auto bg-iron-900/95 backdrop-blur-md"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.95, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.95, opacity: 0 }}
        transition={{ duration: 0.3, ease: APPLE_EASE }}
        onClick={(e) => e.stopPropagation()}
        className="relative my-8 flex w-full max-w-6xl flex-col gap-6 px-6 md:gap-8"
      >
        {/* Close button */}
        <button
          ref={closeRef}
          type="button"
          onClick={onClose}
          className="absolute -top-4 right-3 z-10 flex h-11 w-11 rounded-full items-center justify-center text-3xl leading-none text-cream/70 transition-colors hover:text-cream md:right-0"
          aria-label={t.close}
        >
          &times;
        </button>

        {/* Main content row: photo column + metadata column */}
        <div className="flex flex-col gap-6 md:flex-row md:items-start md:gap-10">
          {/* Photo column */}
          <div className="flex flex-col gap-3 md:w-[60%]">
            <div className="relative flex items-center justify-center">
              {/* Photo prev (within item) */}
              {hasMultiplePhotos && (
                <button
                  onClick={goPhotoPrev}
                  className="absolute left-2 z-10 flex h-10 w-10 items-center justify-center rounded-full bg-iron-900/50 text-xl text-cream/70 transition-colors hover:bg-iron-900/80 hover:text-cream"
                  aria-label={t.prevPhoto}
                >
                  &#8249;
                </button>
              )}

              <Loupe
                src={activePhoto}
                imgRef={imgRef}
                disabled={imgError}
                lang={lang}
                className="flex h-[50vh] w-full items-center justify-center md:h-[70vh]"
              >
                {imgError ? (
                  <div
                    className={`h-full w-full rounded-lg bg-gradient-to-br ${CATEGORY_GRADIENTS[item.category]}`}
                  />
                ) : (
                  <AnimatePresence mode="wait">
                    {/* Grootste variant zonder descriptor: de img houdt de intrinsieke maat van het origineel */}
                    <ResponsivePicture key={activePhoto} src={activePhoto} largest>
                      <motion.img
                        ref={imgRef}
                        src={activePhoto}
                        alt={item.title}
                        loading="eager"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: fadeDuration, ease: APPLE_EASE }}
                        className="max-h-full max-w-full rounded-lg object-contain"
                        onError={() => setImgError(true)}
                      />
                    </ResponsivePicture>
                  </AnimatePresence>
                )}
              </Loupe>

              {/* Photo next (within item) */}
              {hasMultiplePhotos && (
                <button
                  onClick={goPhotoNext}
                  className="absolute right-2 z-10 flex h-10 w-10 items-center justify-center rounded-full bg-iron-900/50 text-xl text-cream/70 transition-colors hover:bg-iron-900/80 hover:text-cream"
                  aria-label={t.nextPhoto}
                >
                  &#8250;
                </button>
              )}
            </div>

            {/* Thumbnail strip */}
            {hasMultiplePhotos && (
              <div className="flex gap-2 overflow-x-auto pb-1">
                {photos.map((src, i) => {
                  const isActive = i === photoIndex;
                  return (
                    <button
                      key={src}
                      onClick={() => setPhotoIndex(i)}
                      className={`flex-shrink-0 overflow-hidden rounded-md border-2 transition-all ${
                        isActive
                          ? "border-copper"
                          : "border-transparent opacity-70 hover:opacity-100"
                      }`}
                      aria-label={t.photoOf(i + 1, photos.length)}
                      aria-current={isActive}
                    >
                      <ResponsivePicture src={src} sizes="64px">
                        <img
                          src={src}
                          alt={t.thumbAlt(item.title, i + 1)}
                          className="h-16 w-16 object-cover"
                        />
                      </ResponsivePicture>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Metadata panel */}
          <div className="flex flex-col gap-4 md:w-[40%]">
            <h2 className="font-playfair text-2xl text-cream md:text-3xl">
              {item.title}
            </h2>
            <div className="space-y-3 text-sm leading-relaxed text-cream/80 md:text-base">
              {splitParagraphs(item.description).map((para) => (
                <p key={para}>{para}</p>
              ))}
            </div>
            <div className="flex flex-col gap-1">
              <span className="text-xs uppercase tracking-widest text-copper">
                {item.material}
              </span>
              {item.dimensions && (
                <span className="text-xs uppercase tracking-widest text-cream/60">
                  {item.dimensions}
                </span>
              )}
            </div>

            {hasMultiplePhotos && (
              <span className="text-xs uppercase tracking-wider text-cream/60">
                {t.photoCount(photoIndex + 1, photos.length)}
              </span>
            )}

            <Link
              href={localePath(lang, `/portfolio/${item.id}`)}
              className="inline-flex items-center gap-2 self-start py-3 text-sm uppercase tracking-widest text-copper transition-colors hover:text-copper-light"
            >
              {t.viewWork}
              <span aria-hidden="true">&rarr;</span>
            </Link>
          </div>
        </div>

        {/* Item navigation (between portfolio items) */}
        {hasMultipleItems && (
          <div className="flex items-center justify-between gap-4 border-t border-iron-700 pt-4 text-sm text-cream/60 md:justify-center md:gap-12">
            <button
              onClick={goItemPrev}
              className="flex items-center gap-2 transition-colors hover:text-cream"
              aria-label={t.prevWork}
            >
              <span aria-hidden="true">&larr;</span>
              <span>{t.prevWork}</span>
            </button>
            <span className="text-xs uppercase tracking-wider text-cream/60">
              {currentIndex + 1} / {items.length}
            </span>
            <button
              onClick={goItemNext}
              className="flex items-center gap-2 transition-colors hover:text-cream"
              aria-label={t.nextWork}
            >
              <span>{t.nextWork}</span>
              <span aria-hidden="true">&rarr;</span>
            </button>
          </div>
        )}
      </motion.div>
    </motion.div>,
    document.body,
  );
}
