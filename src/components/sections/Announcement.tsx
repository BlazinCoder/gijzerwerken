"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { announcement } from "@/data/announcement";
import { getDict, localePath, type Lang } from "@/i18n";

/**
 * Bericht van Gijs: kop links, tekst rechts (vanaf md), tussen twee dunne koperen lijnen.
 * Staat standaard in de HTML en verdwijnt in de browser vanaf `announcement.hideFrom`.
 * De eerste render is altijd "tonen" (gelijk aan de server-HTML), dus geen hydration-fout.
 */
export default function Announcement({ lang }: { lang: Lang }) {
  const [expired, setExpired] = useState(false);
  const { heading, paragraphs } = announcement[lang];

  useEffect(() => {
    // Ongeldige datum → NaN → nooit verlopen: het blok blijft dan gewoon staan.
    if (Date.now() >= Date.parse(announcement.hideFrom)) setExpired(true);
  }, []);

  if (expired) return null;

  return (
    <section
      aria-labelledby="bericht-van-gijs"
      className="mx-auto mb-2 max-w-7xl pt-8 md:mb-4 md:pt-10"
    >
      <div className="grid grid-cols-1 gap-3 border-y border-copper/[0.32] py-7 md:grid-cols-2 md:items-start md:gap-8 md:py-9">
        <h2
          id="bericht-van-gijs"
          className="font-playfair text-[28px] leading-tight text-cream [text-wrap:balance] md:text-[34px]"
        >
          {heading}
        </h2>
        <div className="space-y-[14px] font-inter text-[17px] leading-[1.65] text-cream/80">
          {paragraphs.map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
          <Link
            href={localePath(lang, "/tuin")}
            className="inline-flex items-center gap-2 py-3 text-sm uppercase tracking-widest text-copper transition-colors hover:text-copper-light"
          >
            {getDict(lang).garden.enter}
            <span aria-hidden="true">&rarr;</span>
          </Link>
        </div>
      </div>
    </section>
  );
}
