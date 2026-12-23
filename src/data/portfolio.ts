import type { Lang } from "@/i18n/config";

export const CATEGORIES = ["sculpturen", "bloemen", "maatwerk"] as const;
export type Category = (typeof CATEGORIES)[number];

// De namen van de categorieën staan in de woordenlijsten (i18n/nl.ts en en.ts, portfolio.categories).

// TWEE TALEN: elk werk heeft Nederlandse velden én een verplicht `en`-blok, elke stap van het
// maakproces een verplichte `captionEn`, en een veiling verplichte Engelse regels. Ontbreekt er
// één, dan geeft de build een TypeScript-fout. De pagina's krijgen hun werken via
// getPortfolioItems(lang): daar zit per werk alleen nog de tekst van één taal in.

/** Stap van het maakproces zoals hij in dit bestand staat (beide talen). */
export type ProcessStepEntry = {
  caption: string; // bijschrift onder de foto('s) of video
  captionEn: string; // hetzelfde bijschrift in het Engels
  images?: string[]; // 1 t/m 2 paden, bv "/images/proces/tulp/tulp-01.jpg"
  video?: { src: string; poster: string }; // óf een video (muted loop, "levende foto")
};

/** Stap van het maakproces in één taal (voor weergave). */
export type ProcessStep = Omit<ProcessStepEntry, "captionEn">;

// Veilingstuk: vervangt beschikbaar/verkocht en de koop-CTA door een status.
export type AuctionEntry = {
  status: string; // volledige statusregel, bv "Veiling t.b.v. KWF · Nock Nock art fair, 4–7 maart 2027"
  chip: string; // korte chip op de kaart, bv "Veiling · KWF"
  url?: string; // actiepagina (bieden/doneren); leeg = geen link renderen
  en: { status: string; chip: string }; // dezelfde twee regels in het Engels
};

/** Veiling in één taal (voor weergave). */
export type Auction = Omit<AuctionEntry, "en">;

/** Een werk zoals het in dit bestand staat (beide talen). */
export interface PortfolioEntry {
  id: string;
  title: string;
  // Engelse teksten: verplicht bij elk werk. Titels vertalen, eigennamen en plantennamen niet.
  en: { title: string; material: string; description: string };
  category: Category;
  // Eigen omschrijving voor Google en gedeelde links; zonder deze komt hij uit `description`.
  metaDescription?: { nl: string; en: string };
  // Alinea's scheiden met een lege regel ("\n\n"); elke alinea wordt een eigen <p>.
  description: string;
  imageSrc: string;
  featured: boolean;
  dimensions?: string;
  material: string;
  // Optional gallery — when present, images[0] must equal imageSrc.
  images?: string[];
  // Spotlight ("Nieuwste werk" bovenaan /portfolio). Alleen dat — geen badge. Eén item tegelijk.
  isNew?: boolean;
  // "Nieuw"-chip op de kaart en de detailpagina. Los van de spotlight.
  showNewBadge?: boolean;
  isSold?: boolean;
  // Veilingstuk: status i.p.v. beschikbaar/verkocht, geen koop-CTA.
  auction?: AuctionEntry;
  // CSS object-position voor de kaart-crop — zet het onderwerp centraal in het frame.
  cardPosition?: string;
  // Celvorm-override in de bento-grid — match de foto-oriëntatie (liggend=wide, staand=tall,
  // large=2×2). Alleen voor featured bloemen; pint de cel los van de positie in de lijst.
  gridCell?: "wide" | "tall" | "large";
  // Grotere cel buiten de bloemen-bento om — geeft een item een hoge cel (row-span-2).
  gridSize?: "tall";
  // Optional making-of story, rendered on the detail page when present.
  process?: ProcessStepEntry[];
}

/** Een werk in één taal: wat de componenten krijgen (zie getPortfolioItems). */
export type PortfolioItem = Omit<PortfolioEntry, "en" | "auction" | "process" | "metaDescription"> & {
  metaDescription?: string;
  auction?: Auction;
  process?: ProcessStep[];
};

export const portfolioItems: PortfolioEntry[] = [
  {
    id: "pioenroos",
    title: "Pioenroos",
    en: {
      title: "Peony",
      material: "Copper, brass, stainless steel, rebar & an old milk churn",
      description:
        "This peony was inspired by the peonies in my parents' front garden. Every spring they bloom there, full and large, and I wanted to capture that in metal.\n\nThe petals are made of copper. I hammered each one into shape by hand, so no two petals are the same. The heart is made of brass. The leaves on the stem are stainless steel and sit on stalks of rebar.\n\nThe stem grows out of an old milk churn, just like a real plant grows out of the ground. This is how old metal gets a new life.",
    },
    category: "bloemen",
    description:
      "Deze pioenroos is geïnspireerd op de pioenrozen in de voortuin van mijn ouders. Elk voorjaar bloeien ze daar vol en groot, en dat wilde ik vastleggen in metaal.\n\nDe bloembladen zijn van koper. Elk blad heb ik met de hand in vorm gehamerd, dus geen blad is hetzelfde. Het hart is van messing. De bladeren aan de stengel zijn van roestvaststaal en zitten aan stelen van betonijzer.\n\nDe stengel groeit uit een oude melkbus, net als een echte plant uit de grond. Zo krijgt oud metaal een nieuw leven.",
    imageSrc: "/images/portfolio/pioenroos.jpg",
    featured: true,
    showNewBadge: true,
    gridCell: "tall",
    material: "Koper, messing, RVS, betonijzer & oude melkbus",
    images: [
      "/images/portfolio/pioenroos.jpg",
      "/images/portfolio/pioenroos-2.jpg",
      "/images/portfolio/pioenroos-3.jpg",
    ],
    process: [
      {
        caption: "De bloemkop in wording op de lastafel.",
        captionEn: "The flower head taking shape on the welding table.",
        images: ["/images/proces/pioenroos/stap-1.jpg"],
      },
      {
        caption:
          "De bloem op haar steel van betonijzer in de werkplaats, met de blauwe waterlelies aan de wand.",
        captionEn:
          "The flower on its rebar stem in the workshop, with the blue water lilies on the wall.",
        images: ["/images/proces/pioenroos/stap-2.jpg"],
      },
    ],
  },
  {
    id: "musa-basjoo",
    title: "Musa Basjoo",
    // Originele Engelse tekst van Gijs zelf (alleen "metres" en "centre" in Britse spelling).
    en: {
      title: "Musa Basjoo",
      material: "Copper",
      description:
        "Musa basjoo, one life, given fully, then passed on. Every copper leaf is made by hand, and no two are the same size or shape. Just like real leaves. Together, they form a plant almost two metres tall. This plant has no trunk. It's made of rolled leaves that open from the centre, upward, layer by layer. New leaves grow, old ones fade and die, and then it all starts over again.",
    },
    category: "bloemen",
    description:
      "Musa basjoo, één leven, volledig gegeven, dan doorgegeven. Elk koperen blad is met de hand gemaakt, en geen twee zijn hetzelfde in maat of vorm. Net als echte bladeren. Samen vormen ze een plant van bijna twee meter hoog. Deze plant heeft geen stam. Hij is gemaakt van opgerolde bladeren die vanuit het midden omhoog openen, laag na laag. Nieuwe bladeren groeien, oude verwelken en sterven af, en dan begint het allemaal opnieuw.",
    imageSrc: "/images/portfolio/musa-basjoo/musa-basjoo.jpg",
    featured: true,
    gridCell: "large",
    material: "Koper",
    images: [
      "/images/portfolio/musa-basjoo/musa-basjoo.jpg",
      "/images/portfolio/musa-basjoo/musa-basjoo-volledig.jpg",
      "/images/portfolio/musa-basjoo/musa-basjoo-bovenaanzicht.jpg",
      "/images/portfolio/musa-basjoo/musa-basjoo-blad.jpg",
    ],
  },
  {
    id: "blauwe-waterlelies",
    title: "Blauwe Waterlelies",
    en: {
      title: "Blue Water Lilies",
      material: "Red copper, stainless steel, brass",
      description:
        "The Egyptians believed that the sun was born from a flower. The blue water lily, Nymphaea caerulea, risen from the dark primeval waters. The flower came out of the mud and bloomed pure, a sign of growth and enlightenment. It opens at sunrise and closes at sunset, every day anew. And so it became the flower of Ra, the Egyptian sun god who is born again every morning. These two blue water lilies are made from reused materials that were given a second life. The leaves are red copper, the flowers stainless steel and the hearts brass. All made by hand.",
    },
    category: "bloemen",
    description:
      "De Egyptenaren geloofden dat de zon uit een bloem werd geboren. De blauwe waterlelie, Nymphaea caerulea, opgekomen uit het donkere oerwater. De bloem kwam uit de modder en bloeide zuiver op, een teken van groei en verlichting. Ze opent bij zonsopgang en sluit bij zonsondergang, elke dag opnieuw. Zo werd ze de bloem van Ra, de Egyptische zonnegod die elke ochtend opnieuw geboren wordt. Deze twee blauwe waterlelies zijn gemaakt van hergebruikte materialen die een tweede leven kregen. De bladeren zijn van rood koper, de bloemen van RVS en de harten van messing. Alles met de hand gemaakt.",
    imageSrc: "/images/portfolio/blauwe-waterlelies.jpg",
    featured: true,
    // Liggende foto in de brede cel: beide bloemen staan er dan helemaal op.
    gridCell: "wide",
    cardPosition: "50% 46%",
    dimensions: "80 × 40 cm",
    material: "Rood koper, RVS, messing",
    images: [
      "/images/portfolio/blauwe-waterlelies.jpg",
      "/images/portfolio/blauwe-waterlelies-2.jpg",
    ],
    process: [
      {
        caption: "Een afgedankte boiler wordt opengeslepen.",
        captionEn: "A discarded boiler is cut open with the grinder.",
        images: ["/images/proces/blauwe-waterlelies/stap-1.jpg"],
      },
      {
        caption: "Onder het omhulsel zit een ketel van rood koper.",
        captionEn: "Under the casing is a tank of red copper.",
        images: ["/images/proces/blauwe-waterlelies/stap-2.jpg"],
      },
      {
        caption: "Het koper gaat door de wals en wordt weer vlak.",
        captionEn: "The copper goes through the roller and becomes flat again.",
        images: ["/images/proces/blauwe-waterlelies/stap-3.jpg"],
      },
      {
        caption: "Het blad wordt afgetekend en uitgeknipt.",
        captionEn: "The leaf is marked out and cut out.",
        images: ["/images/proces/blauwe-waterlelies/stap-4.jpg"],
      },
      {
        caption: "Met de hamer krijgt het blad zijn golving.",
        captionEn: "With the hammer, the leaf gets its wave.",
        images: ["/images/proces/blauwe-waterlelies/stap-5.jpg"],
      },
      {
        caption:
          "Het koperen blad met zijn inkeping, met daarnaast de RVS-lagen voor de bloem.",
        captionEn:
          "The copper leaf with its notch, and next to it the stainless steel layers for the flower.",
        images: ["/images/proces/blauwe-waterlelies/stap-6.jpg"],
      },
      {
        caption: "De eerste lelie op haar blad, het RVS nog blank.",
        captionEn: "The first lily on its leaf, the stainless steel still bright.",
        images: ["/images/proces/blauwe-waterlelies/stap-7.jpg"],
      },
    ],
  },
  {
    id: "klaproos",
    title: "Klaproos",
    en: {
      title: "Poppy",
      material: "Stainless steel",
      description:
        "A poppy made of stainless steel, shaped entirely by hand: thin metal petals that fall as if they were made of paper, around a dark heart. Made to stand outside among the real flowers — stainless, so it stays. A poppy that never fades.",
    },
    category: "bloemen",
    description:
      "Een klaproos van RVS, geheel met de hand gevormd: dunne metalen blaadjes die vallen alsof ze van papier zijn, rond een donker hart. Gemaakt om buiten tussen de echte bloemen te staan — roestvast, dus hij blijft. Een klaproos die nooit uitbloeit.",
    imageSrc: "/images/portfolio/klaproos.jpg",
    featured: true,
    isSold: true,
    cardPosition: "90% 50%",
    material: "RVS",
    images: [
      "/images/portfolio/klaproos.jpg",
      "/images/portfolio/klaproos-2.jpg",
      "/images/portfolio/klaproos-3.jpg",
    ],
    process: [
      {
        caption:
          "De bloemkop ligt klaar: dunne blaadjes van RVS rond een donker hart.",
        captionEn: "The flower head is ready: thin stainless steel petals around a dark heart.",
        images: ["/images/proces/klaproos/klaproos-01.jpg"],
      },
      {
        caption:
          "Elk blad met de hand gebogen, tot het valt zoals bij een echte klaproos.",
        captionEn: "Each petal bent by hand until it falls the way it does on a real poppy.",
        video: {
          src: "/videos/proces/klaproos/klaproos-vid-01.mp4",
          poster: "/images/proces/klaproos/klaproos-vid-01-poster.jpg",
        },
      },
      {
        caption: "Dan, in een regen van vonken, vindt de steel zijn bloem.",
        captionEn: "Then, in a shower of sparks, the stem finds its flower.",
        video: {
          src: "/videos/proces/klaproos/klaproos-vid-02.mp4",
          poster: "/images/proces/klaproos/klaproos-vid-02-poster.jpg",
        },
      },
      {
        caption:
          "De klaproos is compleet: de slanke steel draagt de kop, de voet houdt hem overeind.",
        captionEn:
          "The poppy is complete: the slender stem carries the head, the base keeps it upright.",
        video: {
          src: "/videos/proces/klaproos/klaproos-vid-03.mp4",
          poster: "/images/proces/klaproos/klaproos-vid-03-poster.jpg",
        },
      },
      {
        caption:
          "Zijn plek is buiten, tussen het groen — een klaproos die elk seizoen doorstaat.",
        captionEn:
          "Its place is outside, among the green — a poppy that withstands every season.",
        images: ["/images/proces/klaproos/klaproos-02.jpg"],
      },
    ],
  },
  {
    id: "ridderspoor",
    title: "Ridderspoor",
    en: {
      title: "Delphinium",
      material: "Stainless steel & copper",
      description:
        "The petals are made of stainless steel and the stem of copper. By exposing both materials to atmospheric and natural elements, the deep blue in the flower and the green tones in the stem came about. This process was deliberately sped up, so that nature itself became part of the final work.",
    },
    category: "bloemen",
    description:
      "De bloemblaadjes zijn gemaakt van RVS en de steel van koper. Door beide materialen bloot te stellen aan atmosferische en natuurlijke elementen zijn het diepe blauw in de bloem en de groene tinten in de steel ontstaan. Dit proces is bewust versneld, waardoor de natuur zelf onderdeel werd van het uiteindelijke werk.",
    imageSrc: "/images/portfolio/ridderspoor.jpg",
    featured: true,
    gridCell: "tall",
    cardPosition: "50% 30%",
    material: "Roestvast staal & koper",
    images: [
      "/images/portfolio/ridderspoor.jpg",
      "/images/portfolio/ridderspoor-2.jpg",
      "/images/portfolio/ridderspoor-3.jpg",
      "/images/portfolio/ridderspoor-4.jpg",
    ],
    process: [
      {
        caption:
          "Uit RVS-plaat worden schijfjes gesneden, elk ingeknipt tot bloemblaadjes.",
        captionEn:
          "Small discs are cut from stainless steel sheet, each one snipped into petals.",
        images: ["/images/proces/ridderspoor/ridderspoor-01.jpg"],
      },
      {
        caption:
          "Met de plaatschaar wordt elk schijfje blaadje voor blaadje gevormd.",
        captionEn: "With tin snips, each disc is shaped petal by petal.",
        images: ["/images/proces/ridderspoor/ridderspoor-02.jpg"],
      },
      {
        caption: "Tientallen bloempjes, stuk voor stuk met de hand gevouwen.",
        captionEn: "Dozens of little flowers, each one folded by hand.",
        images: ["/images/proces/ridderspoor/ridderspoor-03.jpg"],
      },
      {
        caption:
          "Dan krijgt het staal zijn kleur: door het te verhitten wordt de oxidatie versneld en ontstaat het diepe blauw.",
        captionEn:
          "Then the steel gets its colour: heating it speeds up the oxidation and brings out the deep blue.",
        video: {
          src: "/videos/proces/ridderspoor/ridderspoor-vid-01.mp4",
          poster: "/images/proces/ridderspoor/ridderspoor-vid-01-poster.jpg",
        },
      },
      {
        caption: "De eerste bloempjes vinden hun plek op de steel.",
        captionEn: "The first little flowers find their place on the stem.",
        images: ["/images/proces/ridderspoor/ridderspoor-04.jpg"],
      },
      {
        caption: "Bloem voor bloem groeit de tros tot één volle ridderspoor.",
        captionEn: "Flower by flower, the spike grows into one full delphinium.",
        images: ["/images/proces/ridderspoor/ridderspoor-05.jpg"],
      },
      {
        caption:
          "De bladeren worden uit koper getekend, gesneden en van nerven voorzien.",
        captionEn: "The leaves are drawn on copper, cut out and given their veins.",
        images: [
          "/images/proces/ridderspoor/ridderspoor-06.jpg",
          "/images/proces/ridderspoor/ridderspoor-07.jpg",
        ],
      },
      {
        caption: "Alles komt samen — het koper nog blank.",
        captionEn: "Everything comes together — the copper still bright.",
        images: ["/images/proces/ridderspoor/ridderspoor-08.jpg"],
      },
      {
        caption:
          "Tot weer en wind hun werk doen: het koper kleurt langzaam groen, het staal houdt zijn diepe blauw. Een bloem die alleen maar mooier wordt.",
        captionEn:
          "Until wind and weather do their work: the copper slowly turns green, the steel keeps its deep blue. A flower that only grows more beautiful.",
        video: {
          src: "/videos/proces/ridderspoor/ridderspoor-vid-02.mp4",
          poster: "/images/proces/ridderspoor/ridderspoor-vid-02-poster.jpg",
        },
      },
    ],
  },
  {
    id: "koperen-tulpenboeket",
    title: "Koperen Tulpenboeket",
    en: {
      title: "Copper Tulip Bouquet",
      material: "Copper & stainless steel",
      description:
        "Metal tulips made from recycled stainless steel and copper. A bouquet that lasts. Over time the copper stems will turn green through oxidation, so every flower slowly changes. Handmade from reused materials.",
    },
    category: "bloemen",
    description:
      "Metalen tulpen gemaakt van gerecycled RVS en koper. Een boeket dat blijft. De koperen stelen zullen met de tijd groen verkleuren door oxidatie, waardoor elke bloem langzaam verandert. Handgemaakt uit hergebruikte materialen.",
    imageSrc: "/images/portfolio/tulpenboeket.jpg",
    featured: true,
    gridCell: "tall",
    cardPosition: "50% 25%",
    material: "Koper & RVS",
    images: [
      "/images/portfolio/tulpenboeket.jpg",
      "/images/portfolio/tulpenboeket-2.jpg",
      "/images/portfolio/tulpenboeket-3.jpg",
      "/images/portfolio/tulpenboeket-4.jpg",
    ],
    process: [
      {
        caption: "Het begint met ruw plaatstaal en koper.",
        captionEn: "It begins with rough sheet steel and copper.",
        images: ["/images/proces/tulp/tulp-01.jpg"],
      },
      {
        caption: "Elk blad wordt met de hand afgetekend en uit het staal gesneden.",
        captionEn: "Each petal is marked out by hand and cut from the steel.",
        images: ["/images/proces/tulp/tulp-02.jpg"],
      },
      {
        caption:
          "Stuk voor stuk worden de blaadjes uit de plaat bevrijd en in vorm gehamerd.",
        captionEn: "One by one, the petals are freed from the sheet and hammered into shape.",
        images: ["/images/proces/tulp/tulp-03.jpg", "/images/proces/tulp/tulp-04.jpg"],
      },
      {
        caption:
          "De koperen stelen worden op maat gemaakt, ingesneden en met de hand gebogen.",
        captionEn: "The copper stems are cut to size, notched and bent by hand.",
        images: ["/images/proces/tulp/tulp-05.jpg", "/images/proces/tulp/tulp-06.jpg"],
      },
      {
        caption: "Uit koper groeien de bladeren.",
        captionEn: "The leaves grow out of copper.",
        images: ["/images/proces/tulp/tulp-07.jpg"],
      },
      {
        caption: "De blaadjes worden rond het hart gelast tot één bloem.",
        captionEn: "The petals are welded around the heart to form one flower.",
        images: ["/images/proces/tulp/tulp-08.jpg"],
      },
      {
        caption: "De eerste tulp staat, en bloem voor bloem groeit het boeket.",
        captionEn: "The first tulip stands, and flower by flower the bouquet grows.",
        images: ["/images/proces/tulp/tulp-09.jpg", "/images/proces/tulp/tulp-10.jpg"],
      },
      {
        caption:
          "Tot slot wordt elk oppervlak met de borstel opgeschuurd tot het zacht oplicht.",
        captionEn: "Finally, every surface is brushed until it glows softly.",
        images: ["/images/proces/tulp/tulp-11.jpg"],
      },
      {
        caption: "Het eindresultaat: een boeket dat nooit verwelkt.",
        captionEn: "The final result: a bouquet that never wilts.",
        images: ["/images/proces/tulp/tulp-12.jpg"],
      },
    ],
  },
  {
    id: "stalen-zonnebloem",
    title: "Stalen Zonnebloem",
    en: {
      title: "Steel Sunflower",
      material: "Forged steel",
      description:
        "This sunflower grew out of recycled steel. Each petal bent by hand, shaped by fire, with a character of its own. The centre burnt black, like the seeds of a real sunflower. The idea was born in Australia, during a conversation with an artist who painted sunflowers — and so what was once leftover material was given a new life. Now it stands in an old Dutch milk churn from 1956: a memory of the past, combined with something that never wilts. A flower of time, fire and care.",
    },
    category: "bloemen",
    description:
      "Uit gerecycled staal groeide deze zonnebloem. Elk blad met de hand gebogen, gevormd door vuur, met een eigen karakter. De kern zwart gebrand, zoals de zaden van een echte zonnebloem. Het idee werd geboren in Australië, tijdens een gesprek met een kunstenares die zonnebloemen schilderde — wat ooit restmateriaal was, kreeg zo een nieuw leven. Nu staat ze in een oude Nederlandse melkbus uit 1956: een herinnering aan vroeger, gecombineerd met iets dat nooit verwelkt. Een bloem van tijd, vuur en aandacht.",
    imageSrc: "/images/portfolio/zonnebloem.jpg",
    featured: true,
    isSold: true,
    gridCell: "wide",
    cardPosition: "58% 42%",
    material: "Gesmeed staal",
    images: [
      "/images/portfolio/zonnebloem.jpg",
      "/images/portfolio/zonnebloem-2.jpg",
      "/images/portfolio/zonnebloem-3.jpg",
      "/images/portfolio/zonnebloem-4.jpg",
      "/images/portfolio/zonnebloem-5.jpg",
      "/images/portfolio/zonnebloem-6.jpg",
      "/images/portfolio/zonnebloem-7.jpg",
    ],
  },
  {
    id: "anthurium",
    title: "Anthurium",
    // Originele Engelse tekst van Gijs zelf. Alleen wat het Nederlands méér zegt is erbij vertaald:
    // de zin over de vlam en de regenboog, en "a flower that always blooms".
    en: {
      title: "Anthurium",
      material: "Copper, steel & brass",
      description:
        "The anthurium is a beautiful tropical flower that grows in the warm rainforests of Central and South America. This one is made from old metals. The leaf is made from copper from an old boiler. The stem and pistil are made from old steel. The base is made from brass, from an old drum cymbal. Where the flame touched the copper, it left a rainbow behind. Old materials, new life — a flower that always blooms.",
    },
    category: "bloemen",
    description:
      "De anthurium is een tropische bloem uit de warme regenwouden van Midden- en Zuid-Amerika. Deze is gemaakt van oude metalen: het schutblad gedreven uit het koper van een oude boiler, de steel en kolf uit oud staal, de voet uit het messing van een drumbekken. Waar de vlam het koper raakte, bleef een regenboog achter. Oude materialen, nieuw leven — een bloem die altijd bloeit.",
    imageSrc: "/images/portfolio/anthurium.jpg",
    featured: true,
    // Staande foto in een hoge cel; hoog in beeld, zodat de kolf niet wordt afgesneden.
    gridCell: "tall",
    cardPosition: "56% 20%",
    material: "Koper, staal & messing",
    images: [
      "/images/portfolio/anthurium.jpg",
      "/images/portfolio/anthurium-2.jpg",
      "/images/portfolio/anthurium-3.jpg",
    ],
    process: [
      {
        caption:
          "Uit het koper van een oude boiler wordt het schutblad gedreven — slag voor slag.",
        captionEn:
          "The leaf is beaten out of the copper of an old boiler — blow by blow.",
        video: {
          src: "/videos/proces/anthurium/anthurium-vid-01.mp4",
          poster: "/images/proces/anthurium/anthurium-vid-01-poster.jpg",
        },
      },
      {
        caption:
          "Met hamer en hand krijgt het blad zijn nerven, golven en glans.",
        captionEn: "With hammer and hand, the leaf gets its veins, waves and shine.",
        video: {
          src: "/videos/proces/anthurium/anthurium-vid-02.mp4",
          poster: "/images/proces/anthurium/anthurium-vid-02-poster.jpg",
        },
      },
      {
        caption:
          "De kolf wordt opgebouwd uit honderden lasparels — druppel voor druppel gesmolten.",
        captionEn:
          "The pistil is built up from hundreds of weld beads — melted drop by drop.",
        images: ["/images/proces/anthurium/anthurium-01.jpg"],
      },
      {
        caption:
          "Schutblad en steel vinden elkaar — de steel gedraaid uit hergebruikt betonijzer.",
        captionEn: "Leaf and stem come together — the stem twisted from reused rebar.",
        images: ["/images/proces/anthurium/anthurium-02.jpg"],
      },
      {
        caption:
          "Compleet, gesigneerd op de voet van messing — ooit een drumbekken. Een anthurium die altijd bloeit.",
        captionEn:
          "Complete, and signed on the brass base — once a drum cymbal. An anthurium that always blooms.",
        images: ["/images/portfolio/anthurium-3.jpg"],
      },
    ],
  },
  {
    id: "het-lint",
    title: "Het Lint",
    en: {
      title: "The Ribbon",
      material: "Steel",
      description:
        "Almost everyone knows someone. A parent, a partner, a child, a friend. Or perhaps it is you.\n\nEach colour in this ribbon stands for a different form of cancer. I deliberately brought them together in one piece, because no form is any easier than another. A lasting sign of support, remembrance and hope.\n\nAt Nock Nock Art Fair in Amsterdam (4–7 March 2027), this ribbon will go to the highest bidder. Every euro goes directly to KWF Dutch Cancer Society, for research and better care. An official campaign page will follow soon, so that you can bid or donate yourself.",
    },
    category: "sculpturen",
    description:
      "Bijna iedereen kent wel iemand. Een ouder, een partner, een kind, een vriend. Of misschien ben jij het zelf.\n\nElke kleur in dit lint staat voor een andere vorm van kanker. Ik heb ze bewust samengebracht in één stuk, omdat geen enkele vorm minder zwaar is dan de andere. Een teken van steun, herinnering en hoop dat blijft.\n\nOp de Nock Nock art fair in Amsterdam (4–7 maart 2027) gaat dit lint naar de hoogste bieder. Elke euro gaat rechtstreeks naar KWF Kankerbestrijding, voor onderzoek en betere zorg. Een officiële actiepagina volgt binnenkort, zodat je ook zelf kunt bieden of doneren.",
    metaDescription: {
      nl: "Het Lint: een groot stalen lint van Gijs Gonlag voor KWF Kankerbestrijding. Te zien op Nock Nock Art Fair in Amsterdam, 4 t/m 7 maart 2027.",
      en: "The Ribbon: a large steel ribbon by Gijs Gonlag for KWF Dutch Cancer Society. On show at Nock Nock Art Fair in Amsterdam, 4–7 March 2027.",
    },
    imageSrc: "/images/portfolio/het-lint.jpg",
    featured: false,
    isNew: true,
    gridSize: "tall",
    material: "Staal",
    auction: {
      status: "Veiling t.b.v. KWF · Nock Nock art fair, 4–7 maart 2027",
      chip: "Veiling · KWF",
      url: "",
      en: {
        status: "Auction in aid of KWF · Nock Nock Art Fair, 4–7 March 2027",
        chip: "Auction · KWF",
      },
    },
    images: ["/images/portfolio/het-lint.jpg"],
  },
  {
    id: "paua",
    title: "Paua",
    en: {
      title: "Paua",
      material: "Stainless steel",
      description:
        "In New Zealand I saw a paua for the first time, the shell also known as abalone. For the Māori, this shell has been a treasured material for centuries, worked into their art and wood carving. They use the material of the shell for the eyes of carved figures — a detail that goes back to their origins. The shape and the colours made an impression straight away. The paua is formed by nature itself, layer upon layer.",
    },
    category: "sculpturen",
    description:
      "In Nieuw-Zeeland zag ik voor het eerst een paua, de schelp die ook wel bekendstaat als abalone. Voor de Māori is deze schelp al eeuwenlang een gewaardeerd materiaal, verwerkt in hun kunst en houtsnijwerk. Ze gebruiken het materiaal van de schelp voor de ogen van gesneden figuren — een detail dat teruggaat tot hun oorsprong. De vorm en de kleuren maakten direct indruk. De paua wordt gevormd door de natuur zelf, laag op laag.",
    imageSrc: "/images/portfolio/paua-2.jpg",
    featured: false,
    cardPosition: "50% 35%",
    gridSize: "tall",
    dimensions: "150 × 120 cm",
    material: "RVS",
    images: [
      "/images/portfolio/paua-2.jpg",
      "/images/portfolio/paua.jpg",
      "/images/portfolio/paua-3.jpg",
      "/images/portfolio/paua-4.jpg",
      "/images/portfolio/paua-5.jpg",
    ],
    process: [
      {
        caption:
          "De inspiratie: een echte paua uit Nieuw-Zeeland, gevormd door de natuur, laag op laag.",
        captionEn:
          "The inspiration: a real paua from New Zealand, formed by nature, layer upon layer.",
        images: ["/images/proces/paua/stap-1.jpg"],
      },
      {
        caption:
          "Losse banden RVS, gebogen en geschikt tot de contour van de schelp.",
        captionEn:
          "Separate bands of stainless steel, bent and arranged into the outline of the shell.",
        images: ["/images/proces/paua/stap-2.jpg"],
      },
      {
        caption: "Paneel voor paneel aan elkaar gehecht, las voor las.",
        captionEn: "Tacked together panel by panel, weld by weld.",
        images: ["/images/proces/paua/stap-3.jpg"],
      },
      {
        caption:
          "De geribde zijde krijgt vorm — met de karakteristieke rij ademgaten.",
        captionEn:
          "The ribbed side takes shape — with the characteristic row of breathing holes.",
        images: ["/images/proces/paua/stap-4.jpg"],
      },
      {
        caption:
          "Met de vlam in het RVS gebrand: aanloopkleuren, zoals de oceaan zijn kleuren in de schelp legde.",
        captionEn:
          "Burnt into the stainless steel with the flame: temper colours, just as the ocean laid its colours in the shell.",
        images: ["/images/proces/paua/stap-5.jpg"],
      },
    ],
  },
  {
    id: "honda-zwaan",
    title: "Honda Zwaan",
    en: {
      title: "Honda Swan",
      material: "Honda motorcycle tank & motorcycle chain",
      description:
        "A swan made from an old Honda motorcycle tank as its body and a heavy motorcycle chain as its graceful neck. Upcycling in its purest form.",
    },
    category: "sculpturen",
    description:
      "Zwaan gemaakt van een oude Honda-motortank als lijf en een zware motorketting als sierlijke nek. Upcycling in zijn puurste vorm.",
    imageSrc: "/images/portfolio/honda-zwaan.jpg",
    cardPosition: "50% 30%",
    featured: false,
    isSold: true,
    material: "Honda-motortank & motorketting",
    images: [
      "/images/portfolio/honda-zwaan.jpg",
    ],
  },
  {
    id: "roos-moederdag",
    title: "Roos voor Moederdag",
    en: {
      title: "Rose for Mother's Day",
      material: "Corten steel",
      description:
        "Cut and shaped by hand. Heated and then bent into the perfect form. A Corten steel rose on a steel base — the rust-brown patina gives it a warm, organic look.",
    },
    category: "bloemen",
    description:
      "Met de hand geknipt en gevormd. Verhit en daarna verbogen tot de perfecte vorm. Cortenstaal roos op stalen voet — de roestbruine patina geeft een warme, organische uitstraling.",
    imageSrc: "/images/portfolio/roos-moederdag.jpg",
    cardPosition: "50% 35%",
    featured: false,
    isSold: true,
    material: "Cortenstaal",
    images: [
      "/images/portfolio/roos-moederdag.jpg",
    ],
  },
  {
    id: "zwevende-gieter",
    title: "Zwevende Gieter",
    en: {
      title: "Floating Watering Can",
      material: "Steel & chain",
      description:
        "During my trip around New Zealand I made this artwork from recycled material, with thanks to Burkes Pass Vintage Store. A floating watering can, with the water suggested by welded chain links.",
    },
    category: "sculpturen",
    description:
      "Tijdens mijn rondreis door Nieuw-Zeeland heb ik dit kunstwerk gemaakt van gerecycled materiaal, met dank aan Burkes Pass Vintage Store. Een zwevende gieter waarbij het water wordt gesuggereerd door gelaste kettingschakels.",
    imageSrc: "/images/portfolio/gieter.jpg",
    cardPosition: "50% 35%",
    featured: false,
    isSold: true,
    material: "Staal & ketting",
    images: [
      "/images/portfolio/gieter.jpg",
    ],
  },
  {
    id: "waratah-bloem",
    title: "Waratah Bloem",
    en: {
      title: "Waratah Flower",
      material: "Welded steel, powder-coated",
      description:
        "This waratah is found in many of the growers' regions of Tasmania. The flower stands for the wilderness of the island. Made entirely of welded steel, with bright red curls and green sepals.",
    },
    category: "bloemen",
    description:
      "Deze waratah is veel te vinden in de growers-gebieden van Tasmanië. De bloem staat voor de wildernis van het eiland. Volledig van gelast staal, met felrode krullen en groene kelkbladeren.",
    imageSrc: "/images/portfolio/waratah.jpg",
    featured: false,
    isSold: true,
    material: "Gelast staal, gepoedercoat",
    images: [
      "/images/portfolio/waratah.jpg",
      "/images/portfolio/waratah-2.jpg",
      "/images/portfolio/waratah-3.jpg",
    ],
  },
  {
    id: "gesmede-roos-zwart",
    title: "Gesmede Roos Zwart",
    en: {
      title: "Forged Rose in Black",
      material: "Black forged steel",
      description:
        "An elegant black forged rose with stem and leaves. A timeless gift, photographed here among fresh flowers on a party table.",
    },
    category: "bloemen",
    description:
      "Elegante zwart gesmede roos met steel en bladeren. Tijdloos cadeau, hier gefotografeerd tussen verse bloemen op een feesttafel.",
    imageSrc: "/images/portfolio/roos-zwart.jpg",
    cardPosition: "82% 42%",
    featured: false,
    material: "Zwart gesmeed staal",
    images: [
      "/images/portfolio/roos-zwart.jpg",
    ],
  },
  {
    id: "industriele-eettafel",
    title: "Industriële Eettafel",
    en: {
      title: "Industrial Dining Table",
      material: "Steel & charred wood",
      description:
        "A multifunctional table made for 4 to 10 people. A steel frame and charred wooden tops, to give it a robust look.",
    },
    category: "maatwerk",
    description:
      "Een multifunctionele tafel gemaakt voor 4 tot 10 personen. Stalen frame en gebrand houten bladen, om het een robuuste look te geven.",
    imageSrc: "/images/portfolio/eettafel.jpg",
    featured: false,
    isSold: true,
    material: "Staal & gebrand hout",
    images: [
      "/images/portfolio/eettafel.jpg",
      "/images/portfolio/eettafel-2.jpg",
    ],
  },
  {
    id: "deur-staal-glas-hout",
    title: "Deur van Staal, Glas en Hout",
    en: {
      title: "Door of Steel, Glass and Wood",
      material: "Steel, glass & solid wood",
      description:
        "A door of my own design in steel, wood and glass — truly one of a kind. The geometric layout combines transparency with warmth.",
    },
    category: "maatwerk",
    description:
      "Een zelf ontworpen deur met staal, hout en glas — super uniek. Geometrische indeling combineert transparantie met warmte.",
    imageSrc: "/images/portfolio/deur.jpg",
    featured: false,
    isSold: true,
    material: "Staal, glas & massief hout",
    images: [
      "/images/portfolio/deur.jpg",
      "/images/portfolio/deur-2.jpg",
    ],
  },
  {
    id: "boomstam-bartafel",
    title: "Boomstam Barkrukken",
    en: {
      title: "Tree Trunk Bar Stools",
      material: "Solid tree trunk & steel",
      description:
        "Changes to older furniture to make sitting more comfortable. A set of bar stools made from solid tree trunks, fitted with hand-forged steel footrests.",
    },
    category: "maatwerk",
    description:
      "Aanpassingen aan oudere meubels om het zitten meer comfort te geven. Barkruk-set van massieve boomstammen, voorzien van handgesmede stalen voetsteunen.",
    imageSrc: "/images/portfolio/bartafel.jpg",
    featured: false,
    isSold: true,
    material: "Massieve boomstam & staal",
    images: [
      "/images/portfolio/bartafel.jpg",
      "/images/portfolio/bartafel-2.jpg",
      "/images/portfolio/bartafel-3.jpg",
      "/images/portfolio/bartafel-4.jpg",
    ],
  },
  {
    id: "stalen-trap-wandplanken",
    title: "Stalen Trap & Wandplanken",
    en: {
      title: "Steel Ladder & Wall Shelves",
      material: "Black steel & wood",
      description:
        "An industrial ladder that is practical and also looks good as a feature in your home. Made entirely of black steel, with matching wall shelves and wooden accents.",
    },
    category: "maatwerk",
    description:
      "Een industriële ladder die praktisch is en er ook nog eens goed uitziet als aankleding voor je huis. Volledig van zwart staal met bijpassende wandplanken en houten accenten.",
    imageSrc: "/images/portfolio/trap-wandplanken.jpg",
    cardPosition: "50% 35%",
    featured: false,
    isSold: true,
    material: "Zwart staal & hout",
    images: [
      "/images/portfolio/trap-wandplanken.jpg",
      "/images/portfolio/trap-wandplanken-2.jpg",
      "/images/portfolio/trap-wandplanken-3.jpg",
    ],
  },
  {
    id: "wijnrek-staal-hout",
    title: "Wijnrek Staal & Hout",
    en: {
      title: "Wine Rack in Steel & Wood",
      material: "Steel & wood",
      description:
        "An elegant wine rack, made to measure to fit exactly between the walls. Suitable for both narrow and wide bottles, with wavy steel holders in a wooden frame.",
    },
    category: "maatwerk",
    description:
      "Een sierlijk wijnrek, op maat gemaakt om precies tussen de muren te passen. Geschikt voor zowel smalle als brede flessen, met gegolfde stalen houders in een houten frame.",
    imageSrc: "/images/portfolio/wijnrek.jpg",
    cardPosition: "50% 25%",
    featured: false,
    isSold: true,
    material: "Staal & hout",
    images: [
      "/images/portfolio/wijnrek.jpg",
      "/images/portfolio/wijnrek-2.jpg",
    ],
  },
  {
    id: "handgemaakte-smoker",
    title: "Handgemaakte Smoker",
    en: {
      title: "Handmade Smoker",
      material: "Steel",
      description:
        "A robust American smoker BBQ, made for my own use with an industrial touch. An offset smoker with a spanner for a handle, a thermometer and a separate fire door — built to last for years.",
    },
    category: "maatwerk",
    description:
      "Een robuuste American smoker BBQ, gemaakt voor eigen gebruik met een industrieel tintje. Offset smoker met moersleutel als handvat, thermometer en aparte vuurdeur — gebouwd om jarenlang mee te gaan.",
    imageSrc: "/images/portfolio/smoker.jpg",
    featured: false,
    material: "Staal",
    images: [
      "/images/portfolio/smoker.jpg",
    ],
  },
  {
    id: "industriele-barkrukken",
    title: "Industriële Barkrukken",
    en: {
      title: "Industrial Bar Stools",
      material: "Steel & charred wood",
      description:
        "Modern bar stools with a Z-shaped steel frame, finished with charred wooden seats. Industrial design that fits any interior.",
    },
    category: "maatwerk",
    description:
      "Moderne barkrukken met Z-vormig stalen onderstel, afgewerkt met gebrande houten zittingen. Industrieel design dat in elk interieur past.",
    imageSrc: "/images/portfolio/barkrukken.jpg",
    cardPosition: "50% 40%",
    featured: false,
    material: "Staal & gebrand hout",
    images: [
      "/images/portfolio/barkrukken.jpg",
    ],
  },
  {
    id: "rvs-schoorsteenkap",
    title: "Stalen Schoorsteenkap",
    en: {
      title: "Steel Chimney Cap",
      material: "Steel & forged steel",
      description:
        "I had the honour of placing this chimney in my own village of Kethel — on one of the most beautiful roofs in the village. A made-to-measure steel chimney cap, crowned with a shamrock.",
    },
    category: "maatwerk",
    description:
      "Deze schoorsteen heb ik in mijn eigen dorp Kethel mogen plaatsen — een van de mooiste daken van het dorp. Op maat gemaakte schoorsteenkap van staal met een Shamrock als bekroning.",
    imageSrc: "/images/portfolio/schoorsteenkap.jpg",
    featured: false,
    isSold: true,
    material: "Staal & gesmeed staal",
    images: [
      "/images/portfolio/schoorsteenkap.jpg",
      "/images/portfolio/schoorsteenkap-2.jpg",
      "/images/portfolio/schoorsteenkap-3.jpg",
      "/images/portfolio/schoorsteenkap-4.jpg",
    ],
  },
];

export function splitParagraphs(text: string): string[] {
  return text
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);
}

/** Eén werk in de gevraagde taal. In het Nederlands zijn de waarden gelijk aan de bron. */
function localizeItem(entry: PortfolioEntry, lang: Lang): PortfolioItem {
  const { en, auction, process, metaDescription, ...shared } = entry;
  const english = lang === "en";
  return {
    ...shared,
    ...(metaDescription ? { metaDescription: metaDescription[lang] } : {}),
    ...(english ? { title: en.title, material: en.material, description: en.description } : {}),
    ...(auction
      ? {
          auction: {
            status: english ? auction.en.status : auction.status,
            chip: english ? auction.en.chip : auction.chip,
            ...(auction.url !== undefined ? { url: auction.url } : {}),
          },
        }
      : {}),
    ...(process
      ? {
          process: process.map(({ captionEn, ...step }) => ({
            ...step,
            caption: english ? captionEn : step.caption,
          })),
        }
      : {}),
  };
}

const LOCALIZED: Record<Lang, PortfolioItem[]> = {
  nl: portfolioItems.map((entry) => localizeItem(entry, "nl")),
  en: portfolioItems.map((entry) => localizeItem(entry, "en")),
};

/** Alle werken in één taal, in de volgorde van dit bestand. */
export function getPortfolioItems(lang: Lang): PortfolioItem[] {
  return LOCALIZED[lang];
}

export function getPortfolioItemBySlug(slug: string, lang: Lang): PortfolioItem | undefined {
  return LOCALIZED[lang].find((item) => item.id === slug);
}

export function getAllPortfolioSlugs(): string[] {
  return portfolioItems.map((item) => item.id);
}
