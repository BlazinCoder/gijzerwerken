// Draait na `next build` (npm-script "postbuild", dus ook op Cloudflare Pages).
// 1. Zet de Nederlandse 404 op zijn plek: out/niet-gevonden.html → out/404.html.
//    Met twee root layouts maakt Next zelf alleen een kale 404.html zonder menu.
// 2. Controleert de 404's van beide talen en stopt de build (exit 1) als er iets niet klopt.
import fs from "node:fs";
import path from "node:path";

const out = path.resolve("out");
const fail = (msg) => {
  console.error(`✖ postbuild: ${msg}`);
  process.exit(1);
};

if (!fs.existsSync(out)) {
  console.warn("⚠ postbuild: geen out/ (geen static export) — niets te doen.");
  process.exit(0);
}

const source = path.join(out, "niet-gevonden.html");
const target = path.join(out, "404.html");
if (!fs.existsSync(source)) fail("out/niet-gevonden.html ontbreekt (src/app/(nl)/niet-gevonden/page.tsx).");
fs.copyFileSync(source, target);
// De bronpagina zelf hoort niet op de site: anders bestaat /niet-gevonden als gewone pagina (status 200).
fs.rmSync(source);
fs.rmSync(path.join(out, "niet-gevonden.txt"), { force: true });

// Een 404 moet het menu in de juiste taal hebben en mag niet vindbaar zijn.
function check404(file, expect) {
  const rel = path.relative(out, file);
  if (!fs.existsSync(file)) fail(`${rel} ontbreekt.`);
  const html = fs.readFileSync(file, "utf8");
  const head = html.slice(0, html.indexOf("</head>"));
  const visible = html
    .replace(/<script[\s\S]*?<\/script>/g, "")
    .replace(/<style[\s\S]*?<\/style>/g, "");
  if (!new RegExp(`<html[^>]*\\slang="${expect.lang}"`).test(html)) fail(`${rel}: <html lang="${expect.lang}"> ontbreekt.`);
  if (!visible.includes(expect.text)) fail(`${rel}: tekst "${expect.text}" ontbreekt.`);
  if (!visible.includes("<nav")) fail(`${rel}: het menu ontbreekt.`);
  if (!/<meta name="robots" content="noindex/.test(head)) fail(`${rel}: noindex ontbreekt.`);
  if (/<meta name="robots" content="index/.test(head)) fail(`${rel}: er staat ook een index-regel.`);
  if (/rel="canonical"/.test(head)) fail(`${rel}: heeft een canonical.`);
  if (/hreflang=/i.test(head)) fail(`${rel}: heeft hreflang-links.`);
}

check404(target, { lang: "nl", text: "Deze pagina is nog in de smederij" });
// De Engelse 404 komt rechtstreeks uit src/app/en/404/page.tsx; Cloudflare Pages serveert bij een
// onbekend adres de dichtstbijzijnde 404.html, dus onder /en/ deze.
check404(path.join(out, "en", "404.html"), { lang: "en-GB", text: "This page is still in the forge" });

console.log("✓ postbuild: out/404.html (nl) en out/en/404.html (en) op hun plek en gecontroleerd.");
