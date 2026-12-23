"use client";

import { useRef, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import type { PortfolioItem, Category } from "@/data/portfolio";
import ResponsivePicture, { imageAspect, imageSize } from "@/components/ui/ResponsivePicture";
import { getDict, localePath, type Lang } from "@/i18n";

const CATEGORY_GRADIENTS: Record<Category, string> = {
  sculpturen: "from-iron-700 via-iron-800 to-copper-dark",
  bloemen: "from-copper via-copper-light to-ember-glow",
  maatwerk: "from-iron-800 via-iron-700 to-iron-600",
};

interface PortfolioCardProps {
  /** Het werk, al in de taal van de pagina (getPortfolioItems). */
  item: PortfolioItem;
  /** Taal van de chips, labels en de link naar de detailpagina. */
  lang: Lang;
  onClick?: () => void;
  isLarge?: boolean;
  linkToDetail?: boolean;
  showPreviewButton?: boolean;
  /** `sizes` voor de foto; standaard: vierkante kaart in een 1-/3-koloms raster (max-w-6xl, "Meer werk") */
  sizes?: string;
}

/** Vierkante cel met object-cover: een liggende foto heeft r × de celbreedte nodig. */
function squareCardSizes(r = 1): string {
  const f = Math.max(1, r);
  return `(min-width: 1184px) ${Math.ceil(368 * f)}px, (min-width: 768px) ${Math.ceil(34 * f)}vw, ${Math.ceil(100 * f)}vw`;
}

export default function PortfolioCard({
  item,
  lang,
  onClick,
  isLarge = false,
  linkToDetail = false,
  showPreviewButton = false,
  sizes,
}: PortfolioCardProps) {
  const t = getDict(lang).portfolio;
  const cardRef = useRef<HTMLDivElement>(null);
  const [enableTilt, setEnableTilt] = useState(false);
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const touch = window.matchMedia("(pointer: coarse)").matches;
    setEnableTilt(!reduced && !touch);
  }, []);

  const handleMouseMove = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    if (!enableTilt) return;
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    el.style.transform = `perspective(800px) rotateY(${x * 16}deg) rotateX(${-y * 16}deg)`;
  }, [enableTilt]);

  const handleMouseLeave = useCallback(() => {
    if (!enableTilt) return;
    const el = cardRef.current;
    if (!el) return;
    el.style.transform = "perspective(800px) rotateY(0deg) rotateX(0deg)";
  }, [enableTilt]);

  const imageHoverClasses = isLarge
    ? "transition-[transform,filter] duration-700 ease-out group-hover:scale-[1.01] group-hover:brightness-110"
    : "transition-transform duration-500 ease-out group-hover:scale-[1.05]";

  // Donker onderaan, waar de titel staat
  const overlayGradientClasses = isLarge
    ? "from-iron-900/80 via-iron-900/20 to-iron-900/0"
    : "from-iron-900/80 to-iron-900/0";

  const featuredRingClasses = item.featured
    ? "ring-1 ring-copper/20 hover:ring-copper/40 transition-shadow duration-500"
    : "";

  // Alles wat bij de link hoort; de knop voor de lightbox staat er als broertje naast
  // (een knop in een link is ongeldige HTML).
  const cardFace = (
    <>
      {/* Image with gradient fallback */}
      {imgError ? (
        <div
          className={`h-full w-full bg-gradient-to-br ${CATEGORY_GRADIENTS[item.category]} ${imageHoverClasses}`}
        />
      ) : (
        <ResponsivePicture
          src={item.imageSrc}
          sizes={sizes ?? squareCardSizes(imageAspect(item.imageSrc))}
        >
          <img
            src={item.imageSrc}
            alt={item.title}
            loading="lazy"
            {...imageSize(item.imageSrc)}
            className={`h-full w-full object-cover ${imageHoverClasses}`}
            style={item.cardPosition ? { objectPosition: item.cardPosition } : undefined}
            onError={() => setImgError(true)}
          />
        </ResponsivePicture>
      )}

      {/* Status-chips — linksboven, want de preview-knop bezet rechtsboven */}
      {(item.isSold || item.showNewBadge || item.auction) && (
        <div className="pointer-events-none absolute top-3 left-3 z-10 flex flex-wrap gap-1.5">
          {item.showNewBadge && (
            <span className="rounded-sm bg-copper/90 px-2.5 py-1 text-[10px] md:text-xs font-medium uppercase tracking-[0.2em] text-iron-900 shadow-md backdrop-blur-[2px]">
              {t.newBadge}
            </span>
          )}
          {item.isSold && (
            <span className="rounded-sm bg-rust/90 px-2.5 py-1 text-[10px] md:text-xs font-medium uppercase tracking-[0.2em] text-cream shadow-md backdrop-blur-[2px]">
              {t.sold}
            </span>
          )}
          {item.auction && (
            <span className="rounded-sm bg-iron-900/80 px-2.5 py-1 text-[10px] md:text-xs font-medium uppercase tracking-[0.2em] text-copper-light ring-1 ring-copper/50 shadow-md backdrop-blur-[2px]">
              {item.auction.chip}
            </span>
          )}
        </div>
      )}

      {/* Titel over de foto: met een muis bij hover (en bij toetsenbordfocus), op een touchscreen
          altijd, want daar bestaat hover niet en zou niemand zien hoe een werk heet. */}
      <div
        className={`absolute inset-0 flex flex-col justify-end bg-gradient-to-t ${overlayGradientClasses} opacity-0 transition-opacity duration-300 group-hover:opacity-100 group-has-[a:focus-visible]:opacity-100 [@media(hover:none)]:opacity-100 [@media(hover:none)]:from-iron-900/85 [@media(hover:none)]:via-iron-900/0 [@media(hover:none)]:to-iron-900/0`}
      >
        {/* Amber glow */}
        <div
          className="absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100 [@media(hover:none)]:hidden"
          style={{
            boxShadow: "inset 0 0 60px rgba(245, 201, 107, 0.08)",
          }}
        />

        {/* Text content */}
        <div className="relative p-5 [@media(hover:none)]:p-3">
          <h3 className="font-playfair text-xl leading-snug text-cream [@media(hover:none)]:text-base [@media(hover:none)]:leading-tight">
            {item.title}
          </h3>
          <p className="mt-1 text-xs tracking-widest uppercase text-cream/70 [@media(hover:none)]:hidden">
            {item.material}
          </p>
        </div>
      </div>
    </>
  );

  return (
    <motion.div
      layout
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.9 }}
      whileTap={{ scale: 0.98 }}
      transition={{ duration: 0.3, ease: [0.25, 0.46, 0.45, 0.94] }}
      className="h-full"
    >
      <div
        ref={cardRef}
        onClick={linkToDetail ? undefined : onClick}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        className={`group relative h-full ${linkToDetail ? "" : "cursor-pointer"} overflow-hidden rounded-lg transition-transform duration-300 ease-out ${featuredRingClasses}`}
        style={{ transformStyle: "preserve-3d" }}
      >
        {linkToDetail ? (
          <Link
            href={localePath(lang, `/portfolio/${item.id}`)}
            className="block h-full rounded-lg focus-visible:outline-offset-[-3px]"
          >
            {cardFace}
          </Link>
        ) : (
          cardFace
        )}

        {/* Knop voor de lightbox: alleen met een muis. Op touch was hij onzichtbaar maar wel aan te
            tikken, en opende een tik in de hoek onverwacht de lightbox. */}
        {showPreviewButton && onClick && (
          <button
            type="button"
            onClick={onClick}
            aria-label={t.viewLarge(item.title)}
            className="absolute top-3 right-3 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-iron-900/70 text-cream opacity-0 backdrop-blur-sm transition-all hover:bg-copper hover:text-iron-900 group-hover:opacity-100 focus:opacity-100 [@media(hover:none)]:hidden"
          >
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7z" />
              <circle cx="12" cy="12" r="3" />
            </svg>
          </button>
        )}
      </div>
    </motion.div>
  );
}
