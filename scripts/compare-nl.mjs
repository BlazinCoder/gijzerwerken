// Vergelijkt de Nederlandse pagina's van een nieuwe export met een bewaarde export (baseline).
// Gebruik: node scripts/compare-nl.mjs <baseline-out> [nieuwe-out]
// "Moet gelijk" (exit 1 bij verschil): zichtbare tekst, title, description, canonical, <html lang>.
// "Ter info": robots, og/twitter, hreflang, JSON-LD, alt/aria-teksten, links.
// De taalknop (data-taalknop) wordt uit de nieuwe HTML gehaald voordat de tekst vergeleken wordt.
import fs from "node:fs";
import path from "node:path";

const [baseDir, newDir = "out"] = process.argv.slice(2);
if (!baseDir) {
  console.error("Gebruik: node scripts/compare-nl.mjs <baseline-out> [nieuwe-out]");
  process.exit(2);
}

function htmlFiles(dir, rel = "") {
  return fs.readdirSync(path.join(dir, rel), { withFileTypes: true }).flatMap((e) => {
    const p = path.join(rel, e.name);
    if (e.isDirectory()) return ["_next", "en", "images", "videos", "varianten"].includes(p) ? [] : htmlFiles(dir, p);
    return e.name.endsWith(".html") ? [p] : [];
  });
}

const decode = (s) =>
  s
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#x27;/g, "'")
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, " ");

function facts(html) {
  const head = html.slice(0, html.indexOf("</head>"));
  const attr = (re) => (re.exec(head)?.[1] !== undefined ? decode(re.exec(head)[1]) : null);
  const all = (re, src = html) => [...src.matchAll(re)].map((m) => decode(m[1]));
  const body = html
    .slice(html.indexOf("<body"))
    .replace(/<div[^>]*data-taalknop[^>]*>[\s\S]*?<\/div>/g, " ")
    .replace(/<input type="hidden" name="taal"[^>]*>/g, " ")
    .replace(/<script[\s\S]*?<\/script>/g, " ")
    .replace(/<style[\s\S]*?<\/style>/g, " ")
    .replace(/<noscript[\s\S]*?<\/noscript>/g, " ")
    .replace(/<!--[\s\S]*?-->/g, "");
  const text = decode(body.replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim();
  const jsonld = all(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g).map((j) => {
    try {
      return JSON.stringify(JSON.parse(j));
    } catch {
      return j;
    }
  });
  return {
    must: {
      lang: /<html[^>]*\slang="([^"]*)"/.exec(html)?.[1] ?? null,
      title: /<title>([^<]*)<\/title>/.exec(head)?.[1] ? decode(/<title>([^<]*)<\/title>/.exec(head)[1]) : null,
      description: attr(/<meta name="description" content="([^"]*)"/),
      canonical: attr(/<link rel="canonical" href="([^"]*)"/),
      tekst: text,
    },
    info: {
      robots: all(/<meta name="robots" content="([^"]*)"/g, head).join(" | "),
      og: all(/<meta property="(og:[^"]*" content="[^"]*)"/g, head).join(" | "),
      twitter: all(/<meta name="(twitter:[^"]*" content="[^"]*)"/g, head).join(" | "),
      hreflang: all(/<link rel="alternate" hrefLang="([^"]*" href="[^"]*)"/gi, head).join(" | "),
      jsonld: jsonld.join(" | "),
      alt: all(/\salt="([^"]*)"/g, body).join(" | "),
      aria: all(/\saria-label="([^"]*)"/g, body).join(" | "),
      placeholder: all(/\splaceholder="([^"]*)"/g, body).join(" | "),
      links: all(/<a\s[^>]*href="([^"]*)"/g, body).join(" | "),
    },
  };
}

function where(a, b) {
  let i = 0;
  while (i < a.length && i < b.length && a[i] === b[i]) i++;
  const cut = (s) => JSON.stringify(s.slice(Math.max(0, i - 60), i + 100));
  return `\n      oud: ${cut(a)}\n      nu:  ${cut(b)}`;
}

const baseFiles = htmlFiles(baseDir).sort();
const newFiles = new Set(htmlFiles(newDir));
let mustDiffs = 0;
const infoKinds = new Map();
const quiet = process.argv.includes("--kort");

for (const file of baseFiles) {
  if (!newFiles.has(file)) {
    console.log(`✖ ${file}: ontbreekt in de nieuwe export`);
    mustDiffs++;
    continue;
  }
  const a = facts(fs.readFileSync(path.join(baseDir, file), "utf8"));
  const b = facts(fs.readFileSync(path.join(newDir, file), "utf8"));
  const lines = [];
  for (const k of Object.keys(a.must)) {
    if (a.must[k] !== b.must[k]) {
      mustDiffs++;
      lines.push(`  ✖ ${k}:${where(String(a.must[k]), String(b.must[k]))}`);
    }
  }
  for (const k of Object.keys(a.info)) {
    if (a.info[k] !== b.info[k]) {
      infoKinds.set(k, (infoKinds.get(k) ?? 0) + 1);
      if (!quiet) lines.push(`  · ${k}:${where(a.info[k], b.info[k])}`);
    }
  }
  if (lines.length) console.log(`${file}\n${lines.join("\n")}`);
}
for (const file of newFiles) {
  if (!baseFiles.includes(file)) console.log(`· nieuw bestand (niet in de baseline): ${file}`);
}

console.log(
  `\n${baseFiles.length} Nederlandse pagina's vergeleken. Moet-gelijk-verschillen: ${mustDiffs}. ` +
    `Ter info: ${[...infoKinds].map(([k, n]) => `${k} op ${n}`).join(", ") || "geen"}.`,
);
process.exit(mustDiffs ? 1 : 0);
