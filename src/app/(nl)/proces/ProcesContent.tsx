"use client";

import { useRef } from "react";
import { motion, useScroll, useTransform } from "framer-motion";
import ResponsivePicture from "@/components/ui/ResponsivePicture";
import IdeaCta from "@/components/sections/IdeaCta";
import { getDict, type Lang } from "@/i18n";

const APPLE_EASE = [0.25, 0.46, 0.45, 0.94] as const;

interface ProcessStep {
  number: string;
  title: string;
  description: string;
  imageAlt: string;
  imageSrc: string;
}

// Beeld en nummer per stap; titel, tekst en alt staan in de woordenlijst (process.steps), in
// dezelfde volgorde. Echte foto's uit de werkplaats: elke foto laat zien wat de stap vertelt.
const STEP_VISUALS = [
  { number: "01", imageSrc: "/images/proces/paua/stap-1.jpg" },
  { number: "02", imageSrc: "/images/proces/blauwe-waterlelies/stap-2.jpg" },
  { number: "03", imageSrc: "/images/proces/blauwe-waterlelies/stap-1.jpg" },
  { number: "04", imageSrc: "/images/proces/paua/stap-5.jpg" },
  { number: "05", imageSrc: "/images/portfolio/musa-basjoo/musa-basjoo.jpg" },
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
    <div className="relative mb-16 last:mb-0 md:mb-20">
      {/* Bolletje: mobiel links bovenaan, desktop midden naast de foto. De plaats zit op de buitenste
          div: Framer zet voor `scale` een inline transform en zou de translate overschrijven. */}
      <div className="absolute left-4 top-0 z-10 -translate-x-1/2 md:left-1/2 md:top-1/2 md:-translate-y-1/2">
        <motion.div
          initial={{ backgroundColor: "#2a2a2a", scale: 0.5 }}
          whileInView={{ backgroundColor: "#c47a2a", scale: 1 }}
          viewport={{ once: true, amount: 0.5 }}
          transition={{ duration: 0.4, ease: APPLE_EASE }}
          className="h-4 w-4 rounded-full border-2 border-iron-900"
        />
      </div>

      {/* Content */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={{ duration: 0.6, ease: APPLE_EASE }}
        className="ml-12 md:ml-0 md:grid md:grid-cols-2 md:items-center md:gap-20"
      >
        {/* Foto: elke stap hetzelfde staande kader, vanaf md tegen de middenlijn aan */}
        <div
          className={`mb-6 aspect-[4/5] w-full overflow-hidden rounded-lg bg-iron-800 md:mb-0 md:max-w-[380px] ${
            isEven ? "md:order-1 md:ml-auto" : "md:order-2 md:mr-auto"
          }`}
        >
          {/* 4:5-vak met object-cover; alle foto's zijn 4:5 of smaller, dus de breedte is maatgevend */}
          <ResponsivePicture src={step.imageSrc} sizes="(min-width: 768px) 380px, 100vw">
            <img
              src={step.imageSrc}
              alt={step.imageAlt}
              loading={index === 0 ? "eager" : "lazy"}
              className="h-full w-full object-cover"
            />
          </ResponsivePicture>
        </div>

        {/* Text */}
        <div
          className={isEven ? "md:order-2 md:text-left" : "md:order-1 md:text-right"}
        >
          <span aria-hidden="true" className="font-playfair text-6xl text-copper/20 leading-none">
            {step.number}
          </span>
          <h2 className="font-playfair text-2xl md:text-3xl text-cream mt-2">
            {step.title}
          </h2>
          <p
            className={`text-cream/70 leading-relaxed mt-3 max-w-prose ${isEven ? "" : "md:ml-auto"}`}
          >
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
          <div className="absolute left-4 md:left-1/2 -translate-x-1/2 top-0 bottom-0 w-0.5 bg-iron-700" />

          {/* Animated foreground line */}
          <motion.div
            // x via Framer: een Tailwind-translate zou door de inline transform van scaleY vervallen
            style={{ x: "-50%", scaleY: lineScaleY, transformOrigin: "top" }}
            className="absolute left-4 md:left-1/2 top-0 bottom-0 w-0.5 bg-copper shadow-[0_0_8px_rgba(196,122,42,0.6)]"
          />

          {/* Steps */}
          {steps.map((step, i) => (
            <TimelineStep key={step.number} step={step} index={i} />
          ))}
        </div>
      </section>

      {/* Eigen idee? (zelfde blok als onder het portfolio) */}
      <IdeaCta lang={lang} />
    </div>
  );
}
