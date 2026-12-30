import * as THREE from "three";

/** Begroeiing van de tuin: waar staat wat. Alles ligt vast, dus elke bezoeker ziet dezelfde tuin. */

export const STEP = 7.2; // meters tussen twee bloemen
export const LANE = 0.85; // hoe ver een bloem naast het pad staat
const FIELD = 19; // lengte van het stuk veld dat met de bezoeker meeloopt

/** Vaste reeks "willekeurige" getallen */
export function random(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

/**
 * Plek van elke plant in planten.webp (x, y, breedte, hoogte; 0..1) en de echte maat in meters.
 * 0 gras, 1 hoog gras, 2 laag gras, 3 gras met zaadpluimen, 4 varen, 5 fluitenkruid, 6 zuring, 7 klaver
 */
const ATLAS: [number, number, number, number, number, number][] = [
  [0.00391, 0.0293, 0.20508, 0.35742, 0.8, 0.7],
  [0.00391, 0.55273, 0.20508, 0.43945, 0.8, 0.86],
  [0.21582, 0.16992, 0.20508, 0.2168, 0.8, 0.42],
  [0.21582, 0.42969, 0.20508, 0.5625, 0.8, 1.1],
  [0.58691, 0.58203, 0.28125, 0.41016, 1.1, 0.8],
  [0.42773, 0.40039, 0.15234, 0.5918, 0.6, 1.15],
  [0.42773, 0.15234, 0.20508, 0.23438, 0.8, 0.46],
  [0.63965, 0.27539, 0.20508, 0.11133, 0.8, 0.22],
];
export const fieldUniforms = {
  uLen: { value: FIELD },
  uAtlas: { value: ATLAS.map((a) => new THREE.Vector4(a[0], a[1], a[2], a[3])) },
  uDim: { value: ATLAS.map((a) => new THREE.Vector2(a[4], a[5])) },
};

/** Vaste ruis voor de shaders: goedkoper dan hem per beeldpunt uitrekenen */
export function noiseMap() {
  const data = new Uint8Array(256 * 256);
  const rnd = random(99);
  for (let i = 0; i < data.length; i++) data[i] = rnd() * 256;
  const map = new THREE.DataTexture(data, 256, 256, THREE.RedFormat);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.minFilter = map.magFilter = THREE.LinearFilter;
  map.needsUpdate = true;
  return map;
}

function instanced(base: THREE.BufferGeometry, attributes: Record<string, [number, number[]]>) {
  const geo = new THREE.InstancedBufferGeometry();
  geo.setIndex(base.getIndex());
  for (const name of Object.keys(base.attributes)) geo.setAttribute(name, base.getAttribute(name));
  let count = 0;
  for (const [name, [size, data]] of Object.entries(attributes)) {
    geo.setAttribute(name, new THREE.InstancedBufferAttribute(new Float32Array(data), size));
    count = data.length / size;
  }
  geo.instanceCount = count;
  return geo;
}

/** Twee gekruiste vlakken met een plant erop */
function crossed() {
  const pos: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  const seg = 3;
  for (const axis of [0, 1]) {
    const first = pos.length / 3;
    for (let i = 0; i <= seg; i++) {
      for (const u of [0, 1]) {
        pos.push(u - 0.5, i / seg, axis);
        uv.push(u, i / seg);
      }
      if (i < seg) {
        const a = first + i * 2;
        idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
      }
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  return geo;
}

export function cards(count: number) {
  const rnd = random(31);
  const aPos: number[] = [];
  const aKind: number[] = [];
  const near = [2, 7, 2, 6, 7, 2, 7];
  const middle = [0, 2, 0, 6, 2, 0, 7, 1];
  const far = [0, 1, 0, 3, 1, 0, 3, 4, 1, 5, 2, 0];
  for (let i = 0; i < count; i++) {
    // groepjes van dezelfde soort, zoals planten zich uitzaaien
    const side = rnd() < 0.5 ? -1 : 1;
    const a = 0.45 + Math.pow(rnd(), 1.3) * 6.4;
    const z = rnd() * FIELD;
    const patch = Math.abs(Math.sin(Math.floor(z / 1.7) * 12.9 + Math.floor((a * side) / 1.3) * 78.2) * 437.5) % 1;
    const pick = rnd() < 0.55 ? patch : rnd();
    const list = a < 0.8 ? near : a < 1.55 ? middle : far;
    const kind = list[Math.floor(pick * list.length) % list.length];
    const size = (a < 0.8 ? 0.55 + rnd() * 0.35 : 0.78 + rnd() * 0.5) * (kind === 5 ? 1.12 : 1);
    aPos.push(side * a, z, rnd() * Math.PI, size);
    aKind.push(kind, rnd(), rnd() * 6.28);
  }
  return instanced(crossed(), { aPos: [4, aPos], aKind: [3, aKind] });
}

export function blades(count: number, seg: number) {
  const rnd = random(7);
  const pos: number[] = [];
  const idx: number[] = [];
  for (let i = 0; i <= seg; i++) for (const x of [-1, 0, 1]) pos.push(x, i / seg, 0);
  for (let i = 0; i < seg; i++) {
    for (const j of [0, 1]) {
      const a = i * 3 + j;
      idx.push(a, a + 1, a + 3, a + 1, a + 4, a + 3);
    }
  }
  const base = new THREE.BufferGeometry();
  base.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  base.setIndex(idx);
  const aPos: number[] = [];
  const aVar: number[] = [];
  const per = 14;
  for (let i = 0; i < count; i += per) {
    const side = rnd() < 0.5 ? -1 : 1;
    const cx = side * (0.36 + Math.pow(rnd(), 1.5) * 3.4);
    const cz = rnd() * FIELD;
    const tall = 0.10 + rnd() * 0.20 + (rnd() < 0.2 ? 0.16 : 0);
    const tint = rnd();
    for (let j = 0; j < per; j++) {
      const r = Math.sqrt(rnd()) * 0.17;
      const a = rnd() * 6.28;
      aPos.push(cx + Math.cos(a) * r, cz + Math.sin(a) * r, tall * (0.35 + rnd() * 0.95), rnd() * 6.28);
      aVar.push(0.25 + Math.pow(rnd(), 1.6) * 2.0, (tint * 0.7 + rnd() * 0.3) % 1, rnd() * 6.28, 0.0016 + rnd() * 0.0022);
    }
  }
  return instanced(base, { aPos: [4, aPos], aVar: [4, aVar] });
}

export function stones(count: number) {
  const plane = new THREE.PlaneGeometry(1, 1, 30, 30);
  plane.deleteAttribute("normal");
  return instanced(plane, { aStone: [4, Array.from({ length: count }, (_, i) => [i - 2, 0, 0, 0]).flat()] });
}

/** Losse streepjes met vier willekeurige getallen */
export function streaks(count: number) {
  const base = new THREE.BufferGeometry();
  base.setAttribute("position", new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, -1, 1, 0, 1, 1, 0], 3));
  base.setIndex([0, 1, 2, 1, 3, 2]);
  return instanced(base, { aSeed: [4, Array.from({ length: count * 4 }, random(5))] });
}
