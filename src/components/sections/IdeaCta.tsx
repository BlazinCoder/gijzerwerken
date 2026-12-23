"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { getDict, localePath, type Lang } from "@/i18n";

const APPLE_EASE = [0.25, 0.46, 0.45, 0.94] as const;

/** "Eigen idee?" met een link naar Contact: afsluiting van /proces en /portfolio. */
export default function IdeaCta({ lang }: { lang: Lang }) {
  const t = getDict(lang).process;

  return (
    <section className="py-20 px-6 text-center">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={{ duration: 0.6, ease: APPLE_EASE }}
      >
        <h2 className="font-playfair text-3xl md:text-4xl text-cream">{t.ctaHeading}</h2>
        <Link
          href={localePath(lang, "/contact")}
          className="inline-flex items-center gap-2 mt-3 py-3 text-sm tracking-widest uppercase text-copper hover:text-copper-light transition-all duration-150 active:scale-[0.97]"
        >
          {t.cta}
          <svg
            className="w-4 h-4"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={2}
            aria-hidden="true"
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
  );
}
