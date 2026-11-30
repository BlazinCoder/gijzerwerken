export const CATEGORIES = ["sculpturen", "bloemen", "maatwerk"] as const;
export type Category = (typeof CATEGORIES)[number];

export const CATEGORY_LABELS: Record<Category, string> = {
  sculpturen: "Sculpturen",
  bloemen: "Bloemen",
  maatwerk: "Maatwerk",
};

export type ProcessStep = {
  caption: string; // bijschrift onder de foto('s) of video
  images?: string[]; // 1 t/m 2 paden, bv "/images/proces/tulp/tulp-01.jpg"
  video?: { src: string; poster: string }; // óf een video (muted loop, "levende foto")
};

// Veilingstuk: vervangt beschikbaar/verkocht en de koop-CTA door een status.
export type Auction = {
  status: string; // volledige statusregel, bv "Veiling t.b.v. KWF · Nock Nock art fair, 4–7 maart 2027"
  chip: string; // korte chip op de kaart, bv "Veiling · KWF"
  url?: string; // actiepagina (bieden/doneren); leeg = geen link renderen
};

export interface PortfolioItem {
  id: string;
  title: string;
  category: Category;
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
  auction?: Auction;
  // CSS object-position voor de kaart-crop — zet het onderwerp centraal in het frame.
  cardPosition?: string;
  // Celvorm-override in de bento-grid — match de foto-oriëntatie (liggend=wide, staand=tall,
  // large=2×2). Alleen voor featured bloemen; pint de cel los van de positie in de lijst.
  gridCell?: "wide" | "tall" | "large";
  // Grotere cel buiten de bloemen-bento om — geeft een item een hoge cel (row-span-2).
  gridSize?: "tall";
  // Optional making-of story, rendered on the detail page when present.
  process?: ProcessStep[];
}

export const portfolioItems: PortfolioItem[] = [
  {
    id: "pioenroos",
    title: "Pioenroos",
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
        images: ["/images/proces/pioenroos/stap-1.jpg"],
      },
      {
        caption:
          "De bloem op haar steel van betonijzer in de werkplaats, met de blauwe waterlelies aan de wand.",
        images: ["/images/proces/pioenroos/stap-2.jpg"],
      },
    ],
  },
  {
    id: "musa-basjoo",
    title: "Musa Basjoo",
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
    id: "anthurium",
    title: "Anthurium",
    category: "bloemen",
    description:
      "De anthurium is een tropische bloem uit de warme regenwouden van Midden- en Zuid-Amerika. Deze is gemaakt van oude metalen: het schutblad gedreven uit het koper van een oude boiler, de steel en kolf uit oud staal, de voet uit het messing van een drumbekken. Waar de vlam het koper raakte, bleef een regenboog achter. Oude materialen, nieuw leven — een bloem die altijd bloeit.",
    imageSrc: "/images/portfolio/anthurium.jpg",
    featured: true,
    gridCell: "wide",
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
        video: {
          src: "/videos/proces/anthurium/anthurium-vid-01.mp4",
          poster: "/images/proces/anthurium/anthurium-vid-01-poster.jpg",
        },
      },
      {
        caption:
          "Met hamer en hand krijgt het blad zijn nerven, golven en glans.",
        video: {
          src: "/videos/proces/anthurium/anthurium-vid-02.mp4",
          poster: "/images/proces/anthurium/anthurium-vid-02-poster.jpg",
        },
      },
      {
        caption:
          "De kolf wordt opgebouwd uit honderden lasparels — druppel voor druppel gesmolten.",
        images: ["/images/proces/anthurium/anthurium-01.jpg"],
      },
      {
        caption:
          "Schutblad en steel vinden elkaar — de steel gedraaid uit hergebruikt betonijzer.",
        images: ["/images/proces/anthurium/anthurium-02.jpg"],
      },
      {
        caption:
          "Compleet, gesigneerd op de voet van messing — ooit een drumbekken. Een anthurium die altijd bloeit.",
        images: ["/images/portfolio/anthurium-3.jpg"],
      },
    ],
  },
  {
    id: "klaproos",
    title: "Klaproos",
    category: "bloemen",
    description:
      "Een klaproos van RVS, geheel met de hand gevormd: dunne metalen blaadjes die vallen alsof ze van papier zijn, rond een donker hart. Gemaakt om buiten tussen de echte bloemen te staan — roestvast, dus hij blijft. Een klaproos die nooit uitbloeit.",
    imageSrc: "/images/portfolio/klaproos.jpg",
    featured: true,
    isSold: true,
    cardPosition: "35% 50%",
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
        images: ["/images/proces/klaproos/klaproos-01.jpg"],
      },
      {
        caption:
          "Elk blad met de hand gebogen, tot het valt zoals bij een echte klaproos.",
        video: {
          src: "/videos/proces/klaproos/klaproos-vid-01.mp4",
          poster: "/images/proces/klaproos/klaproos-vid-01-poster.jpg",
        },
      },
      {
        caption: "Dan, in een regen van vonken, vindt de steel zijn bloem.",
        video: {
          src: "/videos/proces/klaproos/klaproos-vid-02.mp4",
          poster: "/images/proces/klaproos/klaproos-vid-02-poster.jpg",
        },
      },
      {
        caption:
          "De klaproos is compleet: de slanke steel draagt de kop, de voet houdt hem overeind.",
        video: {
          src: "/videos/proces/klaproos/klaproos-vid-03.mp4",
          poster: "/images/proces/klaproos/klaproos-vid-03-poster.jpg",
        },
      },
      {
        caption:
          "Zijn plek is buiten, tussen het groen — een klaproos die elk seizoen doorstaat.",
        images: ["/images/proces/klaproos/klaproos-02.jpg"],
      },
    ],
  },
  {
    id: "ridderspoor",
    title: "Ridderspoor",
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
        images: ["/images/proces/ridderspoor/ridderspoor-01.jpg"],
      },
      {
        caption:
          "Met de plaatschaar wordt elk schijfje blaadje voor blaadje gevormd.",
        images: ["/images/proces/ridderspoor/ridderspoor-02.jpg"],
      },
      {
        caption: "Tientallen bloempjes, stuk voor stuk met de hand gevouwen.",
        images: ["/images/proces/ridderspoor/ridderspoor-03.jpg"],
      },
      {
        caption:
          "Dan krijgt het staal zijn kleur: door het te verhitten wordt de oxidatie versneld en ontstaat het diepe blauw.",
        video: {
          src: "/videos/proces/ridderspoor/ridderspoor-vid-01.mp4",
          poster: "/images/proces/ridderspoor/ridderspoor-vid-01-poster.jpg",
        },
      },
      {
        caption: "De eerste bloempjes vinden hun plek op de steel.",
        images: ["/images/proces/ridderspoor/ridderspoor-04.jpg"],
      },
      {
        caption: "Bloem voor bloem groeit de tros tot één volle ridderspoor.",
        images: ["/images/proces/ridderspoor/ridderspoor-05.jpg"],
      },
      {
        caption:
          "De bladeren worden uit koper getekend, gesneden en van nerven voorzien.",
        images: [
          "/images/proces/ridderspoor/ridderspoor-06.jpg",
          "/images/proces/ridderspoor/ridderspoor-07.jpg",
        ],
      },
      {
        caption: "Alles komt samen — het koper nog blank.",
        images: ["/images/proces/ridderspoor/ridderspoor-08.jpg"],
      },
      {
        caption:
          "Tot weer en wind hun werk doen: het koper kleurt langzaam groen, het staal houdt zijn diepe blauw. Een bloem die alleen maar mooier wordt.",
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
        images: ["/images/proces/tulp/tulp-01.jpg"],
      },
      {
        caption: "Elk blad wordt met de hand afgetekend en uit het staal gesneden.",
        images: ["/images/proces/tulp/tulp-02.jpg"],
      },
      {
        caption:
          "Stuk voor stuk worden de blaadjes uit de plaat bevrijd en in vorm gehamerd.",
        images: ["/images/proces/tulp/tulp-03.jpg", "/images/proces/tulp/tulp-04.jpg"],
      },
      {
        caption:
          "De koperen stelen worden op maat gemaakt, ingesneden en met de hand gebogen.",
        images: ["/images/proces/tulp/tulp-05.jpg", "/images/proces/tulp/tulp-06.jpg"],
      },
      {
        caption: "Uit koper groeien de bladeren.",
        images: ["/images/proces/tulp/tulp-07.jpg"],
      },
      {
        caption: "De blaadjes worden rond het hart gelast tot één bloem.",
        images: ["/images/proces/tulp/tulp-08.jpg"],
      },
      {
        caption: "De eerste tulp staat, en bloem voor bloem groeit het boeket.",
        images: ["/images/proces/tulp/tulp-09.jpg", "/images/proces/tulp/tulp-10.jpg"],
      },
      {
        caption:
          "Tot slot wordt elk oppervlak met de borstel opgeschuurd tot het zacht oplicht.",
        images: ["/images/proces/tulp/tulp-11.jpg"],
      },
      {
        caption: "Het eindresultaat: een boeket dat nooit verwelkt.",
        images: ["/images/proces/tulp/tulp-12.jpg"],
      },
    ],
  },
  {
    id: "stalen-zonnebloem",
    title: "Stalen Zonnebloem",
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
    id: "blauwe-waterlelies",
    title: "Blauwe Waterlelies",
    category: "bloemen",
    description:
      "De Egyptenaren geloofden dat de zon uit een bloem werd geboren. De blauwe waterlelie, Nymphaea caerulea, opgekomen uit het donkere oerwater. De bloem kwam uit de modder en bloeide zuiver op, een teken van groei en verlichting. Ze opent bij zonsopgang en sluit bij zonsondergang, elke dag opnieuw. Zo werd ze de bloem van Ra, de Egyptische zonnegod die elke ochtend opnieuw geboren wordt. Deze twee blauwe waterlelies zijn gemaakt van hergebruikte materialen die een tweede leven kregen. De bladeren zijn van rood koper, de bloemen van RVS en de harten van messing. Alles met de hand gemaakt.",
    imageSrc: "/images/portfolio/blauwe-waterlelies.jpg",
    featured: false,
    cardPosition: "44% 50%",
    dimensions: "80 × 40 cm",
    material: "Rood koper, RVS, messing",
    images: [
      "/images/portfolio/blauwe-waterlelies.jpg",
      "/images/portfolio/blauwe-waterlelies-2.jpg",
    ],
    process: [
      {
        caption: "Een afgedankte boiler wordt opengeslepen.",
        images: ["/images/proces/blauwe-waterlelies/stap-1.jpg"],
      },
      {
        caption: "Onder het omhulsel zit een ketel van rood koper.",
        images: ["/images/proces/blauwe-waterlelies/stap-2.jpg"],
      },
      {
        caption: "Het koper gaat door de wals en wordt weer vlak.",
        images: ["/images/proces/blauwe-waterlelies/stap-3.jpg"],
      },
      {
        caption: "Het blad wordt afgetekend en uitgeknipt.",
        images: ["/images/proces/blauwe-waterlelies/stap-4.jpg"],
      },
      {
        caption: "Met de hamer krijgt het blad zijn golving.",
        images: ["/images/proces/blauwe-waterlelies/stap-5.jpg"],
      },
      {
        caption:
          "Het koperen blad met zijn inkeping, met daarnaast de RVS-lagen voor de bloem.",
        images: ["/images/proces/blauwe-waterlelies/stap-6.jpg"],
      },
      {
        caption: "De eerste lelie op haar blad, het RVS nog blank.",
        images: ["/images/proces/blauwe-waterlelies/stap-7.jpg"],
      },
    ],
  },
  {
    id: "het-lint",
    title: "Het Lint",
    category: "sculpturen",
    description:
      "Bijna iedereen kent wel iemand. Een ouder, een partner, een kind, een vriend. Of misschien ben jij het zelf.\n\nElke kleur in dit lint staat voor een andere vorm van kanker. Ik heb ze bewust samengebracht in één stuk, omdat geen enkele vorm minder zwaar is dan de andere. Een teken van steun, herinnering en hoop dat blijft.\n\nOp de Nock Nock art fair in Amsterdam (4–7 maart 2027) gaat dit lint naar de hoogste bieder. Elke euro gaat rechtstreeks naar KWF Kankerbestrijding, voor onderzoek en betere zorg. Een officiële actiepagina volgt binnenkort, zodat je ook zelf kunt bieden of doneren.",
    imageSrc: "/images/portfolio/het-lint.jpg",
    featured: false,
    isNew: true,
    gridSize: "tall",
    material: "Staal",
    auction: {
      status: "Veiling t.b.v. KWF · Nock Nock art fair, 4–7 maart 2027",
      chip: "Veiling · KWF",
      url: "",
    },
    images: ["/images/portfolio/het-lint.jpg"],
  },
  {
    id: "paua",
    title: "Paua",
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
        images: ["/images/proces/paua/stap-1.jpg"],
      },
      {
        caption:
          "Losse banden RVS, gebogen en geschikt tot de contour van de schelp.",
        images: ["/images/proces/paua/stap-2.jpg"],
      },
      {
        caption: "Paneel voor paneel aan elkaar gehecht, las voor las.",
        images: ["/images/proces/paua/stap-3.jpg"],
      },
      {
        caption:
          "De geribde zijde krijgt vorm — met de karakteristieke rij ademgaten.",
        images: ["/images/proces/paua/stap-4.jpg"],
      },
      {
        caption:
          "Met de vlam in het RVS gebrand: aanloopkleuren, zoals de oceaan zijn kleuren in de schelp legde.",
        images: ["/images/proces/paua/stap-5.jpg"],
      },
    ],
  },
  {
    id: "honda-zwaan",
    title: "Honda Zwaan",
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

export function getPortfolioItemBySlug(slug: string): PortfolioItem | undefined {
  return portfolioItems.find((item) => item.id === slug);
}

export function getAllPortfolioSlugs(): string[] {
  return portfolioItems.map((item) => item.id);
}
