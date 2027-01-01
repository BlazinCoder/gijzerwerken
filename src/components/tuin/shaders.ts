/**
 * Shaders voor de tuin (garden-scene.ts). Alles rekent in lineair licht zonder bovengrens (HDR);
 * garden-post.ts maakt er met scherptediepte, gloed en korrel een foto van.
 *
 * Uitgangspunt: een nachtfoto. Er is één lamp, in de hand van de bezoeker, die echte schaduwen werpt en
 * snel zwakker wordt met de afstand. Verder is er alleen een beetje maanlicht.
 */

/** Zelfde bocht als in garden-field.ts */
const PATH = /* glsl */ `float pathX(float z) { return sin(z * 0.27) * 0.32; }`;

const COMMON = /* glsl */ `
precision highp float;
precision highp sampler2DShadow;
uniform float uTime;
uniform vec3 uCam;
uniform vec3 uLight;        // plek van de lamp
uniform vec3 uAim;          // waar hij heen schijnt (richting)
uniform vec2 uCone;         // cosinus van de binnen- en buitenrand van de bundel
uniform float uLightPow;
uniform float uMoonPow;
uniform mat4 uShadowMat;
uniform sampler2DShadow uShadow;
uniform float uShadowSoft;
uniform sampler2D uNoise;    // 256 x 256 willekeurige waarden
const vec3 LAMP = vec3(1.0, 0.80, 0.57);
const vec3 MOON = vec3(0.50, 0.66, 1.0);
const vec3 NIGHT = vec3(0.0022, 0.0029, 0.0042);

float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return texture2D(uNoise, (i + f + 0.5) / 256.0).r;
}
float fbm(vec2 p) { float a = 0.5, s = 0.0; for (int i = 0; i < 4; i++) { s += a * noise(p); p = p * 2.03 + 17.1; a *= 0.5; } return s; }
float grain(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }

/** Zachte schaduw: proefpunten in een schijf, per beeldpunt gedraaid (SOFT = aantal, zie garden-scene.ts) */
float shadowAt(vec3 p) {
  vec4 s = uShadowMat * vec4(p, 1.0);
  if (s.w <= 0.0) return 1.0;
  vec3 c = s.xyz / s.w;
  if (c.x < 0.002 || c.x > 0.998 || c.y < 0.002 || c.y > 0.998 || c.z > 1.0) return 1.0;
  float a = grain(gl_FragCoord.xy) * 6.2832, lit = 0.0;
  for (int i = 0; i < SOFT; i++) {
    float r = sqrt((float(i) + 0.5) / float(SOFT)) * uShadowSoft;
    lit += texture(uShadow, vec3(c.xy + r * vec2(cos(a), sin(a)), c.z));
    a += 2.39996;
  }
  return lit / float(SOFT);
}

/** Licht van de lamp op punt p; L is de richting naar de lamp */
vec3 lampAt(vec3 p, float bias, out vec3 L) {
  vec3 t = uLight - p; float d2 = dot(t, t); L = t * inversesqrt(d2);
  float c = dot(-L, uAim);
  float cone = smoothstep(uCone.y, uCone.x, c);
  cone = cone * 0.95 + 0.05 * smoothstep(-0.3, 0.9, c);
  float e = uLightPow * cone / (d2 + 0.30);
  return e < 0.0012 ? vec3(0.0) : LAMP * e * shadowAt(p + L * bias);
}

/** Nachtlucht ertussen: in de verte lost alles op in het donker, en de bundel licht heel licht op */
vec3 throughAir(vec3 col, vec3 p) {
  vec3 v = p - uCam; float d = length(v); vec3 dir = v / d;
  col = mix(NIGHT, col, exp(-d * 0.055));
  float b = dot(uLight - uCam, dir); vec3 q = uCam + dir * b - uLight; float h = sqrt(dot(q, q) + 0.05);
  float glow = (atan((d - b) / h) + atan(b / h)) / h;
  return col + LAMP * uLightPow * glow * 0.00012;
}
`;

// ---------------------------------------------------------------- de bloemen van Gijs
export const plantVertex = /* glsl */ `
uniform sampler2D uRelief;
uniform float uDepth;
uniform float uSway;
uniform float uTime;
varying vec2 vUv;
varying vec3 vWorld;
varying vec3 vT;
varying vec3 vB;
varying vec3 vN;
void main() {
  vUv = uv;
  float d = texture2D(uRelief, vec2(uv.x, clamp(uv.y, 0.004, 0.996) / 3.0)).r;
  vec3 p = position;
  p.z += (d - 0.5) * uDepth;
  // nauwelijks wind: het is metaal
  p.x += sin(uTime * 0.7 + position.y * 0.8) * uSway * uv.y * uv.y;
  vec4 w = modelMatrix * vec4(p, 1.0);
  vWorld = w.xyz;
  vT = normalize(mat3(modelMatrix) * vec3(1, 0, 0));
  vB = normalize(mat3(modelMatrix) * vec3(0, 1, 0));
  vN = normalize(mat3(modelMatrix) * vec3(0, 0, 1));
  gl_Position = projectionMatrix * viewMatrix * w;
}
`;

export const plantFragment = /* glsl */ `
${COMMON}
uniform sampler2D uMap;
uniform sampler2D uRelief;
uniform float uReveal;   // 0 = ruw ijzer, 1 = helemaal af
uniform float uFade;
uniform float uExposure;
varying vec2 vUv;
varying vec3 vWorld;
varying vec3 vT;
varying vec3 vB;
varying vec3 vN;

/** Kleur van heet staal; t van 0 (net donkerrood) tot 1 (geelwit) */
vec3 hotSteel(float t) {
  return vec3(1.0, 0.055, 0.004) * smoothstep(0.0, 0.35, t) * 0.55
       + vec3(1.6, 0.42, 0.05) * smoothstep(0.25, 0.75, t)
       + vec3(2.4, 1.75, 0.85) * smoothstep(0.65, 1.0, t);
}

void main() {
  vec4 tex = texture2D(uMap, vUv);
  if (tex.a < 0.02) discard;
  float y = clamp(vUv.y, 0.004, 0.996);
  float nx = texture2D(uRelief, vec2(vUv.x, (y + 2.0) / 3.0)).r * 2.0 - 1.0;
  float ny = texture2D(uRelief, vec2(vUv.x, (y + 1.0) / 3.0)).r * 2.0 - 1.0;
  vec3 n = normalize(vT * nx + vB * ny + vN * sqrt(max(0.02, 1.0 - nx * nx - ny * ny)));

  vec3 albedo = pow(tex.rgb, vec3(2.2));
  float lum = dot(albedo, vec3(0.3, 0.6, 0.1));
  float top = max(albedo.r, max(albedo.g, albedo.b)), pure = (top - min(albedo.r, min(albedo.g, albedo.b))) / (top + 0.001);
  // felle lak dooft in het donker wat uit, zoals op een echte nachtfoto
  albedo = max(vec3(0.0), mix(vec3(lum), albedo, 1.02 - 0.26 * smoothstep(0.70, 1.0, pure))) * uExposure * 0.50;

  // het vuur trekt van de voet naar de top: ervoor is het ruw ijzer, erna het werk zoals het is
  float wob = fbm(vUv * vec2(6.0, 4.0) + 3.0) - 0.5;
  float s = uReveal * 1.62 - (vUv.y + wob * 0.20);
  float done = smoothstep(0.02, 0.34, s);
  float scale = fbm(vUv * vec2(38.0, 30.0));
  vec3 raw = mix(vec3(0.030, 0.029, 0.029), vec3(0.075, 0.038, 0.020), smoothstep(0.50, 0.75, fbm(vUv * vec2(11.0, 9.0) + 9.0))) * (0.55 + scale * 0.9) * (0.55 + min(1.0, lum * 2.2));
  vec3 base = mix(raw, albedo, done);

  vec3 V = normalize(uCam - vWorld), L;
  vec3 E = lampAt(vWorld, 0.035, L);
  vec3 H = normalize(L + V);
  float diff = max(dot(n, L), 0.0), ndh = max(dot(n, H), 0.0);
  // de foto heeft al eigen licht in zich; daarom ook een deel dat niet van de richting afhangt
  vec3 tint = mix(vec3(0.6), base / max(dot(base, vec3(0.33)), 0.004) * 0.6, 0.7);
  float spec = pow(ndh, 110.0) * 1.5 + pow(ndh, 22.0) * 0.20;
  vec3 col = base * E * (0.24 + diff * 1.18) + tint * spec * E * (0.10 + dot(base, vec3(0.7)));
  float up = 0.5 + 0.5 * n.y, rim = pow(max(0.0, 1.0 - max(dot(n, V), 0.0)), 3.0);
  col += base * MOON * uMoonPow * (0.4 + up) + MOON * uMoonPow * rim * up * 0.10;

  float heat = smoothstep(0.0, 0.035, s) * exp(-max(s, 0.0) * 6.0) * (1.0 - smoothstep(0.90, 1.0, uReveal)) * step(0.001, uReveal);
  heat *= 0.90 + 0.10 * noise(vUv * 26.0 + uTime * 2.5);
  col = col * (1.0 - heat * 0.6) + hotSteel(heat) * heat * (0.55 + lum * 0.9 + ndh * 0.2) * 1.15;

  gl_FragColor = vec4(throughAir(col, vWorld), tex.a * uFade);
}
`;

/** Alleen diepte: voor de schaduw, en zodat de scherptediepte weet waar de bloem staat */
export const plantDepthFragment = /* glsl */ `
precision highp float;
uniform sampler2D uMap;
uniform float uFade;
varying vec2 vUv;
void main() { if (texture2D(uMap, vUv).a * uFade < 0.5) discard; gl_FragColor = vec4(1.0); }
`;

// ---------------------------------------------------------------- grond en vijver
export const groundVertex = /* glsl */ `
varying vec3 vWorld;
void main() { vec4 w = modelMatrix * vec4(position, 1.0); vWorld = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }
`;

const SKY = /* glsl */ `
uniform sampler2D uMoonMap;
uniform sampler2D uTrees;
uniform vec3 uMoon;
uniform float uMoonSize;
uniform vec3 uMoonPx;     // midden en straal in beeldpunten
/** Nachthemel in richting d: verloop, sterren, wolk, de maan en de bosrand */
vec3 skyAt(vec3 d, float sharp) {
  float az = atan(d.x, -d.z), el = d.y;
  vec3 col = mix(vec3(0.0092, 0.0118, 0.0172), vec3(0.0013, 0.0018, 0.0034), smoothstep(-0.02, 0.42, el));
  vec2 sp = vec2(az * 1.3, el) * 120.0, cell = floor(sp); float hs = hash(cell);
  vec2 off = vec2(hash(cell + 3.1), hash(cell + 7.7)) * 0.7 + 0.15;
  float star = smoothstep(0.085, 0.0, length(fract(sp) - off)) * step(0.962, hs);
  col += vec3(0.80, 0.88, 1.0) * star * sharp * smoothstep(0.06, 0.35, el) * (0.012 + 0.16 * pow(hash(cell + 1.7), 6.0));
  vec3 right = normalize(cross(uMoon, vec3(0, 1, 0))), up = cross(right, uMoon);
  vec2 m = vec2(dot(d, right), dot(d, up)) / uMoonSize; float front = step(0.0, dot(d, uMoon));
  // rechtstreeks gezien blijft de maan rond, ook aan de rand van het beeld waar de lens uitrekt
  if (sharp > 0.5) m = (gl_FragCoord.xy - uMoonPx.xy) / uMoonPx.z;
  float r = length(m);
  float cloud = fbm(vec2(az * 3.2 + uTime * 0.004, el * 9.0 + 2.0)), veil = smoothstep(0.42, 0.78, cloud);
  col += (vec3(0.55, 0.66, 0.88) * (exp(-r * 0.55) * 0.030 + exp(-r * 0.13) * 0.0052) * (0.55 + veil * 1.3)) * front;
  if (r < 1.0 && front > 0.5) {
    vec3 mn = vec3(m, sqrt(1.0 - r * r));
    float day = smoothstep(-0.10, 0.42, dot(mn, normalize(vec3(0.34, 0.16, 0.93))));
    vec3 disc = pow(texture2D(uMoonMap, m * 0.496 + 0.5).rgb, vec3(1.9)) * vec3(1.0, 0.95, 0.86);
    col = mix(col, disc * (0.004 + day * 1.55) * (1.0 - veil * 0.55) + col * 0.4, smoothstep(1.0, 0.985, r));
  }
  float tree = texture2D(uTrees, vec2(az * 0.42 + 0.37, clamp((el + 0.030) / 0.235, 0.003, 0.99))).r;
  tree = max(tree, smoothstep(0.004, -0.012, el));
  return mix(col, vec3(0.0017, 0.0022, 0.0031), smoothstep(0.25, 0.75, tree) * 0.94);
}
`;

export const skyFragment = /* glsl */ `
${COMMON}
${SKY}
varying vec3 vWorld;
void main() {
  vec3 d = normalize(vWorld - uCam), v = d * 30.0;
  float b = dot(uLight - uCam, d); vec3 q = uCam + d * b - uLight; float h = sqrt(dot(q, q) + 0.05);
  vec3 col = skyAt(d, 1.0) + LAMP * uLightPow * (atan((30.0 - b) / h) + atan(b / h)) / h * 0.00012;
  gl_FragColor = vec4(col, 1.0);
}
`;

export const groundFragment = /* glsl */ `
${COMMON}
${SKY}
${PATH}
uniform sampler2D uGround;
uniform sampler2D uGroundRelief;
uniform vec4 uPond;       // x, z, straal x, straal z
uniform vec4 uStop;       // zie garden-scene.ts
varying vec3 vWorld;

void main() {
  vec2 p = vWorld.xz;
  vec3 V = normalize(uCam - vWorld);
  // twee lagen met een andere draaiing en schaal door elkaar, zodat je geen herhaling ziet
  vec2 a = p / 1.6, b = mat2(0.80, 0.60, -0.60, 0.80) * p / 2.3 + 0.37;
  float k = smoothstep(0.40, 0.60, fbm(p * 0.9 + 5.0));
  vec3 base = mix(pow(texture2D(uGround, a).rgb, vec3(2.2)), pow(texture2D(uGround, b).rgb, vec3(2.2)), k) * 1.05;
  vec3 ra = texture2D(uGroundRelief, a).rgb, rb = texture2D(uGroundRelief, b).rgb;
  vec2 g = mix(ra.xy * 2.0 - 1.0, mat2(0.80, -0.60, 0.60, 0.80) * (rb.xy * 2.0 - 1.0), k);
  float hgt = mix(ra.z, rb.z, k);
  // het pad is aangelopen: lichter, vlakker, met plasjes vocht
  float trod = 1.0 - smoothstep(0.20, 0.62, abs(p.x - pathX(p.y)) + (noise(p * 3.0) - 0.5) * 0.30);
  float wet = smoothstep(0.52, 0.30, hgt + fbm(p * 1.3 + 20.0) * 0.55 - 0.12);
  base *= mix(1.0, 1.25, trod) * mix(1.0, 0.42, wet) * (0.65 + 0.6 * fbm(p * 0.55 + 40.0));
  // bij het slot staat het kort gras: groener en donkerder
  float lawn = smoothstep(9.5, 5.0, length(p - vec2(0.0, uStop.z + 1.0))) * (1.0 - trod * 0.8);
  base = mix(base, base * vec3(0.38, 0.50, 0.24), lawn * (0.55 + 0.45 * fbm(p * 1.4 + 90.0)));
  base = mix(base, base * vec3(0.72, 0.95, 0.50), (1.0 - trod) * smoothstep(0.45, 0.70, fbm(p * 1.9 + 60.0)) * 0.8);
  vec3 n = normalize(vec3(g.x * mix(1.0, 0.35, wet), 0.85, -g.y * mix(1.0, 0.35, wet)));

  vec2 pq = (p - uPond.xy) / uPond.zw;
  float pr = length(pq) + (fbm(p * 1.3 + 7.0) - 0.5) * 0.26;
  float water = 1.0 - smoothstep(0.970, 0.985, pr);
  float shore = smoothstep(1.20, 0.98, pr) * (1.0 - water);
  base *= 1.0 - shore * 0.55; wet = max(wet, shore);

  vec3 L; vec3 E = lampAt(vWorld, 0.02, L);
  vec3 H = normalize(L + V);
  vec3 col;
  if (water > 0.5) {
    vec2 w = vec2(0.0);
    for (int i = 0; i < 3; i++) {
      float fi = float(i);
      vec2 o = uPond.xy + (vec2(hash(vec2(fi, 1.0)), hash(vec2(fi, 2.0))) - 0.5) * uPond.zw * 0.9;
      vec2 dv = p - o; float dl = length(dv) + 0.001, tt = fract(uTime * 0.085 + fi * 0.37), ring = dl - tt * 2.4;
      w += dv / dl * sin(ring * 34.0) * exp(-ring * ring * 42.0) * (1.0 - tt) * 0.075;
    }
    w += (vec2(noise(p * 7.0 + uTime * 0.30), noise(p * 7.0 - uTime * 0.27 + 9.0)) - 0.5) * 0.030;
    w += (vec2(noise(p * 23.0 + uTime * 0.7), noise(p * 23.0 - uTime * 0.6 + 4.0)) - 0.5) * 0.045;
    vec3 wn = normalize(vec3(w.x, 1.0, w.y)), R = reflect(-V, wn); R.y = abs(R.y);
    float fres = 0.020 + 0.98 * pow(max(0.0, 1.0 - max(dot(wn, V), 0.0)), 5.0);
    // troebel water: het licht komt er een stukje in, dus schaduwen vallen erop
    col = vec3(0.0080, 0.0095, 0.0050) * E * (0.5 + 0.5 * fbm(p * 2.2 + 3.0)) + skyAt(R, 0.0) * fres * 2.2;
    float ndh = max(dot(wn, H), 0.0);
    col += E * (pow(ndh, 5000.0) * 1.6 + pow(ndh, 260.0) * 0.022);
    // eendenkroos drijft langs de kant
    float kr = 0.0; vec3 kc = vec3(0.0);
    vec2 q = p * 30.0 + (vec2(noise(p * 2.0), noise(p * 2.0 + 31.0)) - 0.5) * 9.0, first = floor(q - 0.5);
    float dens = smoothstep(0.62, 0.95, pr + (fbm(p * 2.1 + 11.0) - 0.5) * 1.1);
    for (int i = 0; i < 4; i++) {
      vec2 ce = first + vec2(i & 1, i >> 1); float hh = hash(ce + 9.0);
      vec2 dv = q - ce - vec2(hash(ce + 1.0), hash(ce + 5.0));
      // drie blaadjes aan elkaar
      float dd = length(dv) / ((0.30 + hh * 0.20) * (0.80 + 0.20 * cos(atan(dv.y, dv.x) * 3.0 + hh * 40.0)));
      float m = smoothstep(1.0, 0.86, dd) * step(hash(ce + 3.0), dens);
      kc = mix(kc, mix(vec3(0.030, 0.060, 0.014), vec3(0.075, 0.100, 0.028), hh) * (1.10 - dd * 0.45), m); kr = max(kr, m);
    }
    col = mix(col, kc * (E * (0.25 + 0.75 * L.y) + MOON * uMoonPow), kr);
  } else {
    float ndh = max(dot(n, H), 0.0);
    col = base * E * max(dot(n, L), 0.0) + E * (pow(ndh, 40.0) * 0.050 * wet + pow(ndh, 12.0) * 0.004);
    col += base * MOON * uMoonPow * 0.8;
  }
  gl_FragColor = vec4(throughAir(col, vWorld), 1.0);
}
`;

// ---------------------------------------------------------------- begroeiing
/** Hoe hoog begroeiing op plek p mag worden: niets op pad en water, laag vlak voor een bloem */
const ROOM = /* glsl */ `
${PATH}
uniform vec4 uPond;
uniform vec4 uStop;      // stapgrootte, afstand tot het pad, z van het slot, aantal bloemen
float roomAt(vec2 p, float w) {
  float side = abs(p.x - pathX(p.y));
  float h = smoothstep(0.30 + w * 0.25, 0.62 + w * 0.45, side) * (0.16 + 1.4 * smoothstep(0.5, 1.7, side));
  vec2 pq = (p - uPond.xy) / uPond.zw; h *= smoothstep(1.02 + w * 0.16, 1.16 + w * 0.2, length(pq));
  float k = floor(-p.y / uStop.x + 0.5);
  if (k >= 0.0 && k < uStop.w) {
    float sx = (mod(k, 2.0) < 0.5 ? 1.0 : -1.0) * uStop.y; vec2 d = vec2(p.x - sx, p.y + k * uStop.x);
    float front = smoothstep(-0.10, 0.12, d.y) * smoothstep(3.4, 2.2, d.y) * smoothstep(0.95, 0.55, abs(d.x) - d.y * 0.10);
    float foot = smoothstep(0.30, 0.12, length(d));
    h = mix(h, min(h, 0.17), max(front, foot));
  }
  float fz = p.y - uStop.z;
  h = mix(h, min(h, 0.21), smoothstep(-2.2, -1.6, fz) * smoothstep(8.0, 6.5, fz) * smoothstep(3.9, 3.2, abs(p.x)));
  return h;
}
`;

export const cardVertex = /* glsl */ `
precision highp float;
uniform float uTime;
uniform vec3 uCam;
uniform vec3 uLight;
uniform float uLen;
uniform vec4 uAtlas[8];
uniform vec2 uDim[8];
uniform float uCaster;
attribute vec4 aPos;     // x, z, draaiing, grootte
attribute vec3 aKind;    // soort, tint, fase
varying vec2 vUv;
varying vec3 vWorld;
varying vec3 vR;
varying vec3 vF;
varying vec2 vTint;
${ROOM}
void main() {
  int k = int(aKind.x + 0.5);
  float zc = uCam.z + 1.6, z = zc - mod(zc - aPos.y, uLen), x = aPos.x;
  float s = aPos.w, high = uDim[k].y * s;
  float lim = roomAt(vec2(x, z), uDim[k].x * s);
  float fit = lim / high; s *= min(1.0, fit) * step(0.42, fit); // liever niets dan een dwergpol
  // groeit in de verte langzaam omhoog, en gaat vlak voor de camera weg
  s *= smoothstep(uLen - 1.6, uLen - 4.5, zc - z);
  float near = length(vec2(x, z) - uCam.xz); s *= smoothstep(0.75, 1.35, near);
  if (uCaster > 0.5) s *= smoothstep(0.28, 0.60, length(vec2(x, z) - uLight.xz));
  float a = aPos.z + position.z * 1.5708;
  vec3 R = vec3(cos(a), 0.0, -sin(a)), F = vec3(sin(a), 0.0, cos(a));
  float t = uv.y, wind = (sin(uTime * 0.8 + aKind.z + x * 0.7 + z * 0.5) * 0.6 + sin(uTime * 1.9 + aKind.z * 3.0) * 0.25) * 0.045 * t * t * high;
  vec3 w = vec3(x, -0.012, z) + R * position.x * uDim[k].x * s + vec3(wind, position.y * uDim[k].y * s, wind * 0.5);
  vWorld = w; vR = R; vF = F; vTint = aKind.yz;
  vUv = uAtlas[k].xy + uv * uAtlas[k].zw;
  gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0);
}
`;

export const cardFragment = /* glsl */ `
${COMMON}
uniform sampler2D uPlants;
uniform sampler2D uPlantsRelief;
varying vec2 vUv;
varying vec3 vWorld;
varying vec3 vR;
varying vec3 vF;
varying vec2 vTint;
void main() {
  vec4 tex = texture2D(uPlants, vUv);
  // rafelige voet: de pol staat in de aarde in plaats van er recht op afgesneden
  tex.a *= smoothstep(0.0, 0.05, vWorld.y - noise(vWorld.xz * 34.0) * 0.065);
  float a = (tex.a - 0.38) / max(fwidth(tex.a), 0.0001) + 0.5;
  if (a < 0.02) discard;
  vec3 r = texture2D(uPlantsRelief, vUv).rgb;
  vec2 m = r.xy * 2.0 - 1.0; vec3 V = normalize(uCam - vWorld);
  vec3 F = dot(vF, V) < 0.0 ? -vF : vF;
  vec3 n = normalize(vR * m.x + vec3(0, 1, 0) * m.y + F * sqrt(max(0.05, 1.0 - dot(m, m))));
  vec3 base = pow(tex.rgb, vec3(2.2)) * 1.0;
  float lum = dot(base, vec3(0.3, 0.6, 0.1));
  // per pol iets droger of frisser
  base = mix(base, lum * vec3(1.55, 1.10, 0.55), smoothstep(0.45, 1.0, vTint.x) * 0.6) * (0.72 + 0.5 * fract(vTint.x * 7.3));
  float ao = r.z * r.z * mix(0.22, 1.0, smoothstep(0.0, 0.26, vWorld.y));
  vec3 L; vec3 E = lampAt(vWorld, 0.05, L);
  float nl = dot(n, L);
  // blad laat licht door: van achteren belicht wordt het geelgroen
  vec3 col = base * E * ao * (max(nl, 0.0) * 0.95 + 0.10) + base * vec3(1.25, 1.35, 0.45) * E * ao * max(-nl, 0.0) * 0.55;
  vec3 H = normalize(L + V); col += E * pow(max(dot(n, H), 0.0), 26.0) * 0.030 * ao;
  col += base * MOON * uMoonPow * ao * (0.5 + 0.7 * max(n.y, 0.0));
  gl_FragColor = vec4(throughAir(col, vWorld), clamp(a, 0.0, 1.0));
}
`;
export const cardDepthFragment = /* glsl */ `
precision highp float;
uniform sampler2D uPlants;
varying vec2 vUv;
void main() { if (texture2D(uPlants, vUv).a < 0.45) discard; gl_FragColor = vec4(1.0); }
`;

export const bladeVertex = /* glsl */ `
precision highp float;
uniform float uTime;
uniform vec3 uCam;
uniform vec3 uLight;
uniform float uLen;
uniform float uCaster;
attribute vec4 aPos;   // x, z, lengte, draaiing
attribute vec4 aVar;   // buiging, tint, fase, breedte
varying vec3 vWorld;
varying vec3 vNor;
varying vec3 vSide;
varying vec3 vUvT;     // over de breedte, over de lengte, tint
${ROOM}
void main() {
  float zc = uCam.z + 1.2, z = zc - mod(zc - aPos.y, uLen), x = aPos.x;
  float h = min(aPos.z, roomAt(vec2(x, z), 0.05) * 0.9);
  h *= step(0.015, h) * smoothstep(uLen, uLen - 3.0, zc - z);
  float near = length(vec2(x, z) - uCam.xz); h *= smoothstep(0.55, 1.1, near);
  if (uCaster > 0.5) h *= smoothstep(0.20, 0.45, length(vec2(x, z) - uLight.xz));
  float t = position.y, c = cos(aPos.w), s = sin(aPos.w);
  // cirkelboog: de spriet buigt door zonder langer te worden
  float bend = aVar.x + sin(uTime * 0.9 + aVar.z + x * 0.6 + z * 0.4) * 0.06, ang = bend * t;
  float up = abs(bend) < 0.01 ? t : sin(ang) / bend, fwd = abs(bend) < 0.01 ? 0.0 : (1.0 - cos(ang)) / bend;
  vec3 side = vec3(c, 0.0, -s), dir = vec3(s, 0.0, c);
  float w = aVar.w * position.x * (1.0 - pow(t, 2.4)) * smoothstep(0.0, 0.02, h);
  vec3 q = vec3(x, -0.008, z) + dir * fwd * h + vec3(0.0, up * h, 0.0) + side * w;
  vWorld = q; vSide = side; vNor = normalize(dir * cos(ang) - vec3(0, 1, 0) * sin(ang) * 1.0); vUvT = vec3(position.x, t, aVar.y);
  gl_Position = projectionMatrix * viewMatrix * vec4(q, 1.0);
}
`;
export const bladeFragment = /* glsl */ `
${COMMON}
varying vec3 vWorld;
varying vec3 vNor;
varying vec3 vSide;
varying vec3 vUvT;
void main() {
  vec3 V = normalize(uCam - vWorld), n = normalize(vNor);
  if (dot(n, V) < 0.0) n = -n;
  n = normalize(n + vSide * vUvT.x * 0.55);
  float t = vUvT.y, tone = fract(vUvT.z * 5.7), dry = smoothstep(0.80, 1.0, vUvT.z) + smoothstep(0.55 + tone * 0.35, 1.1, t) * 0.75;
  vec3 green = mix(vec3(0.030, 0.052, 0.013), vec3(0.052, 0.066, 0.021), tone), straw = mix(vec3(0.150, 0.105, 0.050), vec3(0.090, 0.055, 0.027), tone);
  vec3 base = 1.7 * mix(green, straw, clamp(dry, 0.0, 1.0)) * (0.80 + 0.35 * exp(-vUvT.x * vUvT.x * 30.0)) * (0.92 + 0.16 * sin(t * 40.0 + vUvT.z * 90.0));
  float ao = mix(0.10, 1.0, smoothstep(0.0, 0.7, t));
  vec3 L; vec3 E = lampAt(vWorld, 0.03, L); float nl = dot(n, L); vec3 H = normalize(L + V);
  vec3 col = base * E * ao * (max(nl, 0.0) + 0.06) + base * vec3(1.3, 1.4, 0.4) * E * ao * max(-nl, 0.0) * 0.6;
  col += E * pow(max(dot(n, H), 0.0), 36.0) * 0.055 * ao + base * MOON * uMoonPow * ao;
  gl_FragColor = vec4(throughAir(col, vWorld), 1.0);
}
`;
export const plainDepthFragment = /* glsl */ `precision highp float; void main() { gl_FragColor = vec4(1.0); }`;

// ---------------------------------------------------------------- stapstenen
export const stoneVertex = /* glsl */ `
precision highp float;
uniform sampler2D uStonesRelief;
uniform vec3 uCam;
uniform vec4 uPond;
attribute vec4 aStone;   // volgnummer, soort, draaiing, maat
varying vec2 vUv;
varying vec3 vWorld;
varying vec2 vRot;
${PATH}
void main() {
  // elke steen hoort bij een vast stuk van het pad; de reeks schuift met de bezoeker mee
  float n = floor((-uCam.z - 1.0) / 0.74) + aStone.x, z = -n * 0.74;
  float r1 = fract(sin(n * 12.9898) * 43758.5453), r2 = fract(sin(n * 78.233) * 12543.123), r3 = fract(sin(n * 39.425) * 24634.633);
  vec2 cell = vec2(floor(r1 * 1.999), floor(r2 * 1.999)) * 0.5;
  float a = r3 * 6.2832, size = 0.33 + r2 * 0.10;
  vec2 u = uv * 0.488 + 0.006 + cell; float h = texture2D(uStonesRelief, u).b * 2.0 - 0.70;
  vec2 q = (uv - 0.5) * 2.0 * size; q = vec2(q.x * cos(a) - q.y * sin(a), q.x * sin(a) + q.y * cos(a));
  vec3 w = vec3(pathX(z) + (r1 - 0.5) * 0.26 + q.x, h * 0.050 - 0.012, z - q.y);
  vec2 pq = (w.xz - uPond.xy) / uPond.zw; w.y -= smoothstep(1.35, 1.15, length(pq)) * 0.12;
  vUv = u; vWorld = w; vRot = vec2(cos(a), sin(a));
  gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0);
}
`;
export const stoneFragment = /* glsl */ `
${COMMON}
uniform sampler2D uStones;
uniform sampler2D uStonesRelief;
varying vec2 vUv;
varying vec3 vWorld;
varying vec2 vRot;
void main() {
  vec3 base = pow(texture2D(uStones, vUv).rgb, vec3(2.2)) * 0.95;
  vec3 r = texture2D(uStonesRelief, vUv).rgb; vec2 g = r.xy * 2.0 - 1.0; g = vec2(g.x * vRot.x - g.y * vRot.y, g.x * vRot.y + g.y * vRot.x);
  vec3 n = normalize(vec3(g.x, 0.9, -g.y)), V = normalize(uCam - vWorld), L;
  // vochtig: donkerder en wat glans in de lage delen
  float wet = smoothstep(0.35, 0.65, fbm(vWorld.xz * 2.4 + 8.0));
  base *= mix(1.0, 0.55, wet);
  vec3 E = lampAt(vWorld, 0.02, L), H = normalize(L + V); float ndh = max(dot(n, H), 0.0);
  vec3 col = base * E * max(dot(n, L), 0.0) + E * (pow(ndh, 60.0) * 0.16 * wet + pow(ndh, 14.0) * 0.010) + base * MOON * uMoonPow;
  gl_FragColor = vec4(throughAir(col, vWorld), 1.0);
}
`;

// ---------------------------------------------------------------- sokkel van cortenstaal
export const plinthVertex = /* glsl */ `
varying vec3 vWorld; varying vec3 vN; varying vec2 vUv;
void main() { vec4 w = modelMatrix * vec4(position, 1.0); vWorld = w.xyz; vUv = uv; vN = normalize(mat3(modelMatrix) * normal);
  gl_Position = projectionMatrix * viewMatrix * w; }
`;
export const plinthFragment = /* glsl */ `
${COMMON}
varying vec3 vWorld; varying vec3 vN; varying vec2 vUv;
void main() {
  float a = fbm(vWorld.xy * vec2(9.0, 5.0) + vWorld.z * 4.0), b = fbm(vWorld.xy * vec2(60.0, 44.0)), c = fbm(vec2(vWorld.x * 30.0, vWorld.y * 1.4));
  vec3 base = mix(vec3(0.034, 0.015, 0.009), vec3(0.135, 0.050, 0.020), smoothstep(0.25, 0.75, a * 0.55 + b * 0.3 + c * 0.25));
  vec3 n = normalize(vN + vec3(b - 0.5, a - 0.5, 0.0) * 0.30), V = normalize(uCam - vWorld), L;
  vec3 E = lampAt(vWorld, 0.03, L), H = normalize(L + V);
  float edge = max(smoothstep(0.985, 1.0, max(vUv.x, 1.0 - vUv.x)), smoothstep(0.985, 1.0, vUv.y));
  vec3 col = base * E * (max(dot(n, L), 0.0) + 0.03) + E * (pow(max(dot(n, H), 0.0), 18.0) * 0.012 + edge * 0.012) + base * MOON * uMoonPow;
  gl_FragColor = vec4(throughAir(col * mix(0.35, 1.0, smoothstep(0.0, 0.22, vWorld.y)), vWorld), 1.0);
}
`;

// ---------------------------------------------------------------- slijpvonken en stof
export const sparkVertex = /* glsl */ `
precision highp float;
uniform float uTime;
uniform vec3 uOrigin;     // voet van de plant die nu gloeit
uniform vec2 uSpan;       // breedte, hoogte
uniform float uFront;     // hoogte van het vuurfront, 0..1
uniform float uActive;
uniform vec2 uRes;
attribute vec4 aSeed;
varying vec2 vQ;
varying float vA;
vec3 at(float life, vec3 o, vec3 v) { return o + v * life * 0.62 * (1.0 - life * 0.35) + vec3(0.0, -1.35 * life * life, 0.0); }
void main() {
  float life = fract(uTime * (0.9 + aSeed.w * 1.3) + aSeed.z);
  float a = aSeed.x * 6.2832;
  vec3 v = vec3(cos(a) * (0.35 + aSeed.y), 0.55 + aSeed.w * 1.5, sin(a) * 0.55 + 0.30);
  vec3 o = uOrigin + vec3((aSeed.y - 0.5) * uSpan.x * 0.42, clamp(uFront + (aSeed.w - 0.5) * 0.06, 0.0, 1.0) * uSpan.y, 0.04);
  // een vonk is een streep: van waar hij is tot waar hij net was
  vec4 h = projectionMatrix * viewMatrix * vec4(at(life, o, v), 1.0), t = projectionMatrix * viewMatrix * vec4(at(max(0.0, life - 0.045), o, v), 1.0);
  vec2 d = (h.xy / h.w - t.xy / t.w) * uRes; d = length(d) < 0.001 ? vec2(0, 1) : normalize(d);
  float px = 1.1 + aSeed.w * 1.0;
  vec4 c = position.y > 0.5 ? h : t; c.xy += vec2(-d.y, d.x) * position.x * px / uRes * 2.0 * c.w;
  vQ = position.xy; vA = uActive * pow(1.0 - life, 1.4) * step(aSeed.y * 0.8, 0.72);
  gl_Position = c;
}
`;
export const sparkFragment = /* glsl */ `
precision highp float;
varying vec2 vQ;
varying float vA;
void main() { gl_FragColor = vec4(mix(vec3(1.0, 0.30, 0.05), vec3(1.0, 0.78, 0.42), vQ.y) * vA * vQ.y * (1.0 - abs(vQ.x)) * 7.0, 1.0); }
`;
