# Opdracht (Luke, 19-12-2026): nieuwe tekst Over Gijs en volledige Engelse versie met NL/EN-knop

Woordelijk overgenomen. Onderaan: Luke's akkoord met vier extra punten.

---

Opdracht: nieuwe tekst Over Gijs en volledige Engelse versie met NL/EN-knop

Project: gijzerwerken.com (~/Documents/Projects/Gijzerwerken). Controleer eerst of je in deze repo zit en lees CLAUDE.md.

Dit raakt elke pagina. Doe eerst alleen stap 0 en laat je plan zien. Wacht op akkoord voordat je iets wijzigt.

Stap 0: onderzoek en plan
Is hier eerder aan begonnen? Zoek naar branches, tags, stashes en bestanden met i18n, LanguageSwitcher, gz-lang of /en. Lees ook het i18n-deel van audit/AUDIT-2026-10.md als dat bestaat. Gebruik wat nog klopt.
Inventaris: alle zichtbare Nederlandse teksten per bestand, plus metadata, JSON-LD, alt-teksten, aria-labels, formulier, foutpagina's en alles in src/data/. Noem het aantal werken en een schatting van het aantal woorden.
Plan met architectuur, risico's en volgorde.
Eerst: nieuwe tekst op Over Gijs (los van de vertaling)

Doe dit na akkoord als eerste, direct op main, als eigen commit, en push het meteen. Zet daarvoor de tag checkpoint-voor-tekst-over-gijs.

Vervang alle vier de alinea's onder "Het Verhaal" op /over door deze drie, letterlijk:

"Ik maak bloemen en planten van gerecycled metaal. Met mijn werk wil ik laten zien dat je van oud metaal de meest kwetsbare vormen uit de natuur kunt maken. Metaal en natuur zijn twee werelden die normaal ver uit elkaar liggen. Met de juiste bewerking en veel geduld breng ik ze samen. Juist die uitdaging vind ik het mooiste aan mijn werk."
"Ik ben altijd met mijn handen bezig geweest. In mijn vrije tijd maakte ik meubels van staal en hout. In 2024 zegde ik mijn baan op en ging ik op reis door Australië en Nieuw-Zeeland. Daar maakte ik mijn eerste bloemen van metaal, en ik kwam terug met een passie."
"Bij mijn ouders stond de tuin vol bloemen en planten, en dat vond ik altijd al mooi. Nu haal ik mijn inspiratie uit mijn reizen en de natuur om me heen. Zo groeit stap voor stap mijn eigen botanische tuin van metaal."
De kop "Het Verhaal", de hero met "Gijs Gonlag" en "Metaalkunstenaar — Schiedam", en het blok "Waar het begon" blijven zoals ze zijn.
Zoek of delen van de oude tekst ook elders staan (metadata, Open Graph, JSON-LD, andere pagina's), en of er iets de nieuwe tekst tegenspreekt, zoals de windmolens of een ander beginjaar. Pas dat niet zelf aan, maar noem het in je plan met een voorstel. Houd "Schiedam" in de metadata van /over.

Begin pas daarna aan de branch nl-en.

Vaste keuzes
Nederlands blijft de standaard: zelfde URL's, zelfde teksten (na de nieuwe tekst hierboven). Alleen de taalknop, hreflang en wat daar technisch voor nodig is komen erbij.
Engels komt onder /en/..., met dezelfde slugs (/en/portfolio/koperen-tulpenboeket).
Vertalingen staan vast in de site. Geen vertaalwidget en geen externe dienst.
De taalknop gaat naar dezelfde pagina in de andere taal, niet naar de homepage.
Geen half vertaalde site live: werk op branch nl-en, commit per stap en breng alles pas in één keer naar main.
Stap 1: architectuur

Voorkeur: route groups met elk een eigen root layout, zodat <html lang> in de statische HTML klopt. (nl) bevat alle huidige pagina's, de Engelse pagina's komen onder en/. Ze zijn dunne wrappers rond de bestaande *Content-componenten met een lang-prop, geen dubbele paginacode. Weet je iets beters dat werkt met Next.js 14 en static export, onderbouw dat dan in je plan.

Let op:

Meerdere root layouts en not-found gaan in Next.js 14 slecht samen. Controleer dat out/404.html blijft werken en maak ook een Engelse 404 in out/en/404.html.
Interne links blijven binnen de gekozen taal.
De homepage stuurt bewust door naar /portfolio. /en stuurt net zo door naar /en/portfolio.
Teksten die nu in het Nederlands in componenten staan, gaan naar één woordenlijst per taal. TypeScript moet een fout geven als een Engelse tekst ontbreekt, ook bij nieuwe werken in portfolio.ts.
Stap 2: taalknop

Compacte pil met twee opties naast elkaar, geen uitklapmenu:

NL met rond Nederlands vlaggetje en EN met rond Brits vlaggetje, 18 px, als inline SVG (emoji-vlaggen werken niet op Windows).
Pil: donkere achtergrond, dunne rand. Actieve taal: koperen rand, licht koperen vulling, tekst in copper-light. De andere taal gedempt, vlag op circa 65%.
Inter, 13 px, klikvlak minimaal 38 px hoog, op mobiel bij voorkeur 44 px.
Desktop: rechts naast "Contact". Mobiel: direct zichtbaar in de menubalk, links van de hamburger, dus niet verstopt in het menu. Het moet passen op 360 px. Op 768 px mag de ruimte tussen de menu-items iets kleiner.
Het zijn echte links (<a href hreflang lang>) die ook zonder JavaScript werken, met aria-current op de actieve taal en een duidelijk label ("Nederlands", "English").
Behoud querystring en anker bij het wisselen, bijvoorbeeld op de contactpagina.
Stap 3: automatische taalkeuze
Alleen bij het eerste bezoek en alleen op de homepage /, vóór de doorverwijzing naar /portfolio. Nooit op andere pagina's en nooit voor bots.
Staat er ergens Nederlands in navigator.languages, dan NL. Anders EN. Niet op basis van IP.
Een klik op de taalknop wordt onthouden (localStorage, sleutel gz-lang) en wint altijd. Lees en schrijf in try/catch. Geen flits van de verkeerde pagina en nooit een lus.
Stap 4: vertalen

Alles vertalen: menu, portfolio, alle detailpagina's met maakproces, Over Gijs, Het proces, contactformulier met foutmeldingen, footer, film, bericht, foutpagina's, metadata en alt-teksten.

Toon:

Brits Engels, warm, ambachtelijk en eenvoudig. Geen reclametaal. Niet woord voor woord, maar wel dezelfde feiten: niets toevoegen of weglaten.
Zelfde perspectief als nu: werkbeschrijvingen en citaten in de ik-vorm, overige teksten in de derde persoon over Gijs. Geen "we".
Maten en data blijven gelijk, in Engelse notatie (4–7 March 2027).
Vaste termen: metaalkunstenaar = metal artist; oud ijzer = scrap iron; RVS = stainless steel; messing = brass; maatwerk = custom work; verkocht = sold; het maakproces = the making process.
KWF Kankerbestrijding = KWF Dutch Cancer Society. Namen als Gijzerwerken, Schiedam en Nock Nock Art Fair blijven staan.
Titels van werken vertalen (Het Lint = The Ribbon), eigennamen en plantennamen als Musa Basjoo niet.

Deze teksten letterlijk gebruiken:

Ondertitel portfolio: "Old metal that lives on forever"

Bericht: kop "Thank you all for your support!", tekst "From 4 to 7 March I will be at Nock Nock Art Fair in Amsterdam. I am bringing a selection of my metal sculptures and will auction an iron ribbon there for KWF Dutch Cancer Society. I would love to see you there!"

Film: "Sound on", "Sound off", "Play the film", "Play again"; pauzeren, afspelen en groot beeld als "Pause", "Play" en "Full screen". De ondertitels in de film zijn al Engels.

Over Gijs: "Metal artist — Schiedam", "The story", "The workshop", "Where it began", "At the market, among my wooden furniture and animals made of old metal. One of the starting points of Gijzerwerken."

Het Verhaal:

"I make flowers and plants from recycled metal. With my work I want to show that old metal can be turned into the most fragile forms in nature. Metal and nature are two worlds that are normally far apart. With the right techniques and a lot of patience, I bring them together. That challenge is exactly what I love most about my work."
"I have always worked with my hands. In my spare time I made furniture from steel and wood. In 2024 I quit my job and went travelling through Australia and New Zealand. There I made my first metal flowers, and I came back with a passion."
"My parents' garden was full of flowers and plants, and I always loved that. Now I find my inspiration in my travels and in the nature around me. And so, step by step, my own botanical garden of metal is growing."

Van deze twee werken bestaat een originele Engelse tekst van Gijs zelf. Gebruik die in plaats van een vertaling. Staat er in de Nederlandse tekst meer, vertaal dan alleen dat extra deel erbij:

Musa Basjoo: "Musa basjoo, one life, given fully, then passed on. Every copper leaf is made by hand, and no two are the same size or shape. Just like real leaves. Together, they form a plant almost two meters tall. This plant has no trunk. It's made of rolled leaves that open from the center, upward, layer by layer. New leaves grow, old ones fade and die, and then it all starts over again."

Anthurium: "The anthurium is a beautiful tropical flower that grows in the warm rainforests of Central and South America. This one is made from old metals. The leaf is made from copper from an old boiler. The stem and pistil are made from old steel. The base is made from brass, from an old drum cymbal. Old materials, new life."

Zet in deze twee teksten alleen "meters" en "center" om naar Britse spelling.

Maak docs/vertaling-nl-en.md met per pagina en per werk de Nederlandse en Engelse tekst onder elkaar, zodat Gijs kan meelezen. Zet bovenaan de zinnen waar je over twijfelde.

Stap 5: contactformulier

Zelfde Formspree-adres voor beide talen, met een verborgen veld taal (nl of en). Het onderwerp komt bij Gijs altijd in het Nederlands binnen, ook als de bezoeker het in het Engels kiest. Links als ?onderwerp=Maatwerk&stuk=... blijven werken in beide talen.

Stap 6: Google
hreflang nl, en en x-default (naar NL) op elke pagina, wederkerig, met absolute URL's. Canonical per taal.
Vertaalde titels en beschrijvingen, og:locale per taal (nl_NL, en_GB), inLanguage in de JSON-LD.
Sitemap uitbreiden met alle Engelse pagina's.
Niet aanpassen
Vormgeving, beelden en de overige Nederlandse teksten. Geen nieuwe dependencies. React 18 en PostCSS 8.4.31 blijven.
Geen transform, will-change of backdrop-filter aan de navbar toevoegen (bestaand iOS-probleem).
Controle
Bewaar vóór stap 1, maar ná de nieuwe tekst op Over Gijs, een export van de huidige site buiten de repo. Vergelijk na afloop alle Nederlandse pagina's: zichtbare tekst, titels, beschrijvingen en canonicals zijn gelijk. Meld elk verschil.
Build slaagt; elke Nederlandse pagina heeft een Engelse tegenhanger en omgekeerd.
Zoek in out/en naar achtergebleven Nederlands, ook in alt-teksten, aria-labels, metadata en JSON-LD.
Playwright met channel: 'chrome' op 360, 390, 768, 820 en 1440 px, in beide talen:
knop zichtbaar, niets in de menubalk overlapt of breekt af;
wisselen op elke soort pagina gaat heen en terug naar dezelfde pagina;
eerste bezoek met Nederlandse, Engelse en Duitse browsertaal; daarna wint een eigen keuze;
de film, het bericht en de hero van Over Gijs werken in het Engels. De naam blijft vrij van gezicht en GG-logo. Verstuur geen echte testberichten via het formulier: onderschep het verzoek en controleer de inhoud.
Werk CLAUDE.md bij, ook met de regel dat elk nieuw werk voortaan twee talen krijgt.
Afronden

Tag checkpoint-voor-nl-en op de laatste commit van main vóór het samenvoegen. Is alles groen en nagekeken door reviewer, voeg de branch dan samen met main en push. Controleer daarna live: /over, /en/over, een detailpagina in beide talen, een niet-bestaande pagina onder / en onder /en/, en de sitemap.

Sluit af met een korte samenvatting, de twijfelzinnen voor Gijs en wat Luke op zijn iPhone moet nalopen.

---

## Akkoord van Luke op het plan (19-12-2026), woordelijk

Akkoord met het plan: eerst de nieuwe tekst op Over Gijs (tag, commit en push naar main), daarna de branch nl-en volgens jouw volgorde.

Keuzes:
- Deelafbeelding: ja, een Engelse variant in hetzelfde ontwerp, met "Upcycled Metal Art • Schiedam".
- "2021 · Actief sinds": laten staan tot Gijs antwoordt. In het Engels "Active since".
- Stemregel in CLAUDE.md: aanscherpen zoals je voorstelt.
- gz-lang, de knop in de balk en het vervallen noodventiel: akkoord.

Neem deze vier punten mee:

1. Foutpagina's niet vindbaar maken. /niet-gevonden en /en/404 zijn gewone pagina's en geven dus status 200. Geef beide noindex, zonder hreflang en canonical, en houd ze uit de sitemap. Haal out/niet-gevonden.html na het kopiëren weg als de 404 daarna nog goed werkt. Controleer live dat een onbekend adres onder / en onder /en/ echt status 404 geeft, met het menu in de juiste taal.

2. Sitemap: zet bij lastmod niet automatisch de builddatum op alle pagina's. Gebruik een echte wijzigingsdatum of laat lastmod weg. Alle adressen die nu in public/sitemap.xml staan moeten terugkomen, en robots.txt moet naar de juiste sitemap blijven wijzen.

3. error en global-error: bepaal de taal uit het pad (/en of niet). Kan dat op die plek niet betrouwbaar, toon dan een korte tekst in beide talen.

4. Live ook controleren: /en, /en/ en /en/portfolio openen zonder fout of doorverwijslus, en / blijft Nederlands voor een bezoeker met Nederlandse browsertaal.

De rest uitvoeren zoals beschreven, tot en met samenvoegen en pushen. Loopt het venster vol, werk dan eerst het standbestand bij, zodat een nieuwe sessie verder kan.
