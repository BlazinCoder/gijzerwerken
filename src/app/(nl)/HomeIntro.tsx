"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import Hero from "@/components/sections/Hero";
import { localePath, type Lang } from "@/i18n";

/** Intro op de homepage van een taal (/ en /en): na 2 s door naar het portfolio in dezelfde taal. */
export default function HomeIntro({ lang }: { lang: Lang }) {
  const router = useRouter();
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const navigatedRef = useRef(false);

  useEffect(() => {
    if (navigatedRef.current) return;

    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    const delay = reducedMotion ? 0 : 2000;

    timerRef.current = setTimeout(() => {
      navigatedRef.current = true;
      router.replace(localePath(lang, "/portfolio"));
    }, delay);

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [router, lang]);

  return <Hero lang={lang} />;
}
