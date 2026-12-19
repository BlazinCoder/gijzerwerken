// Mini-server die Cloudflare Pages nabootst: schone URL's, dichtstbijzijnde 404.html omhoog, Range.
import http from "node:http"; import fs from "node:fs"; import path from "node:path";
const root = path.resolve(process.argv[2]); const port = Number(process.argv[3] || 4173);
const types = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".txt": "text/plain", ".xml": "application/xml", ".jpg": "image/jpeg", ".png": "image/png", ".webp": "image/webp", ".mp4": "video/mp4", ".woff2": "font/woff2", ".ico": "image/x-icon" };
const isFile = (p) => { try { return fs.statSync(p).isFile(); } catch { return false; } };
http.createServer((req, res) => {
  let p;
  try { p = decodeURIComponent(new URL(req.url, "http://x").pathname); } catch { res.writeHead(400); return res.end("400"); }
  // Zoals Cloudflare Pages (gemeten op gijzerwerken.com 19-12-2026: /portfolio/ → 308 /portfolio):
  // een schuine streep achter een pagina die als <pad>.html bestaat, stuurt door naar het adres zonder.
  if (p.length > 1 && p.endsWith("/")) {
    p = p.slice(0, -1);
    const target = path.join(root, p + ".html");
    if (target.startsWith(root + path.sep) && isFile(target)) { res.writeHead(308, { Location: p + (new URL(req.url, "http://x").search) }); return res.end(); }
  }
  let file = path.join(root, p); let status = 200;
  if (file !== root && !file.startsWith(root + path.sep)) { res.writeHead(403); return res.end(); }
  if (p === "/") file = path.join(root, "index.html");
  else if (!isFile(file)) { if (isFile(file + ".html")) file += ".html"; else if (isFile(path.join(file, "index.html"))) file = path.join(file, "index.html"); else {
    status = 404; let dir = path.dirname(file);
    for (;;) { const c = path.join(dir, "404.html"); if (isFile(c)) { file = c; break; } if (dir === root || !dir.startsWith(root + path.sep)) { file = null; break; } dir = path.dirname(dir); }
  } }
  if (!file) { res.writeHead(404); return res.end("404"); }
  const size = fs.statSync(file).size; const type = types[path.extname(file)] || "application/octet-stream";
  const range = req.headers.range && /bytes=(\d*)-(\d*)/.exec(req.headers.range);
  if (range && status === 200 && (range[1] || range[2])) {
    // "bytes=-500" = de laatste 500 bytes; "bytes=500-" = vanaf 500 tot het einde.
    const s = range[1] ? Number(range[1]) : Math.max(0, size - Number(range[2]));
    const e = range[1] && range[2] ? Math.min(Number(range[2]), size - 1) : size - 1;
    if (s >= size || s > e) { res.writeHead(416, { "Content-Range": `bytes */${size}` }); return res.end(); }
    res.writeHead(206, { "Content-Type": type, "Content-Range": `bytes ${s}-${e}/${size}`, "Accept-Ranges": "bytes", "Content-Length": e - s + 1 }); return fs.createReadStream(file, { start: s, end: e }).pipe(res); }
  res.writeHead(status, { "Content-Type": type, "Content-Length": size, "Accept-Ranges": "bytes" }); fs.createReadStream(file).pipe(res);
}).listen(port, "127.0.0.1", () => console.log("listening", port));
