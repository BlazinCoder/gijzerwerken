#!/usr/bin/env node
/**
 * Hoofdfoto van /over: Gijs in de werkplaats (bron: IMG_3021.JPG, 3840×2160).
 *
 *   node scripts/convert-over-hero.mjs [pad naar de bron]     (standaard ~/Downloads/IMG_3021.JPG)
 *
 * Maakt in public/images/portfolio/:
 *   gijs-werkplaats.jpg         hele foto, 2400 px breed (desktop)
 *   gijs-werkplaats-mobiel.jpg  uitsnede 1728×2160 vanaf x=307, y=0 → 1200×1500 (staand, mobiel)
 *
 * JPEG q84, zonder EXIF (sharp laat alle metadata weg, dus ook geen locatie). De kleuren worden
 * niet aangepast; de bron is sRGB. Het origineel wordt alleen gelezen. De WebP-varianten maakt
 * scripts/generate-image-variants.mjs bij de build.
 */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUT_DIR = path.join(ROOT, "public", "images", "portfolio");
const SRC = process.argv[2] ?? path.join(os.homedir(), "Downloads", "IMG_3021.JPG");
const QUALITY = 84;
const CROP = { left: 307, top: 0, width: 1728, height: 2160 };

if (!fs.existsSync(SRC)) {
  console.error(`Bron niet gevonden: ${SRC}`);
  process.exit(1);
}

const meta = await sharp(SRC).metadata();
if (meta.width !== 3840 || meta.height !== 2160) {
  console.error(`Onverwachte maat ${meta.width}×${meta.height} (verwacht 3840×2160): de uitsnede klopt dan niet.`);
  process.exit(1);
}

const wide = path.join(OUT_DIR, "gijs-werkplaats.jpg");
const tall = path.join(OUT_DIR, "gijs-werkplaats-mobiel.jpg");

await sharp(SRC).resize({ width: 2400 }).jpeg({ quality: QUALITY }).toFile(wide);
await sharp(SRC).extract(CROP).resize({ width: 1200, height: 1500 }).jpeg({ quality: QUALITY }).toFile(tall);

for (const file of [wide, tall]) {
  const m = await sharp(file).metadata();
  const kb = Math.round(fs.statSync(file).size / 1024);
  console.log(`${path.relative(ROOT, file)}  ${m.width}×${m.height}  ${kb} kB  exif: ${m.exif ? "JA" : "nee"}`);
}
