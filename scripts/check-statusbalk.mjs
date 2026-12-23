// Toets: de menubalk is het voorste element aan de bovenrand van het scherm.
//
// Waarom: Safari 26 op iPhone negeert theme-color en kleurt het gebied achter klok en batterij zelf.
// Het kijkt welk element 4 px onder de bovenrand vooraan ligt en negeert daarbij pointer-events: none.
// Is dat een fixed of sticky element met een dekkende achtergrond, dan trekt Safari die kleur door
// tot boven in het scherm. Ligt er iets anders vooraan (ook doorzichtig), dan schijnt de scrollende
// pagina boven de menubalk uit. Een treffer op body::before of body::after telt als een treffer op
// body zelf, en body is niet fixed.
//
// De toets bootst dat na in Chrome: pointer-events overal aan, dan document.elementFromPoint op 4 px.
//
// Gebruik: npm run build && node scripts/serve-out.mjs out 4173   (in een tweede venster)
//          node scripts/check-statusbalk.mjs [basisadres]           (standaard http://127.0.0.1:4173)
// Exit 1 bij een fout.
import { chromium } from "@playwright/test";

const base = (process.argv[2] || "http://127.0.0.1:4173").replace(/\/$/, "");
const NL = ["/portfolio", "/tuin", "/over", "/proces", "/contact", "/portfolio/het-lint"];
const PAGES = [...NL, ...NL.map((p) => "/en" + p)];
const SCROLLS = [0, 500];

const browser = await chromium.launch({ channel: "chrome" });
const context = await browser.newContext({ viewport: { width: 393, height: 852 } });
const page = await context.newPage();
const errors = [];
let checks = 0;

for (const path of PAGES) {
  const response = await page.goto(base + path, { waitUntil: "load" });
  if (!response || response.status() !== 200) {
    errors.push(`${path}: status ${response ? response.status() : "geen antwoord"}`);
    continue;
  }
  // Safari negeert pointer-events: none bij deze meting; elementFromPoint doet dat niet vanzelf.
  await page.addStyleTag({ content: "*, *::before, *::after { pointer-events: auto !important }" });

  for (const y of SCROLLS) {
    // Opnieuw scrollen tot de stand klopt: zolang foto's nog laden kan de pagina korter zijn dan 500 px scroll.
    await page
      .waitForFunction((top) => (window.scrollTo(0, top), Math.abs(window.scrollY - top) < 1), y, { timeout: 15000, polling: 200 })
      .catch(() => {});
    await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));

    const result = await page.evaluate(() => {
      const describe = (el) =>
        el ? el.tagName + (el.id ? "#" + el.id : "") + (el.className && typeof el.className === "string" ? "." + el.className.split(" ")[0] : "") : "niets";
      const out = { scrollY: Math.round(window.scrollY), top: [], grain: null, pageLayer: null };
      // Bovenrand: links, midden en rechts op 4 px.
      for (const x of [4, innerWidth / 2, innerWidth - 4]) {
        const el = document.elementFromPoint(x, 4);
        const nav = el ? el.closest("nav") : null;
        let reason = null;
        if (!nav) reason = "ligt niet in de menubalk";
        else {
          const cs = getComputedStyle(nav);
          const r = nav.getBoundingClientRect();
          if (cs.position !== "fixed") reason = `menubalk is ${cs.position}, niet fixed`;
          else if (Math.round(r.top) !== 0) reason = `menubalk begint op ${r.top}px`;
          else if (Math.round(r.width) !== innerWidth) reason = `menubalk is ${r.width}px breed`;
          else if (cs.backgroundColor !== "rgb(10, 10, 10)") reason = `achtergrond menubalk is ${cs.backgroundColor}`;
        }
        out.top.push({ x: Math.round(x), el: describe(el), reason });
      }
      // De korrel ligt nog over de pagina: onder de menubalk is body (= body::before) het voorste element.
      const g = getComputedStyle(document.body, "::before");
      out.grain = { position: g.position, zIndex: g.zIndex, opacity: g.opacity, image: g.backgroundImage !== "none" };
      const mid = document.elementFromPoint(innerWidth / 2, innerHeight / 2);
      out.pageLayer = { isBody: mid === document.body, el: describe(mid) };
      return out;
    });

    const where = `${path} (gescrold ${y}px)`;
    if (result.scrollY !== y) errors.push(`${where}: scrollY is ${result.scrollY}`);
    for (const t of result.top) {
      checks++;
      if (t.reason) errors.push(`${where}: op x=${t.x}, y=4 ligt ${t.el} vooraan: ${t.reason}`);
    }
    checks++;
    const g = result.grain;
    if (g.position !== "fixed" || !g.image || Number(g.opacity) <= 0)
      errors.push(`${where}: korrel ontbreekt (position ${g.position}, opacity ${g.opacity}, beeld ${g.image})`);
    else if (!result.pageLayer.isBody)
      errors.push(`${where}: korrel ligt niet over de pagina (voorste element midden in beeld: ${result.pageLayer.el}, z-index korrel ${g.zIndex})`);
  }
}

await browser.close();

if (errors.length) {
  console.error(`ROOD: ${errors.length} fout(en) op ${base}`);
  for (const e of errors) console.error("  - " + e);
  process.exit(1);
}
console.log(`GROEN: ${checks} controles op ${PAGES.length} pagina's (${base}); de menubalk ligt vooraan op 4 px en de korrel ligt over de pagina.`);
