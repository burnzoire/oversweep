/**
 * The F-16C's air-to-ground radar pictures: Abu al-Duhur air base and a stretch of sea. The ground is built as
 * a height and a reflectivity at each point, the radar's return is worked out from the jet's position (slopes facing it bright, ground it cannot see
 * black), and a shader adds the beam's smear, speckle and gain.
 *
 * Plan units: pixels of the MFD glass (`GM_GLASS`) in the terrain's reference scene, x right, y down, that jet's
 * heading up; heights in feet above the airfield or the sea. Each view samples the plan at its own scale and heading.
 * The airfield is the map data's; everything else is invented.
 */
import * as THREE from 'three';
import { GM_GLASS, GM_SECTOR, HIGHWAY, PARKED, PARKED_LENGTH, SCENES, SHIPS, normFrame, toGround, toPx, type RadarView, type SceneId } from '../../data/cockpit/f16c/gm-ground';
import { AERODROME, APRONS, HANGARS, RUNWAYS, TAXIWAYS } from '../../data/cockpit/f16c/hud-ground';
import { seeded, type P, type Shot } from './scenery';

const SIZE = GM_GLASS.size;
const FT_NM = 6076.12;
const REFERENCE: Record<'land' | 'sea', SceneId> = { land: 'mark', sea: 'sea' };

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

/** A view's texture: its side in texels, the texels to a NM, and how plan units and ground points land on it. */
function sampling(v: RadarView) {
  const side = Math.round(SIZE * v.over), perNm = v.pxNm, ref = normFrame(REFERENCE[SCENES[v.scene].terrain]);
  const margin = (side - SIZE) / 2;
  const texel = (g: P): P => { const [x, y] = toPx(v, g); return [x - GM_GLASS.x + margin, y - GM_GLASS.y + margin]; };
  const fromPlan = (x: number, y: number) => texel(toGround(ref, [x + GM_GLASS.x, y + GM_GLASS.y]));
  const o = fromPlan(0, 0), u = fromPlan(1, 0), d = fromPlan(0, 1);
  const m = [u[0] - o[0], u[1] - o[1], d[0] - o[0], d[1] - o[1], o[0], o[1]] as const;
  const det = m[0] * m[3] - m[1] * m[2];
  const toPlan = (i: number, j: number): P => [(m[3] * (i - m[4]) - m[2] * (j - m[5])) / det, (m[0] * (j - m[5]) - m[1] * (i - m[4])) / det];
  const plan = (g: P): P => { const [x, y] = toPx(ref, g); return [x - GM_GLASS.x, y - GM_GLASS.y]; };
  /** A true length in plan units. */
  const metres = (length: number) => (length / 1852) * ref.pxNm;
  return { side, perNm, m, toPlan, texel, plan, metres, patch: v.pxNm > ref.pxNm * 1.5 };
}
type Sampling = ReturnType<typeof sampling>;

/** Coverage (0 to 1) of what `draw` paints, in plan units. */
function masker({ side, m }: Sampling) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = side;
  const c = canvas.getContext('2d', { willReadFrequently: true })!;
  return (draw: (c: CanvasRenderingContext2D) => void) => {
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, side, side);
    c.setTransform(...m);
    c.fillStyle = c.strokeStyle = '#fff';
    c.lineJoin = c.lineCap = 'round';
    draw(c);
    const data = c.getImageData(0, 0, side, side).data, out = new Float32Array(side * side);
    for (let i = 0; i < out.length; i++) out[i] = data[i * 4 + 3] / 255;
    return out;
  };
}
const trace = (c: CanvasRenderingContext2D, points: P[]) => { c.beginPath(); points.forEach((p, i) => (i ? c.lineTo(...p) : c.moveTo(...p))); };
const filled = (c: CanvasRenderingContext2D, rings: P[][]) => rings.forEach(r => { trace(c, r); c.closePath(); c.fill(); });
const stroked = (c: CanvasRenderingContext2D, lines: P[][], width: number) => { c.lineWidth = width; lines.forEach(l => { trace(c, l); c.stroke(); }); };
const boxed = (c: CanvasRenderingContext2D, x: number, y: number, turn: number, w: number, h: number, alpha = 1) => {
  c.save();
  c.translate(x, y);
  c.rotate(turn);
  c.globalAlpha = alpha;
  c.fillRect(-w / 2, -h / 2, w, h);
  c.restore();
};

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

/** One side of an Su-24 from above, wings forward: right of the centreline and ahead of the middle, in lengths. */
const SU24: P[] = [[0.03, 0.43], [0.055, 0.28], [0.095, 0.24], [0.1, 0.08], [0.17, 0.01], [0.36, -0.1], [0.36, -0.17], [0.17, -0.13], [0.1, -0.15], [0.1, -0.3], [0.24, -0.43], [0.24, -0.5], [0.09, -0.45], [0.06, -0.5]];
const su24 = ([e, n]: P): P[] => ([[0, 0.5], ...SU24, ...SU24.map(([x, y]): P => [-x, y]).reverse()] as P[]).map(([x, y]) => [e + x * PARKED_LENGTH, n + y * PARKED_LENGTH]);

function land(s: Sampling) {
  const mask = masker(s), { wadis, roads, rail, houses } = invented();
  const planned = (groups: P[][]) => groups.map(g => g.map(s.plan));
  const aerodrome = mask(c => filled(c, planned(AERODROME)));
  const apron = mask(c => filled(c, planned(APRONS)));
  const taxiway = mask(c => stroked(c, planned(TAXIWAYS), s.metres(20)));
  const runway = mask(c => stroked(c, planned(RUNWAYS), s.metres(45)));
  const hangar = mask(c => filled(c, planned(HANGARS)));
  const wadi = mask(c => { stroked(c, wadis.slice(0, 2), 2.4); stroked(c, wadis.slice(2), 1.5); });
  const road = mask(c => stroked(c, roads, s.metres(12)));
  const highway = mask(c => stroked(c, planned([HIGHWAY]), s.metres(25)));
  const railway = mask(c => stroked(c, [rail], s.metres(8)));
  const aircraft = mask(c => filled(c, planned(PARKED.map(su24))));
  const built = (value: (h: House) => number) => mask(c => houses.forEach(h => boxed(c, h.x, h.y, h.turn, h.w, h.h, value(h))));
  const house = built(() => 1), houseEcho = built(h => 0.35 + 0.65 * h.echo), houseTall = built(h => h.tall / 50);

  const W = s.side;
  const height = new Float32Array(W * W), reflect = new Float32Array(W * W);
  for (let j = 0; j < W; j++) for (let i = 0; i < W; i++) {
    const k = j * W + i, [x, y] = s.toPlan(i + 0.5, j + 0.5);

    const hills = clamp(smooth(235, 40, y + 0.35 * x - 40 + (fbm(x / 60, y / 60) - 0.5) * 170) + smooth(150, 20, Math.hypot(x - 480, y - 40) + (fbm(x / 40, y / 40) - 0.5) * 90));
    const warpX = x + (fbm(x / 55, y / 55) - 0.5) * 60, warpY = y + (fbm(x / 55 + 40, y / 55) - 0.5) * 60;
    const open = 1 - clamp(aerodrome[k] * 3);
    let z = open * ((fbm(x / 90, y / 90) - 0.5) * 90 + (hills ? hills * ridged(warpX / 62, warpY / 40) * 390 : 0) + (fbm(x / 9, y / 9, 3) - 0.5) * (7 + 30 * hills)) - wadi[k] * 30;

    // Fields: uneven strips of uneven plots, in two differently turned districts.
    const district = fbm(x / 120 + 7, y / 120) > 0.5, turn = district ? 0.42 : -0.3;
    const c = Math.cos(turn), sn = Math.sin(turn);
    const u = x * c + y * sn + (fbm(x / 70, y / 70) - 0.5) * 14, v = -x * sn + y * c + (fbm(x / 70 + 3, y / 70) - 0.5) * 14;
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
    r = mix(r, 0.05, highway[k]);
    r = mix(r, 1.3, railway[k] * 0.7);
    // A whole map's runway is about a pixel wide: a little darker grass there lets the airfield be found.
    if (aerodrome[k]) r = mix(r, (s.patch ? 0.42 : 0.3) * (0.85 + 0.3 * fbm(x / 14, y / 14, 3)), aerodrome[k] * 0.95);
    // The plan's own variation is too coarse to show in a patch. Less of it on the airfield, whose level grass is the pavement's backdrop.
    if (s.patch) r *= 1 + (0.56 * fbm(x * 0.9, y * 0.9, 4) - 0.28) * (1 - 0.7 * aerodrome[k]);
    r = mix(r, 0.11, apron[k]);
    r = mix(r, 0.03, clamp(taxiway[k] * 1.4));
    r = mix(r, 0.008, runway[k]);

    // Walls and roofs send far more back than the ground does.
    if (house[k] > 0.3) { r = 1.2 + 4 * houseEcho[k] ** 2; z += (houseTall[k] / house[k]) * 50; }
    if (hangar[k] > 0.35) { r = 3.2; z += 55; }
    r = mix(r, 10, aircraft[k]);
    z += aircraft[k] * 14;

    height[k] = z;
    reflect[k] = r;
  }
  return { height, reflect };
}

/** A ship from above, bow to the right, in lengths. */
const HULL: P[] = [[0.5, 0], [0.28, -0.065], [-0.46, -0.07], [-0.5, -0.045], [-0.5, 0.045], [-0.46, 0.07], [0.28, 0.065]];

/** The sea, the ships on it and the coast beyond, with its harbour. */
function sea(s: Sampling, clutter: boolean) {
  const mask = masker(s), rand = seeded(11);
  const stern = (ship: (typeof SHIPS)[number]) => {
    const [x, y] = s.plan(ship.at), turn = ((ship.heading - SCENES.sea.heading - 90) * Math.PI) / 180;
    return { x, y, turn, back: (d: number): P => [x - Math.cos(turn) * d, y - Math.sin(turn) * d] };
  };
  const ships = mask(c => SHIPS.forEach(ship => {
    const { x, y, turn } = stern(ship), l = s.metres(ship.length);
    c.save();
    c.translate(x, y);
    c.rotate(turn);
    filled(c, [HULL.map(([u, v]): P => [u * l, v * l])]);
    c.restore();
  }));
  const wake = mask(c => SHIPS.forEach(ship => {
    const { x, y, back } = stern(ship), l = s.metres(ship.length);
    stroked(c, [[[x, y], back(l * 3)]], l * 0.14);
  }));
  const breakwater = mask(c => stroked(c, [[[196, 98], [198, 122], [232, 128]], [[268, 126], [262, 106]]], s.metres(30)));
  const town = mask(c => {
    for (let i = 0; i < 260; i++) boxed(c, 212 + (rand() - 0.5) * 110 * rand(), 78 + (rand() - 0.5) * 44, rand() * 3, 0.8 + rand() * 2.2, 0.7 + rand() * 1.4);
  });
  const coastAt = (x: number) => 96 + (fbm(x / 70, 3) - 0.5) * 80 + (fbm(x / 14, 9, 3) - 0.5) * 14 + smooth(60, 0, Math.abs(x - 232)) * 14;

  const W = s.side;
  const height = new Float32Array(W * W), reflect = new Float32Array(W * W);
  for (let j = 0; j < W; j++) for (let i = 0; i < W; i++) {
    const k = j * W + i, [x, y] = s.toPlan(i + 0.5, j + 0.5);
    const inland = coastAt(x) - y;
    let z = 0, r = (clutter ? 0.34 : 0.045) * (0.5 + fbm(x / 26, y / 11, 3));
    if (inland > 0) {
      z = smooth(0, 70, inland) * ridged(x / 55, y / 38) * 600;
      r = 0.45 * (0.55 + 0.9 * fbm(x / 9, y / 9, 3)) + smooth(3, 0, inland) * 0.5;
    }
    r = mix(r, 0.1, wake[k] * 0.5);
    if (town[k] > 0.3) { r = 2.4; z += 30; }
    r = mix(r, 2.2, breakwater[k]);
    r = mix(r, 90, ships[k]);
    z += ships[k] * 60;
    height[k] = z;
    reflect[k] = r;
  }
  return { height, reflect };
}

/** What comes back to the jet from each point, as half floats. */
function returns(v: RadarView, s: Sampling) {
  const scene = SCENES[v.scene], W = s.side;
  const { height, reflect } = scene.terrain === 'sea' ? sea(s, !!v.clutter) : land(s);
  const own = s.texel(scene.jet), ftTexel = FT_NM / s.perNm;
  const highest = height.reduce((a, b) => Math.max(a, b), 0);
  const at = (x: number, y: number) => {
    const qx = clamp(x - 0.5, 0, W - 1.001), qy = clamp(y - 0.5, 0, W - 1.001);
    const i = Math.floor(qx), j = Math.floor(qy), k = j * W + i;
    return mix(mix(height[k], height[k + 1], qx - i), mix(height[k + W], height[k + W + 1], qx - i), qy - j);
  };
  const out = new Uint16Array(W * W);
  // A patch has far more texels to the same relief, so its shadows can be marched in longer steps.
  const stride = s.patch ? 3 : 0.65;
  for (let j = 0; j < W; j++) for (let i = 0; i < W; i++) {
    const k = j * W + i, x = i + 0.5, y = j + 0.5, h = height[k];
    const range = Math.hypot(own[0] - x, own[1] - y) || 1, dx = (own[0] - x) / range, dy = (own[1] - y) / range;

    let seen = 1;
    for (let t = stride; t < range && seen > 0; t += stride) {
      const sight = h + ((scene.agl - h) * t) / range;
      const px = x + dx * t, py = y + dy * t;
      if (sight > highest || px < 0 || py < 0 || px > W || py > W) break;
      seen = Math.min(seen, 1 - smooth(0, 9, at(px, py) - sight - 3));
    }

    const e = 0.8;
    const nx = (at(x - e, y) - at(x + e, y)) / (2 * e * ftTexel), ny = (at(x, y - e) - at(x, y + e)) / (2 * e * ftTexel);
    const up = scene.agl - h, along = range * ftTexel;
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
uniform float uSide, uPerNm, uPatch, uSpeckle, uCell;
uniform vec4 uSharp;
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

// Stays random at the large coordinates where hash() runs out of precision and repeats.
float scatter(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * 0.1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}

// The beam's width smears returns across the bearing, more the farther they are.
float beam(vec2 p) {
  vec2 d = p - uOwn;
  float range = length(d), bearing = atan(d.x, -d.y);
  float sum = 0.0, weight = 0.0;
  for (int i = -3; i <= 3; i++) for (int j = 0; j < 2; j++) {
    float a = bearing + float(i) / 3.0 * uSharp.x, r = range + (float(j) - 0.5) * uSharp.y * uPerNm;
    float w = exp(-float(i * i) / 4.5);
    sum += w * textureLod(uReturns, (uOwn + r * vec2(sin(a), -cos(a))) / uSide, 0.0).r;
    weight += w;
  }
  return sum / weight;
}

void main() {
  vec2 p = vec2(vUv.x, 1.0 - vUv.y) * uSide;
  vec2 d = p - uOwn;
  float range = length(d), bearing = atan(d.x, -d.y);

  float power, grain;
  if (uCell > 0.0) {
    float side = uCell * uPerNm;
    vec2 cell = floor(p / side);
    power = 0.0;
    for (int x = 0; x < 3; x++) for (int y = 0; y < 3; y++) power += beam((cell + (vec2(x, y) + 0.5) / 3.0) * side) / 9.0;
    grain = -0.5 * (log(1.0 - 0.999 * scatter(cell + 3.0)) + log(1.0 - 0.999 * scatter(cell + 74.7)));
  } else {
    power = beam(p);
    grain = speckle(vec2(range / (uSharp.z * uPerNm), bearing / uSharp.w));
  }
  power *= mix(1.0, grain, uSpeckle) * (1.0 - 0.018 * range / uPerNm);
  float v = 0.02 + 0.98 * pow(1.0 - exp(-1.7 * power), 1.12);
  v += (scatter(floor(p) + 9.1) - 0.5) * 0.035;

  float edge = 0.57735;
  float scanned = uPatch > 0.5 ? step(abs(bearing), 1.0472)
    : step(p.y, uSector.z) * step(p.y, uSector.z - (uSector.x - p.x) * edge) * step(p.y, uSector.z - (p.x - uSector.y) * edge);
  // Dim enough for the white symbology over it to read.
  gl_FragColor = vec4(vec3(clamp(v, 0.0, 1.0) * 0.78 * scanned), 1.0);
}
`;

export function radarGround(v: RadarView): Shot {
  const s = sampling(v);
  const texture = new THREE.DataTexture(returns(v, s), s.side, s.side, THREE.RedFormat, THREE.HalfFloatType);
  texture.minFilter = texture.magFilter = THREE.LinearFilter;
  texture.needsUpdate = true;
  const material = new THREE.ShaderMaterial({
    uniforms: {
      uReturns: { value: texture },
      uOwn: { value: new THREE.Vector2(...s.texel(SCENES[v.scene].jet)) },
      uSector: { value: new THREE.Vector4(GM_SECTOR.left - GM_GLASS.x, GM_SECTOR.right - GM_GLASS.x, GM_SECTOR.bottom - GM_GLASS.y) },
      uSide: { value: s.side },
      uPerNm: { value: s.perNm },
      uPatch: { value: s.patch ? 1 : 0 },
      uSpeckle: { value: v.sharp.speckle },
      uCell: { value: v.sharp.cell },
      uSharp: { value: new THREE.Vector4(v.sharp.az, v.sharp.rg, v.sharp.grain, v.sharp.grainAz) },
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
