/**
 * The F-16C's ground map radar picture of Abu al-Duhur air base. The ground is built as a height and a reflectivity at
 * each point, the radar's return is worked out from the jet's position (slopes facing it bright, ground it cannot see
 * black), and a shader adds the beam's smear, speckle and gain.
 *
 * Plan units: pixels of the MFD glass (`GM_GLASS`), x right, y down, the jet's heading up; heights in feet above the
 * airfield. The airfield is the map data's; the hills, villages, fields, roads and wadis around it are invented.
 */
import * as THREE from 'three';
import { GM_GLASS, GM_OWN, GM_PX_NM, GM_SECTOR, gmPx } from '../../data/cockpit/f16c/gm-ground';
import { AERODROME, APRONS, GROUND, HANGARS, RUNWAYS, TAXIWAYS } from '../../data/cockpit/f16c/hud-ground';
import { seeded, type P, type Shot } from './scenery';

const SIZE = GM_GLASS.size;
const DETAIL = 1, W = Math.round(SIZE * DETAIL);
const OWN: P = [GM_OWN[0] - GM_GLASS.x, GM_OWN[1] - GM_GLASS.y];
const FT_PX = 6076.12 / GM_PX_NM;

const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const smooth = (a: number, b: number, v: number) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const hash = (x: number, y: number) => {
  let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
const noise = (x: number, y: number) => {
  const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, s = (t: number) => t * t * (3 - 2 * t);
  return mix(mix(hash(i, j), hash(i + 1, j), s(u)), mix(hash(i, j + 1), hash(i + 1, j + 1), s(u)), s(v));
};
const fbm = (x: number, y: number, octaves = 5) => {
  let a = 0.5, sum = 0;
  for (let k = 0; k < octaves; k++) { sum += a * noise(x, y); x = x * 2.03 + 17; y = y * 2.03 + 9; a *= 0.5; }
  return sum;
};
const ridged = (x: number, y: number) => {
  let a = 0.55, sum = 0, weight = 1;
  for (let k = 0; k < 6; k++) {
    let v = 1 - Math.abs(noise(x, y) * 2 - 1);
    v *= v * weight;
    weight = Math.min(1, v * 1.8);
    sum += a * v;
    x = x * 2.1 + 31; y = y * 2.1 + 5; a *= 0.5;
  }
  return sum;
};

/** Coverage (0 to 1) of what `draw` paints, in plan units. */
function masker() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = W;
  const c = canvas.getContext('2d', { willReadFrequently: true })!;
  return (draw: (c: CanvasRenderingContext2D) => void) => {
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, W, W);
    c.scale(DETAIL, DETAIL);
    c.fillStyle = c.strokeStyle = '#fff';
    c.lineJoin = c.lineCap = 'round';
    draw(c);
    const data = c.getImageData(0, 0, W, W).data, out = new Float32Array(W * W);
    for (let i = 0; i < out.length; i++) out[i] = data[i * 4 + 3] / 255;
    return out;
  };
}
const trace = (c: CanvasRenderingContext2D, points: P[]) => { c.beginPath(); points.forEach((p, i) => (i ? c.lineTo(...p) : c.moveTo(...p))); };
const filled = (c: CanvasRenderingContext2D, rings: P[][]) => rings.forEach(r => { trace(c, r); c.closePath(); c.fill(); });
const stroked = (c: CanvasRenderingContext2D, lines: P[][], width: number) => { c.lineWidth = width; lines.forEach(l => { trace(c, l); c.stroke(); }); };
const planned = (groups: [number, number][][]): P[][] => groups.map(g => g.map(p => { const [x, y] = gmPx(p); return [x - GM_GLASS.x, y - GM_GLASS.y]; }));

interface House { x: number; y: number; w: number; h: number; turn: number; tall: number; echo: number }

/** The wadis, roads, railway and villages, the same every time. */
function invented() {
  const rand = seeded(5);
  const wander = (a: P, b: P, amp: number, n = 40): P[] => {
    const o = rand() * 100, len = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / len, ny = (b[0] - a[0]) / len;
    return Array.from({ length: n + 1 }, (_, i) => {
      const t = i / n, k = (fbm(o + t * 6, o, 4) - 0.5) * 2 * amp;
      return [a[0] + (b[0] - a[0]) * t + nx * k, a[1] + (b[1] - a[1]) * t + ny * k];
    });
  };
  const wadis = [wander([-20, 120], [215, 330], 38, 90), wander([215, 330], [180, 489], 26, 60), wander([90, 40], [150, 255], 24, 50), wander([500, 300], [330, 489], 30, 60)];
  const roads = [wander([-10, 345], [500, 215], 14), wander([262, 345], [330, 495], 8), wander([262, 345], [390, -10], 18), wander([40, -10], [262, 345], 22), wander([262, 345], [-10, 420], 12)];
  const rail = wander([-10, 215], [500, 120], 6);

  const houses: House[] = [];
  const village = (x: number, y: number, rx: number, ry: number, count: number, turn: number) => {
    const c = Math.cos(turn), s = Math.sin(turn);
    for (let i = 0; i < count; i++) {
      const a = rand() * 2 * Math.PI, r = rand() ** 0.7;
      const u = Math.cos(a) * r * rx + (rand() - 0.5) * 3, v = Math.round((Math.sin(a) * r * ry) / 4.6) * 4.6 + (rand() - 0.5) * 3.2;
      houses.push({ x: x + u * c - v * s, y: y + u * s + v * c, w: 0.9 + rand() * rand() * 3.4, h: 0.8 + rand() * 1.8, turn: turn + (rand() - 0.5) * 0.5, tall: 18 + rand() * 26, echo: rand() });
    }
  };
  village(268, 365, 28, 24, 120, 0.35);
  village(300, 342, 16, 7, 24, -0.1);
  village(240, 392, 8, 17, 22, 0.5);
  village(86, 292, 17, 12, 70, -0.5);
  village(392, 160, 34, 24, 170, 0.15);
  village(426, 182, 22, 14, 50, 0.7);
  village(360, 136, 14, 20, 40, -0.4);
  village(150, 112, 14, 10, 50, 0.8);
  village(420, 330, 12, 9, 35, -0.2);
  village(70, 405, 9, 8, 24, 0.4);
  return { wadis, roads, rail, houses };
}

function ground() {
  const mask = masker(), { wadis, roads, rail, houses } = invented();
  const aerodrome = mask(c => filled(c, planned(AERODROME)));
  const apron = mask(c => filled(c, planned(APRONS)));
  const taxiway = mask(c => stroked(c, planned(TAXIWAYS), 1.7));
  // Wider than life (a runway is about a pixel at this scale): the procedures need it to read as the landmark.
  const runway = mask(c => stroked(c, planned(RUNWAYS), 4));
  const hangar = mask(c => { const rings = planned(HANGARS); filled(c, rings); stroked(c, rings.map(r => [...r, r[0]]), 1.8); });
  const wadi = mask(c => { stroked(c, wadis.slice(0, 2), 2.4); stroked(c, wadis.slice(2), 1.5); });
  const road = mask(c => stroked(c, roads, 1.1));
  const railway = mask(c => stroked(c, [rail], 0.9));
  const built = (value: (h: House) => number) => mask(c => houses.forEach(h => {
    c.save();
    c.translate(h.x, h.y);
    c.rotate(h.turn);
    c.globalAlpha = value(h);
    c.fillRect(-h.w / 2, -h.h / 2, h.w, h.h);
    c.restore();
  }));
  const house = built(() => 1), houseEcho = built(h => 0.35 + 0.65 * h.echo), houseTall = built(h => h.tall / 50);

  const height = new Float32Array(W * W), reflect = new Float32Array(W * W);
  for (let j = 0; j < W; j++) for (let i = 0; i < W; i++) {
    const k = j * W + i, x = (i + 0.5) / DETAIL, y = (j + 0.5) / DETAIL;

    const hills = clamp(smooth(235, 40, y + 0.35 * x - 40 + (fbm(x / 60, y / 60) - 0.5) * 170) + smooth(150, 20, Math.hypot(x - 480, y - 40) + (fbm(x / 40, y / 40) - 0.5) * 90));
    const warpX = x + (fbm(x / 55, y / 55) - 0.5) * 60, warpY = y + (fbm(x / 55 + 40, y / 55) - 0.5) * 60;
    const open = 1 - clamp(aerodrome[k] * 3);
    let z = open * ((fbm(x / 90, y / 90) - 0.5) * 90 + (hills ? hills * ridged(warpX / 62, warpY / 40) * 390 : 0) + (fbm(x / 9, y / 9, 3) - 0.5) * (7 + 30 * hills)) - wadi[k] * 30;

    // Fields: uneven strips of uneven plots, in two differently turned districts.
    const district = fbm(x / 120 + 7, y / 120) > 0.5, turn = district ? 0.42 : -0.3;
    const c = Math.cos(turn), s = Math.sin(turn);
    const u = x * c + y * s + (fbm(x / 70, y / 70) - 0.5) * 14, v = -x * s + y * c + (fbm(x / 70 + 3, y / 70) - 0.5) * 14;
    const rowAt = v / 17 + noise(v / 23, 4) * 1.3, row = Math.floor(rowAt);
    const col = Math.floor(u / (24 + 30 * hash(row, 3)) + hash(row, 8) * 5 + noise(u / 40, row) * 0.7);
    const crop = hash(col * 7 + (district ? 101 : 0), row * 13);
    let r = crop < 0.12 ? 0.18 : crop < 0.5 ? 0.37 : crop < 0.85 ? 0.48 : 0.66;
    if (Math.min(rowAt - row, 1 - (rowAt - row)) * 17 < 0.55 && hash(row, 51) > 0.45) r = 0.72;
    r = mix(r, 0.42, smooth(0.45, 0.62, fbm(x / 48 + 11, y / 48 + 2, 4)) * 0.9);
    r *= (0.5 + fbm(x / 22, y / 22, 4)) * (0.82 + 0.36 * fbm(x / 2.5, y / 2.5, 2));
    if (hills) r = mix(r, 0.42 * (0.55 + 0.9 * fbm(x / 7, y / 7, 3)), hills);

    if (wadi[k]) r = mix(r, 0.08, wadi[k] * (0.35 + 0.65 * smooth(0.3, 0.6, fbm(x / 18, y / 18, 3))));
    r = mix(r, 0.06, road[k] * 0.85);
    r = mix(r, 1.3, railway[k] * 0.7);
    if (aerodrome[k]) r = mix(r, 0.42 * (0.8 + 0.4 * fbm(x / 14, y / 14, 3)), aerodrome[k] * 0.92);
    r = mix(r, 0.11, apron[k]);
    r = mix(r, 0.03, clamp(taxiway[k] * 1.4));
    r = mix(r, 0.008, runway[k]);

    // Walls and roofs send far more back than the ground does.
    if (house[k] > 0.3) { r = 1.2 + 4 * houseEcho[k] ** 2; z += (houseTall[k] / house[k]) * 50; }
    if (hangar[k] > 0.35) { r = 3.2; z += 55; }

    height[k] = z;
    reflect[k] = r;
  }
  return { height, reflect };
}

/** What comes back to the jet from each point, as half floats. */
function returns() {
  const { height, reflect } = ground();
  const highest = height.reduce((a, b) => Math.max(a, b), 0);
  const at = (x: number, y: number) => {
    const qx = clamp(x * DETAIL - 0.5, 0, W - 1.001), qy = clamp(y * DETAIL - 0.5, 0, W - 1.001);
    const i = Math.floor(qx), j = Math.floor(qy), k = j * W + i;
    return mix(mix(height[k], height[k + 1], qx - i), mix(height[k + W], height[k + W + 1], qx - i), qy - j);
  };
  const out = new Uint16Array(W * W);
  for (let j = 0; j < W; j++) for (let i = 0; i < W; i++) {
    const k = j * W + i, x = (i + 0.5) / DETAIL, y = (j + 0.5) / DETAIL, h = height[k];
    const range = Math.hypot(OWN[0] - x, OWN[1] - y) || 1, dx = (OWN[0] - x) / range, dy = (OWN[1] - y) / range;

    let seen = 1;
    for (let t = 0.65; t < range && seen > 0; t += 0.65) {
      const sight = h + ((GROUND.agl - h) * t) / range;
      if (sight > highest) break;
      seen = Math.min(seen, 1 - smooth(0, 9, at(x + dx * t, y + dy * t) - sight - 3));
    }

    const e = 0.8;
    const nx = (at(x - e, y) - at(x + e, y)) / (2 * e * FT_PX), ny = (at(x, y - e) - at(x, y + e)) / (2 * e * FT_PX);
    const up = GROUND.agl - h, along = range * FT_PX;
    // The surface's face to the jet, relative to level ground at the same range.
    const facing = clamp((nx * dx * along + ny * dy * along + up) / (Math.hypot(nx, ny, 1) * up), 0, 5) ** 0.75;
    out[k] = THREE.DataUtils.toHalfFloat(reflect[k] * mix(0.015, facing, seen));
  }
  return out;
}

const FRAGMENT = /* glsl */ `
uniform sampler2D uReturns;
uniform vec2 uOwn;
uniform vec4 uSector;
varying vec2 vUv;

float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }

float speckle(vec2 cell) {
  vec2 i = floor(cell), f = fract(cell);
  float sum = 0.0;
  for (int y = 0; y < 2; y++) for (int x = 0; x < 2; x++) {
    vec2 c = i + vec2(x, y);
    float echo = -0.5 * (log(1.0 - 0.999 * hash(c + 3.0)) + log(1.0 - 0.999 * hash(c + 74.7)));
    sum += echo * (x == 1 ? f.x : 1.0 - f.x) * (y == 1 ? f.y : 1.0 - f.y);
  }
  return sum;
}

void main() {
  vec2 p = vec2(vUv.x, 1.0 - vUv.y) * ${SIZE}.0;
  vec2 d = p - uOwn;
  float range = length(d), bearing = atan(d.x, -d.y);

  // The beam's width smears returns across the bearing, more the farther they are.
  float sum = 0.0, weight = 0.0;
  for (int i = -3; i <= 3; i++) for (int j = 0; j < 2; j++) {
    float a = bearing + float(i) / 3.0 * 0.009, r = range + (float(j) - 0.5) * 1.3;
    float w = exp(-float(i * i) / 4.5);
    sum += w * texture2D(uReturns, (uOwn + r * vec2(sin(a), -cos(a))) / ${SIZE}.0).r;
    weight += w;
  }
  float power = sum / weight * mix(1.0, speckle(vec2(range / 1.7, bearing * 190.0)), 0.62);
  power *= 1.0 - 0.018 * range / ${GM_PX_NM.toFixed(2)};
  float v = 0.02 + 0.98 * pow(1.0 - exp(-1.7 * power), 1.12);
  v += (hash(floor(p) + 9.1) - 0.5) * 0.035;

  float edge = 0.57735;
  float scanned = step(p.y, uSector.z) * step(p.y, uSector.z - (uSector.x - p.x) * edge) * step(p.y, uSector.z - (p.x - uSector.y) * edge);
  // Dim enough for the white symbology over it to read.
  gl_FragColor = vec4(vec3(clamp(v, 0.0, 1.0) * 0.78 * scanned), 1.0);
}
`;

export function radarGround(): Shot {
  const texture = new THREE.DataTexture(returns(), W, W, THREE.RedFormat, THREE.HalfFloatType);
  texture.minFilter = texture.magFilter = THREE.LinearFilter;
  texture.needsUpdate = true;
  const material = new THREE.ShaderMaterial({
    uniforms: {
      uReturns: { value: texture },
      uOwn: { value: new THREE.Vector2(...OWN) },
      uSector: { value: new THREE.Vector4(GM_SECTOR.left - GM_GLASS.x, GM_SECTOR.right - GM_GLASS.x, GM_SECTOR.bottom - GM_GLASS.y) },
    },
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: FRAGMENT,
    depthTest: false,
    depthWrite: false,
  });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material);
  quad.frustumCulled = false;
  const scene = new THREE.Scene();
  scene.add(quad);
  return { scene, camera: new THREE.PerspectiveCamera() };
}
