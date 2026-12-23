"use client";

import { useEffect, useRef, useState } from "react";
import {
  motion,
  useInView,
  useReducedMotion,
  useScroll,
  useTransform,
} from "framer-motion";
import type { ProcessStep } from "@/data/portfolio";
import SectionHeader from "@/components/ui/SectionHeader";
import ResponsivePicture, { imageAspect, imageSize } from "@/components/ui/ResponsivePicture";
import { getDict, type Lang } from "@/i18n";

interface MaakProcesProps {
  /** De stappen, al in de taal van de pagina (getPortfolioItems). */
  steps: ProcessStep[];
  lang: Lang;
}

// Per-foto crop-focus voor gepaarde (aspect-[3/4]) foto's; default is center.
const OBJECT_POSITION: Record<string, string> = {
  "/images/proces/tulp/tulp-04.jpg": "70% center",
};

function ProcesFoto({
  src,
  alt,
  paired,
}: {
  src: string;
  alt: string;
  paired: boolean;
}) {
  const [imgError, setImgError] = useState(false);
  // Paar: 3:4-cel met object-cover in een 2-koloms raster binnen max-w-3xl (cel ≤ 372px);
  // een bredere foto heeft dan r / 0,75 × de celbreedte nodig. Los: max-w-xl (576px), hele foto.
  const f = paired ? Math.max(1, (imageAspect(src) ?? 0.75) / 0.75) : 1;
  const sizes = paired
    ? `(min-width: 768px) ${Math.ceil(372 * f)}px, ${Math.ceil(100 * f)}vw`
    : "(min-width: 640px) 576px, 100vw";
  return (
    <div className="relative overflow-hidden rounded-lg">
      {imgError ? (
        <div className="aspect-[3/4] w-full bg-iron-800" />
      ) : (
        <ResponsivePicture src={src} sizes={sizes}>
          <img
            src={src}
            alt={alt}
            loading="lazy"
            {...imageSize(src)}
            className={
              paired ? "aspect-[3/4] w-full object-cover" : "h-auto w-full"
            }
            style={
              OBJECT_POSITION[src]
                ? { objectPosition: OBJECT_POSITION[src] }
                : undefined
            }
            onError={() => setImgError(true)}
          />
        </ResponsivePicture>
      )}
      {/* Randen lossen op in de iron-900 achtergrond — inset shadow, geen mask (Safari) */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{ boxShadow: "inset 0 0 55px 20px #0a0a0a" }}
      />
    </div>
  );
}

function ProcesVideo({
  video,
  caption,
  reduced,
}: {
  video: { src: string; poster: string };
  caption: string;
  reduced: boolean;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [videoError, setVideoError] = useState(false);
  const inView = useInView(videoRef, { amount: 0.4 });

  useEffect(() => {
    if (reduced) return; // geen autoplay — gebruiker speelt zelf af via controls
    const v = videoRef.current;
    if (!v) return;
    // Expliciet via property — React laat het attribuut soms vallen; nodig voor iOS-autoplay.
    v.muted = true;
    if (inView) {
      v.play().catch(() => {}); // autoplay-block stil afvangen
    } else {
      v.pause();
    }
  }, [inView, reduced]);

  if (videoError) {
    return <ProcesFoto src={video.poster} alt={caption} paired={false} />;
  }

  return (
    <div className="relative overflow-hidden rounded-lg">
      <video
        ref={videoRef}
        src={video.src}
        poster={video.poster}
        muted
        loop
        playsInline
        preload={reduced ? "metadata" : "none"}
        controls={reduced || undefined}
        className="h-auto w-full"
        onError={() => setVideoError(true)}
      />
      {/* Randen lossen op in de iron-900 achtergrond — inset shadow, geen mask (Safari) */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{ boxShadow: "inset 0 0 55px 20px #0a0a0a" }}
      />
    </div>
  );
}

function MaakProcesStap({
  step,
  index,
  reduced,
  lang,
}: {
  step: ProcessStep;
  index: number;
  reduced: boolean;
  lang: Lang;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start 0.85", "start 0.45"],
  });
  const opacity = useTransform(scrollYProgress, [0, 1], [0, 1]);
  const y = useTransform(scrollYProgress, [0, 1], [40, 0]);

  const paired = (step.images?.length ?? 0) > 1;

  return (
    <motion.div ref={ref} style={reduced ? undefined : { opacity, y }}>
      <div
        className={
          paired
            ? "grid grid-cols-1 gap-6 md:grid-cols-2"
            : "mx-auto max-w-xl"
        }
      >
        {step.video ? (
          <ProcesVideo
            video={step.video}
            caption={step.caption}
            reduced={reduced}
          />
        ) : (
          step.images?.map((src, i) => (
            <ProcesFoto
              key={src}
              src={src}
              alt={
                paired ? getDict(lang).detail.stepPhotoAlt(step.caption, i + 1) : step.caption
              }
              paired={paired}
            />
          ))
        )}
      </div>
      {/* Dekkende achtergrond: de koperen lijn loopt achter het bijschrift langs, niet erdoorheen */}
      <div className="mx-auto mt-4 w-fit max-w-md bg-iron-900 px-4 py-2 text-center">
        <span className="font-playfair text-sm tracking-[0.3em] text-copper">
          {String(index + 1).padStart(2, "0")}
        </span>
        <p className="mx-auto mt-2 max-w-md text-base md:text-lg leading-relaxed text-cream/80">
          {step.caption}
        </p>
      </div>
    </motion.div>
  );
}

export default function MaakProces({ steps, lang }: MaakProcesProps) {
  const lineRef = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();

  const { scrollYProgress } = useScroll({
    target: lineRef,
    offset: ["start center", "end center"],
  });
  const lineScaleY = useTransform(scrollYProgress, [0, 1], [0, 1]);

  return (
    <section>
      <SectionHeader title={getDict(lang).detail.makingProcess} centered={false} />
      <div ref={lineRef} className="relative mx-auto mt-16 max-w-3xl">
        {/* Background line */}
        <div
          aria-hidden
          className="absolute left-1/2 top-0 bottom-0 w-0.5 -translate-x-1/2 bg-iron-700"
        />
        {/* Animated foreground line */}
        <motion.div
          aria-hidden
          style={{ scaleY: reduced ? 1 : lineScaleY, transformOrigin: "top" }}
          className="absolute left-1/2 top-0 bottom-0 w-0.5 -translate-x-1/2 bg-copper shadow-[0_0_8px_rgba(196,122,42,0.6)]"
        />
        {/* Steps */}
        <div className="relative space-y-32 md:space-y-48">
          {steps.map((step, i) => (
            <MaakProcesStap
              key={step.video?.src ?? step.images?.[0] ?? i}
              step={step}
              index={i}
              reduced={!!reduced}
              lang={lang}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
