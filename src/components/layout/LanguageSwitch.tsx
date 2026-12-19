"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import {
  HTML_LANG,
  LANGS,
  LANG_STORAGE_KEY,
  NOT_FOUND_PATHS,
  getDict,
  localePath,
  splitLang,
  type Lang,
} from "@/i18n";

// Taalknop in de menubalk: een pil met NL en EN naast elkaar. Het zijn gewone links naar dezelfde
// pagina in de andere taal, dus ze werken ook zonder JavaScript. Met JavaScript gaan querystring
// en anker mee (bv. /contact?onderwerp=Maatwerk) en wordt de keuze onthouden (localStorage,
// sleutel gz-lang); die keuze wint op de homepage van de browsertaal (zie HomeLanguageScript).
//
// Bewust zonder transform, will-change of backdrop-filter: de pil staat in de vaste navbar (iOS).
// De buitenste <div data-taalknop> mag geen geneste <div> krijgen: scripts/compare-nl.mjs knipt
// hem tot de eerste </div> uit de pagina bij het vergelijken met de oude Nederlandse site.

/** De naam van elke taal in die taal zelf: het label van de link, ongeacht de taal van de pagina. */
const NAMES: Record<Lang, string> = { nl: "Nederlands", en: "English" };
const SHORT: Record<Lang, string> = { nl: "NL", en: "EN" };

/** Het adres van `pathname` in taal `target`; een 404 gaat naar het portfolio in die taal. */
function hrefFor(target: Lang, pathname: string, isNotFound: boolean): string {
  if (isNotFound || NOT_FOUND_PATHS.includes(pathname)) return localePath(target, "/portfolio");
  const { path } = splitLang(pathname);
  // Een schuine streep aan het eind (bv. /en/) hoort niet bij het pad.
  const clean = path.length > 1 && path.endsWith("/") ? path.slice(0, -1) : path;
  return localePath(target, clean || "/");
}

function Flag({ lang, className }: { lang: Lang; className?: string }) {
  const clipId = `gz-vlag-${lang}`;
  return (
    <svg
      viewBox="0 0 18 18"
      width="18"
      height="18"
      aria-hidden="true"
      focusable="false"
      className={className}
    >
      <clipPath id={clipId}>
        <circle cx="9" cy="9" r="9" />
      </clipPath>
      {lang === "nl" ? (
        <g clipPath={`url(#${clipId})`}>
          <rect width="18" height="6" fill="#AE1C28" />
          <rect y="6" width="18" height="6" fill="#FFFFFF" />
          <rect y="12" width="18" height="6" fill="#21468B" />
        </g>
      ) : (
        <g clipPath={`url(#${clipId})`}>
          <rect width="18" height="18" fill="#012169" />
          <path d="M0 0L18 18M18 0L0 18" stroke="#FFFFFF" strokeWidth="3.6" />
          <path d="M0 0L18 18M18 0L0 18" stroke="#C8102E" strokeWidth="1.4" />
          <path d="M9 0V18M0 9H18" stroke="#FFFFFF" strokeWidth="5.4" />
          <path d="M9 0V18M0 9H18" stroke="#C8102E" strokeWidth="3.2" />
        </g>
      )}
      {/* Dun randje, zodat het donkerblauw niet wegvalt tegen de donkere balk */}
      <circle cx="9" cy="9" r="8.5" fill="none" stroke="#FFFFFF" strokeOpacity="0.22" />
    </svg>
  );
}

export default function LanguageSwitch({ lang }: { lang: Lang }) {
  const dict = getDict(lang);
  const pathname = usePathname();
  // Op een 404 is usePathname() niet te vertrouwen (bouwpad bij het prerenderen, het echte adres
  // in de browser). De 404-inhoud draagt daarom data-not-found; na het laden lezen we dat uit.
  const [isNotFound, setIsNotFound] = useState(false);

  useEffect(() => {
    setIsNotFound(document.querySelector("[data-not-found]") !== null);
  }, [pathname]);

  /** Vlak voor het volgen van de link: querystring en anker van dit moment erachter. */
  const withQueryAndHash = (target: Lang) => (e: React.SyntheticEvent<HTMLAnchorElement>) => {
    const notFound = document.querySelector("[data-not-found]") !== null;
    const base = hrefFor(target, window.location.pathname, notFound);
    e.currentTarget.setAttribute(
      "href",
      notFound ? base : `${base}${window.location.search}${window.location.hash}`,
    );
  };

  const remember = (target: Lang) => {
    try {
      window.localStorage.setItem(LANG_STORAGE_KEY, target);
    } catch {
      // Geen opslag (privémodus, geblokkeerd): de link werkt gewoon, alleen onthouden we niets.
    }
  };

  return (
    <div
      data-taalknop
      role="group"
      aria-label={dict.nav.language}
      className="flex h-[34px] shrink-0 items-center rounded-full border border-iron-700 bg-iron-900 px-[2px] font-inter"
    >
      {LANGS.map((target) => {
        const isActive = target === lang;
        const refresh = withQueryAndHash(target);
        return (
          <a
            key={target}
            href={hrefFor(target, pathname, isNotFound)}
            hrefLang={target}
            lang={HTML_LANG[target]}
            // De zichtbare afkorting zit in de naam, zodat spraakbediening ("tik op EN") de link vindt.
            aria-label={`${NAMES[target]} (${SHORT[target]})`}
            title={NAMES[target]}
            aria-current={isActive ? "true" : undefined}
            // Op een 404 verschilt het pad tussen de HTML en de browser; de link in de HTML klopt.
            suppressHydrationWarning
            onPointerEnter={refresh}
            onPointerDown={refresh}
            onFocus={refresh}
            onContextMenu={refresh}
            onClick={(e) => {
              refresh(e);
              remember(target);
            }}
            // Klikvlak 44 px hoog (vanaf md 38 px); de zichtbare pil is lager en de link steekt erbuiten.
            className="group flex h-11 items-center rounded-full outline-none md:h-[38px]"
          >
            <span
              className={`flex h-[28px] items-center gap-1.5 rounded-full border px-2 text-[13px] font-medium leading-none tracking-wide transition-colors duration-200 group-focus-visible:ring-2 group-focus-visible:ring-copper-light ${
                isActive
                  ? "border-copper bg-copper/[0.15] text-copper-light"
                  : "border-transparent text-cream/[0.55] group-hover:text-cream"
              }`}
            >
              <Flag
                lang={target}
                className={`shrink-0 transition-opacity duration-200 ${
                  isActive ? "" : "opacity-[0.65] group-hover:opacity-100"
                }`}
              />
              {SHORT[target]}
            </span>
          </a>
        );
      })}
    </div>
  );
}
