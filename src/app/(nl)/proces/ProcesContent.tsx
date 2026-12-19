"use client";

import { useRef } from "react";
import Link from "next/link";
import { motion, useScroll, useTransform } from "framer-motion";
import ResponsivePicture from "@/components/ui/ResponsivePicture";
import { getDict, localePath, type Lang } from "@/i18n";

const APPLE_EASE = [0.25, 0.46, 0.45, 0.94] as const;

interface ProcessStep {
  number: string;
  title: string;
  description: string;
  gradient: string;
  imageSrc?: string;
}

// Beeld en nummer per stap; titel en tekst staan in de woordenlijst (process.steps), in dezelfde volgorde.
const STEP_VISUALS = [
  {
    number: "01",
    gradient: "from-iron-700 via-iron-800 to-copper-dark",
    imageSrc: "/images/portfolio/roos-moederdag.jpg",
  },
  {
    number: "02",
    gradient: "from-copper-dark via-iron-700 to-iron-800",
    imageSrc: "/images/portfolio/honda-zwaan.jpg",
  },
  {
    number: "03",
    gradient: "from-iron-800 via-iron-700 to-iron-600",
    imageSrc: "/images/portfolio/smoker.jpg",
  },
  {
    number: "04",
    gradient: "from-rust via-copper-dark to-iron-800",
    imageSrc: "/images/portfolio/zonnebloem.jpg",
  },
  {
    number: "05",
    gradient: "from-copper-dark via-iron-800 to-iron-700",
    imageSrc: "/images/portfolio/tulpenboeket.jpg",
  },
] as const;

function TimelineStep({
  step,
  index,
}: {
  step: ProcessStep;
  index: number;
}) {
  const isEven = index % 2 === 0;

  return (
    <div className="relative pb-16 last:pb-0">
      {/* Dot — mobiel links, desktop midden */}
      <motion.div
        initial={{ backgroundColor: "#2a2a2a", scale: 0.5 }}
        whileInView={{ backgroundColor: "#c47a2a", scale: 1 }}
        viewport={{ once: true, amount: 0.5 }}
        transition={{ duration: 0.4, ease: APPLE_EASE }}
        className="absolute left-4 md:left-1/2 -translate-x-1/2 top-0 w-4 h-4 rounded-full border-2 border-iron-900 z-10"
      />

      {/* Content */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={{ duration: 0.6, ease: APPLE_EASE }}
        className="ml-12 md:ml-0 md:grid md:grid-cols-2 md:gap-12"
      >
        {/* Image */}
        <div
          className={`rounded-lg aspect-[4/3] overflow-hidden mb-6 md:mb-0 bg-iron-900 ${
            isEven ? "md:order-1" : "md:order-2"
          }`}
        >
          {step.imageSrc ? (
            // 4:3-vak met object-contain, md: halve kolom van max-w-5xl (≤ 488px)
            <ResponsivePicture src={step.imageSrc} sizes="(min-width: 768px) 488px, 100vw">
              <img
                src={step.imageSrc}
                alt={step.title}
                className="w-full h-full object-contain"
              />
            </ResponsivePicture>
          ) : (
            <div className={`w-full h-full bg-gradient-to-br ${step.gradient}`} />
          )}
        </div>

        {/* Text */}
        <div
          className={`${isEven ? "md:order-2 md:text-left" : "md:order-1 md:text-right"}`}
        >
          <span className="font-playfair text-6xl text-copper/20 leading-none">
            {step.number}
          </span>
          <h3 className="font-playfair text-2xl md:text-3xl text-cream mt-2">
            {step.title}
          </h3>
          <p className="text-cream/70 leading-relaxed mt-3 max-w-prose">
            {step.description}
          </p>
        </div>
      </motion.div>
    </div>
  );
}

export default function ProcesContent({ lang }: { lang: Lang }) {
  const t = getDict(lang).process;
  const steps: ProcessStep[] = STEP_VISUALS.map((visual, i) => ({ ...visual, ...t.steps[i] }));
  const timelineRef = useRef<HTMLDivElement>(null);

  const { scrollYProgress } = useScroll({
    target: timelineRef,
    offset: ["start center", "end center"],
  });

  const lineScaleY = useTransform(scrollYProgress, [0, 1], [0, 1]);

  return (
    <div className="relative min-h-screen">
      {/* Header */}
      <section className="page-top pb-12 px-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.6, ease: APPLE_EASE }}
          className="text-center"
        >
          <h1 className="font-playfair text-3xl md:text-5xl text-cream">
            {t.heading}
          </h1>
          <div className="w-16 h-0.5 bg-copper mt-4 mx-auto" />
          <p className="mt-4 text-cream/70 text-lg max-w-2xl mx-auto">
            {t.intro}
          </p>
        </motion.div>
      </section>

      {/* Timeline */}
      <section className="px-6 py-16">
        <div ref={timelineRef} className="relative max-w-5xl mx-auto">
          {/* Background line */}
          <div className="absolute left-4 md:left-1/2 md:-translate-x-1/2 top-0 bottom-0 w-0.5 bg-iron-700" />

          {/* Animated foreground line */}
          <motion.div
            style={{ scaleY: lineScaleY, transformOrigin: "top" }}
            className="absolute left-4 md:left-1/2 md:-translate-x-1/2 top-0 bottom-0 w-0.5 bg-copper shadow-[0_0_8px_rgba(196,122,42,0.6)]"
          />

          {/* Steps */}
          {steps.map((step, i) => (
            <TimelineStep key={step.number} step={step} index={i} />
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="py-20 px-6 text-center">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.6, ease: APPLE_EASE }}
        >
          <h2 className="font-playfair text-3xl md:text-4xl text-cream">
            {t.ctaHeading}
          </h2>
          <Link
            href={localePath(lang, "/contact")}
            className="inline-flex items-center gap-2 mt-6 text-sm tracking-widest uppercase text-copper hover:text-copper-light transition-all duration-150 active:scale-[0.97]"
          >
            {t.cta}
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
          </Link>
        </motion.div>
      </section>
    </div>
  );
}
