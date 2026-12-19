"use client";

import { useEffect } from "react";
import { getDict, type Lang } from "@/i18n";

// Foutscherm binnen de layout van een taal. De taal volgt uit de plek van het error-bestand:
// app/(nl)/error.tsx vangt alleen Nederlandse pagina's, app/en/error.tsx alleen Engelse.
export default function ErrorView({
  lang,
  error,
  reset,
}: {
  lang: Lang;
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const t = getDict(lang).error;

  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="min-h-screen flex items-center justify-center px-6">
      <div className="text-center">
        <h2 className="font-playfair text-3xl text-cream mb-4">
          {t.heading}
        </h2>
        <p className="text-cream/60 mb-8">
          {t.text}
        </p>
        <button
          onClick={reset}
          className="px-6 py-3 bg-copper text-iron-900 font-medium rounded-lg hover:bg-copper-light transition-colors"
        >
          {t.retry}
        </button>
      </div>
    </div>
  );
}
