import type { ReactElement } from "react";

/**
 * Responsive WebP-varianten rond een bestaande <img> (of <motion.img>).
 *
 * De varianten maakt scripts/generate-image-variants.mjs (prebuild/predev); next.config.mjs zet het
 * manifest in process.env.IMAGE_VARIANTS. Ontbreekt het manifest of de entry (verse clone, logo,
 * pad buiten public/), dan rendert dit component gewoon de kale img.
 *
 * Gebruik: de img houdt zijn eigen JPG-src (fallback), alt, loading, onError, ref, crops enz.
 *   <ResponsivePicture src={src} sizes="(min-width: 1024px) 320px, 50vw">
 *     <img src={src} alt="…" loading="lazy" className="…" />
 *   </ResponsivePicture>
 *
 * `<picture className="contents">` doet zelf niet mee in de layout: de img blijft het flex-/grid-item
 * dat hij was. Binnen AnimatePresence: zet de key op dit component (exit-animaties van de geneste
 * motion.img werken dan nog steeds).
 *
 * Let op bij `w-auto`/`h-auto`: met w-descriptors wordt de intrinsieke breedte van de img gelijk aan
 * `sizes`. Kies `sizes` daar ≥ de breedte die de img mag innemen, of gebruik `largest`.
 */

type VariantEntry = { w: number[]; r?: number; j?: number };

const MANIFEST: Record<string, VariantEntry> = (() => {
  try {
    return JSON.parse(process.env.IMAGE_VARIANTS || "{}") as Record<string, VariantEntry>;
  } catch {
    return {};
  }
})();

const encodeSrcsetUrl = (url: string) => encodeURI(url).replace(/,/g, "%2C");

/** "/images/portfolio/a.jpg", 800 → "/varianten/images/portfolio/a-800.webp" (zie variantFile() in het script) */
export function variantUrl(src: string, width: number): string {
  return `/varianten${src.replace(/\.jpe?g$/i, "")}-${width}.webp`;
}

/** srcset met w-descriptors; de JPG zelf staat erin als zijn WebP niet kleiner was (`j`). */
export function webpSrcSet(src: string): string | undefined {
  const entry = MANIFEST[src];
  if (!entry || !Array.isArray(entry.w)) return undefined;
  const parts = entry.w.map((w) => `${encodeSrcsetUrl(variantUrl(src, w))} ${w}w`);
  if (entry.j) parts.push(`${encodeSrcsetUrl(src)} ${entry.j}w`);
  return parts.length > 0 ? parts.join(", ") : undefined;
}

/** Breedte/hoogte van het origineel (na EXIF-oriëntatie), of undefined zonder manifest */
export function imageAspect(src: string): number | undefined {
  const r = MANIFEST[src]?.r;
  return typeof r === "number" && r > 0 ? r : undefined;
}

/**
 * `width`/`height` voor de img, zodat de browser de ruimte al reserveert vóór de foto er is en de
 * pagina niet verspringt. Alleen de verhouding telt: de maat komt uit de CSS. Gebruik dit dus alleen
 * op een img waarvan de CSS de breedte bepaalt (w-full).
 */
export function imageSize(src: string): { width?: number; height?: number } {
  const r = imageAspect(src);
  return r ? { width: 1200, height: Math.round(1200 / r) } : {};
}

/** De grootste WebP, of undefined als de JPG zelf de grootste/beste is. */
export function largestWebp(src: string): string | undefined {
  const entry = MANIFEST[src];
  if (!entry || !Array.isArray(entry.w) || entry.w.length === 0 || entry.j) return undefined;
  return encodeSrcsetUrl(variantUrl(src, entry.w[entry.w.length - 1]));
}

type ResponsivePictureProps = {
  /** De originele JPG-src van de img binnenin (sleutel in het manifest) */
  src: string;
  children: ReactElement;
} & (
  | { /** Weergavebreedte per breakpoint, zoals in <img sizes> */ sizes: string; largest?: never }
  /** Alleen de grootste variant, zonder descriptor: intrinsieke maat blijft die van het origineel (Lightbox) */
  | { largest: true; sizes?: never }
);

export default function ResponsivePicture({ src, sizes, largest, children }: ResponsivePictureProps) {
  const srcSet = largest ? largestWebp(src) : webpSrcSet(src);
  if (!srcSet) return children;
  return (
    <picture className="contents">
      <source type="image/webp" srcSet={srcSet} sizes={largest ? undefined : sizes} />
      {children}
    </picture>
  );
}
