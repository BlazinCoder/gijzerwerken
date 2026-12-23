import * as THREE from "three";
import {
  emberFragment,
  emberVertex,
  glowFragment,
  glowVertex,
  grassFragment,
  grassVertex,
  groundFragment,
  groundVertex,
  mistFragment,
  plantFragment,
  plantVertex,
  plinthFragment,
  plinthVertex,
  skyFragment,
  skyVertex,
  sparkVertex,
} from "./shaders";

/**
 * De tuin: een wandeling door het donker langs de bloemen van Gijs.
 *
 * Elke plant is een uitgesneden foto (WebP met transparantie) op een vlak met reliëf: een tweede
 * bestand bevat per plek de richting van het oppervlak en de diepte, zodat het licht van de lantaarn
 * echt over het metaal glijdt. De bezoeker bepaalt met scrollen waar hij loopt (`setProgress`),
 * met de muis of een vinger waar het licht is (`setPointer`).
 *
 * Losse klasse zonder React, zodat hij apart te testen is. Voortgang: -1 = ingang, 0..n-1 = bij
 * plant i, n = het slot waar alles bij elkaar staat.
 */

export type GardenPlant = {
  id: string;
  /** Pad zonder extensie: <src>.webp en <src>-relief.webp */
  src: string;
  /** Maat van de foto in pixels */
  w: number;
  h: number;
  /** Hoogte in de tuin, in meters */
  height: number;
  /** Diepte van het reliëf, als deel van de hoogte */
  depth: number;
  /** Aan welke kant van het beeld de plant staat (breed scherm); de tekst staat aan de andere kant */
  side: -1 | 1;
  /** Hoe ver de voet in het gras staat, in meters */
  sink?: number;
  /** Ligt plat op het water */
  floating?: boolean;
  /** Staat op een sokkel van deze hoogte */
  plinth?: number;
  /** Kleur van de gloed achter de plant */
  glow: string;
  exposure?: number;
  /** Plek in het slotbeeld: x (-1..1), z (meters naar voren) en grootte, op een breed en een staand scherm */
  finale: { wide: [number, number, number]; tall: [number, number, number] };
};

type Pose = {
  pos: THREE.Vector3;
  look: THREE.Vector3;
  /** Verschuiving van het beeld (-1..1), zodat er naast of onder de plant plaats is voor tekst */
  shiftX: number;
  shiftY: number;
  /** Waar de lantaarn uit zichzelf hangt */
  light: THREE.Vector3;
};

type Plant = {
  def: GardenPlant;
  mesh: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
  halo: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
  plinth?: THREE.Mesh<THREE.BoxGeometry, THREE.ShaderMaterial>;
  w: number;
  h: number;
  loaded: boolean;
  requested: boolean;
  /** Mislukte pogingen, en vanaf wanneer het opnieuw mag */
  failed: number;
  retryAt: number;
  atFinale: boolean;
};

const STEP = 7.2; // meters tussen twee planten
const LANE = 0.85; // hoe ver een plant naast het pad staat
const FINALE_GAP = 11;

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const smooth = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/** Vaste reeks "willekeurige" getallen: elke bezoeker ziet dezelfde tuin. */
function random(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

export class Garden {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(38, 1, 0.08, 60);
  private plants: Plant[] = [];
  private loader = new THREE.TextureLoader();
  private shared = {
    uLight: { value: new THREE.Vector3(0, 1, 0) },
    uLightPow: { value: 0 },
    uTime: { value: 0 },
    uCam: { value: new THREE.Vector3() },
    uPond: { value: new THREE.Vector4(0, 999, 1, 1) },
    uPx: { value: 1000 },
  };
  private ground: THREE.Mesh;
  private sparks: THREE.Points<THREE.BufferGeometry, THREE.ShaderMaterial>;
  private lamp: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
  private haze: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
  private sky: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
  private mist: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>[] = [];
  /** Staand beeld: slotbeeld in de hoogte, wijdere lens */
  private portrait = false;
  /** Bordje onder de bloem in plaats van ernaast (telefoon; zelfde grens als md in Tailwind) */
  private stacked = false;
  private aspect = 1;
  private tan = 1;
  private target = -1;
  private progress = -1;
  private pointer = new THREE.Vector2();
  private pointerNow = new THREE.Vector2();
  private pointerActive = 0;
  private lit = 0;
  private raf = 0;
  private last = 0;
  private clock = 0;
  /** Meting van de beeldsnelheid, zie tune() */
  private pace = { sum: 0, n: 0, tries: 0, base: 0, from: 1, done: false };
  private dpr: number;
  private size = { w: 0, h: 0 };
  private disposed = false;
  private finaleZ: number;
  /** Pixels die bezet zijn: de menubalk boven, en per halte het bordje onder (alleen op een staand scherm) */
  private insets: { top: number; bottom: number[] } = { top: 0, bottom: [] };
  private frames = 0;

  /** Plant i is geladen en staat in de tuin */
  onPlant?: (index: number) => void;
  /** Voortgang van het opgloeien, voor het geluid: plant i bereikt het vuur */
  onIgnite?: (index: number) => void;
  private ignited = new Set<number>();

  constructor(
    canvas: HTMLCanvasElement,
    private defs: GardenPlant[],
    private opts: { small: boolean; base?: string } = { small: false },
  ) {
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: false,
      powerPreference: "high-performance",
    });
    this.renderer.setClearColor(0x0a0a0a, 1);
    // De shaders zetten zelf om naar sRGB
    this.renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
    this.dpr = Math.min(window.devicePixelRatio || 1, opts.small ? 1.75 : 2);
    this.finaleZ = -(defs.length - 1) * STEP - FINALE_GAP;

    const pond = defs.findIndex((d) => d.floating);
    if (pond >= 0) this.shared.uPond.value.set(0, -pond * STEP + 0.1, 2.5, 2.2);

    this.ground = this.makeGround();
    this.makeGrass(this.fieldBlades(opts.small ? 9000 : 20000), 17, 0);
    this.makeGrass(this.tuftBlades(opts.small ? 60 : 95), 500, 1);
    this.makeEmbers(opts.small ? 90 : 150);
    this.sparks = this.makeSparks(110);
    this.makeMist();
    this.sky = this.makeSky();
    this.lamp = this.makeGlow("#ffb25e", 0.42, 0, 1);
    this.lamp.scale.setScalar(0.42);
    this.haze = this.makeGlow("#ffa75c", 0.1, 0);
    this.haze.scale.setScalar(5.6);
    // over alles heen: anders snijdt de gloed een rechte streep in de grond
    this.haze.material.depthTest = false;
    this.lamp.material.depthTest = false;
    this.haze.renderOrder = 7;
    this.scene.add(this.haze);
    this.lamp.renderOrder = 9;
    this.scene.add(this.lamp);
    defs.forEach((def, i) => this.makePlant(def, i));
  }

  // -------------------------------------------------------------- opbouw

  private makeGround() {
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(40, 40),
      new THREE.ShaderMaterial({
        vertexShader: groundVertex,
        fragmentShader: groundFragment,
        uniforms: this.shared,
      }),
    );
    mesh.rotation.x = -Math.PI / 2;
    mesh.frustumCulled = false;
    this.scene.add(mesh);
    return mesh;
  }

  /** Het veld: pollen langs het pad, die met de bezoeker mee blijven lopen */
  private fieldBlades(count: number) {
    const rnd = random(7);
    const out: number[][] = [];
    const per = 11;
    for (let i = 0; i < count; i += per) {
      const side = rnd() < 0.5 ? -1 : 1;
      const cx = side * (0.4 + Math.pow(rnd(), 1.35) * 5.8);
      const cz = rnd() * 17;
      const tall = 0.2 + rnd() * 0.34 + (rnd() < 0.16 ? 0.38 : 0);
      const tint = rnd();
      for (let j = 0; j < per; j++) {
        out.push([
          cx + (rnd() - 0.5) * 0.3,
          cz + (rnd() - 0.5) * 0.3,
          tall * (0.5 + rnd() * 0.8),
          rnd() * Math.PI * 2,
          0.15 + rnd() * 0.8,
          clamp(tint + (rnd() - 0.5) * 0.14, 0, 0.999),
          rnd() * 6.28,
        ]);
      }
    }
    return out;
  }

  /** Extra gras om de voet van elke plant, zodat hij echt in de tuin staat */
  private tuftBlades(per: number) {
    const rnd = random(11);
    const out: number[][] = [];
    // in het slotbeeld een lage rand gras voor de waterlelies langs
    for (let j = 0; j < per * 2; j++) {
      out.push([(rnd() - 0.5) * 2, this.finaleZ + 1.36 + rnd() * 0.2, 0.1 + rnd() * 0.2, rnd() * 6.28, 0.2 + rnd() * 0.9, rnd(), rnd() * 6.28]);
    }
    this.defs.forEach((d, i) => {
      if (d.floating) return;
      const w = d.plinth ? 0.62 : 0.5;
      for (let j = 0; j < per; j++) {
        const front = rnd() < 0.62;
        const spread = (rnd() + rnd() - 1) * w;
        out.push([
          d.side * LANE + spread,
          -i * STEP + (front ? 0.07 + rnd() * 0.3 + (d.plinth ? 0.16 : 0) : -0.06 - rnd() * 0.3),
          (0.12 + rnd() * 0.26) * (front ? 0.95 : 1.4) * (1.15 - Math.abs(spread) * 0.5),
          rnd() * Math.PI * 2,
          0.2 + rnd() * 0.9,
          rnd(),
          rnd() * 6.28,
        ]);
      }
    });
    return out;
  }

  private makeGrass(blades: number[][], len: number, free: 0 | 1) {
    const count = blades.length;
    const seg = 4;
    const geo = new THREE.InstancedBufferGeometry();
    const pos: number[] = [];
    const idx: number[] = [];
    for (let i = 0; i <= seg; i++) pos.push(-0.011, i / seg, 0, 0.011, i / seg, 0);
    for (let i = 0; i < seg; i++) {
      const a = i * 2;
      idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    geo.setIndex(idx);
    const aPos = new Float32Array(count * 4);
    const aVar = new Float32Array(count * 3);
    blades.forEach((b, i) => {
      aPos.set(b.slice(0, 4), i * 4);
      aVar.set(b.slice(4), i * 3);
    });
    geo.setAttribute("aPos", new THREE.InstancedBufferAttribute(aPos, 4));
    geo.setAttribute("aVar", new THREE.InstancedBufferAttribute(aVar, 3));
    geo.instanceCount = count;
    const mesh = new THREE.Mesh(
      geo,
      new THREE.ShaderMaterial({
        vertexShader: grassVertex,
        fragmentShader: grassFragment,
        uniforms: { ...this.shared, uLen: { value: len }, uFree: { value: free } },
        side: THREE.DoubleSide,
      }),
    );
    mesh.frustumCulled = false;
    this.scene.add(mesh);
  }

  private seeds(count: number, seed: number) {
    const rnd = random(seed);
    const a = new Float32Array(count * 4);
    for (let i = 0; i < a.length; i++) a[i] = rnd();
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(count * 3), 3));
    geo.setAttribute("aSeed", new THREE.BufferAttribute(a, 4));
    return geo;
  }

  private makeEmbers(count: number) {
    const points = new THREE.Points(
      this.seeds(count, 21),
      new THREE.ShaderMaterial({
        vertexShader: emberVertex,
        fragmentShader: emberFragment,
        uniforms: this.shared,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    points.frustumCulled = false;
    points.renderOrder = 8;
    this.scene.add(points);
  }

  private makeSparks(count: number) {
    const points = new THREE.Points(
      this.seeds(count, 5),
      new THREE.ShaderMaterial({
        vertexShader: sparkVertex,
        fragmentShader: emberFragment,
        uniforms: {
          ...this.shared,
          uOrigin: { value: new THREE.Vector3() },
          uSpan: { value: new THREE.Vector2(1, 1) },
          uFront: { value: 0 },
          uActive: { value: 0 },
        },
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    points.frustumCulled = false;
    points.renderOrder = 8;
    this.scene.add(points);
    return points;
  }

  private makeGlow(color: string, alpha: number, fogged: number, core = 0) {
    const c = new THREE.Color(color);
    return new THREE.Mesh(
      new THREE.PlaneGeometry(1, 1),
      new THREE.ShaderMaterial({
        vertexShader: glowVertex,
        fragmentShader: glowFragment,
        uniforms: {
          uColor: { value: new THREE.Vector3(c.r, c.g, c.b) },
          uAlpha: { value: alpha },
          uFogged: { value: fogged },
          uCore: { value: core },
        },
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );
  }

  private makeMist() {
    for (let i = 0; i < 5; i++) {
      const m = new THREE.Mesh(
        new THREE.PlaneGeometry(11, 1.9),
        new THREE.ShaderMaterial({
          vertexShader: glowVertex,
          fragmentShader: mistFragment,
          uniforms: { ...this.shared, uAlpha: { value: 0.16 }, uSeed: { value: i * 1.7 } },
          transparent: true,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        }),
      );
      m.renderOrder = 6;
      this.mist.push(m);
      this.scene.add(m);
    }
  }

  private makeSky() {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(1, 1),
      new THREE.ShaderMaterial({
        vertexShader: skyVertex,
        fragmentShader: skyFragment,
        uniforms: {
          ...this.shared,
          uMoon: { value: new THREE.Vector3(-0.2, 0.27, -0.9).normalize() },
          uMoonSize: { value: 0.036 },
          uGlow: { value: 0 },
        },
        depthWrite: false,
      }),
    );
    m.scale.set(170, 90, 1);
    m.renderOrder = -1;
    m.frustumCulled = false;
    this.scene.add(m);
    return m;
  }

  private makePlant(def: GardenPlant, index: number) {
    const h = def.height;
    const w = (def.height * def.w) / def.h;
    const small = this.opts.small;
    const segX = clamp(Math.round((small ? 56 : 90) * Math.sqrt(w / h)), 24, 120);
    const segY = clamp(Math.round((small ? 80 : 130) * Math.sqrt(h / w)), 32, 180);
    const geo = new THREE.PlaneGeometry(w, h, segX, segY);
    if (!def.floating) geo.translate(0, h / 2, 0);
    const mat = new THREE.ShaderMaterial({
      vertexShader: plantVertex,
      fragmentShader: plantFragment,
      uniforms: {
        ...this.shared,
        uMap: { value: null },
        uRelief: { value: null },
        uDepth: { value: def.depth * h },
        uSway: { value: def.floating ? 0 : 0.012 },
        uReveal: { value: 0 },
        uFade: { value: 0 },
        uExposure: { value: def.exposure ?? 1 },
      },
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.visible = false;
    mesh.renderOrder = 4;
    this.scene.add(mesh);

    const halo = this.makeGlow(def.glow, 0, 1);
    halo.renderOrder = 2;
    this.scene.add(halo);

    let plinth: Plant["plinth"];
    if (def.plinth) {
      plinth = new THREE.Mesh(
        new THREE.BoxGeometry(w * 0.36, def.plinth, w * 0.3),
        new THREE.ShaderMaterial({
          vertexShader: plinthVertex,
          fragmentShader: plinthFragment,
          uniforms: this.shared,
        }),
      );
      this.scene.add(plinth);
    }
    const plant: Plant = {
      def,
      mesh,
      halo,
      plinth,
      w,
      h,
      loaded: false,
      requested: false,
      failed: 0,
      retryAt: 0,
      atFinale: false,
    };
    this.plants[index] = plant;
    this.place(plant, index, false);
  }

  /** Zet een plant op zijn eigen plek langs het pad, of in het slotbeeld bij de rest. */
  private place(p: Plant, i: number, finale: boolean) {
    p.atFinale = finale;
    let x: number, y: number, z: number, s: number;
    if (!finale) {
      x = p.def.floating ? 0 : p.def.side * LANE;
      y = p.def.plinth ?? -(p.def.sink ?? 0);
      z = -i * STEP;
      s = 1;
    } else {
      const spot = this.finaleSpot(i);
      x = spot.x;
      z = this.finaleZ + spot.z;
      s = spot.s;
      y = p.def.floating ? 0 : p.def.plinth ?? -(p.def.sink ?? 0);
    }
    if (p.def.floating) {
      // eerst in het vlak draaien (staand scherm), dan plat op het water leggen
      p.mesh.position.set(x, finale ? 0.56 * s : 0.11, z);
      p.mesh.rotation.set(finale ? -0.95 : -Math.PI / 2, 0, !finale && this.stacked ? 1.15 : 0, "XYZ");
    } else {
      p.mesh.position.set(x, y, z);
    }
    p.mesh.scale.setScalar(s);
    p.halo.position.set(x, (p.def.floating ? 0.25 : p.h * 0.56 + Math.max(0, y)) * s, z - 0.55);
    const r = Math.max(p.w, p.h) * 1.9 * s;
    p.halo.scale.set(r, r, 1);
    if (p.plinth) p.plinth.position.set(x, (p.def.plinth ?? 0) / 2, z - 0.05);
  }

  private finaleSpot(i: number) {
    const f = this.defs[i].finale;
    const [u, z, s] = this.portrait ? f.tall : f.wide;
    return { x: u * (this.portrait ? 1.3 : 2.75), z, s };
  }

  // -------------------------------------------------------------- laden

  private load(i: number) {
    const p = this.plants[i];
    if (!p || p.requested || p.failed >= 4 || performance.now() < p.retryAt) return;
    p.requested = true;
    const base = (this.opts.base ?? "") + p.def.src;
    const done = (tex: THREE.Texture, key: "uMap" | "uRelief") => {
      if (this.disposed) return tex.dispose();
      tex.colorSpace = THREE.NoColorSpace;
      tex.anisotropy = 4;
      if (key === "uRelief") {
        tex.generateMipmaps = false;
        tex.minFilter = THREE.LinearFilter;
      }
      p.mesh.material.uniforms[key].value = tex;
      this.renderer.initTexture(tex);
      const u = p.mesh.material.uniforms;
      if (u.uMap.value && u.uRelief.value) {
        p.loaded = true;
        this.onPlant?.(i);
      }
    };
    // Slecht bereik: een paar keer opnieuw proberen, steeds met wat meer tijd ertussen
    const retry = () => {
      if (!p.requested) return;
      p.requested = false;
      p.failed++;
      p.retryAt = performance.now() + 1200 * 2 ** p.failed;
    };
    const u = p.mesh.material.uniforms;
    if (!u.uMap.value) this.loader.load(`${base}.webp`, (t) => done(t, "uMap"), undefined, retry);
    if (!u.uRelief.value) this.loader.load(`${base}-relief.webp`, (t) => done(t, "uRelief"), undefined, retry);
  }

  // -------------------------------------------------------------- camera

  /** Vrije ruimte voor halte k: `frac` = deel van de hoogte, `shift` = verschuiving naar het midden daarvan */
  private room(k: number, margin: number) {
    const H = this.size.h || 1;
    const top = this.insets.top / H;
    const bottom = ((k === this.defs.length ? this.portrait : this.stacked) ? (this.insets.bottom[k] ?? H * 0.3) : 0) / H;
    const free = Math.max(0.2, 1 - top - bottom);
    return { frac: free * margin, shift: 1 - 2 * (top + free / 2) };
  }

  private pose(k: number): Pose {
    const n = this.defs.length;
    const { aspect, tan, portrait, stacked } = this;
    if (k < 0) {
      return {
        pos: new THREE.Vector3(0, 1.35, 9.6),
        look: new THREE.Vector3(0, 1.15, 0),
        shiftX: 0,
        shiftY: portrait ? -0.1 : -0.16,
        light: new THREE.Vector3(0.0, 0.9, 5.4),
      };
    }
    if (k >= n) {
      const half = portrait ? 1.6 : 3.7;
      const r = this.room(n, 0.86);
      const d = Math.max(half / (tan * aspect), portrait ? Math.min(9.2, 1.45 / (tan * r.frac)) : 6.9);
      return {
        pos: new THREE.Vector3(0, portrait ? 2.3 : 1.45, this.finaleZ + d),
        look: new THREE.Vector3(0, portrait ? 0.95 : 1.05, this.finaleZ - 0.5),
        shiftX: 0,
        shiftY: portrait ? r.shift + 0.05 : 0.16,
        light: new THREE.Vector3(0.2, 1.9, this.finaleZ + 2.7),
      };
    }
    const p = this.plants[k];
    const z = -k * STEP;
    const r = this.room(k, stacked ? 0.92 : 0.8);
    if (p.def.floating) {
      // boven het water, schuin naar beneden kijkend
      const el = 0.94;
      const across = stacked ? p.h * 0.75 + p.w * 0.45 : p.w;
      const deep = (stacked ? p.w * 0.95 : p.h) * Math.sin(el);
      const d = Math.max(across / 2 / (tan * aspect * (stacked ? 0.94 : 0.56)), deep / 2 / (tan * r.frac * (stacked ? 1 : 0.86)), 2.6);
      return {
        pos: new THREE.Vector3(0, Math.sin(el) * d, z + Math.cos(el) * d),
        look: new THREE.Vector3(0, 0, z),
        shiftX: stacked ? 0 : p.def.side * 0.4,
        shiftY: r.shift,
        light: new THREE.Vector3(-0.62, 0.7, z - 0.25),
      };
    }
    const base = p.def.plinth ?? 0;
    const top = base + p.h - (p.def.sink ?? 0);
    const d = Math.max(
      top / 2 / (tan * r.frac),
      p.w / 2 / (tan * aspect * (stacked ? 0.86 : 0.45)),
      2.3,
    );
    const x = p.def.side * LANE;
    return {
      pos: new THREE.Vector3(x - p.def.side * (stacked ? 0.12 : 0.3), Math.min(1.25, top * 0.62), z + d),
      look: new THREE.Vector3(x, top * 0.5, z),
      shiftX: stacked ? 0 : p.def.side * 0.42,
      shiftY: r.shift,
      light: new THREE.Vector3(x - p.def.side * 0.8, top * 0.66, z + Math.min(1.0, d * 0.35)),
    };
  }

  private applyCamera(time: number) {
    const n = this.defs.length;
    const p = clamp(this.progress, -1, n);
    const i = Math.min(Math.floor(p), n - 1);
    const f = p - i;
    const a = this.pose(i);
    const b = this.pose(i + 1);
    // vooruit: vrijwel stil bij een plant, sneller ertussen; zijwaarts en draaien: heel zacht
    const walk = f - (Math.sin(f * Math.PI * 2) / (Math.PI * 2)) * 0.86;
    const ease = 0.5 - Math.cos(f * Math.PI) / 2;
    const pos = new THREE.Vector3(
      mix(a.pos.x, b.pos.x, ease),
      mix(a.pos.y, b.pos.y, ease),
      mix(a.pos.z, b.pos.z, walk),
    );
    // Onderweg recht vooruit kijken in plaats van naar de plant waar hij net langs loopt
    const ahead = Math.sin(f * Math.PI);
    const ya = Math.atan2(a.look.x - a.pos.x, a.pos.z - a.look.z);
    const yb = Math.atan2(b.look.x - b.pos.x, b.pos.z - b.look.z);
    const pa = Math.atan2(a.look.y - a.pos.y, Math.hypot(a.look.x - a.pos.x, a.look.z - a.pos.z));
    const pb = Math.atan2(b.look.y - b.pos.y, Math.hypot(b.look.x - b.pos.x, b.look.z - b.pos.z));
    const steps = Math.sin(this.progress * Math.PI * 6) * ahead;
    pos.y += Math.abs(steps) * 0.02 + Math.sin(time * 0.5) * 0.008;
    pos.x += Math.sin(time * 0.33) * 0.02 + this.pointerNow.x * 0.09;
    pos.y += this.pointerNow.y * 0.04;
    this.camera.position.copy(pos);
    this.camera.rotation.set(
      mix(pa, pb, ease),
      -mix(ya, yb, ease) - this.pointerNow.x * 0.022,
      0,
      "YXZ",
    );
    const sx = mix(a.shiftX, b.shiftX, ease);
    const sy = mix(a.shiftY, b.shiftY, ease);
    this.camera.updateProjectionMatrix();
    this.camera.projectionMatrix.elements[8] = -sx;
    this.camera.projectionMatrix.elements[9] = -sy;
    this.camera.projectionMatrixInverse.copy(this.camera.projectionMatrix).invert();
    this.camera.updateMatrixWorld();

    // Lantaarn: hangt bij de plant, en volgt de muis of vinger
    const light = new THREE.Vector3(
      mix(a.light.x, b.light.x, ease),
      mix(a.light.y, b.light.y, ease),
      mix(a.light.z, b.light.z, mix(walk, ease, 0.3)),
    );
    light.x += Math.sin(time * 0.62) * 0.3 * (1 - this.pointerActive);
    light.y += Math.sin(time * 0.47 + 1.3) * 0.14 * (1 - this.pointerActive);
    if (this.pointerActive > 0.001) {
      const dir = new THREE.Vector3(this.pointerNow.x, this.pointerNow.y, 0.5).unproject(this.camera).sub(pos).normalize();
      const forward = new THREE.Vector3(0, 0, -1).applyQuaternion(this.camera.quaternion);
      const depth = light.clone().sub(pos).dot(forward);
      const t = clamp(depth / Math.max(0.2, dir.dot(forward)), 0.6, 12);
      const at = pos.clone().addScaledVector(dir, t);
      at.y = Math.max(0.18, at.y);
      light.lerp(at, this.pointerActive * 0.92);
    }
    return light;
  }

  // -------------------------------------------------------------- tekenen

  private frame(dt: number) {
    const n = this.defs.length;
    this.clock += dt;
    const time = this.clock;
    this.progress += (this.target - this.progress) * (1 - Math.exp(-dt * 6));
    if (Math.abs(this.target - this.progress) < 0.0004) this.progress = this.target;
    this.pointerNow.lerp(this.pointer, 1 - Math.exp(-dt * 7));
    this.lit += (1 - this.lit) * (1 - Math.exp(-dt * 1.1));

    const p = this.progress;
    const near = Math.round(clamp(p, 0, n - 1));
    for (const k of [near, near + 1, near - 1, near + 2]) this.load(clamp(k, 0, n - 1));
    if (p > n - 3) for (let k = 0; k < n; k++) this.load(k);

    const light = this.applyCamera(time);
    const cam = this.camera.position;
    const finale = smooth(n - 0.75, n - 0.1, p);
    this.shared.uTime.value = time;
    this.shared.uCam.value.copy(cam);
    this.shared.uLight.value.copy(light);
    this.shared.uLightPow.value = this.lit * mix(1.45, 4.6, finale) * (0.96 + 0.04 * Math.sin(time * 7.3) * Math.sin(time * 3.1));

    this.ground.position.set(cam.x, 0, cam.z - 14);
    this.ground.updateMatrixWorld();
    this.sky.position.set(cam.x, cam.y + 8, cam.z - 48);
    const su0 = this.sky.material.uniforms;
    su0.uGlow.value = finale;
    // De maan staat altijd ongeveer op dezelfde plek in beeld, ook als het beeld verschoven is
    const gate = 1 - smooth(-0.9, -0.2, p);
    su0.uMoon.value
      .set(
        mix(mix(this.portrait ? -0.1 : -0.2, this.portrait ? -0.13 : -0.4, gate), this.portrait ? 0.07 : 0.16, finale),
        this.portrait ? mix(0.3, 0.115, finale) : mix(0.2, 0.09, finale),
        -0.95,
      )
      .normalize();
    su0.uMoonSize.value = mix(this.portrait ? 0.034 : 0.032, this.portrait ? 0.036 : 0.046, finale);
    this.mist.forEach((m, i) => {
      const L = 14;
      const zc = cam.z - 1.5;
      const z = zc - ((((zc - i * (L / 5)) % L) + L) % L);
      m.position.set(cam.x * 0.5 + Math.sin(i * 2.4) * 1.2, 1.0, z);
      m.lookAt(cam.x, 1.0, cam.z);
    });
    this.lamp.position.copy(light);
    this.lamp.quaternion.copy(this.camera.quaternion);
    this.lamp.material.uniforms.uAlpha.value = this.lit * (0.5 + 0.04 * Math.sin(time * 9)) * (1 - finale);
    this.haze.position.copy(light);
    this.haze.quaternion.copy(this.camera.quaternion);
    this.haze.material.uniforms.uAlpha.value = this.lit * mix(0.105, 0.2, finale);

    let hot = -1;
    let hotR = 0;
    this.plants.forEach((pl, i) => {
      const wantFinale = p > (i === n - 1 ? n - 0.42 : Math.max(i + 1.2, n - 1.6));
      if (wantFinale !== pl.atFinale) this.place(pl, i, wantFinale);
      const u = pl.mesh.material.uniforms;
      const dz = cam.z - pl.mesh.position.z;
      const seen = pl.loaded && dz > -0.2 && dz < 17;
      pl.mesh.visible = seen;
      let reveal: number;
      if (pl.atFinale) {
        // in het slot trekt het vuur nog één keer als een golf door de hele tuin
        const w = (pl.mesh.position.x / 6 + 0.5) * 0.35;
        reveal = smooth(n - 0.5 + w * 0.5, n - 0.12 + w * 0.34, p);
      } else {
        reveal = clamp((p - (i - 0.62)) / 0.52, 0, 1);
      }
      u.uReveal.value = reveal;
      const passing = pl.def.floating ? smooth(-0.6, 0.6, dz) : smooth(0.35, 1.15, dz);
      u.uFade.value = pl.loaded ? passing * (1 - smooth(13, 16.5, dz)) : 0;
      if (!pl.def.floating) {
        // een beetje naar de bezoeker toe draaien
        const yaw = Math.atan2(cam.x - pl.mesh.position.x, Math.max(0.6, dz));
        pl.mesh.rotation.y = clamp(yaw * 0.55, -0.5, 0.5);
      }
      pl.mesh.renderOrder = 4 + clamp(1 - dz / 30, 0, 1);
      pl.halo.visible = seen;
      pl.halo.material.uniforms.uAlpha.value = pl.def.floating && !pl.atFinale ? 0 : 0.085 * smooth(0.1, 0.9, reveal) * passing * this.lit;
      if (pl.plinth) pl.plinth.visible = dz > 0.3 && dz < 17;
      if (reveal > 0.01 && reveal < 0.99 && reveal > hotR && seen) {
        hot = i;
        hotR = reveal;
      }
      if (reveal > 0.08 && !this.ignited.has(i)) {
        this.ignited.add(i);
        this.onIgnite?.(i);
      } else if (reveal <= 0.001) this.ignited.delete(i);
    });
    const su = this.sparks.material.uniforms;
    if (hot >= 0) {
      const pl = this.plants[hot];
      su.uOrigin.value.copy(pl.mesh.position);
      su.uSpan.value.set(pl.w, pl.def.floating ? 0.1 : pl.h);
      su.uFront.value = hotR * 1.45;
      su.uActive.value = smooth(0.02, 0.15, hotR) * (1 - smooth(0.7, 0.95, hotR));
    } else su.uActive.value = 0;

    this.renderer.render(this.scene, this.camera);
  }

  private loop = (now: number) => {
    this.raf = requestAnimationFrame(this.loop);
    const dt = Math.min(0.1, (now - this.last) / 1000 || 0.016);
    this.last = now;
    this.tune(dt);
    this.frame(dt);
  };

  /**
   * Trage telefoon: stap voor stap minder pixels in plaats van haperen. Maakt dat na twee stappen niets
   * uit, dan ligt het niet aan de pixels maar begrenst het toestel zelf (energiebesparing op een iPhone
   * is 30 beelden per seconde): dan terug naar scherp, en niet meer proberen.
   */
  private tune(dt: number) {
    const t = this.pace;
    if (t.done || ++this.frames <= 30) return;
    t.sum += dt;
    if (++t.n < 45) return;
    const avg = t.sum / t.n;
    t.sum = t.n = 0;
    if (avg < 0.024) {
      t.tries = 0;
      return;
    }
    const lowest = this.dpr <= 0.85;
    const helped = t.tries > 0 && avg <= t.base * 0.85;
    if (t.tries > 0 && !helped && (t.tries >= 2 || lowest)) {
      this.setSharpness(t.from);
      t.done = true;
    } else if (lowest) {
      t.done = true;
    } else {
      if (t.tries === 0 || helped) {
        t.base = avg;
        t.from = this.dpr;
        t.tries = 0;
      }
      t.tries++;
      this.setSharpness(Math.max(0.85, this.dpr * 0.8));
    }
  }

  private setSharpness(dpr: number) {
    this.dpr = dpr;
    this.frames = 0;
    this.resize(this.size.w, this.size.h);
  }

  // -------------------------------------------------------------- bediening

  resize(w: number, h: number) {
    if (!w || !h) return;
    this.size = { w, h };
    this.aspect = w / h;
    this.portrait = this.aspect < 0.9;
    this.stacked = this.portrait && w < 768;
    this.camera.fov = this.portrait ? 46 : 38;
    this.camera.aspect = this.aspect;
    this.tan = Math.tan((this.camera.fov * Math.PI) / 360);
    this.renderer.setPixelRatio(this.dpr);
    this.renderer.setSize(w, h, false);
    this.shared.uPx.value = (h * this.dpr) / (2 * this.tan);
    this.plants.forEach((p, i) => this.place(p, i, p.atFinale));
  }

  setInsets(top: number, bottom: number[]) {
    this.insets = { top, bottom };
  }

  setProgress(p: number) {
    this.target = p;
  }

  /** x en y van -1 tot 1 (midden = 0); null = de lantaarn beweegt weer uit zichzelf */
  setPointer(point: { x: number; y: number } | null) {
    if (point) this.pointer.set(point.x, point.y);
    else this.pointer.set(0, 0);
    this.pointerActive = point ? 1 : 0;
  }

  start() {
    if (this.raf || this.disposed) return;
    this.last = performance.now();
    this.frames = 0;
    this.pace.sum = this.pace.n = 0;
    this.raf = requestAnimationFrame(this.loop);
  }

  stop() {
    cancelAnimationFrame(this.raf);
    this.raf = 0;
  }

  /** Eén beeld op een vaste plek en tijd (voor tests en stilstaande beelden) */
  renderAt(p: number, time: number) {
    this.progress = this.target = p;
    this.lit = 1;
    this.clock = time;
    this.frame(0);
  }

  get allLoaded() {
    return this.plants.every((p) => p.loaded);
  }
  loadAll() {
    this.plants.forEach((_, i) => this.load(i));
  }

  dispose() {
    this.disposed = true;
    this.stop();
    this.scene.traverse((o) => {
      const m = o as THREE.Mesh;
      m.geometry?.dispose();
      const mat = m.material as THREE.ShaderMaterial | undefined;
      if (mat?.uniforms) {
        mat.uniforms.uMap?.value?.dispose?.();
        mat.uniforms.uRelief?.value?.dispose?.();
      }
      mat?.dispose?.();
    });
    this.renderer.dispose();
  }
}
