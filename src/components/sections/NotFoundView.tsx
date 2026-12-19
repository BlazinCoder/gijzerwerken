import Link from "next/link";
import { getDict, localePath, type Lang } from "@/i18n";

// De 404-inhoud in één taal. Gebruikt door de not-found-bestanden en door de twee gewone pagina's
// waar de statische 404's uit komen: app/(nl)/niet-gevonden (→ out/404.html via scripts/postbuild.mjs)
// en app/en/404 (→ out/en/404.html). Toon hier nooit het pad uit usePathname(): op een 404 is dat
// het bouwpad en niet het echte adres, en dat geeft een hydratiefout.
export default function NotFoundView({ lang }: { lang: Lang }) {
  const t = getDict(lang).notFound;

  return (
    // data-not-found: hieraan ziet de taalknop dat dit een 404 is (zie LanguageSwitch).
    <div data-not-found className="min-h-screen page-top pb-16 flex flex-col items-center justify-center px-6 text-center">
      <h1 className="font-playfair text-8xl md:text-9xl text-copper/30">
        404
      </h1>
      <h2 className="mt-4 font-playfair text-2xl md:text-3xl text-cream">
        {t.heading}
      </h2>
      <p className="mt-4 text-cream/50 max-w-md">
        {t.text}
      </p>
      <Link
        href={localePath(lang, "/")}
        className="mt-8 inline-flex items-center gap-2 text-sm tracking-widest uppercase text-copper hover:text-copper-light transition-colors"
      >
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
            d="M7 16l-4-4m0 0l4-4m-4 4h18"
          />
        </svg>
        {t.back}
      </Link>
    </div>
  );
}
