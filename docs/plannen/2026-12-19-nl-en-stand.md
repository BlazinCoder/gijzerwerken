# Stand NL/EN (bijwerken na elke knip)

Opdracht: `docs/plannen/2026-12-19-nl-en-opdracht.md` (woordelijk, met Luke's akkoord en vier extra punten).
Branch: `nl-en` (vanaf main `3eafbb3`). Alles pas in één keer naar main.
Baseline (export vóór stap 1, mét de nieuwe Over-tekst): `~/gijzerwerken-baseline-nl-2026-12-19/out` (alleen HTML/txt, zonder beelden).

## Af
- [x] Stap 0: plan, akkoord Luke.
- [x] Nieuwe tekst "Het Verhaal" op /over: main `3eafbb3`, gepusht, tag `checkpoint-voor-tekst-over-gijs` (op `ed19033`) ook op GitHub.
- [x] Branch `nl-en`, baseline, opdracht + stand in `docs/plannen/`.

## Volgorde (elke knip = eigen commit, build groen)
1. [x] Architectuur, deel 1: pagina's naar `src/app/(nl)/…`, Nederlandse 404 via `niet-gevonden` + `postbuild`, testserver en vergelijkscript. Commit `de5bafb`. NL-vergelijking groen.
2. [ ] **Knip 2 (gebouwd, bij de reviewer, nog niet gecommit):** woordenlijsten `src/i18n/{config,nl,en,index,metadata}.ts`, `lang`-prop door alle componenten, `en`-blokken + `captionEn` in `portfolio.ts`, `src/app/en/…` met eigen root layout (`components/layout/RootDocument.tsx` gedeeld), per pagina een gedeeld `view.tsx` naast de Nederlandse pagina, Engelse 404 + controle in postbuild, contactformulier (stap 5: veld `taal`, onderwerp altijd NL), hreflang/canonical/og:locale/inLanguage (stap 6, behalve sitemap). `tsc` en build groen (63 pagina's), NL-vergelijking: alle 28 pagina's gelijk, alleen og:locale, hreflang en inLanguage erbij.
3. [ ] Taalknop in de navbar: `components/layout/LanguageSwitch.tsx` staat klaar (nog niet in `Navbar.tsx` gezet, nog niet gemeten op 360/768).
4. [ ] `docs/vertaling-nl-en.md` (twijfelzinnen bovenaan); eenmalig genereren uit de woordenlijsten met `npx tsx` (tsx staat lokaal).
5. [x] Contactformulier: zit in knip 2.
6. [ ] Google: `src/app/sitemap.ts` staat klaar (56 URL's, zonder lastmod), `public/sitemap.xml` is `git rm`; oude adressen bewaard in de scratchpad om te vergelijken. `public/og-image-en.png` gemaakt (`node scripts/generate-og-image.mjs en`). Nog bouwen en vergelijken.
7. [ ] Automatische taalkeuze op `/`: inline script als eerste in `<body>` van de Nederlandse layout, met een controle op `location.pathname === "/"` (zo is er geen flits; bij klikken binnen de site draait het niet opnieuw).
8. [ ] Controle (NL-vergelijking, achtergebleven Nederlands, Playwright 360/390/768/820/1440), reviewer, CLAUDE.md.
9. [ ] Tag `checkpoint-voor-nl-en` op main, samenvoegen, push, live controle, samenvatting.

## Vaste ontwerpkeuzes (getoetst in een wegwerpproef, Next 14.2.35 + static export)
- **Twee root layouts** `(nl)/layout.tsx` (`<html lang="nl">`) en `en/layout.tsx` (`<html lang="en-GB">`). Geen `app/layout.tsx`. `icon.svg`, `favicon.ico`, `global-error.tsx`, `globals.css` blijven op app-niveau.
- **404:** zonder `app/layout.tsx` is `out/404.html` de kale Next-pagina. Daarom:
  - EN: gewone pagina `en/404/page.tsx` → `out/en/404.html` (Cloudflare pakt de dichtstbijzijnde 404.html).
  - NL: gewone pagina `(nl)/niet-gevonden/page.tsx` + `scripts/postbuild.mjs` kopieert `out/niet-gevonden.html` → `out/404.html`, haalt `niet-gevonden.html/.txt` weg en stopt de build als een van beide 404's niet klopt. Een pagina die zelf `/404` heet botst met Next's eigen `_not-found` (niet betrouwbaar).
  - Beide: `noindex`, geen hreflang, geen canonical, niet in de sitemap (punt 1 van Luke).
  - `usePathname()` geeft op een 404 het bouwpad (`/niet-gevonden`, `/en/404`), niet het echte adres. Niets op een 404 mag het pad als tekst renderen (hydration-fout). De taalknop gaat op een 404 naar het portfolio in de andere taal.
- **Taal doorgeven:** `lang` als verplichte prop (geen context); layouts geven hem aan Navbar/Footer, pagina's aan `*Content`.
- **Woordenlijst:** `nl.ts` is de bron, `en.ts` getypt als `Dictionary` (ontbrekende sleutel = buildfout). In `portfolio.ts` per werk een verplicht `en`-blok, per stap `captionEn`, bij een veiling verplichte Engelse regels. Het noodventiel uit CLAUDE.md vervalt (akkoord Luke).
- **Taalknop:** echte `<a href hreflang lang>`; klik schrijft `localStorage["gz-lang"]` (try/catch); query en anker via een effect aan de href.
- **Automatische taalkeuze:** inline script alleen op `/`: opgeslagen keuze → bot (blijft NL) → `navigator.languages`. Engels = `location.replace("/en")`; `/en` speelt dezelfde intro en gaat naar `/en/portfolio`. Doet niets bij een verwijzer van de eigen site (geen lus). `/en` stuurt nooit terug.
- **Sitemap:** `app/sitemap.ts` uit `portfolio.ts` (56 URL's), `public/sitemap.xml` weg. `lastmod`: echte datum of weglaten, nooit de builddatum (punt 2). Alle 28 huidige adressen moeten terugkomen; `robots.txt` blijft naar `/sitemap.xml` wijzen.
- **error / global-error:** taal uit het pad (`/en` of niet); kan dat niet, dan kort in beide talen (punt 3).
- **Deelafbeelding EN:** `og-image-en.png`, zelfde ontwerp, "Upcycled Metal Art • Schiedam".
- **"2021 · Actief sinds"** blijft tot Gijs antwoordt; EN "Active since".

## Valkuilen
- Playwright zet `navigator.webdriver` (= bot): taalkeuze testen met `--disable-blink-features=AutomationControlled`, de bot apart.
- Tekstlengte raakt maten: `QUOTE_MOBILE_H` (355 px, PortfolioContent), filmvak (168 px paginakop), navbar op 768 en 360 px. Per taal meten.
- Geen `transform`, `will-change`, `backdrop-filter` op de navbar.
- Testserver die Cloudflare nabootst (schone URL's, dichtstbijzijnde 404.html, Range): `scripts/serve-out.mjs`.
- Wisselen van taal is een volledige herlaadbeurt (twee root layouts): verwacht.
- Geheimen-gate (`bash ~/.claude/plans/LAUNCH-secret-gate.sh origin/main`) als aparte stap, uitslag lezen, dán pas pushen.

## Live nog te controleren na samenvoegen (opdracht + punt 1 en 4)
/over, /en/over, een detailpagina in beide talen, onbekend adres onder / en /en/ (status 404, menu in de juiste taal), sitemap, /en, /en/ en /en/portfolio zonder fout of lus, / blijft Nederlands bij Nederlandse browsertaal.
