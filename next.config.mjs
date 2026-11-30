import fs from "node:fs";

// Manifest van de WebP-varianten (scripts/generate-image-variants.mjs, draait als prebuild/predev).
// Ontbreekt het (verse clone zonder script), dan valt ResponsivePicture terug op de kale img.
let imageVariants = "{}";
try {
  imageVariants = fs.readFileSync(new URL("./src/data/image-variants.json", import.meta.url), "utf8");
} catch {
  console.warn("⚠ src/data/image-variants.json ontbreekt — draai `npm run images`; foto's gaan zonder WebP-varianten.");
}

/** @type {import('next').NextConfig} */
const nextConfig = {
  ...(process.env.NODE_ENV === "production" ? { output: "export" } : {}),
  images: {
    unoptimized: true,
  },
  env: {
    IMAGE_VARIANTS: imageVariants,
  },
};

export default nextConfig;
