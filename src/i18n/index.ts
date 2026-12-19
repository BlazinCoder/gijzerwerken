import type { Lang } from "./config";
import { nl, type Dictionary } from "./nl";
import { en } from "./en";

export * from "./config";
export type { Dictionary };

const DICTIONARIES: Record<Lang, Dictionary> = { nl, en };

/** De woordenlijst van een taal. Client-componenten roepen dit zelf aan; alleen `lang` gaat als prop mee. */
export function getDict(lang: Lang): Dictionary {
  return DICTIONARIES[lang];
}
