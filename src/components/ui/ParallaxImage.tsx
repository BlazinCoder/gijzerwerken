"use client";

import { useRef, useState, useEffect } from "react";
import { motion, useScroll, useTransform } from "framer-motion";
import ResponsivePicture, { imageAspect } from "@/components/ui/ResponsivePicture";

interface ParallaxImageProps {
  gradient: string;
  imageSrc?: string;
  /** Breedte/hoogte van het vak, bv. 4 / 3 of 4 / 5 */
  aspect?: number;
  alt?: string;
  className?: string;
}

export default function ParallaxImage({
  gradient,
  imageSrc,
  aspect = 4 / 3,
  alt = "",
  className = "",
}: ParallaxImageProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [enableParallax, setEnableParallax] = useState(false);

  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start end", "end start"],
  });

  const y = useTransform(scrollYProgress, [0, 1], [15, -15]);

  // Werkplaats-raster op /over: 2/4 kolommen in max-w-6xl (md-cel ≤ 264px), scale 1.1,
  // object-cover → een foto smaller dan het vak is breedtegebonden, een bredere heeft r / aspect × zoveel nodig.
  const f = 1.1 * Math.max(1, (imageSrc ? imageAspect(imageSrc) ?? aspect : aspect) / aspect);
  const sizes = `(min-width: 768px) ${Math.ceil(264 * f)}px, ${Math.ceil(50 * f)}vw`;

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      setEnableParallax(false);
      return;
    }

    const mql = window.matchMedia("(min-width: 768px)");
    setEnableParallax(mql.matches);

    const handler = (e: MediaQueryListEvent) => setEnableParallax(e.matches);
    mql.addEventListener("change", handler);
    return () => mql.removeEventListener("change", handler);
  }, []);

  return (
    <div
      ref={ref}
      style={{ aspectRatio: aspect }}
      className={`overflow-hidden rounded-lg ${className}`}
    >
      <motion.div
        style={enableParallax ? { y } : undefined}
        className="w-full h-full scale-[1.1]"
      >
        {imageSrc ? (
          <ResponsivePicture src={imageSrc} sizes={sizes}>
            <img
              src={imageSrc}
              alt={alt}
              loading="lazy"
              className="w-full h-full object-cover"
            />
          </ResponsivePicture>
        ) : (
          <div className={`w-full h-full bg-gradient-to-br ${gradient}`} />
        )}
      </motion.div>
    </div>
  );
}
