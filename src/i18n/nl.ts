// Nederlandse woordenlijst: de bron. `en.ts` moet exact dezelfde vorm hebben (type Dictionary),
// dus een ontbrekende Engelse tekst is een buildfout. Teksten van werken staan in data/portfolio.ts,
// het bericht van Gijs in data/announcement.ts.

/** Vaste lijst: de Engelse lijst moet even lang zijn. */
export function tuple<T extends unknown[]>(...items: T): T {
  return items;
}

export const nl = {
  site: {
    defaultTitle: "Gijzerwerken — Upcycled Metaalkunst uit Schiedam",
    description:
      "Gijzerwerken maakt unieke sculpturen, metalen bloemen en maatwerk meubels van gerecycled staal en koper. Handgemaakt door Gijs Gonlag in Schiedam.",
    keywords: tuple(
      "metaalkunst",
      "upcycled kunst",
      "stalen sculpturen",
      "metalen bloemen",
      "koperen tulpen",
      "cortenstaal",
      "maatwerk meubels",
      "smeedwerk",
      "Schiedam",
      "Gijs Gonlag",
      "Gijzerwerken",
      "industrieel design",
      "metaalbewerking",
      "handgemaakt",
      "recycled metaal",
    ),
    ogDescription: "Sculpturen, bloemen en maatwerk van oud ijzer door Gijs Gonlag uit Schiedam",
    ogImage: "/og-image.png",
    ogImageAlt: "Gijzerwerken — Upcycled Metaalkunst door Gijs Gonlag",
    businessDescription:
      "Upcycled metaalkunst, sculpturen, metalen bloemen en maatwerk meubels door Gijs Gonlag",
    logoAlt: "Gijzerwerken - Upcycled Metaalkunst Logo",
    skipToContent: "Naar de inhoud",
  },
  nav: {
    portfolio: "Portfolio",
    about: "Over Gijs",
    process: "Het proces",
    contact: "Contact",
    openMenu: "Menu openen",
    closeMenu: "Menu sluiten",
    language: "Taal",
  },
  home: {
    metaTitle: "Gijzerwerken — Upcycled Metaalkunst uit Schiedam",
    metaDescription:
      "Sculpturen, metalen bloemen en maatwerk meubels van gerecycled staal en koper. Handgemaakt door Gijs Gonlag in Schiedam — van schroot tot kunstwerk.",
    ogTitle: "Gijzerwerken — Upcycled Metaalkunst uit Schiedam",
    ogDescription: "Sculpturen, bloemen en maatwerk van oud ijzer door Gijs Gonlag uit Schiedam",
    ogImageAlt: "Gijzerwerken — Upcycled Metaalkunst door Gijs Gonlag",
    subtitle: "Upcycled metaalkunst uit Schiedam",
  },
  portfolio: {
    metaTitle: "Portfolio",
    metaDescription:
      "Het portfolio van Gijzerwerken: handgemaakte stalen sculpturen, koperen tulpen, cortenstaal rozen, industriële meubels en maatwerk smeedwerk uit Schiedam.",
    ogTitle: "Portfolio | Gijzerwerken",
    ogDescription: "Upcycled metaalkunst uit Schiedam. Sculpturen, bloemen en maatwerk.",
    ogImageAlt: "Portfolio Gijzerwerken — Upcycled Metaalkunst",
    galleryName: "Portfolio Gijzerwerken",
    galleryDescription: "Handgemaakte metaalkunst, sculpturen en maatwerk meubels",
    heading: "Portfolio",
    subtitle: "Oud metaal dat voor altijd blijft leven",
    filterAll: "Alles",
    categories: {
      sculpturen: "Sculpturen",
      bloemen: "Bloemen",
      maatwerk: "Maatwerk",
    },
    quote: "Elk stuk oud ijzer heeft een verhaal — ik geef het een nieuw hoofdstuk",
    newestWork: "Nieuwste werk",
    viewDetails: "Bekijk details",
    sold: "Verkocht",
    newBadge: "Nieuw",
    bidOrDonate: "Bied mee of doneer",
    openInLightbox: (title: string) => `Open ${title} in lightbox`,
    openPhotoOf: (n: number, title: string) => `Open foto ${n} van ${title}`,
    viewLarge: (title: string) => `Bekijk ${title} in groot formaat`,
  },
  film: {
    title: "In de werkplaats van Gijs",
    description:
      "Metaalkunstenaar Gijs Gonlag uit Schiedam laat zien hoe hij van gerecycled koper en staal bloemen en sculpturen maakt.",
    label: (title: string) => `Film: ${title}`,
    soundOn: "Geluid aan",
    soundOff: "Geluid uit",
    pause: "Pauzeren",
    play: "Afspelen",
    fullscreen: "Groot beeld",
    playFilm: "Speel de film af",
    playAgain: "Speel opnieuw af",
  },
  lightbox: {
    close: "Sluiten",
    prevPhoto: "Vorige foto",
    nextPhoto: "Volgende foto",
    photoOf: (i: number, n: number) => `Foto ${i} van ${n}`,
    thumbAlt: (title: string, i: number) => `${title} - foto ${i}`,
    photoCount: (i: number, n: number) => `Foto ${i} / ${n}`,
    prevWork: "Vorig werk",
    nextWork: "Volgend werk",
    viewWork: "Bekijk dit werk",
    dialog: (title: string) => `Foto's van ${title}`,
  },
  loupe: {
    label: "Vergrootglas",
  },
  detail: {
    back: "← Terug naar portfolio",
    photoAlt: (title: string, i: number, n: number) => `${title} — foto ${i} van ${n}`,
    showPhoto: (i: number) => `Toon foto ${i}`,
    material: "Materiaal",
    dimensions: "Afmetingen",
    bidOrDonate: "Bied mee of doneer →",
    soldText: "Dit werk is verkocht — maar Gijs maakt graag een vergelijkbaar stuk op maat.",
    soldCta: "Informeer naar de mogelijkheden →",
    cta: "Interesse? Neem contact op →",
    auctionCta: (title: string) => `Vraag over ${title}? Neem contact op →`,
    moreWork: "Meer werk",
    makingProcess: "Het maakproces",
    stepPhotoAlt: (caption: string, i: number) => `${caption} — foto ${i}`,
    metaTitle: (title: string, category: string) => `${title} — ${category}`,
    fallbackDescription: (title: string, category: string) =>
      `${title}: ${category} van gerecycled metaal door Gijs Gonlag, metaalkunstenaar uit Schiedam.`,
  },
  about: {
    metaTitle: "Over Gijs Gonlag",
    metaDescription:
      "Leer Gijs Gonlag kennen: metaalkunstenaar en ambachtsman uit Schiedam. Van oud ijzer tot kunstwerk — elk stuk vertelt een verhaal.",
    ogTitle: "Over Gijs Gonlag | Gijzerwerken",
    ogDescription: "Het verhaal van Gijs Gonlag, metaalkunstenaar uit Schiedam.",
    ogImageAlt: "Gijs Gonlag — Metaalkunstenaar uit Schiedam",
    heroAlt:
      "Gijs Gonlag lacht in zijn werkplaats, met achter hem het stalen lint, koperen waterlelies en metalen tulpen",
    role: "Metaalkunstenaar — Schiedam",
    storyHeading: "Het verhaal",
    story: tuple(
      "Ik maak bloemen en planten van gerecycled metaal. Met mijn werk wil ik laten zien dat je van oud metaal de meest kwetsbare vormen uit de natuur kunt maken. Metaal en natuur zijn twee werelden die normaal ver uit elkaar liggen. Met de juiste bewerking en veel geduld breng ik ze samen. Juist die uitdaging vind ik het mooiste aan mijn werk.",
      "Ik ben altijd met mijn handen bezig geweest. In mijn vrije tijd maakte ik meubels van staal en hout. In 2024 zegde ik mijn baan op en ging ik op reis door Australië en Nieuw-Zeeland. Daar maakte ik mijn eerste bloemen van metaal, en ik kwam terug met een passie.",
      "Bij mijn ouders stond de tuin vol bloemen en planten, en dat vond ik altijd al mooi. Nu haal ik mijn inspiratie uit mijn reizen en de natuur om me heen. Zo groeit stap voor stap mijn eigen botanische tuin van metaal.",
    ),
    marketAlt: "Gijs Gonlag bij zijn marktkraam",
    beganHeading: "Waar het begon",
    beganText:
      "Op de markt, tussen mijn houten meubels en dieren van oud metaal. Een van de beginpunten van Gijzerwerken.",
    workshopHeading: "De werkplaats",
    workshopAlts: tuple(
      "Gijs haalt een plaat koper door de wals",
      "Gijs knipt een blad uit een plaat koper",
      "Gijs werkt aan een koperen blad op de lastafel",
      "Een metalen tulp op de werkbank, met gereedschap aan de wand",
    ),
    seeProcess: "Bekijk het proces",
    factActiveSince: "Actief sinds",
    factHandmade: "Handgemaakt",
    factRecycled: "Gerecycled materiaal",
    instagram: "Volg het proces op Instagram",
  },
  process: {
    metaTitle: "Het proces",
    metaDescription:
      "Ontdek hoe Gijzerwerken werkt: van inspiratie en materiaal verzamelen tot smeden, lassen en het eindresultaat. Elk stuk is uniek handgemaakt.",
    ogTitle: "Het proces | Gijzerwerken",
    ogDescription: "Van rauw materiaal tot kunstwerk — het ambachtelijke proces achter Gijzerwerken.",
    ogImageAlt: "Het ambachtelijke proces van Gijzerwerken",
    heading: "Het proces",
    intro: "Van rauw materiaal tot kunstwerk — elke stap met de hand",
    steps: tuple(
      {
        title: "Inspiratie & ontwerp",
        imageAlt: "Een echte paua-schelp uit Nieuw-Zeeland, de inspiratie voor een sculptuur",
        description:
          "Elk project begint met een idee — soms van een klant, soms van een toevallige vondst op de sloop. Gijs schetst het ontwerp op papier, bepaalt de verhoudingen en kiest welke materialen het verhaal het beste vertellen.",
      },
      {
        title: "Materiaal verzamelen",
        imageAlt: "De roodkoperen ketel uit een afgedankte boiler, met Gijs ernaast",
        description:
          "Op zoek naar het juiste materiaal bezoekt Gijs sloopterreinen, recyclingbedrijven en oude fabrieken. Elk stuk metaal heeft een eigen karakter — roestpatronen, buigingen en texturen die het verhaal van het kunstwerk vormen.",
      },
      {
        title: "Vormen & lassen",
        imageAlt: "Gijs slijpt een oude boiler open terwijl de vonken eraf vliegen",
        description:
          "Met slijptol, pers en lasapparaat worden de losse onderdelen samengevoegd tot een geheel. Dit is waar het echte vakwerk zit: millimeter voor millimeter wordt het ontwerp werkelijkheid. Elke las wordt met de hand gezet.",
      },
      {
        title: "Afwerking & patina",
        imageAlt: "Kleuren die met de vlam in het RVS van de Paua zijn gebrand",
        description:
          "Na het vormen volgt de afwerking. Sommige stukken worden gepolijst voor een strak resultaat, andere worden bewust ruw gelaten of behandeld met een patina. De afwerking bepaalt het karakter — industrieel, elegant of verweerd.",
      },
      {
        title: "Het eindresultaat",
        imageAlt: "Musa Basjoo: een koperen bananenplant in een oude melkbus",
        description:
          "Na dagen of weken werk staat het kunstwerk er. Klaar om een plek te krijgen in een huis, tuin of openbare ruimte. Elk stuk is uniek, volledig met de hand gemaakt, en vertelt het verhaal van het materiaal waaruit het is geboren.",
      },
    ),
    ctaHeading: "Eigen idee?",
    cta: "Neem contact op",
  },
  contact: {
    metaTitle: "Contact",
    metaDescription:
      "Neem contact op met Gijzerwerken voor maatwerk metaalkunst, sculpturen of meubels. Gevestigd in Schiedam, werkzaam door heel Nederland.",
    ogTitle: "Contact | Gijzerwerken",
    ogDescription: "Neem contact op voor maatwerk of een bezoek aan de werkplaats.",
    ogImageAlt: "Contact opnemen met Gijzerwerken in Schiedam",
    heading: "Contact",
    intro: "Neem gerust contact op — Gijs denkt graag mee",
    location: "Locatie",
    locationValue: "Schiedam, Zuid-Holland",
    locationSub: "Op afspraak te bezoeken",
    email: "E-mail",
    marketAlt: "Gijs bij zijn marktkraam met al zijn werk",
    questionAbout: (piece: string) => `Ik heb een vraag over: ${piece}`,
    form: {
      name: "Naam",
      namePlaceholder: "Je naam",
      email: "E-mailadres",
      emailPlaceholder: "je@email.nl",
      phone: "Telefoon",
      optional: "(optioneel)",
      phonePlaceholder: "06 - 1234 5678",
      subject: "Onderwerp",
      // Sleutels = de vaste Nederlandse onderwerpen die Gijs in zijn mail ziet (zie ContactForm).
      subjects: {
        maatwerk: "Maatwerkaanvraag",
        kunstwerk: "Vraag over een kunstwerk",
        samenwerking: "Samenwerking",
        overig: "Overig",
      },
      message: "Bericht",
      messagePlaceholder: "Waar kan Gijs je mee helpen?",
      errorName: "Vul je naam in (minimaal 2 tekens)",
      errorEmail: "Vul een geldig e-mailadres in",
      errorMessage: "Bericht moet minimaal 10 tekens bevatten",
      sentHeading: "Bericht verzonden!",
      sentText: "Bedankt! Gijs neemt zo snel mogelijk contact op.",
      sendAnother: "Nog een bericht sturen",
      failed: "Er ging iets mis. Probeer het opnieuw of stuur een mail naar",
      sending: "Verzenden…",
      submit: "Verstuur bericht",
    },
  },
  notFound: {
    metaTitle: "Pagina niet gevonden",
    heading: "Deze pagina is nog in de smederij",
    text: "Het lijkt erop dat deze pagina niet bestaat — of nog gesmeed moet worden.",
    back: "Terug naar de werkplaats",
  },
  error: {
    heading: "Er ging iets mis",
    text: "Er is een fout opgetreden bij het laden van deze pagina.",
    globalText: "Er is een onverwachte fout opgetreden.",
    retry: "Opnieuw proberen",
  },
};

export type Dictionary = typeof nl;
