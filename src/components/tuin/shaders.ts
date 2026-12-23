/** Shaders voor de tuin (garden-scene.ts). Alles rekent in lineair licht en zet zelf om naar sRGB. */

const COMMON = /* glsl */ `
precision highp float;
uniform vec3 uLight;      // lantaarn, wereldcoördinaten
uniform float uLightPow;
uniform float uTime;
uniform vec3 uCam;
const vec3 WARM = vec3(1.0, 0.70, 0.40);
const vec3 MOON = vec3(0.34, 0.47, 0.62);
const vec3 FOG = vec3(0.0030, 0.0047, 0.0062);

float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
float fbm(vec2 p) { float a = 0.5, s = 0.0; for (int i = 0; i < 4; i++) { s += a * noise(p); p = p * 2.03 + 17.1; a *= 0.5; } return s; }
float falloff(float d) { return 1.0 / (1.0 + d * d * 0.42); }
float fogAmount(float d) { float x = d * 0.105; return 1.0 - exp(-x * x); }
vec3 toScreen(vec3 c) {
  c = max(c, 0.0); c = c * (1.0 + c * 0.06) / (1.0 + c * 0.55) * 1.08; // zachte schouder: hoogtepunten lopen niet dicht
  // een snufje ruis tegen strepen in de donkere verlopen
  return pow(c, vec3(1.0 / 2.2)) + (hash(gl_FragCoord.xy + fract(uTime) * 7.0) - 0.5) / 200.0;
}
`;

// ---------------------------------------------------------------- planten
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
uniform float uReveal;   // 0 = koud silhouet, 1 = helemaal opgegloeid en afgekoeld
uniform float uFade;
uniform float uExposure;
varying vec2 vUv;
varying vec3 vWorld;
varying vec3 vT;
varying vec3 vB;
varying vec3 vN;

vec3 blackbody(float t) { // 1 = witheet, 0 = donkerrood
  return vec3(1.0, 0.0, 0.0) * smoothstep(0.0, 0.30, t) * 0.9
       + vec3(0.0, 0.42, 0.0) * smoothstep(0.18, 0.75, t)
       + vec3(0.25, 0.42, 0.55) * smoothstep(0.62, 1.0, t);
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
  albedo = max(vec3(0.0), mix(vec3(lum), albedo, 1.22));
  vec3 V = normalize(uCam - vWorld);
  vec3 toL = uLight - vWorld;
  float d = length(toL);
  vec3 L = toL / d;
  vec3 H = normalize(L + V);
  float att = falloff(d) * uLightPow;
  float diff = max(dot(n, L), 0.0);
  float ndh = max(dot(n, H), 0.0);
  // breed en smal hoogtepunt, gekleurd door het metaal zelf
  vec3 tint = mix(vec3(0.5), albedo / max(lum, 0.02), 0.65);
  float spec = pow(ndh, 90.0) * 1.7 + pow(ndh, 18.0) * 0.30;
  float rim = pow(1.0 - max(dot(n, V), 0.0), 2.5);
  float moon = max(dot(n, normalize(vec3(-0.45, 0.85, -0.10))), 0.0);

  vec3 lamp = vec3(1.0, 0.90, 0.78);
  vec3 lit = albedo * (0.055 + (0.14 + diff * 1.75) * att * lamp * 1.25)
           + tint * spec * att * lamp * (0.22 + lum)
           + albedo * moon * MOON * 0.55
           + MOON * rim * moon * 0.10;
  lit *= uExposure;

  // voor de lantaarn er is: een koud silhouet met een randje maanlicht
  vec3 cold = albedo * 0.010 + MOON * (rim * 0.085 + moon * 0.022) * (0.35 + lum);

  // het vuur trekt van de grond naar de top
  float wob = fbm(vUv * vec2(7.0, 5.0)) - 0.5;
  float s = uReveal * 1.55 - (vUv.y + wob * 0.22);
  float passed = smoothstep(0.0, 0.05, s);
  float heat = passed * exp(-max(s, 0.0) * 6.5);
  heat *= 1.0 - smoothstep(0.92, 1.0, uReveal);
  float flick = 0.9 + 0.1 * noise(vUv * 30.0 + uTime * 3.0);
  vec3 glow = blackbody(heat * flick) * heat * (0.65 + lum * 1.6 + spec * 0.4) * 1.5;
  float halo = exp(-abs(s) * 26.0) * (1.0 - smoothstep(0.92, 1.0, uReveal)) * step(0.001, uReveal);

  vec3 col = mix(cold, lit, passed) * (1.0 - heat * 0.55) + glow + vec3(1.0, 0.32, 0.06) * halo * 0.25;

  float f = fogAmount(length(uCam - vWorld));
  col = mix(col, FOG, f);
  float a = tex.a * uFade;
  gl_FragColor = vec4(toScreen(col), a);
}
`;

// ---------------------------------------------------------------- grond, tegels en vijver
export const groundVertex = /* glsl */ `
varying vec3 vWorld;
void main() { vec4 w = modelMatrix * vec4(position, 1.0); vWorld = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }
`;

export const groundFragment = /* glsl */ `
${COMMON}
uniform vec4 uPond;       // x, z, straal x, straal z
varying vec3 vWorld;

float pathX(float z) { return sin(z * 0.27) * 0.32; }

void main() {
  vec2 p = vWorld.xz;
  vec3 V = normalize(uCam - vWorld);
  float dist = length(uCam - vWorld);
  float n1 = fbm(p * 1.7), n2 = fbm(p * 7.0 + 3.0);

  vec3 n = normalize(vec3((n2 - 0.5) * 0.55, 1.0, (fbm(p * 7.0 + 31.0) - 0.5) * 0.55));
  vec3 base = mix(vec3(0.0045, 0.0042, 0.0040), vec3(0.017, 0.0135, 0.0105), n1 * n2 * 2.0);
  float gloss = 0.03;

  // stapstenen: platte staalplaten in het pad
  float k = floor(p.y / 0.78);
  vec2 c = vec2(pathX((k + 0.5) * 0.78) + (hash(vec2(k, 3.0)) - 0.5) * 0.34, (k + 0.5) * 0.78);
  vec2 q = (p - c) / vec2(0.34 + hash(vec2(k, 9.0)) * 0.12, 0.27);
  q += (vec2(fbm(p * 2.6 + k * 3.0), fbm(p * 2.6 + 50.0 + k)) - 0.5) * 0.34;
  float ang = atan(q.y, q.x);
  float r = length(q) * (1.0 + 0.05 * sin(ang * 3.0 + k * 2.1) + 0.03 * sin(ang * 5.0 + k));
  float inPond = smoothstep(1.12, 1.02, length((p - uPond.xy) / uPond.zw));
  float stone = (1.0 - smoothstep(0.94, 1.0, r)) * (1.0 - inPond);
  float edge = smoothstep(0.80, 0.97, r) * stone;
  vec3 plate = mix(vec3(0.016, 0.018, 0.020), vec3(0.040, 0.030, 0.023), smoothstep(0.35, 0.75, fbm(p * 5.0 + k)));
  base = mix(base, plate, stone);
  n = normalize(mix(n, normalize(vec3(-q.x * edge * 0.8 + (n2 - 0.5) * 0.10, 1.0, -q.y * edge * 0.8 + (n1 - 0.5) * 0.10)), stone));
  gloss = mix(gloss, 0.50 * (0.4 + n2), stone);

  // vijver
  vec2 pq = (p - uPond.xy) / uPond.zw;
  float pr = length(pq) + (fbm(p * 1.3 + 7.0) - 0.5) * 0.22;
  float water = 1.0 - smoothstep(0.96, 1.0, pr);
  float shore = smoothstep(1.14, 1.0, pr) * (1.0 - water);
  if (water > 0.0) {
    vec2 g = vec2(0.0);
    for (int i = 0; i < 3; i++) {
      float fi = float(i);
      vec2 o = uPond.xy + (vec2(hash(vec2(fi, 1.0)), hash(vec2(fi, 2.0))) - 0.5) * uPond.zw * 0.9;
      vec2 dv = p - o; float dl = length(dv) + 0.001;
      float tt = fract(uTime * 0.11 + fi * 0.37);
      float ring = dl - tt * 2.6;
      g += dv / dl * sin(ring * 30.0) * exp(-ring * ring * 34.0) * (1.0 - tt) * 0.16;
    }
    g += (vec2(noise(p * vec2(4.0, 13.0) + uTime * 0.35), noise(p * vec2(5.0, 17.0) - uTime * 0.31 + 9.0)) - 0.5) * vec2(0.030, 0.085);
    vec3 wn = normalize(vec3(g.x, 1.0, g.y));
    float fres = 0.04 + 0.96 * pow(1.0 - max(dot(wn, V), 0.0), 5.0);
    vec3 refl = reflect(-V, wn);
    vec3 sky = mix(vec3(0.004, 0.007, 0.009), vec3(0.018, 0.030, 0.040), smoothstep(0.0, 1.0, refl.y));
    float md = max(dot(refl, normalize(vec3(-0.42, 0.80, -0.50))), 0.0);
    vec3 w = vec3(0.0010, 0.0030, 0.0040) + sky * (fres * 1.4 + 0.06) + vec3(0.75, 0.86, 0.95) * (smoothstep(0.9990, 0.9995, md) * 0.24 + pow(md, 160.0) * 0.014);
    base = mix(base, vec3(0.002, 0.004, 0.005), water);
    n = normalize(mix(n, wn, water));
    gloss = mix(gloss, 1.6, water);
    base += w * water;
  }
  base = mix(base, base * 0.45, shore);
  gloss = mix(gloss, 0.35, shore);

  vec3 toL = uLight - vWorld; float d = length(toL); vec3 L = toL / d; vec3 H = normalize(L + V);
  float att = falloff(d) * uLightPow;
  float ndh = max(dot(n, H), 0.0);
  vec3 col = base * (0.10 + max(dot(n, L), 0.0) * att * WARM * 4.2);
  col += WARM * att * gloss * (pow(ndh, 160.0) * 0.45 + pow(ndh, 26.0) * 0.05);
  col += MOON * base * 0.7 + MOON * edge * 0.012;
  col = mix(col, FOG, fogAmount(dist));
  gl_FragColor = vec4(toScreen(col), 1.0);
}
`;

// ---------------------------------------------------------------- gras van staal
export const grassVertex = /* glsl */ `
uniform float uTime;
uniform vec3 uCam;
uniform float uLen;
uniform vec4 uPond;
uniform float uFree;   // 1 = pollen op een vaste plek (rond de planten), 0 = veld met open pad
attribute vec4 aPos;   // x, z, hoogte, draaiing
attribute vec3 aVar;   // buiging, tint, fase
varying vec3 vWorld;
varying vec3 vNormal2;
varying float vH;
varying float vTint;
float pathX(float z) { return sin(z * 0.27) * 0.32; }
void main() {
  // het grasveld loopt met de bezoeker mee: sprieten achter hem komen vooraan weer terug
  float z = uCam.z + 2.0 - mod(uCam.z + 2.0 - aPos.y, uLen);
  float x = aPos.x;
  float open = max(uFree, smoothstep(0.42, 0.95, abs(x - pathX(z))));
  vec2 pq = (vec2(x, z) - uPond.xy) / uPond.zw;
  open *= smoothstep(1.00, 1.16, length(pq));
  float h = aPos.z * mix(0.10, 1.0, open) * step(0.02, open);
  float t = position.y;
  float bend = aVar.x * t * t + sin(uTime * 0.9 + aVar.z + x * 0.6 + z * 0.4) * 0.05 * t * t;
  float c = cos(aPos.w), s = sin(aPos.w);
  vec3 local = vec3(position.x * (1.0 - t * 0.92), t * h * (1.0 - 0.18 * aVar.x * aVar.x * t), bend * h);
  vec3 w = vec3(x + local.x * c + local.z * s, local.y - 0.01, z - local.x * s + local.z * c);
  vec3 nn = normalize(vec3(s, 0.35 - bend * 0.6, c));
  vWorld = w; vNormal2 = nn; vH = t; vTint = aVar.y;
  // geen sprieten vlak voor de camera
  float near = length(w - uCam);
  float keep = smoothstep(0.9, 1.7, near);
  vWorld.y *= keep;
  gl_Position = projectionMatrix * viewMatrix * vec4(w.x, w.y * keep, w.z, 1.0);
}
`;

export const grassFragment = /* glsl */ `
${COMMON}
varying vec3 vWorld;
varying vec3 vNormal2;
varying float vH;
varying float vTint;
void main() {
  vec3 V = normalize(uCam - vWorld);
  vec3 n = normalize(vNormal2); if (dot(n, V) < 0.0) n = -n;
  vec3 steel = vec3(0.060, 0.070, 0.076);
  vec3 copper = vec3(0.260, 0.098, 0.040);
  vec3 patina = vec3(0.026, 0.125, 0.105);
  vec3 base = vTint < 0.62 ? steel : (vTint < 0.86 ? copper : patina);
  vec3 toL = uLight - vWorld; float d = length(toL); vec3 L = toL / d; vec3 H = normalize(L + V);
  float att = falloff(d) * uLightPow;
  float ao = mix(0.04, 1.0, vH * vH * 0.4 + vH * 0.6);
  vec3 col = base * ao * (0.03 + (0.30 + abs(dot(n, L))) * att * WARM * 1.9);
  col += (base * 3.0 + 0.08) * WARM * att * pow(max(dot(n, H), 0.0), 34.0) * 0.8 * ao;
  col += MOON * base * vH * 0.40;
  float dist = length(uCam - vWorld);
  col = mix(col, FOG, fogAmount(dist));
  gl_FragColor = vec4(toScreen(col), 1.0);
}
`;

// ---------------------------------------------------------------- vonken
export const emberVertex = /* glsl */ `
uniform float uTime;
uniform vec3 uCam;
uniform float uPx;
attribute vec4 aSeed;
varying float vA;
varying float vHot;
void main() {
  float t = uTime * (0.05 + aSeed.w * 0.07) + aSeed.z;
  float life = fract(t);
  vec3 p;
  p.x = (aSeed.x - 0.5) * 9.0 + sin(uTime * 0.35 + aSeed.w * 40.0) * 0.45;
  p.y = life * 3.4 + 0.05;
  float zc = uCam.z - 1.2;
  p.z = zc - mod(zc - aSeed.y * 12.0, 12.0);
  p.x += uCam.x * 0.35;
  vec4 mv = viewMatrix * vec4(p, 1.0);
  vA = smoothstep(0.0, 0.12, life) * (1.0 - smoothstep(0.55, 1.0, life)) * (0.55 + 0.45 * sin(uTime * (2.0 + aSeed.w * 4.0) + aSeed.x * 50.0));
  vA *= 1.0 - smoothstep(7.0, 12.0, -mv.z);
  vHot = 1.0 - life;
  gl_PointSize = uPx * (0.010 + aSeed.w * 0.016) / max(0.4, -mv.z);
  gl_Position = projectionMatrix * mv;
}
`;

export const sparkVertex = /* glsl */ `
uniform float uTime;
uniform float uPx;
uniform vec3 uOrigin;     // voet van de plant die nu gloeit
uniform vec2 uSpan;       // breedte, hoogte
uniform float uFront;     // hoogte van het vuurfront, 0..1
uniform float uActive;
attribute vec4 aSeed;
varying float vA;
varying float vHot;
void main() {
  float life = fract(uTime * (0.55 + aSeed.w * 0.75) + aSeed.z);
  float a = aSeed.x * 6.2832;
  vec3 v = vec3(cos(a) * (0.25 + aSeed.y * 0.75), 0.55 + aSeed.w * 1.3, sin(a) * 0.45 + 0.25);
  vec3 p = uOrigin + vec3((aSeed.y - 0.5) * uSpan.x * 0.55, clamp(uFront + (aSeed.w - 0.5) * 0.08, 0.0, 1.0) * uSpan.y, 0.05);
  p += v * life * 0.75 + vec3(0.0, -1.5 * life * life * 0.6, 0.0);
  vec4 mv = viewMatrix * vec4(p, 1.0);
  vA = uActive * (1.0 - life) * smoothstep(0.0, 0.05, life);
  vHot = 1.0 - life * 0.8;
  gl_PointSize = uPx * (0.007 + aSeed.w * 0.012) / max(0.4, -mv.z);
  gl_Position = projectionMatrix * mv;
}
`;

export const emberFragment = /* glsl */ `
precision highp float;
varying float vA;
varying float vHot;
void main() {
  float d = length(gl_PointCoord - 0.5) * 2.0;
  float core = smoothstep(0.42, 0.0, d);
  float glow = pow(max(0.0, 1.0 - d), 2.6);
  vec3 c = mix(vec3(0.95, 0.28, 0.06), vec3(1.0, 0.78, 0.42), core * vHot);
  gl_FragColor = vec4(c * (core + glow * 0.5) * vA, 1.0);
}
`;

// ---------------------------------------------------------------- nevel, gloed, maan
export const glowVertex = /* glsl */ `
varying vec2 vUv;
varying float vDist;
void main() { vUv = uv; vec4 mv = modelViewMatrix * vec4(position, 1.0); vDist = -mv.z; gl_Position = projectionMatrix * mv; }
`;
export const glowFragment = /* glsl */ `
precision highp float;
uniform vec3 uColor;
uniform float uAlpha;
uniform float uFogged;
uniform float uCore;
varying vec2 vUv;
varying float vDist;
void main() {
  float d = length(vUv - 0.5) * 2.0;
  float a = (pow(max(0.0, 1.0 - d), 2.2) + uCore * exp(-d * d * 420.0) * 3.0) * uAlpha;
  float x = vDist * 0.105; a *= mix(1.0, exp(-x * x), uFogged);
  gl_FragColor = vec4(mix(uColor, vec3(1.0, 0.9, 0.72), clamp(uCore * exp(-d * d * 300.0), 0.0, 1.0)) * a, 1.0);
}
`;
export const mistFragment = /* glsl */ `
${COMMON}
uniform float uAlpha;
uniform float uSeed;
varying vec2 vUv;
varying float vDist;
void main() {
  vec2 q = vUv * vec2(3.2, 1.1);
  float m = fbm(q + vec2(uTime * 0.035 + uSeed, uSeed * 3.0)) * fbm(q * 2.1 - vec2(uTime * 0.02, uSeed));
  float env = smoothstep(0.0, 0.25, vUv.x) * smoothstep(1.0, 0.75, vUv.x) * smoothstep(0.0, 0.25, vUv.y) * smoothstep(1.0, 0.25, vUv.y);
  float near = smoothstep(0.8, 3.0, vDist) * (1.0 - smoothstep(9.0, 15.0, vDist));
  gl_FragColor = vec4(mix(MOON, WARM, 0.30) * m * env * near * uAlpha, 1.0);
}
`;
export const skyVertex = /* glsl */ `
varying vec3 vWorld;
void main() { vec4 w = modelMatrix * vec4(position, 1.0); vWorld = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }
`;
export const skyFragment = /* glsl */ `
${COMMON}
uniform vec3 uMoon;       // richting
uniform float uMoonSize;
uniform float uGlow;      // slotbeeld: warme lucht achter de tuin
varying vec3 vWorld;
void main() {
  vec3 dir = normalize(vWorld - uCam);
  float el = dir.y;
  float az = atan(dir.x, -dir.z);
  vec3 col = mix(FOG * 1.25, vec3(0.00075, 0.00085, 0.00100), smoothstep(-0.02, 0.34, el));
  col += vec3(0.0110, 0.0046, 0.0018) * uGlow * exp(-max(el, 0.0) * 7.0);
  // sterren, alleen hoog en heel zwak
  vec2 sp = vec2(az, el) * 95.0; vec2 cell = floor(sp); float hs = hash(cell);
  vec2 off = vec2(hash(cell + 3.1), hash(cell + 7.7)) * 0.6 + 0.2;
  float star = smoothstep(0.09, 0.0, length(fract(sp) - off)) * step(0.955, hs);
  col += vec3(0.55, 0.62, 0.70) * star * smoothstep(0.05, 0.30, el) * (0.035 + 0.05 * hash(cell + 1.7)) * (0.75 + 0.25 * sin(uTime * 1.7 + hs * 90.0));
  // maan: een bol met een schaduwkant
  vec3 right = normalize(cross(uMoon, vec3(0, 1, 0))); vec3 up = cross(right, uMoon);
  vec2 m = vec2(dot(dir, right), dot(dir, up)) / uMoonSize;
  float r = length(m);
  float front = step(0.0, dot(dir, uMoon));
  if (r < 1.02 && front > 0.5) {
    vec3 mn = vec3(m, sqrt(max(0.0, 1.0 - r * r)));
    float day = smoothstep(-0.05, 0.75, dot(mn, normalize(vec3(-0.62, 0.35, 0.55))));
    float mare = 0.62 + 0.62 * fbm(m * 2.6 + 4.0) - 0.18 * smoothstep(0.55, 0.75, fbm(m * 7.0));
    float disc = 1.0 - smoothstep(0.975, 1.0, r);
    col = mix(col, vec3(0.78, 0.80, 0.78) * mare * (0.012 + day * 0.62), disc);
  }
  col += MOON * front * (exp(-r * 0.75) * 0.030 + exp(-r * 0.22) * 0.010);
  // dunne wolk voor de maan langs
  float cloud = fbm(vec2(az * 3.0 + uTime * 0.006, el * 15.0)) ;
  col *= 1.0 - 0.45 * smoothstep(0.48, 0.75, cloud) * smoothstep(0.02, 0.2, el);
  // bomenrij aan de horizon, twee lagen
  float h2 = 0.006 + 0.050 * pow(fbm(vec2(az * 7.0, 2.0)), 1.6) + 0.018 * noise(vec2(az * 38.0, 1.0)) * noise(vec2(az * 11.0, 5.0)) + 0.004 * noise(vec2(az * 190.0, 3.0));
  col = mix(col, FOG * 0.62, 1.0 - smoothstep(h2 - 0.004, h2 + 0.004, el));
  col = mix(col, FOG * 0.80, (1.0 - smoothstep(-0.012, 0.030, el)) * 0.8);
  gl_FragColor = vec4(toScreen(col), 1.0);
}
`;

// ---------------------------------------------------------------- sokkel
export const plinthVertex = /* glsl */ `
varying vec3 vWorld; varying vec3 vN; varying vec2 vUv;
void main() { vec4 w = modelMatrix * vec4(position, 1.0); vWorld = w.xyz; vUv = uv; vN = normalize(mat3(modelMatrix) * normal);
  gl_Position = projectionMatrix * viewMatrix * w; }
`;
export const plinthFragment = /* glsl */ `
${COMMON}
varying vec3 vWorld; varying vec3 vN; varying vec2 vUv;
void main() {
  // cortenstaal: roestbruin met donkere banen
  float a = fbm(vWorld.xy * vec2(9.0, 5.0) + vWorld.z * 4.0), b = fbm(vWorld.xy * vec2(34.0, 14.0));
  vec3 base = mix(vec3(0.016, 0.009, 0.006), vec3(0.092, 0.036, 0.015), smoothstep(0.25, 0.75, a) * (0.45 + b * 0.9));
  base *= 0.62 + 0.5 * fbm(vec2(vWorld.x * 26.0, vWorld.y * 1.6)); // roestbanen naar beneden
  vec3 n = normalize(vN + vec3(a - 0.5, b - 0.5, 0.0) * 0.35);
  vec3 V = normalize(uCam - vWorld); vec3 toL = uLight - vWorld; float d = length(toL); vec3 L = toL / d; vec3 H = normalize(L + V);
  float att = falloff(d) * uLightPow;
  float edge = max(smoothstep(0.985, 1.0, max(vUv.x, 1.0 - vUv.x)), smoothstep(0.975, 1.0, vUv.y));
  vec3 col = base * (0.05 + (0.10 + max(dot(n, L), 0.0)) * att * WARM * 1.7) + base * MOON * 0.5;
  col += WARM * att * (pow(max(dot(n, H), 0.0), 26.0) * 0.045 + edge * 0.035);
  col *= mix(0.35, 1.0, smoothstep(0.0, 0.28, vWorld.y));
  gl_FragColor = vec4(toScreen(mix(col, FOG, fogAmount(length(uCam - vWorld)))), 1.0);
}
`;
