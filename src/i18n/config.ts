// Talen van de site. Nederlands is de standaard (zonder voorvoegsel), Engels staat onder /en.
export const LANGS = ["nl", "en"] as const;
export type Lang = (typeof LANGS)[number];

export const SITE_URL = "https://gijzerwerken.com";

/** Waarde van <html lang> per taal. */
export const HTML_LANG: Record<Lang, string> = { nl: "nl", en: "en-GB" };
/** og:locale per taal. */
export const OG_LOCALE: Record<Lang, string> = { nl: "nl_NL", en: "en_GB" };
/** localStorage-sleutel voor de taal die de bezoeker zelf koos (taalknop). */
export const LANG_STORAGE_KEY = "gz-lang";

export function otherLang(lang: Lang): Lang {
  return lang === "nl" ? "en" : "nl";
}

/** Pad binnen een taal: localePath("en", "/over") → "/en/over", localePath("en", "/") → "/en". */
export function localePath(lang: Lang, path: string): string {
  if (lang === "nl") return path;
  return path === "/" ? "/en" : `/en${path}`;
}

/** Taal en taalloos pad van een pathname: "/en/over" → { lang: "en", path: "/over" }. */
export function splitLang(pathname: string): { lang: Lang; path: string } {
  if (pathname === "/en" || pathname === "/en/") return { lang: "en", path: "/" };
  if (pathname.startsWith("/en/")) return { lang: "en", path: pathname.slice(3) };
  return { lang: "nl", path: pathname };
}

/** Absolute URL van een pad in een taal; de Nederlandse homepage zonder slash aan het eind. */
export function absoluteUrl(lang: Lang, path: string): string {
  const local = localePath(lang, path);
  return local === "/" ? SITE_URL : `${SITE_URL}${local}`;
}

/**
 * Bouwpaden van de 404-pagina's (zie scripts/postbuild.mjs). Op een 404 geeft usePathname() dit pad
 * en niet het echte adres; de taalknop gaat daar naar het portfolio in de andere taal.
 */
export const NOT_FOUND_PATHS: readonly string[] = ["/niet-gevonden", "/en/404"];
