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
2. [x] **Knip 2, commit `0e051ba` (nagekeken door reviewer):** woordenlijsten `src/i18n/{config,nl,en,index,metadata}.ts`, `lang`-prop door alle componenten, `en`-blokken + `captionEn` in `portfolio.ts`, `src/app/en/…` met eigen root layout (`components/layout/RootDocument.tsx` gedeeld), per pagina een gedeeld `view.tsx` naast de Nederlandse pagina, Engelse 404 + controle in postbuild, contactformulier (stap 5: veld `taal`, onderwerp altijd NL), hreflang/canonical/og:locale/inLanguage (stap 6, behalve sitemap). `tsc` en build groen (63 pagina's), NL-vergelijking: alle 28 pagina's gelijk, alleen og:locale, hreflang en inLanguage erbij.
3. [x] **Knip 3 (de commit na `0e051ba`, nagekeken door reviewer; drie kleine punten verwerkt: Cubot/Google-InspectionTool in de bot-herkenning, label "Nederlands (NL)", verwijzing in CLAUDE.md):** taalknop (`components/layout/LanguageSwitch.tsx` in `Navbar.tsx`), automatische taalkeuze (`i18n/home-language-script.ts`, inline vooraan in `<body>` van de Nederlandse layout), `src/app/sitemap.ts` (56 URL's, zonder lastmod; `public/sitemap.xml` weg; alle 28 oude adressen komen terug), `public/og-image-en.png`, `QUOTE_MOBILE_H` per taal (en 384), `serve-out.mjs` stuurt `/pad/` met 308 door zoals Cloudflare, `docs/vertaling-nl-en.md`, CLAUDE.md bijgewerkt.
   Gemeten (testscripts in de scratchpad van de sessie, niet in de repo): menubalk 7 breedtes × 2 talen × 6 pagina's groen; wisselen/404/formulier/eerste bezoek groen; statisch (paren, hreflang, sitemap, links binnen de taal, achtergebleven Nederlands: 0, rood-proef 1.948) groen; Engels in de browser (film, bericht, hero /over, lightbox) groen; NL-vergelijking: alleen de bedoelde verschillen.
4. [x] `docs/vertaling-nl-en.md`: zit in knip 3.
5. [x] Contactformulier: zit in knip 2.
6. [x] Google: zit in knip 2 (hreflang e.d.) en knip 3 (sitemap, deelafbeelding).
7. [x] Automatische taalkeuze: zit in knip 3.
8. [x] Controle (NL-vergelijking, achtergebleven Nederlands, Playwright 320/360/390/768/820/1024/1440), reviewer, CLAUDE.md: gedaan in knip 3.
9. [x] Tag `checkpoint-voor-nl-en` op `3eafbb3` (laatste commit van main vóór het samenvoegen), `nl-en` in één keer samengevoegd (fast-forward) naar main `b1e3a35`, main en tag gepusht (19-12-2026), live gecontroleerd (zie onderaan). **De klus is af.**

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

## Live gecontroleerd na samenvoegen (19-12-2026, gijzerwerken.com, alleen lezen)
De deploy stond ongeveer anderhalve minuut na de push live. Gemeten met curl en met Chrome via Playwright (91 controles groen; het formulier is niet verstuurd, Formspree was geblokkeerd):
- `/over` (nl) en `/en/over` (en-GB): status 200, de drie nieuwe alinea's in beide talen, canonical per taal, hreflang nl/en/x-default.
- Detailpagina `/portfolio/het-lint` ("Het Lint") en `/en/portfolio/het-lint` ("The Ribbon"): 200, wisselen heen en terug komt op dezelfde pagina uit.
- Onbekend adres: `/bestaat-niet`, `/portfolio/zzz`, `/en/bestaat-niet`, `/en/portfolio/zzz`, `/en/diep/er/pad` geven status 404 met het menu in de juiste taal, `noindex`, zonder canonical en hreflang; de taalknop gaat naar het portfolio in de andere taal. `/niet-gevonden` bestaat niet meer (404). `/en/404` zelf geeft 200 met `noindex` (verwacht).
- `/sitemap.xml`: 56 adressen (28 per taal), geen `lastmod`, geen foutpagina's; `robots.txt` wijst ernaar.
- `/en` → `/en/portfolio`, `/en/` → 308 naar `/en` → `/en/portfolio`, `/en/portfolio` direct: geen fout, geen lus.
- Eerste bezoek op `/`: Nederlandse browser blijft Nederlands (`/portfolio`), Engelse en Duitse browser gaan naar `/en/portfolio`; `/over` wordt nooit doorgestuurd; de eigen keuze via de knop wint daarna in beide richtingen.
- `/contact?onderwerp=Maatwerk&stuk=Paua#bericht` → knop EN → zelfde querystring en anker, onderwerp "Maatwerk aanvraag" met label "Custom work request", veld `taal` = en.
- Film op `/en/portfolio` start vanzelf en gedempt, knop "Sound on"; beide filmbestanden geven 206 op een Range-verzoek; `/og-image-en.png` 200.

## Open
- Luke: nalopen op zijn iPhone (Safari is niet getest; er is geen WebKit voor Playwright).
- Gijs: de twijfelzinnen bovenaan `docs/vertaling-nl-en.md`, en "2021 · Actief sinds" (2021 of 2024?).
