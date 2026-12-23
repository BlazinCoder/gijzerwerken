#!/usr/bin/env node
/**
 * Maakt responsive WebP-varianten van elke JPG onder public/ (draait als prebuild en predev).
 *
 *   public/images/portfolio/pioenroos.jpg
 *     → public/varianten/images/portfolio/pioenroos-480.webp, -800, -1200 (en -1600 waar het origineel breed genoeg is)
 *
 * - Breedtes 480/800/1200/1600, nooit breder dan het origineel; is het origineel smaller dan 1600,
 *   dan is de originele breedte de bovenste variant. Een bron van 2400 px of breder krijgt ook 2400.
 * - WebP q82, smartSubsample (rood/koper), EXIF-oriëntatie toegepast, ICC-profiel behouden.
 * - Originele JPG's blijven staan: fallback in <picture> én OG-images.
 * - Lokaal incrementeel: een variant die nieuwer is dan zijn bron wordt overgeslagen.
 * - Schrijft src/data/image-variants.json ({ "/images/…jpg": { w: [480, 800, …], r, j? } }); next.config.mjs
 *   leest dat in. Is een WebP niet kleiner dan de JPG, dan vervalt hij en staat de JPG zelf (j = breedte) in de srcset.
 * - Faalt (exit 1) als na afloop een JPG niet al zijn varianten heeft.
 *
 * Varianten en manifest staan in .gitignore: ze worden bij elke build opnieuw gemaakt.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const PUBLIC = path.join(ROOT, "public");
const OUT_DIR = path.join(PUBLIC, "varianten");
const MANIFEST = path.join(ROOT, "src", "data", "image-variants.json");

const WIDTHS = [480, 800, 1200, 1600];
const XL_WIDTH = 2400; // extra variant, alleen voor bronnen van 2400 px of breder
const QUALITY = 82;
const SOURCE_RE = /\.jpe?g$/i;
// Niet scannen: de varianten zelf, de deelkaarten (scripts/generate-og-cards.ts), en lokale
// foto-back-ups die in .gitignore staan (die bestaan niet in de Cloudflare-build).
const SKIP_DIRS = new Set([OUT_DIR, path.join(PUBLIC, "og"), path.join(PUBLIC, "images", "portfolio", "originals")]);
const CONCURRENCY = 4;

function walk(dir) {
  if (SKIP_DIRS.has(dir)) return [];
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    if (e.name.startsWith(".")) return [];
    const full = path.join(dir, e.name);
    if (e.isDirectory()) return walk(full);
    return e.isFile() && SOURCE_RE.test(e.name) ? [full] : [];
  });
}

/** "/images/portfolio/a b.JPG" (publieke URL-vorm van een bronbestand) */
const publicUrl = (file) => "/" + path.relative(PUBLIC, file).split(path.sep).join("/");

/** Pad van een variant op schijf; moet overeenkomen met variantUrl() in src/lib/imageVariants.ts */
const variantFile = (file, w) =>
  path.join(OUT_DIR, path.relative(PUBLIC, file).replace(SOURCE_RE, "") + `-${w}.webp`);

function targetWidths(origWidth) {
  // Schermvullende foto's (hero op /over) worden op 2400 px aangeleverd: die krijgen ook een
  // variant van 2400, anders is 1600 de grootste en wordt de foto op brede schermen zacht.
  if (origWidth >= XL_WIDTH) return [...WIDTHS, XL_WIDTH];
  if (origWidth > WIDTHS[WIDTHS.length - 1]) return [...WIDTHS];
  // Een stap vlak onder het origineel (1200 bij 1201 breed) voegt niets toe: dan alleen het origineel
  const ws = WIDTHS.filter((w) => w < origWidth * 0.9);
  ws.push(origWidth);
  return ws;
}

const readPrevManifest = () => {
  try {
    return { data: JSON.parse(fs.readFileSync(MANIFEST, "utf8")), mtime: fs.statSync(MANIFEST).mtimeMs };
  } catch {
    return { data: {}, mtime: 0 };
  }
};
const PREV = readPrevManifest();

const isFresh = (out, srcMtime) => fs.existsSync(out) && fs.statSync(out).size > 0 && fs.statSync(out).mtimeMs >= srcMtime;

/**
 * Manifest-entry: { w: [WebP-breedtes], r: breedte/hoogte, j?: breedte van de JPG }.
 * Een WebP die niet kleiner is dan de JPG (al zwaar gecomprimeerde WhatsApp-foto's) heeft geen
 * zin: die vervalt, en de originele JPG staat dan op zijn eigen breedte in de srcset (`j`).
 */
async function processFile(file) {
  const url = publicUrl(file);
  const srcStat = fs.statSync(file);
  const prev = PREV.data[url];
  if (Array.isArray(prev?.w) && typeof prev.r === "number" && PREV.mtime >= srcStat.mtimeMs && prev.w.every((w) => isFresh(variantFile(file, w), srcStat.mtimeMs))) {
    return { url, entry: prev, made: 0 };
  }

  const meta = await sharp(file).metadata();
  const rotated = (meta.orientation ?? 1) >= 5;
  const width = meta.autoOrient?.width ?? (rotated ? meta.height : meta.width);
  const height = meta.autoOrient?.height ?? (rotated ? meta.width : meta.height);
  if (!width || !height) throw new Error(`Geen afmetingen gevonden voor ${file}`);
  const r = Math.round((width / height) * 1000) / 1000;
  const kept = [];
  let made = 0;
  let dropped = false;
  for (const w of targetWidths(width)) {
    const out = variantFile(file, w);
    if (!isFresh(out, srcStat.mtimeMs)) {
      fs.mkdirSync(path.dirname(out), { recursive: true });
      await sharp(file)
        .rotate()
        .resize({ width: w, withoutEnlargement: true })
        .keepIccProfile()
        .webp({ quality: QUALITY, smartSubsample: true, effort: 5 })
        .toFile(out);
      made++;
    }
    if (fs.statSync(out).size >= srcStat.size) {
      fs.unlinkSync(out);
      dropped = true;
    } else {
      kept.push(w);
    }
  }
  return { url, entry: dropped ? { w: kept, r, j: width } : { w: kept, r }, made };
}

async function main() {
  const t0 = Date.now();
  if (!fs.existsSync(PUBLIC)) throw new Error(`public/ niet gevonden in ${ROOT}`);
  const files = walk(PUBLIC).sort();

  // Twee bronnen die op dezelfde variantnaam uitkomen (a.jpg + a.JPG, a.jpg + a.jpeg) → stoppen
  const seen = new Map();
  for (const f of files) {
    const key = variantFile(f, 0).toLowerCase();
    if (seen.has(key)) throw new Error(`Botsende variantnamen: ${seen.get(key)} en ${f}`);
    seen.set(key, f);
  }

  const results = [];
  let i = 0;
  await Promise.all(
    Array.from({ length: CONCURRENCY }, async () => {
      while (i < files.length) {
        const f = files[i++];
        results.push(await processFile(f));
      }
    }),
  );

  // Verouderde varianten opruimen (bron verwijderd of hernoemd)
  const byUrl = new Map(results.map((r) => [r.url, r]));
  const expected = new Set(files.flatMap((f) => byUrl.get(publicUrl(f)).entry.w.map((w) => variantFile(f, w))));
  let removed = 0;
  const sweep = (dir) => {
    if (!fs.existsSync(dir)) return;
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, e.name);
      if (e.isDirectory()) {
        sweep(full);
        if (fs.readdirSync(full).length === 0) fs.rmdirSync(full);
      } else if (!expected.has(full)) {
        fs.unlinkSync(full);
        removed++;
      }
    }
  };
  sweep(OUT_DIR);

  // Controle: elke bron heeft al zijn varianten, niet leeg
  const missing = [...expected].filter((f) => !fs.existsSync(f) || fs.statSync(f).size === 0);
  if (missing.length) {
    console.error(`✖ ${missing.length} variant(en) ontbreken:\n  ` + missing.map((m) => path.relative(ROOT, m)).join("\n  "));
    process.exit(1);
  }

  // Elke bron moet minstens één kandidaat hebben (WebP of de JPG zelf)
  const empty = results.filter((r) => r.entry.w.length === 0 && !r.entry.j);
  if (empty.length) {
    console.error(`✖ geen varianten voor: ${empty.map((r) => r.url).join(", ")}`);
    process.exit(1);
  }

  const manifest = Object.fromEntries(results.sort((a, b) => a.url.localeCompare(b.url)).map((r) => [r.url, r.entry]));
  fs.mkdirSync(path.dirname(MANIFEST), { recursive: true });
  fs.writeFileSync(MANIFEST, JSON.stringify(manifest, null, 0) + "\n");

  const made = results.reduce((s, r) => s + r.made, 0);
  console.log(
    `✓ beeldvarianten: ${files.length} JPG's, ${expected.size} varianten (${made} nieuw, ${removed} opgeruimd) in ${((Date.now() - t0) / 1000).toFixed(1)} s`,
  );
}

main().catch((err) => {
  console.error("✖ generate-image-variants:", err);
  process.exit(1);
});
