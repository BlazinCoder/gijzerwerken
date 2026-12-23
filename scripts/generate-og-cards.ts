/**
 * Maakt per werk en per taal een deelkaart van 1200×630 (WhatsApp, Instagram, Facebook, LinkedIn):
 * links de foto die overloopt in de donkere pagina, rechts titel en materiaal in de huisstijl.
 *
 *   public/og/<slug>.jpg (Nederlands) en public/og/<slug>-en.jpg (Engels)
 *
 * Draait in prebuild (na de beeldvarianten), dus een nieuw werk in src/data/portfolio.ts krijgt zijn
 * kaart vanzelf. public/og staat in .gitignore. Lokaal incrementeel: een kaart die nieuwer is dan de
 * foto, de data en dit script wordt overgeslagen. Los draaien: npm run og.
 * De lettertypen staan in scripts/fonts (satori leest geen woff2), zodat de build geen netwerk nodig heeft.
 */
import fs from "node:fs";
import path from "node:path";
import satori from "satori";
import sharp from "sharp";
import { getPortfolioItems, type PortfolioItem } from "../src/data/portfolio";

const ROOT = path.resolve(__dirname, "..");
const PUBLIC = path.join(ROOT, "public");
const OUT = path.join(PUBLIC, "og");
const W = 1200;
const H = 630;
const LANGS = ["nl", "en"] as const;

const font = (file: string) => fs.readFileSync(path.join(ROOT, "scripts", "fonts", file));
const fonts = [
  { name: "Playfair", data: font("playfair-display-latin-400-normal.woff"), weight: 400 as const, style: "normal" as const },
  { name: "Inter", data: font("inter-latin-500-normal.woff"), weight: 500 as const, style: "normal" as const },
];

type Node = { type: string; props: Record<string, unknown> };
const el = (style: Record<string, unknown>, children?: unknown): Node => ({
  type: "div",
  props: { style: { display: "flex", ...style }, children },
});

/** "50% 30%" → [0.5, 0.3]; standaard het midden */
function focus(position?: string): [number, number] {
  const m = /([\d.]+)%\s+([\d.]+)%/.exec(position ?? "");
  return m ? [Number(m[1]) / 100, Number(m[2]) / 100] : [0.5, 0.5];
}

async function card(item: PortfolioItem, out: string) {
  const src = path.join(PUBLIC, item.imageSrc);
  const { data, info } = await sharp(src).rotate().toBuffer({ resolveWithObject: true });
  // Staand: 560 px breed. Liggend: tot 700 px, zodat er minder van de foto afvalt.
  const boxW = Math.round(Math.min(700, Math.max(560, H * (info.width / info.height) * 0.85)));
  const scale = Math.max(boxW / info.width, H / info.height);
  const w = Math.max(boxW, Math.round(info.width * scale));
  const h = Math.max(H, Math.round(info.height * scale));
  const [fx, fy] = focus(item.cardPosition);
  const photo = await sharp(data)
    .resize(w, h)
    .extract({ left: Math.round((w - boxW) * fx), top: Math.round((h - H) * fy), width: boxW, height: H })
    .toBuffer();
  // De rechterrand van de foto lost op in de paginakleur
  const fade = Buffer.from(
    `<svg width="${boxW}" height="${H}"><defs><linearGradient id="g"><stop offset="0.62" stop-color="#0a0a0a" stop-opacity="0"/><stop offset="1" stop-color="#0a0a0a"/></linearGradient></defs><rect width="100%" height="100%" fill="url(#g)"/></svg>`,
  );
  const logo = await sharp(path.join(PUBLIC, "images", "logo-white.png")).trim().resize({ height: 84 }).toBuffer();
  const left = boxW + 28;
  const size = item.title.length > 24 ? 52 : item.title.length > 15 ? 60 : 72;
  const text = await satori(
    el({ width: W - left - 56, height: H, flexDirection: "column", justifyContent: "center" }, [
      el({ fontFamily: "Playfair", fontSize: size, lineHeight: 1.12, color: "#f5f0eb" }, item.title),
      el({ width: 72, height: 3, background: "#c47a2a", marginTop: 28 }),
      el(
        { fontFamily: "Inter", fontSize: 22, lineHeight: 1.45, letterSpacing: 2.4, color: "#e8a849", marginTop: 28 },
        item.material.toUpperCase(),
      ),
      el({ fontFamily: "Inter", fontSize: 22, color: "rgba(245,240,235,0.7)", marginTop: 44 }, "Gijs Gonlag  ·  gijzerwerken.com"),
    ]) as never,
    { width: W - left - 56, height: H, fonts },
  );
  await sharp({ create: { width: W, height: H, channels: 3, background: "#0a0a0a" } })
    .composite([
      { input: photo, left: 0, top: 0 },
      { input: fade, left: 0, top: 0 },
      { input: Buffer.from(text), left, top: 0 },
      { input: logo, left: W - 56 - 84, top: 40 },
    ])
    .jpeg({ quality: 84, mozjpeg: true })
    .toFile(out);
}

async function main() {
  fs.mkdirSync(OUT, { recursive: true });
  const mtime = (f: string) => fs.statSync(f).mtimeMs;
  const deps = Math.max(mtime(__filename), mtime(path.join(ROOT, "src", "data", "portfolio.ts")));
  const wanted = new Set<string>();
  let made = 0;
  for (const lang of LANGS) {
    for (const item of getPortfolioItems(lang)) {
      const out = path.join(OUT, `${item.id}${lang === "nl" ? "" : `-${lang}`}.jpg`);
      wanted.add(out);
      if (fs.existsSync(out) && mtime(out) >= Math.max(deps, mtime(path.join(PUBLIC, item.imageSrc)))) continue;
      await card(item, out);
      made++;
    }
  }
  // Kaarten van verwijderde werken opruimen
  for (const f of fs.readdirSync(OUT)) if (!wanted.has(path.join(OUT, f))) fs.rmSync(path.join(OUT, f));
  console.log(`✓ deelkaarten: ${wanted.size} klaar in public/og (${made} nieuw).`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
