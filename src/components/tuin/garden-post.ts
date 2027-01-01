import * as THREE from "three";

/**
 * De camera van de tuin: maakt van het kale beeld een foto. Scherptediepte (voorgrond en verte vervagen),
 * gloed rond felle plekken, een filmcurve, en wat korrel. Het beeld wordt eerst in HDR getekend.
 */

const vertex = /* glsl */ `
varying vec2 vUv;
void main() { vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }
`;

const DEPTH = /* glsl */ `
precision highp float;
varying vec2 vUv;
uniform highp sampler2D uDepthMap;
uniform vec2 uNearFar;
uniform float uFocus;
uniform float uAperture;   // straal van de onscherpte op oneindig, in halve beeldpunten
uniform vec2 uMaxBlur;     // grens dichtbij en ver weg
float cocAt(vec2 uv) {
  float d = texture2D(uDepthMap, uv).r;
  float z = uNearFar.x * uNearFar.y / (uNearFar.y - d * (uNearFar.y - uNearFar.x));
  return clamp(uAperture * (z - uFocus) / z, -uMaxBlur.x, uMaxBlur.y);
}
/** Een ongeldig beeldpunt zou door onscherpte en gloed een vlek worden: maak het zwart */
vec3 valid(vec3 c) { return any(isnan(c)) || any(isinf(c)) ? vec3(0.0) : c; }
`;

const half = /* glsl */ `
${DEPTH}
uniform sampler2D uMap;
uniform vec2 uTexel;
void main() {
  vec3 sum = vec3(0.0); float w = 0.0, coc = 0.0, best = 0.0;
  for (int i = 0; i < 4; i++) {
    vec2 o = vUv + (vec2(i & 1, i >> 1) - 0.5) * uTexel;
    vec3 c = min(valid(texture2D(uMap, o).rgb), vec3(24.0)); float k = 1.0 / (1.0 + max(c.r, max(c.g, c.b))), q = cocAt(o);
    sum += c * k; w += k; coc += q; if (abs(q) > abs(best) || i == 0) best = q;
  }
  gl_FragColor = vec4(sum / w, best < 0.0 ? best : coc * 0.25);
}
`;

/** Schijfvormige onscherpte; scherpe dingen vloeien niet uit over de achtergrond */
const bokeh = /* glsl */ `
precision highp float;
varying vec2 vUv;
uniform sampler2D uMap;
uniform vec2 uTexel;
uniform float uRadius;
void main() {
  vec4 c0 = texture2D(uMap, vUv);
  vec3 sum = c0.rgb; float w = 1.0, near = max(0.0, -c0.a);
  float a = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) * 6.2832;
  for (int i = 0; i < TAPS; i++) {
    float r = sqrt((float(i) + 0.5) / float(TAPS)) * uRadius;
    vec4 s = texture2D(uMap, vUv + vec2(cos(a), sin(a)) * r * uTexel);
    float size = abs(s.a);
    if (s.a > c0.a) size = min(size, abs(c0.a) * 2.0);
    float m = smoothstep(r - 1.0, r + 1.0, size);
    sum += mix(sum / w, s.rgb, m); w += 1.0;
    if (s.a < 0.0) near += m * min(-s.a, 3.0) * 1.6 / float(TAPS);
    a += 2.39996;
  }
  gl_FragColor = vec4(sum / w, near);
}
`;

const blur = /* glsl */ `
precision highp float;
varying vec2 vUv;
uniform sampler2D uMap;
uniform vec2 uStep;
uniform float uCut;
vec3 tap(vec2 o) { vec3 c = texture2D(uMap, vUv + o).rgb; return uCut > 0.0 ? max(c - uCut, 0.0) : c; }
void main() {
  vec3 s = tap(vec2(0.0)) * 0.1964;
  s += (tap(uStep * 1.41) + tap(-uStep * 1.41)) * 0.2969 * 0.67 + (tap(uStep * 3.29) + tap(-uStep * 3.29)) * 0.0945 * 1.33 + (tap(uStep * 5.2) + tap(-uStep * 5.2)) * 0.0775;
  gl_FragColor = vec4(s, 1.0);
}
`;

const develop = /* glsl */ `
${DEPTH}
uniform sampler2D uMap;
uniform sampler2D uBlurred;
uniform sampler2D uGlow1;
uniform sampler2D uGlow2;
uniform float uExposure;
uniform float uTime;
uniform vec2 uSize;
float rand(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
/** Filmcurve: diepe schaduwen, hoogtepunten die zacht uitlopen */
vec3 film(vec3 x) { return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }
void main() {
  // vier keer kijken haalt het korreltje van de onscherpte weg
  vec2 h = 2.0 / uSize;
  vec4 b = 0.25 * (texture2D(uBlurred, vUv + h * vec2(0.5, 1.0)) + texture2D(uBlurred, vUv + h * vec2(-1.0, 0.5)) + texture2D(uBlurred, vUv + h * vec2(-0.5, -1.0)) + texture2D(uBlurred, vUv + h * vec2(1.0, -0.5)));
  float k = max(smoothstep(0.35, 1.30, abs(cocAt(vUv))), smoothstep(0.10, 0.90, b.a));
  vec3 c = mix(valid(texture2D(uMap, vUv).rgb), b.rgb, k);
  c += texture2D(uGlow1, vUv).rgb * 0.16 + texture2D(uGlow2, vUv).rgb * 0.13;
  vec2 q = (vUv - 0.5) * vec2(min(1.0, uSize.x / uSize.y), min(1.0, uSize.y / uSize.x) * 0.9 + 0.1);
  c *= uExposure * (1.0 - smoothstep(0.16, 0.95, length(q) * 1.35) * 0.62);
  c = film(c);
  float l = dot(c, vec3(0.3, 0.59, 0.11));
  // schaduwen een tikje koel, hoogtepunten een tikje warm
  c = mix(c * vec3(0.95, 1.0, 1.10), c * vec3(1.03, 1.0, 0.96), smoothstep(0.02, 0.45, l));
  c = pow(c, vec3(1.0 / 2.2));
  vec2 g = floor(gl_FragCoord.xy / max(1.0, uSize.y / 1100.0)) + floor(uTime * 18.0) * vec2(17.0, 59.0);
  float n = rand(g) + rand(g + 71.7) - 1.0;
  c += n * (0.026 - 0.016 * l);
  c += (rand(gl_FragCoord.xy + 13.0) - 0.5) / 255.0;
  gl_FragColor = vec4(c, 1.0);
}
`;

export type Shot = { focus: number; aperture: number; exposure: number; time: number };

export class Photo {
  private scene = new THREE.Scene();
  private camera = new THREE.Camera();
  private quad: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;
  private main: THREE.WebGLRenderTarget;
  private a: THREE.WebGLRenderTarget;
  private b: THREE.WebGLRenderTarget;
  private g: THREE.WebGLRenderTarget[];
  private lens = {
    uDepthMap: { value: null as THREE.Texture | null },
    uNearFar: { value: new THREE.Vector2() },
    uFocus: { value: 3 },
    uAperture: { value: 0 },
    uMaxBlur: { value: new THREE.Vector2(1, 1) },
  };
  private mats: Record<"half" | "bokeh" | "blur" | "develop", THREE.ShaderMaterial>;
  private h = 1;

  constructor(
    private renderer: THREE.WebGLRenderer,
    small: boolean,
  ) {
    // Zonder HDR-beelden geen foto; TuinContent.tsx valt dan terug op de gewone foto's
    const has = (name: string) => renderer.extensions.has(name);
    if (!has("EXT_color_buffer_float") && !has("EXT_color_buffer_half_float")) throw new Error("geen HDR");
    const hdr = { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter };
    const depth = new THREE.DepthTexture(1, 1, THREE.UnsignedIntType);
    this.main = new THREE.WebGLRenderTarget(1, 1, { ...hdr, depthBuffer: true, samples: 4, depthTexture: depth });
    this.a = new THREE.WebGLRenderTarget(1, 1, hdr);
    this.b = new THREE.WebGLRenderTarget(1, 1, hdr);
    this.g = [0, 1, 2, 3].map(() => new THREE.WebGLRenderTarget(1, 1, hdr));
    this.lens.uDepthMap.value = depth;
    const mat = (fragmentShader: string, uniforms: Record<string, THREE.IUniform>, defines = {}) =>
      new THREE.ShaderMaterial({ vertexShader: vertex, fragmentShader, uniforms, defines, depthTest: false, depthWrite: false });
    this.mats = {
      half: mat(half, { ...this.lens, uMap: { value: this.main.texture }, uTexel: { value: new THREE.Vector2() } }),
      bokeh: mat(bokeh, { uMap: { value: this.a.texture }, uTexel: { value: new THREE.Vector2() }, uRadius: { value: 1 } }, { TAPS: small ? 22 : 36 }),
      blur: mat(blur, { uMap: { value: null }, uStep: { value: new THREE.Vector2() }, uCut: { value: 0 } }),
      develop: mat(develop, {
        ...this.lens,
        uMap: { value: this.main.texture },
        uBlurred: { value: this.b.texture },
        uGlow1: { value: this.g[0].texture },
        uGlow2: { value: this.g[2].texture },
        uExposure: { value: 1 },
        uTime: { value: 0 },
        uSize: { value: new THREE.Vector2() },
      }),
    };
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
    this.quad = new THREE.Mesh(geo, this.mats.half);
    this.quad.frustumCulled = false;
    this.scene.add(this.quad);
  }

  resize(w: number, h: number) {
    const d = (n: number, k: number) => Math.max(1, Math.round(n / k));
    this.h = h;
    this.main.setSize(w, h);
    this.a.setSize(d(w, 2), d(h, 2));
    this.b.setSize(d(w, 2), d(h, 2));
    this.g[0].setSize(d(w, 4), d(h, 4));
    this.g[1].setSize(d(w, 4), d(h, 4));
    this.g[2].setSize(d(w, 16), d(h, 16));
    this.g[3].setSize(d(w, 16), d(h, 16));
    this.mats.half.uniforms.uTexel.value.set(1 / w, 1 / h);
    this.mats.bokeh.uniforms.uTexel.value.set(2 / w, 2 / h);
    this.mats.develop.uniforms.uSize.value.set(w, h);
  }

  private pass(mat: THREE.ShaderMaterial, to: THREE.WebGLRenderTarget | null) {
    this.quad.material = mat;
    this.renderer.setRenderTarget(to);
    this.renderer.render(this.scene, this.camera);
  }

  private soften(from: THREE.Texture, i: number, spread: number, cut: number) {
    const u = this.mats.blur.uniforms;
    const [to, tmp] = [this.g[i], this.g[i + 1]];
    u.uMap.value = from;
    u.uCut.value = cut;
    u.uStep.value.set(spread / to.width, 0);
    this.pass(this.mats.blur, tmp);
    u.uMap.value = tmp.texture;
    u.uCut.value = 0;
    u.uStep.value.set(0, spread / to.height);
    this.pass(this.mats.blur, to);
  }

  render(scene: THREE.Scene, camera: THREE.PerspectiveCamera, shot: Shot) {
    const { renderer, lens, h } = this;
    renderer.setRenderTarget(this.main);
    renderer.render(scene, camera);
    lens.uNearFar.value.set(camera.near, camera.far);
    lens.uFocus.value = shot.focus;
    lens.uAperture.value = (shot.aperture * h) / 2;
    lens.uMaxBlur.value.set((0.020 * h) / 2, (0.016 * h) / 2);
    this.mats.bokeh.uniforms.uRadius.value = (0.020 * h) / 2;
    this.pass(this.mats.half, this.a);
    this.pass(this.mats.bokeh, this.b);
    this.soften(this.a.texture, 0, 1.3, 0.55);
    this.soften(this.g[0].texture, 2, 1.7, 0);
    const u = this.mats.develop.uniforms;
    u.uExposure.value = shot.exposure;
    u.uTime.value = shot.time;
    this.pass(this.mats.develop, null);
  }

  /** Kan dit toestel echt in de HDR-doelen tekenen? Laat de videokaart wachten: één keer vragen, niet per beeld */
  complete() {
    const gl = this.renderer.getContext();
    const ok = [this.main, this.a].every((target) => {
      this.renderer.setRenderTarget(target);
      return gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
    });
    this.renderer.setRenderTarget(null);
    return ok;
  }

  dispose() {
    this.main.depthTexture?.dispose();
    [this.main, this.a, this.b, ...this.g].forEach((t) => t.dispose());
    Object.values(this.mats).forEach((m) => m.dispose());
    this.quad.geometry.dispose();
  }
}
