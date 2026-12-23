"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import SectionHeader from "@/components/ui/SectionHeader";
import AnimatedCounter from "@/components/ui/AnimatedCounter";
import ParallaxImage from "@/components/ui/ParallaxImage";
import ResponsivePicture, { imageAspect, webpSrcSet } from "@/components/ui/ResponsivePicture";
import { getDict, localePath, type Lang } from "@/i18n";

const APPLE_EASE = [0.25, 0.46, 0.45, 0.94] as const;

// De alt-teksten staan in de woordenlijst (about.workshopAlts), in dezelfde volgorde.
const WORKSHOP_IMAGES = [
  "/images/proces/blauwe-waterlelies/stap-3.jpg",
  "/images/proces/blauwe-waterlelies/stap-4.jpg",
  "/images/proces/blauwe-waterlelies/stap-5.jpg",
  "/images/proces/tulp/tulp-09.jpg",
] as const;

// Hero: Gijs in de werkplaats. Liggend (2400×1350) vanaf md, staande uitsnede (1200×1500) op mobiel.
// Beide komen uit scripts/convert-over-hero.mjs; de WebP-varianten maakt de build.
const HERO_WIDE = "/images/portfolio/gijs-werkplaats.jpg";
const HERO_TALL = "/images/portfolio/gijs-werkplaats-mobiel.jpg";
// Staande uitsnede alleen onder md én in staande stand; het spiegelbeeld van de media query bij
// .over-hero in globals.css (767.98: geen gat bij een breedte tussen 767 en 768 css-px).
const HERO_TALL_MEDIA = "(max-width: 767.98px) and (orientation: portrait)";
const HERO_WIDE_WEBP = webpSrcSet(HERO_WIDE);
const HERO_TALL_WEBP = webpSrcSet(HERO_TALL);
// object-cover in een vak van 100vw × clamp(480px, 100svh − navbar, 900px): een 16:9-foto heeft
// de schermbreedte nodig, of op een smal en hoog venster de hoogte × 16/9.
const HERO_WIDE_SIZES = "max(100vw, calc(clamp(480px, 100svh - 121px, 900px) * 16 / 9))";

// "Waar het begon": de marktfoto (liggend, 1400×1050) in hetzelfde staande 3:4-vak als vroeger in
// de hero, max 552px breed. object-cover: bredere foto → r / 0,75 × zo breed nodig.
const MARKET_SRC = "/images/portfolio/gijs-marktkraam.jpg";
const MARKET_F = Math.max(1, (imageAspect(MARKET_SRC) ?? 0.75) / 0.75);
const MARKET_SIZES = `(min-width: 768px) ${Math.ceil(552 * MARKET_F)}px, ${Math.ceil(100 * MARKET_F)}vw`;

export default function OverContent({ lang }: { lang: Lang }) {
  const t = getDict(lang).about;
  const facts = [
    { display: "2021", label: t.factActiveSince },
    { target: 100, suffix: "%", label: t.factHandmade },
    { label: t.factRecycled },
  ] as const;

  return (
    <div className="min-h-screen">
      {/* Hero: beeldvullende foto direct onder de navbar, met de naam in het beeld. Bewust zonder
          Framer Motion, parallax of blijvende transform (iOS-stacking rond de navbar); de maten,
          het verloop en de eenmalige zoom staan in globals.css (.over-hero…). */}
      <section className="over-hero">
        {/* Telefoon (staand) alleen de staande uitsnede, anders alleen de liggende foto; WebP met JPG als terugval. */}
        <picture>
          {HERO_TALL_WEBP && (
            <source
              media={HERO_TALL_MEDIA}
              type="image/webp"
              srcSet={HERO_TALL_WEBP}
              sizes="100vw"
            />
          )}
          <source media={HERO_TALL_MEDIA} srcSet={HERO_TALL} />
          {HERO_WIDE_WEBP && (
            <source type="image/webp" srcSet={HERO_WIDE_WEBP} sizes={HERO_WIDE_SIZES} />
          )}
          <img
            src={HERO_WIDE}
            alt={t.heroAlt}
            loading="eager"
            fetchPriority="high"
            className="over-hero-img"
          />
        </picture>
        <div aria-hidden="true" className="over-hero-fade" />
        <div className="absolute inset-x-0 bottom-0">
          {/* md:pl-[52px]: het logo in de navbar heeft 28px doorzichtige rand links van het beeldmerk
              (h-20), dus 24 + 28 lijnt de tekst uit met het zichtbare logo. */}
          <div className="mx-auto max-w-7xl px-6 pb-6 text-center md:pb-8 md:pl-[52px] md:text-left">
            <h1 className="over-hero-title font-playfair text-cream">Gijs Gonlag</h1>
            <p className="mt-3 text-sm uppercase tracking-widest text-copper-light">
              {t.role}
            </p>
          </div>
        </div>
      </section>

      {/* Verhaal */}
      <section className="px-6 pb-20 pt-11 md:pt-[72px]">
        <div className="max-w-2xl mx-auto">
          <SectionHeader title={t.storyHeading} />
          <div className="mt-12 space-y-6">
            {t.story.map((text, i) => (
              <motion.p
                key={i}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.6, delay: i * 0.1, ease: APPLE_EASE }}
                className="text-cream/70 leading-relaxed"
              >
                {text}
              </motion.p>
            ))}
          </div>
          <Link
            href={localePath(lang, "/tuin")}
            className="mt-6 inline-flex items-center gap-2 py-3 text-sm uppercase tracking-widest text-copper transition-colors hover:text-copper-light"
          >
            {getDict(lang).garden.enter}
            <span aria-hidden="true">&rarr;</span>
          </Link>
        </div>

        {/* Waar het begon: de vroegere hoofdfoto, in dezelfde staande 3:4-uitsnede */}
        <motion.figure
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.6, ease: APPLE_EASE }}
          className="mx-auto mt-8 flex max-w-[552px] flex-col gap-5 md:mt-16 md:max-w-[864px] md:flex-row md:items-end md:justify-center md:gap-10"
        >
          <div className="aspect-[3/4] w-full overflow-hidden rounded-lg md:min-w-0 md:max-w-[552px] md:flex-1">
            <ResponsivePicture src={MARKET_SRC} sizes={MARKET_SIZES}>
              <img
                src={MARKET_SRC}
                alt={t.marketAlt}
                loading="lazy"
                className="w-full h-full object-cover"
              />
            </ResponsivePicture>
          </div>
          <figcaption className="md:w-[272px] md:shrink-0">
            <div className="h-0.5 w-16 bg-copper" />
            <h3 className="mt-4 font-playfair text-[26px] leading-tight text-cream md:text-[30px]">
              {t.beganHeading}
            </h3>
            <p className="mt-3 font-inter text-[15px] leading-relaxed text-cream/70">
              {t.beganText}
            </p>
          </figcaption>
        </motion.figure>
      </section>

      {/* Werkplaats */}
      <section className="py-20 px-6">
        <div className="max-w-6xl mx-auto">
          <SectionHeader title={t.workshopHeading} />
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-12">
            {WORKSHOP_IMAGES.map((src, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.6, delay: i * 0.1, ease: APPLE_EASE }}
              >
                <ParallaxImage
                  imageSrc={src}
                  alt={t.workshopAlts[i]}
                  aspect={4 / 5}
                  gradient="from-iron-700 via-iron-800 to-copper-dark"
                />
              </motion.div>
            ))}
          </div>
          <div className="mt-8 text-center">
            <Link
              href={localePath(lang, "/proces")}
              className="inline-flex items-center gap-2 py-3 text-sm tracking-widest uppercase text-copper hover:text-copper-light transition-colors"
            >
              {t.seeProcess}
              <span aria-hidden="true">&rarr;</span>
            </Link>
          </div>
        </div>
      </section>

      {/* Feiten strip */}
      <section className="py-16 bg-iron-800/50 border-y border-iron-700/50">
        <div className="max-w-4xl mx-auto px-6 flex flex-col md:flex-row items-center justify-around gap-8">
          {facts.map((fact, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.6, delay: i * 0.1, ease: APPLE_EASE }}
              className="text-center"
            >
              <div className="font-playfair text-4xl md:text-5xl text-copper">
                {"target" in fact ? (
                  <AnimatedCounter
                    target={fact.target}
                    suffix={fact.suffix}
                  />
                ) : "display" in fact ? (
                  <span>{fact.display}</span>
                ) : (
                  // Eigen icoon in plaats van het teken ♻: dat wordt op sommige apparaten een emoji
                  <svg
                    viewBox="0 0 24 24"
                    fill="currentColor"
                    aria-hidden="true"
                    className="mx-auto h-10 w-10 md:h-12 md:w-12"
                  >
                    <path d="M21.82,15.42L19.32,19.75C18.83,20.61 17.92,21.06 17,21H15V23L12.5,18.5L15,14V16H17.82L15.6,12.15L19.93,9.65L21.73,12.77C22.25,13.54 22.32,14.57 21.82,15.42M9.21,3.06H14.21C15.19,3.06 16.04,3.63 16.45,4.45L17.45,6.19L19.18,5.19L16.54,9.6L11.39,9.69L13.12,8.69L11.71,6.24L9.5,10.09L5.16,7.59L6.96,4.47C7.37,3.64 8.22,3.06 9.21,3.06M5.05,19.76L2.55,15.43C2.06,14.58 2.13,13.56 2.64,12.79L3.64,11.06L1.91,10.06L7.05,10.14L9.7,14.56L7.97,13.56L6.56,16H11V21H7.4C6.47,21.07 5.55,20.61 5.05,19.76Z" />
                  </svg>
                )}
              </div>
              <p className="text-sm tracking-widest uppercase text-cream/50 mt-2">
                {fact.label}
              </p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Instagram CTA */}
      <section className="py-20 px-6 text-center">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.6, ease: APPLE_EASE }}
        >
          <p className="font-playfair text-2xl md:text-3xl text-cream">
            {t.instagram}
          </p>
          <a
            href="https://instagram.com/gijzerwerken"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 mt-6 text-copper hover:text-copper-light transition-all duration-150 active:scale-[0.97] text-sm tracking-widest uppercase"
          >
            @gijzerwerken
            <svg
              className="w-4 h-4"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M17 8l4 4m0 0l-4 4m4-4H3"
              />
            </svg>
          </a>
        </motion.div>
      </section>
    </div>
  );
}
