import * as THREE from "three";
import { LANE, STEP, blades, cards, fieldUniforms, noiseMap, stones, streaks } from "./garden-field";
import { Photo } from "./garden-post";
import {
  bladeFragment,
  bladeVertex,
  cardDepthFragment,
  cardFragment,
  cardVertex,
  groundFragment,
  groundVertex,
  plainDepthFragment,
  plantDepthFragment,
  plantFragment,
  plantVertex,
  plinthFragment,
  plinthVertex,
  skyFragment,
  sparkFragment,
  sparkVertex,
  stoneFragment,
  stoneVertex,
} from "./shaders";

/**
 * De tuin: 's nachts met een lamp in de hand langs de bloemen van Gijs.
 *
 * Elke bloem is een uitgesneden foto (WebP met transparantie) op een vlak met reliëf: een tweede bestand
 * bevat per plek de richting van het oppervlak en de diepte, zodat het licht echt over het metaal glijdt.
 * Gras, kruiden, aarde en stapstenen zijn gemodelleerd in Blender en als materiaal opgeslagen; de maan is
 * een kaart van NASA. De lamp werpt echte schaduwen en garden-post.ts maakt er een foto van.
 *
 * De bezoeker bepaalt met scrollen waar hij loopt (`setProgress`) en met de muis of een vinger waar hij
 * schijnt (`setPointer`). Losse klasse zonder React, zodat hij apart te testen is. Voortgang: -1 = ingang,
 * 0..n-1 = bij bloem i, n = het slot waar alles bij elkaar staat.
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
  exposure?: number;
  /** Op een telefoon iets naar links (-) of rechts (+), om de geluidsknop vrij te laten */
  nudge?: number;
  /** Plek in het slotbeeld: x (-1..1), z (meters naar voren) en grootte, op een breed en een staand scherm */
  finale: { wide: [number, number, number]; tall: [number, number, number] };
};

type Pose = {
  pos: THREE.Vector3;
  look: THREE.Vector3;
  /** Verschuiving van het beeld (-1..1), zodat er naast of onder de plant plaats is voor tekst */
  shiftX: number;
  shiftY: number;
  /** Waar de lamp is als de bezoeker hem zelf niet richt, en waar hij heen schijnt */
  light: THREE.Vector3;
  aim: THREE.Vector3;
};

type Plant = {
  def: GardenPlant;
  mesh: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
  /** Zelfde vlak, alleen diepte: voor de scherptediepte en voor de schaduw */
  depth: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
  caster: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
  plinth?: THREE.Mesh<THREE.BoxGeometry, THREE.ShaderMaterial>;
  w: number;
  h: number;
  loaded: boolean;
  /** onPlant is voor deze plant al geroepen */
  announced: boolean;
  requested: boolean;
  /** Mislukte pogingen, en vanaf wanneer het opnieuw mag */
  failed: number;
  retryAt: number;
  atFinale: boolean;
};

const FINALE_GAP = 11;

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const smooth = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

export class Garden {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(38, 1, 0.08, 60);
  private plants: Plant[] = [];
  private loader = new THREE.TextureLoader();
  /** Alles wat schaduw werpt, getekend vanuit de lamp */
  private casters = new THREE.Scene();
  private lampCamera = new THREE.PerspectiveCamera(112, 1, 0.12, 16);
  private shadow: THREE.WebGLRenderTarget;
  private photo: Photo;
  private lush: THREE.InstancedBufferGeometry[] = [];
  private shared = {
    uLight: { value: new THREE.Vector3(0, 1, 0) },
    uAim: { value: new THREE.Vector3(0, 0, -1) },
    uCone: { value: new THREE.Vector2(0.94, 0.6) },
    uLightPow: { value: 0 },
    uMoonPow: { value: 0.02 },
    uTime: { value: 0 },
    uCam: { value: new THREE.Vector3() },
    uPond: { value: new THREE.Vector4(0, 999, 1, 1) },
    uStop: { value: new THREE.Vector4(STEP, LANE, -999, 0) },
    uShadowMat: { value: new THREE.Matrix4() },
    uShadow: { value: null as THREE.Texture | null },
    uShadowSoft: { value: 0.004 },
    uNoise: { value: noiseMap() },
    uRes: { value: new THREE.Vector2(1, 1) },
    uMoon: { value: new THREE.Vector3(-0.2, 0.27, -0.9).normalize() },
    uMoonSize: { value: 0.03 },
    uMoonPx: { value: new THREE.Vector3() },
  };
  /** Materialen uit omgeving/; de tuin verschijnt pas als ze er allemaal zijn */
  private env = {
    uGround: { value: null as THREE.Texture | null },
    uGroundRelief: { value: null as THREE.Texture | null },
    uPlants: { value: null as THREE.Texture | null },
    uPlantsRelief: { value: null as THREE.Texture | null },
    uStones: { value: null as THREE.Texture | null },
    uStonesRelief: { value: null as THREE.Texture | null },
    uMoonMap: { value: null as THREE.Texture | null },
    uTrees: { value: null as THREE.Texture | null },
  };
  private ground: THREE.Mesh;
  private sky: THREE.Mesh;
  private sparks: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;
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
  /** Hoeveel de lamp de bezoeker volgt (0 = beweegt uit zichzelf, 1 = in de hand); loopt zacht naar pointerGoal */
  private pointerActive = 0;
  private pointerGoal = 0;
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
  /** Dit toestel weigert een shader: gezien tijdens het tekenen, na dat beeld gemeld met onFail */
  private broken = false;
  private failed = false;

  /** Plant i is geladen en staat in de tuin */
  onPlant?: (index: number) => void;
  /** De tuin kan hier niet getekend worden; komt hooguit één keer, daarna tekent hij niets meer */
  onFail?: () => void;
  /** Voortgang van het opgloeien, voor het geluid: plant i bereikt het vuur */
  onIgnite?: (index: number) => void;
  private ignited = new Set<number>();

  constructor(
    canvas: HTMLCanvasElement,
    private defs: GardenPlant[],
    private opts: { small: boolean; env: string },
  ) {
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: false, // garden-post.ts tekent met eigen kantverzachting
      alpha: false,
      powerPreference: "high-performance",
    });
    this.renderer.setClearColor(0x0a0a0a, 1);
    this.renderer.outputColorSpace = THREE.LinearSRGBColorSpace; // garden-post.ts zet zelf om naar sRGB
    this.renderer.autoClear = true;
    // three.js gooit geen fout bij een geweigerde shader, en schrijft met een eigen functie ook niets meer op
    this.renderer.debug.onShaderError = (gl, program, vertex, fragment) => {
      this.broken = true;
      const logs = [gl.getProgramInfoLog(program), gl.getShaderInfoLog(vertex), gl.getShaderInfoLog(fragment)];
      console.error("De tuin: shader geweigerd\n" + logs.filter(Boolean).join("\n"));
    };
    this.dpr = Math.min(window.devicePixelRatio || 1, opts.small ? 1.75 : 1.6);
    this.finaleZ = -(defs.length - 1) * STEP - FINALE_GAP;

    const pond = defs.findIndex((d) => d.floating);
    if (pond >= 0) this.shared.uPond.value.set(0, -pond * STEP + 0.1, 2.5, 2.2);

    this.shared.uStop.value.set(STEP, LANE, this.finaleZ, defs.length);

    const size = opts.small ? 1024 : 2048;
    const depth = new THREE.DepthTexture(size, size, THREE.UnsignedIntType);
    depth.compareFunction = THREE.LessEqualCompare;
    depth.minFilter = depth.magFilter = THREE.LinearFilter;
    this.shadow = new THREE.WebGLRenderTarget(size, size, { depthTexture: depth });
    this.shared.uShadow.value = depth;
    this.photo = new Photo(this.renderer, opts.small);

    this.ground = this.add(new THREE.PlaneGeometry(44, 44), groundVertex, groundFragment);
    this.ground.rotation.x = -Math.PI / 2;
    this.sky = this.add(new THREE.PlaneGeometry(1, 1), groundVertex, skyFragment, { depthWrite: false });
    this.sky.scale.set(170, 90, 1);
    const slabs = this.add(stones(26), stoneVertex, stoneFragment);
    const both = { side: THREE.DoubleSide };
    const card = cards(opts.small ? 760 : 1500);
    const weeds = this.add(card, cardVertex, cardFragment, { ...both, alphaToCoverage: true });
    this.add(card, cardVertex, cardDepthFragment, both, true);
    const blade = blades(opts.small ? 9000 : 24000, opts.small ? 4 : 6);
    this.lush = [card, blade];
    this.add(blade, bladeVertex, bladeFragment, both);
    this.add(blade, bladeVertex, plainDepthFragment, both, true);
    // Van voor naar achter tekenen: wat achter gras of een steen ligt, hoeft dan niet berekend te worden
    [weeds, slabs, this.ground, this.sky].forEach((mesh, i) => (mesh.renderOrder = i + 1));
    const light = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending };
    this.sparks = this.add(streaks(120), sparkVertex, sparkFragment, { ...light, depthWrite: true, side: THREE.DoubleSide }, false, {
      uOrigin: { value: new THREE.Vector3() },
      uSpan: { value: new THREE.Vector2(1, 1) },
      uFront: { value: 0 },
      uActive: { value: 0 },
    });
    this.sparks.renderOrder = 8;
    this.loadEnv();
    defs.forEach((def, i) => this.makePlant(def, i));
  }

  // -------------------------------------------------------------- opbouw

  private material(
    vertexShader: string,
    fragmentShader: string,
    options: Partial<THREE.ShaderMaterialParameters> = {},
    uniforms: Record<string, THREE.IUniform> = {},
  ) {
    return new THREE.ShaderMaterial({
      vertexShader,
      fragmentShader,
      defines: { SOFT: this.opts.small ? 5 : 8 },
      uniforms: { ...this.shared, ...this.env, ...fieldUniforms, uCaster: { value: 0 }, ...uniforms },
      ...options,
    });
  }

  private add(
    geometry: THREE.BufferGeometry,
    vertexShader: string,
    fragmentShader: string,
    options: Partial<THREE.ShaderMaterialParameters> = {},
    caster = false,
    uniforms: Record<string, THREE.IUniform> = {},
  ) {
    const extra = caster ? { ...uniforms, uCaster: { value: 1 } } : uniforms;
    const mesh = new THREE.Mesh(geometry, this.material(vertexShader, fragmentShader, options, extra));
    mesh.frustumCulled = false;
    (caster ? this.casters : this.scene).add(mesh);
    return mesh;
  }

  private makePlant(def: GardenPlant, index: number) {
    const h = def.height;
    const w = (def.height * def.w) / def.h;
    const small = this.opts.small;
    const segX = clamp(Math.round((small ? 56 : 90) * Math.sqrt(w / h)), 24, 120);
    const segY = clamp(Math.round((small ? 80 : 130) * Math.sqrt(h / w)), 32, 180);
    const geo = new THREE.PlaneGeometry(w, h, segX, segY);
    if (!def.floating) geo.translate(0, h / 2, 0);
    const own = {
      uMap: { value: null },
      uRelief: { value: null },
      uDepth: { value: def.depth * h },
      uSway: { value: def.floating ? 0 : 0.012 },
      uReveal: { value: 0 },
      uFade: { value: 0 },
      uExposure: { value: def.exposure ?? 1 },
    };
    const both = { side: THREE.DoubleSide };
    const mesh = new THREE.Mesh(
      geo,
      this.material(plantVertex, plantFragment, { ...both, transparent: true, depthWrite: false }, own),
    );
    // Eerst de kleur met zachte randen, daarna dezelfde vorm in de dieptekaart
    const depth = new THREE.Mesh(
      geo,
      this.material(plantVertex, plantDepthFragment, { ...both, transparent: true, colorWrite: false }, own),
    );
    depth.renderOrder = 6;
    const caster = new THREE.Mesh(geo, this.material(plantVertex, plantDepthFragment, both, own));
    mesh.visible = depth.visible = caster.visible = false;
    mesh.frustumCulled = depth.frustumCulled = caster.frustumCulled = false;
    this.scene.add(mesh, depth);
    this.casters.add(caster);

    let plinth: Plant["plinth"];
    if (def.plinth) {
      const box = new THREE.BoxGeometry(w * 0.34, def.plinth, w * 0.3);
      plinth = new THREE.Mesh(box, this.material(plinthVertex, plinthFragment));
      this.scene.add(plinth);
      const shade = new THREE.Mesh(box, this.material(plinthVertex, plainDepthFragment));
      plinth.userData.shade = shade;
      this.casters.add(shade);
    }
    const plant: Plant = {
      def,
      mesh,
      depth,
      caster,
      plinth,
      w,
      h,
      loaded: false,
      announced: false,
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
    for (const m of [p.depth, p.caster]) {
      m.position.copy(p.mesh.position);
      m.rotation.copy(p.mesh.rotation);
      m.scale.copy(p.mesh.scale);
    }
    if (p.plinth) {
      p.plinth.position.set(x, (p.def.plinth ?? 0) / 2, z - 0.05);
      (p.plinth.userData.shade as THREE.Mesh).position.copy(p.plinth.position);
    }
  }

  private finaleSpot(i: number) {
    const f = this.defs[i].finale;
    const [u, z, s] = this.portrait ? f.tall : f.wide;
    return { x: u * (this.portrait ? 1.3 : 2.75), z, s };
  }

  // -------------------------------------------------------------- laden

  private envReady = false;
  private shown = false;
  private loadEnv() {
    const k = this.opts.small ? "-klein" : "";
    const files: [keyof Garden["env"], string, boolean][] = [
      ["uGround", `grond${k}`, true],
      ["uGroundRelief", `grond-relief${k}`, true],
      ["uPlants", `planten${k}`, false],
      ["uPlantsRelief", `planten-relief${k}`, false],
      ["uStones", `stenen${k}`, false],
      ["uStonesRelief", `stenen-relief${k}`, false],
      ["uMoonMap", "maan", false],
      ["uTrees", "bosrand", true],
    ];
    let left = files.length;
    for (const [key, file, repeat] of files) {
      const get = (attempt: number) =>
        this.loader.load(
          `${this.opts.env}${file}.webp`,
          (tex) => {
            if (this.disposed) return tex.dispose();
            tex.colorSpace = THREE.NoColorSpace;
            tex.anisotropy = 8;
            if (repeat) tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
            this.env[key].value = tex;
            this.renderer.initTexture(tex);
            if (--left > 0) return;
            this.envReady = true;
            this.frames = 0;
          },
          undefined,
          () => {
            if (attempt < 4 && !this.disposed) window.setTimeout(() => get(attempt + 1), 1200 * 2 ** attempt);
          },
        );
      get(0);
    }
  }

  private load(i: number) {
    const p = this.plants[i];
    if (!p || p.requested || p.failed >= 4 || performance.now() < p.retryAt) return;
    p.requested = true;
    const base = p.def.src;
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
        p.loaded = true; // frame() meldt hem na het eerstvolgende goede beeld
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
        light: new THREE.Vector3(0.42, 1.55, 8.9),
        aim: new THREE.Vector3(-0.1, 0.1, 5.2),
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
        light: new THREE.Vector3(this.portrait ? -1.3 : -2.5, 2.1, this.finaleZ + (this.portrait ? 2.5 : 3.3)),
        aim: new THREE.Vector3(0.1, 1.0, this.finaleZ + 0.3),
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
        light: new THREE.Vector3(-1.1, 1.75, z + 0.7),
        aim: new THREE.Vector3(0, 0, z),
      };
    }
    const base = p.def.plinth ?? 0;
    const top = base + p.h - (p.def.sink ?? 0);
    const d = Math.max(
      top / 2 / (tan * r.frac),
      p.w / 2 / (tan * aspect * (stacked ? 0.86 - Math.abs(p.def.nudge ?? 0) : 0.45)),
      2.3,
    );
    const x = p.def.side * LANE;
    return {
      pos: new THREE.Vector3(x - p.def.side * (stacked ? 0.12 : 0.3), Math.min(1.25, top * 0.62), z + d),
      look: new THREE.Vector3(x, top * 0.5, z),
      shiftX: stacked ? (p.def.nudge ?? 0) : p.def.side * 0.42,
      shiftY: r.shift,
      light: new THREE.Vector3(x - p.def.side * 0.95, top * 0.86, z + Math.min(1.55, d * 0.46)),
      aim: new THREE.Vector3(x, top * 0.58, z),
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

    // De lamp: uit zichzelf schuin voor de bloem, anders waar de muis of vinger is
    const t = mix(walk, ease, 0.3);
    const light = new THREE.Vector3(mix(a.light.x, b.light.x, ease), mix(a.light.y, b.light.y, ease), mix(a.light.z, b.light.z, t));
    const aim = new THREE.Vector3(mix(a.aim.x, b.aim.x, ease), mix(a.aim.y, b.aim.y, ease), mix(a.aim.z, b.aim.z, t));
    const own = 1 - this.pointerActive;
    light.x += (Math.sin(time * 0.52) * 0.42 + Math.sin(time * 1.31) * 0.03) * own;
    light.y += (Math.sin(time * 0.41 + 1.3) * 0.16 + Math.sin(time * 1.7) * 0.015) * own;
    // Scherpstellen op de bloem waar hij naartoe loopt, zodra de vorige uit beeld raakt
    const forward = new THREE.Vector3(0, 0, -1).applyQuaternion(this.camera.quaternion);
    const range = (v: THREE.Vector3) => Math.max(0.9, v.clone().sub(pos).dot(forward));
    const focus = mix(range(a.aim), range(b.aim), smooth(0.2, 0.55, f));
    if (this.pointerActive > 0.001) {
      const dir = new THREE.Vector3(this.pointerNow.x, this.pointerNow.y, 0.5).unproject(this.camera).sub(pos).normalize();
      const along = Math.max(0.2, dir.dot(forward));
      const hand = pos.clone().addScaledVector(dir, (focus * 0.55) / along);
      hand.y = Math.max(0.3, hand.y + 0.22);
      const spot = pos.clone().addScaledVector(dir, focus / along);
      spot.y = Math.max(0.05, spot.y);
      light.lerp(hand, this.pointerActive);
      aim.lerp(spot.lerp(aim, 0.4), this.pointerActive);
    }
    return { light, aim, focus };
  }

  // -------------------------------------------------------------- tekenen

  private frame(dt: number) {
    if (this.disposed || this.failed) return;
    const n = this.defs.length;
    this.clock += dt;
    const time = this.clock;
    this.progress += (this.target - this.progress) * (1 - Math.exp(-dt * 6));
    if (Math.abs(this.target - this.progress) < 0.0004) this.progress = this.target;
    this.pointerNow.lerp(this.pointer, 1 - Math.exp(-dt * 7));
    this.pointerActive += (this.pointerGoal - this.pointerActive) * (1 - Math.exp(-dt * 5));
    if (Math.abs(this.pointerGoal - this.pointerActive) < 0.001) this.pointerActive = this.pointerGoal;
    this.lit += (1 - this.lit) * (1 - Math.exp(-dt * 1.1));

    const p = this.progress;
    const near = Math.round(clamp(p, 0, n - 1));
    for (const k of [near, near + 1, near - 1, near + 2]) this.load(clamp(k, 0, n - 1));
    if (p > n - 3) for (let k = 0; k < n; k++) this.load(k);
    if (!this.envReady) return; // zonder gras en grond valt er niets te zien; de foto's staan er nog

    const { light, aim, focus } = this.applyCamera(time);
    const cam = this.camera.position;
    const finale = smooth(n - 0.75, n - 0.1, p);
    const gate = 1 - smooth(-0.9, -0.2, p);
    const { shared } = this;
    shared.uTime.value = time;
    shared.uCam.value.copy(cam);
    shared.uLight.value.copy(light);
    shared.uAim.value.copy(aim).sub(light).normalize();
    shared.uCone.value.set(mix(0.93, 0.88, finale), mix(0.56, 0.50, finale));
    shared.uLightPow.value = this.lit * mix(mix(7.2, 11, gate), 30, finale) * (0.985 + 0.015 * Math.sin(time * 9.3) * Math.sin(time * 4.1));
    shared.uMoonPow.value = 0.17;

    this.ground.position.set(cam.x, 0, cam.z - 15);
    this.sky.position.set(cam.x, cam.y + 8, cam.z - 48);
    // De maan staat altijd ongeveer op dezelfde plek in beeld, ook als het beeld verschoven is
    shared.uMoon.value
      .set(
        mix(mix(this.portrait ? -0.1 : -0.2, this.portrait ? -0.13 : -0.4, gate), this.portrait ? 0.12 : 0.30, finale),
        this.portrait ? mix(0.3, 0.150, finale) : mix(0.2, 0.17, finale),
        -0.95,
      )
      .normalize();
    shared.uMoonSize.value = mix(this.portrait ? 0.022 : 0.021, this.portrait ? 0.026 : 0.032, finale);
    const m = shared.uMoon.value.clone().multiplyScalar(40).add(cam).project(this.camera);
    const { x: W, y: H } = shared.uRes.value;
    shared.uMoonPx.value.set((m.x * 0.5 + 0.5) * W, (m.y * 0.5 + 0.5) * H, (shared.uMoonSize.value * H) / (2 * this.tan));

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
      for (const m of [pl.depth, pl.caster]) {
        m.visible = seen && u.uFade.value > 0.6;
        m.rotation.copy(pl.mesh.rotation);
      }
      if (pl.plinth) pl.plinth.visible = (pl.plinth.userData.shade as THREE.Mesh).visible = dz > 0.3 && dz < 17;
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

    // Eerst de schaduwen, gezien vanuit de lamp
    this.lampCamera.position.copy(light);
    this.lampCamera.lookAt(aim);
    this.lampCamera.updateMatrixWorld();
    shared.uShadowMat.value
      .set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1)
      .multiply(this.lampCamera.projectionMatrix)
      .multiply(this.lampCamera.matrixWorldInverse);
    this.renderer.setRenderTarget(this.shadow);
    this.renderer.render(this.casters, this.lampCamera);
    this.photo.render(this.scene, this.camera, {
      focus,
      aperture: mix(mix(0.017, 0.006, gate), 0.0025, finale),
      exposure: 1.3,
      time,
    });
    // Alleen na het eerste beeld: kan het toestel wel in HDR tekenen?
    if (!this.shown && !this.photo.complete()) this.broken = true;
    if (this.broken) return this.fail();
    this.shown = true;
    // Het beeld is goed: nu pas mogen de foto's plaatsmaken
    this.plants.forEach((pl, i) => {
      if (!pl.loaded || pl.announced) return;
      pl.announced = true;
      this.onPlant?.(i);
    });
  }

  private fail() {
    this.failed = true;
    this.stop();
    this.onFail?.();
  }

  private loop = (now: number) => {
    this.raf = requestAnimationFrame(this.loop);
    const dt = Math.min(0.1, (now - this.last) / 1000 || 0.016);
    this.last = now;
    this.tune(dt);
    this.frame(dt);
  };

  /** Laatste redmiddel op een traag apparaat: minder gras, daarna met rust laten */
  private thin(avg: number) {
    this.pace.done = true;
    if (avg > 0.034) for (const geo of this.lush) geo.instanceCount = Math.round(geo.instanceCount * 0.45);
  }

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
      this.thin(avg);
    } else if (lowest) {
      this.thin(avg);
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
    const W = Math.round(w * this.dpr);
    const H = Math.round(h * this.dpr);
    this.photo.resize(W, H);
    this.shared.uRes.value.set(W, H);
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
    this.pointerGoal = point ? 1 : 0;
  }

  start() {
    if (this.raf || this.disposed || this.failed) return;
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
    this.pointerActive = this.pointerGoal;
    this.lit = 1;
    this.clock = time;
    this.frame(0);
  }

  get allLoaded() {
    return this.envReady && this.plants.every((p) => p.loaded);
  }
  loadAll() {
    this.plants.forEach((_, i) => this.load(i));
  }

  dispose() {
    this.disposed = true;
    this.stop();
    Object.values(this.env).forEach((t) => t.value?.dispose());
    this.shared.uNoise.value.dispose();
    this.photo.dispose();
    this.shadow.depthTexture?.dispose();
    this.shadow.dispose();
    for (const scene of [this.scene, this.casters]) scene.traverse((o) => {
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
