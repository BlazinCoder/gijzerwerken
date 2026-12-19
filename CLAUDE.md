# Gijzerwerken.com

## Wat is dit
Portfoliowebsite voor Gijs Gonlag, metaalkunstenaar uit Schiedam. Upcycled metaalkunst: sculpturen van oud ijzer, metalen bloemen, dierensculpturen, en maatwerk staal-hout meubels.

## Tech stack
- **Frontend:** Next.js 14 (App Router, static export)
- **Taal:** TypeScript strict
- **Styling:** Tailwind CSS v3
- **Animaties:** Framer Motion
- **3D/Particles:** Three.js via @react-three/fiber v8 + @react-three/drei v9
- **Hosting:** Cloudflare Pages (static)
- **Contactformulier:** Formspree (placeholder endpoint, swap `xyzplaceholder`)
- **Geen backend, geen CMS, geen database**
- **Taal website:** Nederlands

## Deployment

### Cloudflare Pages
- **Build command:** `npm run build` (draait eerst `prebuild` = beeldvarianten met sharp, zie "Beeldvarianten")
- **Build output directory:** `out`
- **Node.js version:** 20 (`NODE_VERSION`; volgens Luke 30-11-2026)
- Push naar `main` → automatische deploy
- 404.html wordt automatisch geserved door Cloudflare Pages

### Lokaal testen
```bash
npm run build
npx serve out
```

## Design Tokens

### Kleuren (altijd dark mode, geen Tailwind dark: variants)
- `iron-900`: #0a0a0a (basis achtergrond)
- `iron-800`: #1a1a1a (footer, cards)
- `iron-700`: #2a2a2a (borders, subtiel)
- `iron-600`: #3a3a3a (hover states)
- `copper`: #c47a2a (primair accent)
- `copper-light`: #e8a849 (hover, highlights)
- `copper-dark`: #9a5f1e (shadows)
- `rust`: #8b3a2a (warm accent)
- `ember`: #e8a849 (glow effecten)
- `ember-glow`: #f5c96b (particles, licht)
- `cream`: #f5f0eb (body tekst)

### Typografie
- **Koppen:** Playfair Display (serif) via `font-playfair`
- **Body:** Inter (sans) via `font-inter`
- Beide geladen via `next/font/google` met `display: 'swap'`

### Textuur
- Noise overlay via inline SVG feTurbulence filter in CSS (geen apart bestand)

## Mappenstructuur
```
src/
├── app/
│   ├── layout.tsx            # Root layout met fonts, navbar, footer
│   ├── template.tsx          # Page transition wrapper (fade + glow)
│   ├── page.tsx              # Homepage (Hero + Uitgelicht werk)
│   ├── not-found.tsx         # Custom 404 pagina
│   ├── icon.svg              # Favicon (GG monogram)
│   ├── globals.css           # Design tokens, noise, scrollbar
│   ├── portfolio/
│   │   ├── page.tsx          # Server component met metadata
│   │   └── PortfolioContent.tsx  # Client: filters, grid, lightbox
│   ├── over/
│   │   ├── page.tsx          # Server component met metadata
│   │   └── OverContent.tsx   # Client: beeldvullende hero, verhaal + "Waar het begon", werkplaats, feiten (zie "Hero op /over")
│   ├── proces/
│   │   ├── page.tsx          # Server component met metadata
│   │   └── ProcesContent.tsx # Client: tijdlijn
│   └── contact/
│       ├── page.tsx          # Server component met metadata (JSON-LD staat in de root layout)
│       └── ContactContent.tsx # Client: formulier + info
├── components/
│   ├── layout/
│   │   ├── Navbar.tsx        # Sticky, transparant→solid+blur bij scroll
│   │   └── Footer.tsx        # Logo, Instagram, copyright
│   ├── sections/
│   │   ├── Hero.tsx          # Homepage-hero (100svh): logo, vonken, ademende gloed; hover alleen met muis
│   │   ├── FeaturedWork.tsx  # Uitgelicht werk sectie (homepage)
│   │   ├── MaakProces.tsx    # Scroll-gekoppeld maakproces-verhaal op detailpagina (optioneel per item)
│   │   ├── NewestWork.tsx    # Spotlight "Nieuwste werk" op /portfolio (het item met isNew)
│   │   ├── WerkplaatsFilm.tsx # Filmvak op /portfolio: de film start vanzelf zonder geluid (zie "Film op /portfolio")
│   │   └── Announcement.tsx  # Bericht van Gijs op /portfolio, verdwijnt vanzelf (data/announcement.ts)
│   ├── ui/
│   │   ├── PageTransition.tsx # Fade-in + copper glow overlay
│   │   ├── PortfolioCard.tsx # Card met 3D tilt, hover overlay
│   │   ├── Lightbox.tsx      # Fullscreen viewer met keyboard nav (portal naar body)
│   │   ├── Loupe.tsx         # Opt-in vergrootglas (2×/3×) voor detailpagina + Lightbox
│   │   ├── SectionHeader.tsx # Herbruikbare sectie-titel met copper underline
│   │   ├── AnimatedCounter.tsx # Eindwaarde in de HTML; telt pas op als hij bij het laden buiten beeld stond
│   │   ├── ResponsivePicture.tsx # <picture> met WebP-srcset rond een bestaande <img>; manifest via env
│   │   ├── ParallaxImage.tsx # Gradient placeholder met parallax
│   │   └── ContactForm.tsx   # Formulier met validatie, Formspree submit
│   └── three/
│       ├── SparkParticles.tsx # R3F: ambient 3 lagen (90) + burst-pool vanuit het logo, delta-tijd, ronde vonken
│       ├── HeroEmbers.tsx    # CSS: 12 vonkjes rond het logo (touch) / 7 statische gloeipunten (reduced motion)
│       └── ForgeSparks.tsx   # CSS-vonken op de achtergrond van alle pagina's (vaste seed)
├── data/
│   ├── portfolio.ts          # PortfolioItem type + demo data + categorieën
│   ├── announcement.ts       # Bericht van Gijs: kop, tekst en einddatum (`hideFrom`)
│   └── image-variants.json   # GEGENEREERD (gitignored): manifest van de beeldvarianten
└── public/
    ├── robots.txt
    ├── sitemap.xml
    ├── videos/               # gijs-film.mp4 + gijs-film-720.mp4 (filmvak), proces/<werk>/ (maakproces); elk bestand < 25 MiB
    ├── images/video/         # beelden van het filmvak: gijs-film-start.jpg (poster), gijs-film-poster.jpg (eindscherm + JSON-LD)
    └── varianten/            # GEGENEREERD (gitignored): WebP-varianten, spiegelt de paden onder public/
scripts/
├── generate-image-variants.mjs # prebuild/predev: JPG → WebP-varianten + manifest
└── convert-over-hero.mjs       # eenmalig: de twee hero-foto's van /over uit het origineel (sharp)
```

## Conventies
- Componenten: PascalCase, functioneel, geen class components
- Imports: `@/*` alias (naar src/)
- Three.js componenten: altijd `dynamic()` met `ssr: false`
- Altijd dark mode — geen `dark:` Tailwind variants
- Body scroll lock via `body.menu-open` class (hergebruikt door Navbar + Lightbox)
- Static export: `output: 'export'` in next.config.mjs
- Portfolio data in `src/data/portfolio.ts` — single source of truth
- `useSearchParams` altijd in `Suspense` wrapper
- Alle foto-slots zijn gevuld; gradient alleen als onError fallback bij ontbrekende afbeelding
- 3D tilt via useRef + directe DOM mutatie (geen React state op mousemove)
- `next/navigation` gebruiken (niet `next/router`)
- Page metadata via server component wrappers (page.tsx = server, *Content.tsx = client)
- Alle animaties respecteren `prefers-reduced-motion`
- Vergrootglas alleen via `Loupe` (opt-in, alleen `(hover: hover) and (pointer: fine)`), nooit een loupe die bij gewoon hoveren verschijnt
- Bovenkant van een pagina met eigen kop: class `page-top` (globals.css) = `var(--navbar-h)` + 1,5rem (md: 2rem). `--navbar-h` is 89px (<sm) / 121px (≥sm) en moet meeveranderen met de navbar. Geen losse `pt-28`/`pt-32` meer
- Framer `animate` met `scale`/`x`/`y` op een element met Tailwind `-translate-*`: de translate verdwijnt (Framer zet een inline `transform`). Centreren dan via `style={{ x: "-50%", y: "-50%" }}`
- Hero-interactie alleen met een echte muis (`onPointerEnter` + `pointerType === "mouse"`): een tik op touch doet niets
- Vonken-tijd altijd in seconden (`delta` uit `useFrame`), nooit per frame
- Foto's (JPG uit `public/`) altijd via `ResponsivePicture` om de `<img>` heen, met een `sizes` die past bij de plek (zie "Beeldvarianten")

## Beeldvarianten
- **Hoe ze ontstaan:** `scripts/generate-image-variants.mjs` draait als `prebuild` (dus ook in de Cloudflare-build) en in `predev` (na `rm -rf .next`); los: `npm run images`. Het scant elke `.jpg/.jpeg/.JPG/.JPEG` onder `public/` (ook met spaties in de naam), behalve `public/varianten/` en de lokale back-upmap `public/images/portfolio/originals/`.
- **Wat het maakt:** WebP q82 (smartSubsample, EXIF-oriëntatie, ICC-profiel behouden) op 480/800/1200/1600 px breed, nooit breder dan het origineel; een stap boven 90% van de originele breedte vervalt, het origineel is dan de bovenste variant. Een bron van 2400 px of breder krijgt ook een variant van 2400 (nu alleen de liggende hero van /over, voor brede en retina-schermen). Uitvoer: `public/varianten/<pad zonder extensie>-<breedte>.webp` (`/images/portfolio/pioenroos.jpg` → `/varianten/images/portfolio/pioenroos-800.webp`). Is een WebP niet kleiner dan de JPG (al zwaar gecomprimeerde WhatsApp-foto's), dan vervalt hij en staat de originele JPG met zijn breedte in de srcset (`j` in het manifest; nu o.a. Het Lint, smoker).
- **Manifest:** `src/data/image-variants.json` = `{ "/images/…jpg": { w: [breedtes], r: breedte/hoogte, j? } }`. `next.config.mjs` leest het in als `process.env.IMAGE_VARIANTS`. Ontbreekt het (verse clone, `npx next build` zonder prebuild), dan geven typecheck en build alleen een waarschuwing en rendert `ResponsivePicture` de kale `<img>`.
- **Controle:** het script stopt de build (exit 1) als een JPG na afloop niet al zijn varianten heeft, of als twee bronnen op dezelfde variantnaam uitkomen (`a.jpg` + `a.JPG`).
- **Varianten en manifest staan in `.gitignore`**: niet committen, ze worden bij elke build opnieuw gemaakt (~12 s voor alles; lokaal incrementeel). Originele JPG's blijven de fallback én de OG-images.
- **`ResponsivePicture`:** `<picture class="contents">` + `<source type="image/webp" srcSet sizes>` rond de bestaande img, die zijn JPG-src, alt, loading, onError, ref en crops houdt. In `AnimatePresence` de `key` op `ResponsivePicture` zetten. **Valkuil:** met w-descriptors wordt de intrinsieke breedte van de img gelijk aan `sizes` — bij `w-auto`/`h-auto` (spotlight, Lightbox) moet `sizes` ≥ de weergavebreedte zijn, of gebruik `largest` (Lightbox: grootste variant zonder descriptor). Rastertegels rekenen `sizes` uit de celmaat én de beeldverhouding (`tileSizes` in PortfolioContent), want bij object-cover heeft een liggende foto in een hoge cel hoogte × r aan breedte nodig.
- **Vergrootglas** gebruikt de originele JPG (`img.src`), niet `currentSrc`: een kleine variant wordt wazig bij 2×/3×. Laadt pas als de zoommodus aan gaat.
- **Nieuw werk toevoegen:** JPG in `public/images/…` zetten zoals altijd (langste zijde ≤ 1600 px) en in `portfolio.ts` verwijzen. Verder niets: de build maakt de varianten. Lokaal zie je ze na `npm run dev` of `npm run images`. Een nieuwe plek waar foto's getoond worden: `ResponsivePicture` eromheen met een passende `sizes`.

## Film op /portfolio
- **Volgorde op /portfolio:** titel, ondertitel, filmvak, bericht van Gijs, "Nieuwste werk" (spotlight), filters, grid.
- **Bestanden:** `public/videos/gijs-film.mp4` (1920×1080, 1:41, met geluid, 20,8 MB; desktop) en `public/videos/gijs-film-720.mp4` (1280×720, 11,4 MB; telefoons). In `public/images/video/`: `gijs-film-start.jpg` (eerste beeld, de `poster` van de video) en `gijs-film-poster.jpg` (1280×720: eindscherm én `thumbnailUrl` in de JSON-LD; wordt pas aan het einde van de film geladen). Gewoon in git, geen LFS. De Engelse ondertitels staan vast in het beeld, middenonder (gemeten: 23%–77% van de breedte).
- **Grens van 25 MiB:** Cloudflare Pages weigert elk bestand boven 25 MiB (26.214.400 bytes). De grote film zit daar met 19,9 MiB onder. Nooit het origineel (242 MB) in de repo zetten; een nieuwe versie eerst kleiner encoderen, H.264 + AAC, met de index vooraan (`-movflags +faststart`).
- **Component:** `src/components/sections/WerkplaatsFilm.tsx` (client), in `PortfolioContent.tsx` direct onder de paginakop. De film start vanzelf zonder geluid, herhaalt niet, en er is geen loop, titel over het beeld, groei-animatie of "Sluiten" meer (dat was de eerste versie, tag `checkpoint-voor-film-autoplay`).
  - **Vorm:** altijd 16:9, afgeronde hoeken, dunne koperen rand. Breedte via `.film-frame` in `globals.css`: onder md de volle container, vanaf md `min(100%, max(640px, (100svh − navbar − 192px) × 16/9))`, gecentreerd, zodat de hele film bij het laden in beeld past. De 192px = 168px paginakop boven het vak + 24px lucht eronder (het vak begint op 289px); verandert de paginakop, meet dan opnieuw.
  - **Video:** één `<video muted playsInline preload="metadata">` met `gijs-film-start.jpg` als poster, zonder `loop` en zonder `autoPlay`. Twee `<source>`s: eerst de 720p met `media="(max-width: 767px)"`, dan de 1080p. De browser kiest bij het laden; een telefoon haalt alleen de 720p op, desktop alleen de 1080p.
  - **Schermen (`screen`):** `pending` (mag vanzelf starten, speelt nog niet: geen knoppen), `film` (gestart: drie kleine knoppen), `start` (vanzelf starten mag niet: poster + grote knop "Speel de film af"), `end` (afgelopen: donkere eindposter + "Speel opnieuw af").
  - **Starten:** een effect zet `muted = true`; de IntersectionObserver roept `play()` aan zodra minstens een kwart van het vak in beeld is. `start` komt alleen bij `prefers-reduced-motion`, `navigator.connection.saveData`, of als de eerste `play()` faalt met `NotAllowedError` (iOS-energiebesparing). Een `AbortError` is geen weigering. Zolang `start` of `end` staat, doet de observer niets: de film start dan nooit vanzelf.
  - **Knoppen** (alleen in `film`, altijd zichtbaar, 44×44 px, in de hoeken zodat ze nooit over de ondertitels staan): rechtsboven geluid ("Geluid aan" als opvallende knop in copper-light zolang het geluid uit staat, daarna een rond icoon met aria-label "Geluid uit"), linksonder pauzeren/afspelen, rechtsonder groot beeld. Een klik op het beeld pauzeert of speelt af. De knoppen volgen de echte video-events (`play`, `pause`, `volumechange`, `ended`).
  - **Geluid:** "Geluid aan", "Speel de film af" en "Speel opnieuw af" zetten het geluid aan en roepen `play()` direct in de klik-handler aan (anders geeft iOS geen geluid). "Geluid aan" speelt door waar de film is, ook vanuit pauze; "Speel opnieuw af" begint bij 0.
  - **Uit beeld:** met het geluid uit pauzeert de film en speelt hij verder als hij weer in beeld komt; met het geluid aan speelt hij door.
  - **Eigen pauze (`userPausedRef`):** onze knop, een klik op het beeld, of de standaardbediening in groot beeld. Daarna hervat niets vanzelf (niet bij scrollen, niet bij terugkomst op het tabblad). Géén eigen pauze: de observer (`expectedPauseRef`), het einde van de film, een pauze terwijl het tabblad verborgen is of binnen 500 ms rond het verbergen/tonen, en de pauze die iOS geeft binnen 500 ms rond het verlaten van groot beeld. Die vensters van 500 ms gelden alleen voor pauzes die níet van onze eigen knop of een klik op het beeld komen (`explicitPauseRef`): zo'n pauze is altijd een eigen pauze. Na een tab- of app-wissel speelt de film verder als hij daarvoor speelde en nog in beeld is (in groot beeld ook: `browserPausedRef`).
  - **Focus:** de geluidsknop is één `<button>` die van uiterlijk wisselt, zodat de focus blijft staan. Wisselt het scherm (start/einde ↔ film) terwijl de focus in het vak stond, dan gaat hij naar de knop die er dan staat.
  - **Groot beeld:** `requestFullscreen()` op de video, op iPhone `webkitEnterFullscreen()`. `controls` staat alleen in groot beeld aan; een klik op het beeld doet daar zelf niets (de standaardbediening pauzeert al, anders telt hij dubbel). Escape wordt door de browser afgehandeld; er is geen eigen Escape-logica meer.
  - **Einde:** groot beeld uit, `gijs-film-poster.jpg` (via `ResponsivePicture`) met een donkere laag en "Speel opnieuw af".
  - **Niet gebruiken voor dit vak:** Framer Motion, `transform`, `will-change`, portal, `position: fixed` (iOS-stacking rond de navbar). Geen nieuwe dependencies.
- **Witruimte:** het spotlight-blok heeft zelf 32/40 px bovenruimte. Filmvak en bericht hebben daarom elk 8/16 px ondermarge en het bericht 32/40 px bovenruimte: overal 40 px (mobiel) / 56 px (md+) zichtbaar, ook tussen filmvak en "Nieuwste werk" als het bericht weg is.
- **Bericht van Gijs:** tekst en einddatum in `src/data/announcement.ts` (`heading`, `text`, `hideFrom`); weergave in `src/components/sections/Announcement.tsx`. Het blok staat altijd in de HTML (static export) en verdwijnt in de browser vanaf `hideFrom` (nu `2027-03-08T00:00:00+01:00`, de dag na Nock Nock Art Fair). De eerste render is altijd "tonen", dus geen hydration-fout. Ander bericht = alleen het databestand aanpassen.
- **Testen:** de Chromium van Playwright speelt geen H.264; test video met `chromium.launch({ channel: "chrome" })`. De lokale server moet Range-verzoeken (206) aankunnen.
- **Na een deploy:** `curl -s -o /dev/null -D - -H "Range: bytes=0-1" https://gijzerwerken.com/videos/gijs-film.mp4` (en `gijs-film-720.mp4`) moet 206 met `content-range` geven; bij 200 kan Safari de video weigeren. Dan niets zelf in Cloudflare wijzigen, eerst aan Luke voorleggen.

## Hero op /over
- **Volgorde op /over:** hero met foto, "Het Verhaal", blok "Waar het begon", "De Werkplaats", feiten, Instagram.
- **Foto's:** `public/images/portfolio/gijs-werkplaats.jpg` (2400×1350, liggend, vanaf md) en `gijs-werkplaats-mobiel.jpg` (1200×1500, staande uitsnede, mobiel). Beide JPG q84 zonder EXIF, gemaakt met `node scripts/convert-over-hero.mjs [pad naar het origineel]` uit het origineel van 3840×2160 (staat niet in de repo). De staande uitsnede is 1728×2160 vanaf x=307. De WebP-varianten maakt de build.
- **`<picture>` in `OverContent.tsx`:** vier bronnen op volgorde: mobiel WebP (`media="(max-width: 767.98px) and (orientation: portrait)"`, constante `HERO_TALL_MEDIA`), mobiel JPG, liggend WebP, en de `<img>` met de liggende JPG. Een staande telefoon haalt alleen de staande uitsnede op, desktop en een gekantelde telefoon alleen de liggende foto. De voorwaarde is het spiegelbeeld van de media query bij `.over-hero` in `globals.css` (`(min-width: 768px), (orientation: landscape)`): verander ze samen. Niet lazy, `fetchPriority="high"`. Hier geen `ResponsivePicture`: die kent maar één bron.
- **Maten (`.over-hero…` in `globals.css`):** volle schermbreedte, direct onder de navbar (`margin-top: var(--navbar-h)`, dus niet erachter). Staande telefoon: verhouding 4:5, hooguit `100svh − navbar`. Vanaf md, en onder md in liggende stand: hoogte `clamp(480px, 100svh − navbar, max(900px, 41vw))` (`--over-h`); de 41vw werkt vanaf ±2200px breed (1050px bij 2560), anders zakt het GG-logo op zeer brede schermen onder de naam. Altijd `object-fit: cover`. (Een gekantelde telefoon kreeg met het 4:5-vak een strook van ±250px met de naam over het gezicht; daarom de liggende foto op 480px hoogte, met de tekst gecentreerd.)
- **Plek van de foto (`object-position`), drie gevallen:** standaard `50% 22%`. Staande tablet (vanaf md, `orientation: portrait`): `18% 22%`; de foto wordt daar in de breedte bijgesneden en 18% zet het gezicht ongeveer in het midden (41–43% van de breedte) met het haar in beeld. Breed en laag venster (vanaf md, `min-aspect-ratio: 2/1`, minstens 500px hoog zodat een gekantelde telefoon erbuiten valt): verticaal 36%, zodat het logo boven de naam blijft; dat staat er als lengte, `50% calc(-1 × --over-cut)`, met `--over-cut = max(0, min(36% van wat er overschiet, 8,4vw))`. De grens van 8,4vw houdt het haar in beeld (het begint op 9vw van de fotohoogte) op zeer lage vensters.
- **Rekenwaarden op `.over-hero`** (custom properties, de foto en de naam erven ze): `--over-vh` (100vh, 100svh via `@supports`), `--over-h` (hoogte van de hero), `--over-cut` (wat er boven de hero van de foto wegvalt), `--over-name-h` (13% van de schermhoogte, tot en met 800px hoogte 11%).
- **Verloop (`.over-hero-fade`):** van onder naar boven in de paginakleur `#0a0a0a`: 100% op 0, 93% op 13%, 62% op 27%, 16% op 46%, 0 op 60%; bovenaan 45% → 0 over de eerste 14%. Daardoor is er geen zichtbare rand tussen foto en pagina.
- **Tekst in het beeld:** h1 "Gijs Gonlag" (`.over-hero-title`, Playfair, regelhoogte 1) en daaronder "Metaalkunstenaar — Schiedam" in copper-light; de losse koperen streep is hier weg. Mobiel gecentreerd. Vanaf md links, uitgelijnd met het zichtbare logo in de navbar: `md:pl-[52px]` = 24px containerrand + 28px doorzichtige rand in `logo-white.png` bij `h-20`. Verandert het logo of zijn hoogte, meet dan opnieuw.
- **Lettergrootte van de naam:** `clamp(50px, min(7.4vw, 13svh), 112px)`; bij een schermhoogte tot en met 800px `11svh` in plaats van `13svh`. Vanaf md komt daar op elke hoogte een derde grens bij, `max(60px, (--over-h − 35,72vw + --over-cut − 66px) × 0,857)`: de naam moet onder het GG-logo op de hoodie passen en wordt daarvoor kleiner, tot minimaal 60px (bij 60px blijft hij tot ±1650px breed links van het logo). Op gangbare schermen doet die grens niets. De som staat als commentaar in `globals.css`; hij hangt af van de plek van het logo in de foto (onderkant op 63,5% van de hoogte), `--over-cut` en de 64px onder de naam (ondertitel + `md:pb-8`). Verandert een van die drie, reken hem dan opnieuw uit.
- **Zoom:** eenmalige CSS-animatie op de foto, schaal 1,06 → 1 in 2,6 s, uit bij `prefers-reduced-motion`. Daarna staat er geen `transform` meer op. Niet gebruiken voor deze hero: Framer Motion, parallax, een blijvende `transform` of `will-change` (iOS-stacking rond de navbar).
- **Witruimte:** "Het Verhaal" begint 72px (mobiel 44px) onder de hero (`pt-11 md:pt-[72px]` op de sectie).
- **"Waar het begon":** een `<figure>` met `<figcaption>` onderaan de sectie "Het Verhaal", 64px (mobiel 32px) onder de laatste alinea. De foto is de vroegere hoofdfoto `gijs-marktkraam.jpg` (bestand ongewijzigd, ook in gebruik op /contact) in dezelfde staande 3:4-uitsnede als vroeger (`object-cover`, midden), hooguit 552px breed, lazy. Vanaf md staat het bijschrift rechts van de foto, onderaan uitgelijnd, 272px breed met 40px ertussen, samen gecentreerd; mobiel eronder. Bijschrift: koperen streep, kop in Playfair (30px, mobiel 26px), tekst in Inter 15px.
- **Gemeten in Chrome** (Playfair geladen, 35 formaten: telefoons staand 320×568 t/m 390×844 en gekanteld 568×320 t/m 932×430, tablets 768×1024, 820×1180, 1024×1366, laptops 1280×600 t/m 1920×1080, breed en laag 1680×760, 1920×800, 1920×900, 1920×940, groot 2040×1200, 2560×1440, 3440×1440): naam en ondertitel raken gezicht en GG-logo niet, gezicht en haar staan volledig in beeld. Het meetvak is ruim (de tekstkast steekt 1/6 lettergrootte boven de letters uit), dus 1–2px vrij in de meting is op het beeld ±20px. **Krapste formaten:** 1680×760 (naam 71px), 1920×800 (61px), 1600×810 (84px), 2195×1300 (106px). **Niet op te lossen:** vensters breder dan ±2,6:1 (1920×650, 2560×800): daar past de naam nergens onder het logo en staat hij er op 60px overheen.

## SEO
- Per-pagina unieke `title` + `description` + OpenGraph tags
- Root layout: `metadataBase` voor absolute OG URL resolutie
- LocalBusiness JSON-LD in de **root layout** (precies één keer op elke pagina); homepage heeft daarnaast een `WebSite`-schema (name + url)
- `public/robots.txt` + `public/sitemap.xml` (handmatig, 28 URL's)
- Detailpagina's sturen JSON-LD `CreativeWork` uit, **geen** `Product`/`offers`/`availability` — er wordt niets via de site verkocht
- `/portfolio` stuurt naast `ImageGallery` een `VideoObject` uit (de film in het filmvak; `portfolio/page.tsx`)
- Favicon: SVG in `src/app/icon.svg`

## Besluiten (Luke)
- **/shop is verwijderd (2026-10-06).** De route, ShopCard en `data/shop.ts` staan alleen nog in de git-geschiedenis (laatste versie: tag `checkpoint-voor-ronde-1`). `/shop` geeft de 404-pagina.
- **Stem:** beschrijvingen van werken en citaten van Gijs in de ik-vorm. "Het Verhaal" en het bijschrift "Waar het begon" op /over zijn Gijs' eigen stem, dus ook ik-vorm. Overige site-teksten (Proces, Contact, UI) in de derde persoon over Gijs. "We" wordt niet gebruikt. *("We" is sinds 30-11-2026 overal weg; de rest van de derde persoon nog doorvoeren in de tekstronde.)*
- **Koppen:** Nederlandse schrijfwijze, alleen een hoofdletter aan het begin ("Het maakproces"). *(Nog doorvoeren.)*
- **Noodventiel i18n:** ontbreekt een EN-vertaling, dan toont de pagina tijdelijk de NL-tekst met `noindex`, en geeft de build een waarschuwing in plaats van een fout. *(Voor de i18n-ronde.)*
- **Aambeeld-silhouet bij hover op het hero-logo: weg** (ronde 1).

## Beslissingen log
- **2026-04-18:** R3F v8 + drei v9 gekozen (v9 vereist React 19, wij gebruiken React 18)
- **2026-04-18:** Tailwind v3 bewust (niet v4) — voorkomt CSS var() issues
- **2026-04-18:** Noise texture via inline SVG, geen apart bestand
- **2026-04-18:** Fonts met display: 'swap' voor betere performance
- **2026-04-18:** Sprint 2 — Portfolio met AnimatePresence mode="popLayout" voor filter transitions
- **2026-04-18:** Lightbox z-[60] boven Navbar z-50
- **2026-04-18:** Sprint 3 — AnimatedCounter met tabular-nums + min-width
- **2026-04-18:** Sprint 3 — ParallaxImage disabled op mobiel via matchMedia
- **2026-04-18:** Sprint 3 — Tijdlijn scroll-driven lijn via useScroll scaleY
- **2026-04-18:** Sprint 4 — Shop hergebruikt Category type uit portfolio.ts
- **2026-04-18:** Sprint 4 — ContactForm met Formspree placeholder endpoint
- **2026-04-18:** Sprint 4 — Contact page split: server component (Suspense) + client component
- **2026-04-18:** Sprint 5 — Page transitions via template.tsx (fade-in only, geen AnimatePresence exit)
- **2026-04-18:** Sprint 5 — Glow overlay bij transitions is essentieel (maskeert unmount/mount flash)
- **2026-04-18:** GlowCursor verwijderd — custom cursors verwarrend op portfolio-sites, standaard browser cursor beter voor UX
- **2026-04-18:** Sprint 5 — SparkParticles 3-laags (near/mid/far) voor diepte + muis-afstoting
- **2026-04-18:** Sprint 5 — prefers-reduced-motion: particles render null, tilt disabled, counter instant
- **2026-04-18:** Sprint 5 — SEO server/client split op alle pagina's (metadata export in server component)
- **2026-04-18:** Sprint 8 — Alle foto-slots gevuld, REAL_IMAGES set verwijderd → onError fallback pattern
- **2026-04-18:** Sprint 8 — ParallaxImage uitgebreid met imageSrc prop
- **2026-04-18:** Sprint 8 — ProcesContent tijdlijn toont foto's via imageSrc veld
- **2026-05-07:** Formspree form ID `mwvynbyl` geactiveerd, contactformulier live op `info@gijzerwerken.com`
- **2026-06-09:** Maakproces-sectie via optioneel `process?: ProcessStep[]` veld op PortfolioItem (eerste: koperen-tulpenboeket, 9 stappen / 12 foto's in `public/images/proces/tulp/`). Puur scroll-gekoppeld (useScroll + useTransform, geen timers), foto-randen lossen op via inset box-shadow #0a0a0a (geen CSS mask — Safari), foto's in paren krijgen aspect-[3/4] object-cover voor uitlijning. Conversie: `scripts/convert-tulp-proces.py` (HEIC→JPEG, exif_transpose verplicht voor iPhone-foto's, langste zijde 1600px, q85, geen vignet)
- **2026-06-10:** `gridCell?: "wide" | "tall"` override op PortfolioItem (getGridConfig, vóór index-fallback, alleen featured bloemen): object-cover kan niet uitzoomen, dus foto-oriëntatie moet de celvorm matchen. Tulpenboeket (staand) → tall-cel, zonnebloem (liggend) → wide-cel; daarvoor toonden ze maar ~30% van het beeld. Data niet herordenen om dit te fixen — FeaturedWork pakt de eerste 3 featured items.
- **2026-06-09:** Per-foto crop-focus via `cardPosition?: string` (CSS object-position) op PortfolioItem, toegepast in PortfolioCard. Nodig omdat de bento-grid (auto-rows 260px, wisselende spans) met object-cover standaard vanuit het midden cropt — onderwerpen vielen uit het frame (tulpenboeket in brede cel toonde alleen stelen, ridderspoor-spits afgesneden, roos-zwart zit op x≈82%). 10 van 16 items hebben een waarde; FeaturedWork cropt niet (natuurlijke hoogte), dus daar geen effect.
- **2026-06-09:** Verkocht-label via `isSold?: boolean` op PortfolioItem (eerste: stalen-zonnebloem). Chip zit in PortfolioCard zelf (verschijnt dus overal: grid, FeaturedWork, Meer-werk-related) en staat **linksboven** — de preview/lightbox-knop bezet rechtsboven. Stijl `bg-rust/90` (rust = verkocht-kleur), foto niet gedimd. Detailpagina bij isSold: chip naast categorie-pill + CTA wordt maatwerk-uitnodiging ("Informeer naar de mogelijkheden →", zelfde contactHref). Klaproos volgt later ook met isSold.
- **2026-06-09:** Maakproces ridderspoor (8 foto- + 2 videostappen). ProcessStep uitgebreid: `images` nu optioneel, `video?: { src; poster }` erbij — een stap heeft het één óf het ander. Video's als "levende foto's": muted/loop/playsInline/preload="none", spelen alleen in beeld via `useInView` (amount 0.4), `v.muted = true` expliciet via property (iOS-autoplay), reduced-motion → controls + geen autoplay, onError → poster via ProcesFoto. iPhone-HEVC → H.264 MP4 via ffmpeg (`-an -crf 23 -pix_fmt yuv420p -movflags +faststart`, scale -2:1280) want HEVC speelt niet in Chrome/Android; video's in `public/videos/proces/ridderspoor/`. Conversie: `scripts/convert-ridderspoor-proces.py` (find_src accepteert ook .JPG/.jpg/.jpeg)

- **2026-07-15:** Musa Basjoo foto-fix (4ce7bee): hoofdfoto was verkeerd (werkplaats-shot van losse koperen bladeren op tafel) → nu frontaal volledig stuk in koperen melkbus 4385. Galerij bleek grotendeels verkeerd gelabeld/werkplaats-shots. Echte studiofoto-set (5 sources in ~/Downloads, allemaal Jul-13 20:xx-sessie): **a04a8cf0.JPG=hoofd (frontaal melkbus tight)**, **e2d0cdb0.JPG=volledig (wijder+rook)**, **a804837a.JPG=bovenaanzicht (hoge hoek+vloerschaduw)**, **751dec8a.JPG=blad (studio close-up enkel blad)**. ⚠️ De originele IMG_0547/IMG_0388/IMG_9054-mapping was FOUT: dat zijn werkplaats/grondstof-shots (bladeren-op-tafel / koperplaten / roestige melkbus-vóór), GEEN studiofoto's — niet gebruiken. Geen aparte bladkroon-foto bestaat → `musa-basjoo-bladkroon.jpg` verwijderd, images-array 5→4. Zelfde conversie-conventie (exif_transpose, langste zijde 1600px q85; bronnen waren al ~1100-1450px dus geen upscale).
- **2026-07-15:** Musa Basjoo toegevoegd (4d76909, tag `musa-basjoo`): nieuw item vooraan in portfolioItems (= spotlight via isNew, ridderspoor/klaproos-conventie), niet verkocht, 5 galerijfoto's (hoofd=frontaal in melkbus, dan bovenaanzicht/bladkroon/blad/volledig). Géén maakproces (geen procesfoto's beschikbaar). Spotlight verplaatst: `isNew` weggehaald bij Anthurium → Musa is nu het enige isNew-item. **Eerste item met foto's in een subfolder** (`public/images/portfolio/musa-basjoo/` i.p.v. flat) — beschrijvende bestandsnamen op verzoek. Conversie via `scratchpad/convert_musa.py`: 3× HEIC→JPEG + 2× JPG re-save, allemaal geresized naar tulp/ridderspoor-conventie (langste zijde 1600px, q85, exif_transpose verplicht) — bronbestanden waren 4032px/3MB, te groot voor de statische site. `material: "Koper"`, geen `dimensions`-veld (bestaat niet in het type; ~200cm staat in de description). Sitemap +1 (23→24), priority 0.7 net als alle andere portfolio-pagina's.
- **2026-06-10:** Klaproos toegevoegd (021fbda, tag `klaproos`): nieuw item vooraan in portfolioItems (= spotlight via isNew, ridderspoor-conventie), isSold, 3 galerijfoto's (hoofdfoto=tuinfoto, 2e=video-still uit finale-video op 2s via ffmpeg→zelfde python-enhancement), maakproces 5 stappen (2 foto's + 3 video's, lasposter op 3.8s mét lichtboog). Korte video's ≤1.5MB: lasvideo (vonken=hoge entropie) had crf 28 nodig i.p.v. 23. **Ridderspoor kreeg `gridCell: "tall"`** — door de klaproos op index 0 schoof hij naar de wide-fallback-cel (index 1) en zou als staande foto ~30% tonen (zelfde bug als tulp/zonnebloem eerder). NewestWork (spotlight) heeft eigen markup → eigen Verkocht-chip-span (zelfde stijl als PortfolioCard, linksboven). Homepage is inmiddels HomeIntro zonder FeaturedWork — featured-volgorde raakt de homepage niet meer.

- **2026-08-10:** Paua toegevoegd (RVS schelp 150×120cm, tag `checkpoint-voor-paua` als rollback-punt): **eerste sculptuur met maakproces** (5 fotostappen in `public/images/proces/paua/stap-1..5.jpg`, geen video's). Item staat vóór honda-zwaan in de array — bewust **niet** vooraan: alle `featured: true`-items zijn bloemen op index 0-5, en `getGridConfig` gebruikt index alléén in de `bloemen && featured`-tak, dus invoegen op index 6 laat de bento-grid van de bloemen ongemoeid. `featured: false` + `category: "sculpturen"` → normale `col-span-1 row-span-1`-cel, bloemen blijven visueel dominant. **Beschikbaar** (was festivalopdracht, festival voorbij): geen `isSold`, dus CTA blijft "Interesse? Neem contact op →". `isNew` niet gezet — Musa Basjoo blijft het spotlight-item. Eerste item dat `dimensions` gebruikt (`"150 × 120 cm"`, rendert in detail-`<dl>` + Lightbox); het veld bestond al maar was nergens gevuld. Galerijfoto's flat in `public/images/portfolio/` (musa-basjoo-subfolder blijft de uitzondering). Conversie: `scripts/convert-paua.py`, zelfde conventie (exif_transpose, langste zijde 1600px, q85, enhance 1.15/1.05/1.20/1.30); `find_src` uitgebreid met een kale `" 2"`-suffixvariant voor macOS-duplicaten. `IMG_1502` is bewust dubbel gebruikt: galerij `paua-5.jpg` én processtap 1 (de echte schelp = de inspiratie). Sitemap 24→25.

- **2026-08-10:** Paua grid-fix (tag `checkpoint-voor-paua-grid-fix` als rollback-punt). **Hoofdfoto gewisseld** naar `paua-2.jpg` (het wijde hangende shot, 1200×1600) — `paua.jpg` (947×1600, zonlicht-shot) sneed te ver in binnen de kleine cel. Galerijvolgorde nu `paua-2, paua, paua-3, paua-4, paua-5`; `images[0] === imageSrc` blijft daarmee kloppen. Detail-hero én OG/twitter-image volgen automatisch mee (`paua-2.jpg`). **Nieuw veld `gridSize?: "tall"`** op PortfolioItem: geeft een item een hoge cel (`md:row-span-2`, `isLarge: true`) **buiten** de bloemen-bento om. Nodig naast het bestaande `gridCell?: "wide" | "tall"` omdat `gridCell` alléén binnen de `bloemen && featured`-tak wordt gelezen — Paua is `featured: false` + `sculpturen` en viel dus door naar de `col-span-1 row-span-1`-fallback. De `gridSize`-check staat ná de ongewijzigde `bloemen && featured`-tak en vóór de categorie-fallback, dus alle bloemen-cellen blijven exact hetzelfde (musa-basjoo 2×2, anthurium/zonnebloem wide, klaproos/ridderspoor/tulpenboeket tall). `cardPosition: "50% 35%"` ongemoeid gelaten: bij aspect 0.75 in de tall-cel (~0.565) is de crop horizontaal en valt de schelp (x≈240-815 van 1200) volledig binnen beeld; op mobiel (0.83) is de verticale overflow ~10% en blijft de schelp ook heel. Spotlight blijft Musa Basjoo.

- **2026-10-05:** Blauwe Waterlelies toegevoegd (bloemen, 80 × 40 cm, beschikbaar, tag `checkpoint-voor-blauwe-waterlelies` als rollback-punt). Paua-patroon: index 6 (direct na het featured-blok, vóór Paua), `featured: false`, geen `isNew`/`isSold`, geen `gridCell`/`gridSize` → bloemen-categoriefallback = hoge cel (`md:row-span-2`). Galerij flat (`blauwe-waterlelies.jpg` 1600×1200 hoofd, `-2.jpg` 1300×1300 detail, beide uit `IMG_2132.heic`), maakproces 7 stappen in `public/images/proces/blauwe-waterlelies/`. **Eerste maakproces uit iPhone-screenshots**: `scripts/convert-blauwe-waterlelies.py` cropt exact op 1125×1406 (4:5), **geen** resize/upscale, milde enhance (1.08/1.03/1.10/1.10, q88) want sterke sharpening versterkt compressie-artefacten; script stopt als een randrij/-kolom gem. luminantie < 12 heeft (zwarte balk). **Liggende hoofdfoto in hoge cel**: foto 4:3 is breder dan de cel op elk breakpoint, dus alleen de x van `cardPosition` telt. Desktop 1440 (cel ~0.565) toont ~42% van de breedte: beide messing harten in beeld, buitenste bloembladen van beide lelies vallen weg. `cardPosition: "44% 50%"` centreert tussen de harten (x≈535 en 955 van 1600); op mobiel 375 passen beide bloemen dan volledig. Galerij-alts per foto zijn niet mogelijk zonder nieuw veld — detail/lightbox/kaart maken alt uit de titel. Beschrijving als één string zoals alle items (detail rendert één `<p>`, alinea's zouden toch samenvallen). Sitemap 25→26.

- **2026-10-05:** Spotlight ("Nieuwste werk") van Musa Basjoo naar Blauwe Waterlelies (tag `checkpoint-voor-spotlight-waterlelies`). Alleen `isNew` verplaatst, NewestWork ongewijzigd. NewestWork gebruikt **geen object-contain** maar `w-full max-h-[500px] object-cover` zonder vaste hoogte: de foto krijgt dus zijn natuurlijke verhouding en wordt alleen bijgesneden boven 500px hoogte. Een 4:3-foto haalt die grens niet (gemeten 624×468 bij 1440, 370×278 bij 820, 327×245 bij 375) → volledig in beeld; staande foto's (Musa) werden wél afgekapt. Thumbnails = `images.slice(1)` in een flex-rij → 2 galerijfoto's geven 1 thumbnail, geen lege plekken. Beschrijving (591 tekens, Musa 429): op desktop tekstkolom 395px naast foto 468px, in balans; bij md (768-1023, twee kolommen) is de tekstkolom 509px naast een foto van 278px → lege ruimte onder de foto. Niet aangepast (gedeelde layout).

- **2026-10-05:** Opt-in vergrootglas via `src/components/ui/Loupe.tsx`, gedeeld door de detailpagina (grote foto, niet de thumbnails of het maakproces) en de Lightbox. De oude altijd-aan lens in de Lightbox (`lensVisible`/`lensPos`, 3×, React-state per mousemove) is weg. **Gedrag:** standaard uit; ronde knop rechtsboven op het échte beeld (niet op de lege rand) zet zoommodus aan, met een 2×/3×-segment (standaard 2×). In zoommodus: crosshair en een loupe van 220px die de muis volgt, alleen zolang de cursor op het getekende beeld staat. Uit via de knop of Esc. Galerijwissel houdt de zoommodus aan. Een klik op de foto doet in zoommodus niets. Alleen bij `(hover: hover) and (pointer: fine)`; op touch rendert alleen de container (geen knop, geen loupe), dus mobiel is onveranderd. **Waarom background-image en geen CSS scale op de img:** scale gaf in mei glitches; een div met de foto als background (zelfde URL als `img.currentSrc`, dus geen extra download) blijft scherp en strak. **Techniek:** muisbeweging via ref + requestAnimationFrame, direct op de DOM (transform/backgroundSize/backgroundPosition), state alleen voor aan/uit en zoomniveau. De beeldrechthoek komt uit `naturalWidth/Height` + img-box + computed `object-fit`/`object-position` (`getDrawnRect`), zodat `contain`-randen (staande foto op de detailpagina) en `cover`-crops kloppen. Herberekend bij ResizeObserver op de container en bij `load` (capture op de container, want load bubbelt niet). Esc via een window-keydown in de **capture**-fase met `stopPropagation`: in de Lightbox zet de eerste Esc de zoom uit en sluit pas de tweede de Lightbox, zonder de keyboard-nav van de Lightbox aan te passen. **Lightbox nu via `createPortal` naar `document.body`:** `<main>` in `layout.tsx` is een eigen stacking context (`relative z-[1]`), waardoor `z-[60]` daarbinnen onder de navbar (`z-50`, 121px hoog) viel. Op elke gangbare desktophoogte lagen sluitknop, titel en de bovenrand van de foto (dus ook de vergrootglasknop) onder de navbar. Scherpte bij 1440 breed: detailfoto liggend 552px getekend (bron 1600 → 3× = 1,04× opgeschaald), staand 473px (bron 1200 → 3× = 1,18×), Lightbox liggend ~660px (3× ≈ 1,24×). Niet begrensd.

- **2026-10-05:** Spotlight-lightbox opende altijd op foto 1: het `[currentIndex]`-reset-effect in Lightbox draaide ook bij mount en overschreef `initialPhotoIndex`. Reset nu alleen bij een echte wissel van werk (vorige index in een ref). Vergrootglasknop heeft een vast `aria-label="Vergrootglas"`, de status zit alleen in `aria-pressed` (een wisselend aan/uit-label plus aria-pressed las als "Vergrootglas uit, aan"). 3× bewust niet begrensd.

- **2026-10-06:** Ronde 1 uit `audit/AUDIT-2026-10.md` (rollback-tag `checkpoint-voor-ronde-1`). **Vonken (Deel C):** SparkParticles herbouwd binnen R3F (optie A). Ronde vonken via een radiale CanvasTexture als `map`, grootte per vonk via `onBeforeCompile` (`gl_PointSize = size * aSize`), alles in `delta`-seconden. Ambient 30/35/25 met sinusdrift, twinkeling en fade-in na reset; muis-afstoting per diepte omgerekend (straal 1,2, 0,15/s). Burst-pool van 105: intro 70 op 700 ms, hover 35 met een eigen cooldown van 2 s tussen hover-bursts (de intro telt niet mee, anders kan hover vóór de doorsturing op 2 s nooit vuren). Kegel ±65° omhoog met zwaartekracht en luchtweerstand, levensduur 0,5–0,9 s, kleur wit-goud → goud → koper, zacht uitdoven. Burst-maten staan in **logobreedtes** en worden per vonk naar de diepte omgerekend, zodat de reikwijdte op elk scherm ±1,5× de logobreedte blijft. Mobiel/touch: geen WebGL, alleen `HeroEmbers` (CSS). Reduced motion: 7 statische gloeipunten. De zichtbaarheid loopt via media queries, dus de prerender klopt al. Hover: logo ×1,06, brightness 1,12. Ring, amberflits en aambeeld zijn weg. De logo-gloed ademt 5 s ±4 %. **Gevonden en gefixt:** de logo-gloed stond sinds sprint 5 rechtsonder naast het logo, omdat Framer's `scale`-animatie de Tailwind-translate overschreef. De intro-gloed van PageTransition is weg op `/` (`usePathname`); de transition zelf is verder ongewijzigd. Hero `h-[100svh]`, scrollpijl weg. **Quick wins:** `router.replace` in HomeIntro; `page-top` op portfolio, contact, over, proces, detail en 404; filterpillen `justify-start md:justify-center` met `-mx-6 px-6`, `shrink-0` en `aria-pressed`; spotlight-foto en detail-hoofdfoto `loading="eager"` + `fetchPriority="high"` (Next's eigen React kent de camelCase-prop). Lighthouse mobiel /portfolio: perf 75 (gelijk), LCP 22,7 s tegen 23,0 s live. De discovery-check is nu groen, maar de echte winst zit in beeldvarianten (#14). /shop weg; robots, README en `scripts/record-promo.ts` (sectie E) zijn bijgewerkt.

- **2026-11-30:** Het Lint + Pioenroos (rollback-tag `pre-lint-pioenroos`). **Spotlight en Nieuw-badge zijn twee velden:** `isNew` = alléén de spotlight (NewestWork, één item; nu Het Lint, weg bij Blauwe Waterlelies), nieuw `showNewBadge?: boolean` = koperen "Nieuw"-chip op PortfolioCard (overal waar de kaart staat) en naast de categorie-pil op de detailpagina (nu Pioenroos). Chips staan samen linksboven in een flex-rij (Nieuw · Verkocht · Veiling). **Nieuw veld `auction?: { status; chip; url? }`** voor veilingstukken: chip op de kaart en detailpagina (`chip`, "Veiling · KWF"), statusregel (`status`) in de spotlight en op de detailpagina **in plaats van** de koop-/contact-CTA; de knop "Bied mee of doneer →" (`target=_blank`) verschijnt alleen als `url` gevuld is (KWF-actiepagina volgt, dan alleen `url` invullen). **Alinea's in `description`:** scheiden met `"\n\n"`; `splitParagraphs()` (portfolio.ts) maakt er losse `<p>`'s van in detailpagina, NewestWork en Lightbox. Meta-description vouwt witruimte samen (`buildDescription`). **Grid:** Pioenroos staat op index 0 als featured bloem met `gridCell: "tall"` (staande 3:4-foto; een 2×2-cel toonde maar ~64% van de hoogte). Omdat `getGridConfig` voor featured bloemen op index terugvalt, zijn Musa (`gridCell: "large"`, nieuwe waarde = 2×2) en Anthurium (`gridCell: "wide"`) vastgepind: hun tegels blijven exact gelijk. Het Lint (sculptuur, `gridSize: "tall"`, Paua-patroon) staat tussen Blauwe Waterlelies en Paua. **NewestWork-foto past nu in z'n geheel:** `w-auto h-auto max-w-full max-h-[500px]` op de img en `w-fit` op de knop, i.p.v. `w-full max-h-[500px] object-cover` — een staande foto werd boven 500px afgekapt (Het Lint 960×1280 zou bij 1440 maar 60% van de hoogte tonen; nu 375×500, verhouding = bron). Liggende foto's renderen zoals voorheen. **Media:** `scripts/convert-pioenroos-lint.sh` — WhatsApp-JPEG's ≤1600px 1-op-1 gekopieerd (geen hercompressie/enhance), alleen 1536×2048 → 1200×1600 q85 via sips; maakproces in `public/images/proces/pioenroos/stap-1..2.jpg`. Sitemap 26→28.

- **2026-11-30:** Polish-ronde (rollback-tag `pre-polish-dec`). **Copy:** "we" weg op /contact (ondertitel + formulier-placeholder → "Gijs …"). **Teller /over:** de server-HTML bevat "100%"; client-side gaat hij alleen naar 0 en telt op als hij bij het laden buiten beeld stond (vóór de paint, via layout-effect), anders blijft hij staan — geen 100 → 0 → 100-flits; reduced motion = eindwaarde. "2021" is geen teller (vaste tekst). **JSON-LD:** LocalBusiness van /contact naar de root layout, `WebSite` op de homepage. **Spotlight mobiel:** alinea 2+ `hidden md:block`; veilingregel en "Bekijk details" blijven. **Beeldvarianten:** zie de sectie hierboven; eerste scherm /portfolio (laden zonder scrollen, Chrome laadt lazy beelden ruim onder de vouw mee) 375: 6,3 MB → 1,7 MB, 1440: 7,3 MB → 1,55 MB. Posities en maten van alle img's vergeleken met de oude build (375/768/1440): maten gelijk; enige verschuivingen = de kortere spotlight op mobiel en ≤ 1 px subpixel onder losse maakprocesfoto's (afgeronde variant-hoogte). **Citaatblok-rij:** het citaatblok is op mobiel tot 355 px hoog en rekt zijn rij op; de tegel ernaast (nu Blauwe Waterlelies, liggend) had met object-cover 474 css-px nodig en kreeg te weinig. `quoteNeighbourOnMobile()` simuleert de mobiele dense-plaatsing en geeft alléén die buurman `mobileRowH = 355` in `tileSizes` (vaste px onder md). Verandert de tekst van het citaat, meet `QUOTE_MOBILE_H` opnieuw. Gemeten op alle sitemap-pagina's bij 375/390 @3×: 0 beelden met een te kleine variant. **LCP:** detailpagina's = hoofdfoto, /portfolio = spotlight (beide eager + fetchpriority high); homepage = het hero-logo, dat nu ook `fetchPriority="high"` heeft. `gijs-instagram.png` (8,3 MB, ongebruikt) verwijderd.

- **2026-12-19:** Filmvak, bericht van Gijs en nieuwe ondertitel op /portfolio (rollback-tag `checkpoint-voor-filmvak`). Ondertitel: "Oud metaal dat voor altijd blijft leven" (de oude zin stond alleen in de paginakop). Werking en afspraken: zie "Film op /portfolio". Afwijkingen van de opdracht, met Luke afgesproken: geen `autoPlay`-attribuut (de loop heeft geen geluidsspoor en zou anders ook bij reduced motion/databesparing al vóór de hydratie starten), "Sluiten" onder het kader, en de rij van die knop gaat van de `max-height` af. Gemeten in Chrome (390/1366/1440): bij het laden wordt `gijs-film.mp4` niet opgehaald, na de klik loopt `currentTime` op en is de film niet gedempt. **Bestond al:** op 390 px is `scrollWidth` bij het laden 396 omdat de tekstkolom van de spotlight van rechts inschuift (Framer `x: 30`); `body` heeft `overflow-x: hidden`, dus je kunt niet opzij vegen, en na het inschuiven is het 390. Niet aangepast (spotlight viel buiten de opdracht).

- **2026-12-19 (later):** Film speelt direct af, loop weg (rollback-tag `checkpoint-voor-film-autoplay`). De stille loop, de groei-animatie, de titel over het beeld, "Sluiten" en de Escape-logica zijn verdwenen; `gijs-loop.mp4` en `gijs-loop-poster.jpg` zijn uit de repo. Nieuw: `gijs-film-720.mp4` voor telefoons en `gijs-film-start.jpg` als poster. De ondertitel heeft `text-wrap: balance` (op 390 px twee gelijke regels). De eerdere afspraak "film laadt niets vóór de klik" geldt niet meer: elke bezoeker haalt de film nu vanzelf op (11,4 MB op telefoons, 20,8 MB op desktop), behalve bij reduced motion of databesparing. Gemeten in Chrome (390, 1366×768, 1440×900): film loopt na het laden zonder klik en gedempt, juiste bron per schermbreedte, het hele vak past op desktop in beeld (24 px lucht eronder). **Niet te testen in Chrome:** iPhone-gedrag (energiebesparing, `webkitEnterFullscreen`, pauze bij het verlaten van groot beeld) en echte tab-/app-wissels; de tabwissel is nagebootst met een nagemaakte `visibilityState`.

- **2026-12-19 (avond):** Nieuwe hoofdfoto en "Waar het begon" op /over (rollback-tag `checkpoint-voor-over-hero`). De hero is nu een beeldvullende foto van Gijs in de werkplaats met de naam in het beeld; de marktfoto staat als blok "Waar het begon" onder "Het Verhaal". Werking en maten: zie "Hero op /over". Met Luke afgesproken, anders dan de eerste opdracht: de marktfoto blijft in de staande 3:4-uitsnede (niet onbijgesneden), de naam is op schermen tot 800px hoog kleiner (11svh, zo nodig tot 60px), en mobiel laadt ook de WebP van de staande uitsnede. Zelf toegevoegd: een WebP-variant van 2400px voor bronnen vanaf 2400px breed, de liggende foto op een gekantelde telefoon (anders stond de naam over het gezicht), en 28px extra inspringing zodat de naam met het zichtbare logo uitlijnt in plaats van met de doorzichtige rand van de PNG. Tekst van "Het Verhaal", "De Werkplaats" en alles daaronder is niet aangeraakt. **Niet getest:** Safari/iPhone (WebKit voor Playwright is niet geïnstalleerd).

- **2026-12-19 (nacht):** Hero op /over op brede schermen en tablets (rollback-tag `checkpoint-voor-over-hero-breed`), waarden van Luke. Zeer brede schermen: de hero mag `max(900px, 41vw)` hoog worden. Staande tablets: foto horizontaal op 18%. Brede, lage vensters (minstens 2:1): foto verticaal op 36%. Zelf toegevoegd: de grens van 8,4vw op die 36% (anders valt op zeer lage vensters het haar weg) en de naamgrens tegen het logo nu op elke hoogte vanaf md in plaats van alleen tot 800px (anders raakte de naam het logo op 1600×810 en 2195×1300). De getallen staan als custom properties op `.over-hero`. Telefoon staand en gekanteld zijn ongewijzigd.

- **2026-12-19 (tekst):** Nieuwe tekst "Het Verhaal" op /over (rollback-tag `checkpoint-voor-tekst-over-gijs`): drie alinea's van Gijs in plaats van vier, letterlijk overgenomen. Kop, hero, "Waar het begon" en de metadata zijn ongewijzigd. **Open voor Gijs:** de feitenstrip zegt "2021 · Actief sinds", de nieuwe tekst noemt 2024 als het jaar van de eerste bloemen; blijft staan tot hij antwoordt.

## Openstaande taken
- Na 8 maart 2027: het bericht over Nock Nock in `src/data/announcement.ts` vervangen of `Announcement` uit `PortfolioContent.tsx` halen (het blok is dan al onzichtbaar)
- KWF-actiepagina: zodra die er is `auction.url` invullen bij `het-lint` in portfolio.ts
- ~~Portfolio grid met filterbare categorieën~~ (Sprint 2)
- ~~Over Gijs pagina~~ (Sprint 3)
- ~~Het Proces pagina~~ (Sprint 3)
- ~~Shop pagina~~ (Sprint 4; verwijderd 2026-10-06, besluit Luke)
- ~~Contact pagina~~ (Sprint 4)
- ~~SEO optimalisatie~~ (Sprint 5)
- ~~Custom cursor + page transitions + scroll-animaties~~ (Sprint 5)
- ~~Cloudflare Pages deployment config~~ (Sprint 5)
- ~~Afbeeldingen toevoegen~~ (Sprint 8 — alle slots gevuld met AI-foto's)
- ~~Formspree endpoint activeren (swap `xyzplaceholder`)~~ (2026-05-07)
