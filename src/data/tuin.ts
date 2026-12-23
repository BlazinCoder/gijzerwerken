import type { Lang } from "@/i18n/config";
import type { GardenPlant } from "@/components/tuin/garden-scene";
import { getPortfolioItemBySlug } from "@/data/portfolio";

/**
 * De tuin (/tuin): de bloemen van Gijs in de volgorde van de wandeling.
 *
 * - `id` is het werk in src/data/portfolio.ts; naam en materiaal komen daarvandaan.
 * - `quote` is altijd een letterlijke zin uit de beschrijving van dat werk (de build controleert dat).
 * - `latin` is de plantennaam op het bordje, `common` een gewone naam als de titel al Latijn is.
 * - De beelden in public/images/tuin zijn uitgesneden uit de eigen foto's van het werk:
 *   <naam>.webp (transparant) en <naam>-relief.webp (richting van het oppervlak en diepte).
 */
type TuinEntry = Omit<GardenPlant, "src"> & {
  file: string;
  latin?: string;
  common?: Record<Lang, string>;
  quote: Record<Lang, string>;
};

const entries: TuinEntry[] = [
  {
    id: "klaproos", file: "klaproos", w: 616, h: 1146, height: 1.78, depth: 0.15, side: 1, sink: 0.06,
    finale: { wide: [-0.6, 0.75, 1], tall: [-0.7, 0.9, 0.85] },
    glow: "#8fa2b4", exposure: 0.62, latin: "Papaver rhoeas",
    quote: { nl: "Een klaproos die nooit uitbloeit.", en: "A poppy that never fades." },
  },
  {
    id: "koperen-tulpenboeket", file: "tulpen", w: 931, h: 1280, height: 1.62, depth: 0.2, side: -1, sink: 0.08,
    finale: { wide: [-0.2, 0.05, 1], tall: [-0.3, 0.1, 0.9] },
    glow: "#c46a35", exposure: 1.0, latin: "Tulipa",
    quote: { nl: "Een boeket dat blijft.", en: "A bouquet that lasts." },
  },
  {
    id: "stalen-zonnebloem", file: "zonnebloem", w: 723, h: 854, height: 1.72, depth: 0.12, side: 1, sink: 0.12,
    finale: { wide: [-1.02, -0.5, 1.05], tall: [-0.8, -0.9, 1] },
    glow: "#c79a55", exposure: 1.25, latin: "Helianthus annuus",
    quote: { nl: "Een bloem van tijd, vuur en aandacht.", en: "A flower of time, fire and care." },
  },
  {
    id: "ridderspoor", file: "ridderspoor", w: 294, h: 1280, height: 2.05, depth: 0.07, side: -1, sink: 0.05,
    finale: { wide: [0.09, -1.3, 1.08], tall: [0.05, -1.6, 1.05] },
    glow: "#4f8f96", exposure: 0.85, latin: "Delphinium",
    quote: {
      nl: "Dit proces is bewust versneld, waardoor de natuur zelf onderdeel werd van het uiteindelijke werk.",
      en: "This process was deliberately sped up, so that nature itself became part of the final work.",
    },
  },
  {
    id: "blauwe-waterlelies", file: "waterlelies", w: 1390, h: 900, height: 1.5, depth: 0.1, side: 1, floating: true,
    finale: { wide: [0.0, 1.2, 0.62], tall: [-0.05, 1.45, 0.5] },
    glow: "#8a5a5a", exposure: 1.35, latin: "Nymphaea caerulea",
    quote: {
      nl: "De Egyptenaren geloofden dat de zon uit een bloem werd geboren.",
      en: "The Egyptians believed that the sun was born from a flower.",
    },
  },
  {
    id: "anthurium", file: "anthurium", w: 469, h: 1280, height: 1.7, depth: 0.12, side: -1, sink: 0.05,
    finale: { wide: [0.98, -0.45, 1.05], tall: [0.88, -0.6, 1] },
    glow: "#c8812f", exposure: 1.15, common: { nl: "Flamingoplant", en: "Flamingo flower" },
    quote: {
      nl: "Waar de vlam het koper raakte, bleef een regenboog achter.",
      en: "Where the flame touched the copper, it left a rainbow behind.",
    },
  },
  {
    id: "waratah-bloem", file: "waratah", w: 969, h: 620, height: 0.8, depth: 0.28, side: 1, plinth: 0.52,
    finale: { wide: [0.68, 0.85, 0.95], tall: [0.68, 0.95, 0.8] },
    glow: "#a3262a", exposure: 0.7, latin: "Telopea truncata",
    quote: { nl: "De bloem staat voor de wildernis van het eiland.", en: "The flower stands for the wilderness of the island." },
  },
  {
    id: "roos-moederdag", file: "roos", w: 855, h: 1033, height: 1.45, depth: 0.16, side: -1, sink: 0.04,
    finale: { wide: [0.25, 0.25, 0.95], tall: [0.3, 0.2, 0.85] },
    glow: "#8a4a30", exposure: 1.2, latin: "Rosa",
    quote: { nl: "Verhit en daarna verbogen tot de perfecte vorm.", en: "Heated and then bent into the perfect form." },
  },
  {
    id: "musa-basjoo", file: "musa", w: 915, h: 1188, height: 1.95, depth: 0.2, side: 1, sink: 0.04,
    finale: { wide: [-0.52, -1.0, 1.08], tall: [-0.42, -1.5, 1.05] },
    glow: "#c4693c", exposure: 1.45, common: { nl: "Japanse bananenplant", en: "Japanese banana plant" },
    quote: {
      nl: "Elk koperen blad is met de hand gemaakt, en geen twee zijn hetzelfde in maat of vorm.",
      en: "Every copper leaf is made by hand, and no two are the same size or shape.",
    },
  },
  {
    id: "pioenroos", file: "pioenroos", w: 643, h: 1280, height: 1.9, depth: 0.12, side: -1, sink: 0.04,
    finale: { wide: [0.55, -0.85, 1.08], tall: [0.5, -1.2, 1.05] },
    glow: "#b5522f", exposure: 1.5, latin: "Paeonia",
    quote: {
      nl: "Deze pioenroos is geïnspireerd op de pioenrozen in de voortuin van mijn ouders.",
      en: "This peony was inspired by the peonies in my parents' front garden.",
    },
  },
];

export type TuinPlant = GardenPlant & {
  title: string;
  material: string;
  latin?: string;
  common?: string;
  quote: string;
};

export function getTuin(lang: Lang): TuinPlant[] {
  return entries.map(({ file, latin, common, quote, ...plant }) => {
    const item = getPortfolioItemBySlug(plant.id, lang);
    if (!item) throw new Error(`Tuin: werk "${plant.id}" bestaat niet in portfolio.ts.`);
    if (!item.description.replace(/\s+/g, " ").includes(quote[lang])) {
      throw new Error(`Tuin: het citaat bij "${plant.id}" (${lang}) staat niet letterlijk in de beschrijving.`);
    }
    return {
      ...plant,
      src: `/images/tuin/${file}`,
      title: item.title,
      material: item.material,
      latin,
      common: common?.[lang],
      quote: quote[lang],
    };
  });
}
