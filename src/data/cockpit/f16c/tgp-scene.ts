/**
 * The targeting pod's picture of a fuel depot, drawn from shapes as the takeoff roll's HUD ground is
 * (`takeoff-ground.ts`): a ground plan in feet, seen through a camera that looks from the jet at an aim point, mapped by
 * angle onto the MFD glass (mm about the crosshairs). Infrared, white hot: warm things light, vegetation dark.
 *
 * Not from the guide or the map data: the depot, its roads and fields are an illustration (the fields come from a
 * seeded generator). The fields of view are assumed: WIDE 4.5 degrees, NARO 1 degree (the guide's WIDE brackets,
 * p. 495 item 18, mark the NARO area; their ratio is about one fifth). Vehicles are drawn at their real size.
 */
export type P3 = [number, number, number];

/** Glass half-width in mm (the MFD opening less its inset, on the guide's 4.8 px a mm figure). */
export const GLASS = (519 / 2 - 15) / 4.8;
export const FOV = { wide: 4.5, narrow: 1 } as const;
const FT_NM = 6076.12;
const n = (v: number) => +v.toFixed(2);

/** The pod's line of sight: from the jet to the aim point, with the field of view across the glass in degrees. */
export interface PodView { jet: P3; aim: P3; fov: number }

/** Jet position `range` NM short of `aim` on a track heading `heading` degrees, `agl` ft above the aim's ground. */
export const jetAt = (aim: P3, range: number, heading: number, agl: number): P3 =>
  [aim[0] - Math.sin((heading * Math.PI) / 180) * range * FT_NM, aim[1] - Math.cos((heading * Math.PI) / 180) * range * FT_NM, aim[2] + agl];

function camera(view: PodView) {
  const d = [view.aim[0] - view.jet[0], view.aim[1] - view.jet[1], view.aim[2] - view.jet[2]];
  const len = Math.hypot(...d), f = d.map(v => v / len);
  const rl = Math.hypot(f[1], f[0]), rgt = [f[1] / rl, -f[0] / rl, 0];
  const up = [rgt[1] * f[2] - rgt[2] * f[1], rgt[2] * f[0] - rgt[0] * f[2], rgt[0] * f[1] - rgt[1] * f[0]];
  const k = (2 * GLASS) / view.fov;
  /** A world point on the glass, mm about the crosshairs (right, down). */
  return ([x, y, z]: P3): [number, number] => {
    const v = [x - view.jet[0], y - view.jet[1], z - view.jet[2]];
    const a = v[0] * f[0] + v[1] * f[1] + v[2] * f[2], b = v[0] * rgt[0] + v[1] * rgt[1], c = v[0] * up[0] + v[1] * up[1] + v[2] * up[2];
    return [(Math.atan2(b, a) * 180 / Math.PI) * k, -(Math.atan2(c, a) * 180 / Math.PI) * k];
  };
}
export const podPoint = (view: PodView, p: P3) => camera(view)(p);

/* ---------------------------------------------------------------- the depot (feet; x east, y north, z up; origin on the target) */

/** The target: a fuel bowser in the depot's yard. */
export const TARGET: P3 = [20, 60, 0];
/** The steerpoint the pod starts slaved to: the road junction west of the depot. */
export const STEERPOINT: P3 = [-760, -140, 0];

interface Box { at: [number, number]; size: [number, number, number]; z?: number; top: string; side: string; end: string }
const box = (at: [number, number], size: [number, number, number], c: [string, string, string], z = 0): Box => ({ at, size, z, top: c[0], side: c[1], end: c[2] });
const HOT: [string, string, string] = ['#f4f4f0', '#d8d8d2', '#c2c2bc'];
const BODY: [string, string, string] = ['#a4a49e', '#8a8a84', '#767670'];
const ROOF: [string, string, string] = ['#74746e', '#5d5d58', '#4c4c48'];
const COLD: [string, string, string] = ['#585853', '#484844', '#3c3c38'];

/** Vehicles in the yard: each is its boxes, `at` from its own origin. The tanker's cab and engine are the hot spots. */
const VEHICLES: { at: [number, number]; yaw: number; parts: Box[]; target?: boolean }[] = [
  { at: [0, 55], yaw: 0, target: true, parts: [box([0, 0], [32, 8.5, 9], BODY), box([32, 0.5], [7, 7.5, 7], BODY), box([34, 1], [4, 6.5, 1.5], HOT, 7)] },
  { at: [62, 20], yaw: 0, parts: [box([0, 0], [24, 8, 8], COLD), box([24, 0.5], [6, 7, 6], BODY)] },
  { at: [95, 52], yaw: 0, parts: [box([0, 0], [22, 8, 7], COLD), box([22, 0.5], [6, 7, 5.5], BODY), box([23.5, 1], [3, 6, 1], HOT, 5.5)] },
  { at: [-28, 18], yaw: 0, parts: [box([0, 0], [18, 7, 6], BODY)] },
];
const BUILDINGS: { x0: number; x1: number; y0: number; y1: number; h: number }[] = [
  { x0: 130, x1: 245, y0: 95, y1: 158, h: 22 },
  { x0: 150, x1: 184, y0: 28, y1: 52, h: 12 },
  { x0: -52, x1: -20, y0: 102, y1: 130, h: 10 },
];
const WALL: [number, number, number, number] = [-60, 260, -10, 172];

/** Farmland, scattered by a seeded generator and kept clear of the roads and the depot. */
const FIELDS: [number, number, number, number, string][] = (() => {
  let s = 7;
  const rand = () => { s = (s * 1664525 + 1013904223) % 4294967296; return s / 4294967296; };
  const tones = ['#3b3b37', '#43433e', '#34342f', '#4a4a44', '#3f403a', '#4e4e48'];
  const out: [number, number, number, number, string][] = [];
  for (let i = 0; i < 90; i++) {
    const x = -3200 + rand() * 6400, y = -2400 + rand() * 4800, w = 90 + rand() * 380, h = 60 + rand() * 260;
    const nearRoad = y < -90 && y + h > -190, nearTrack = x < -720 && x + w > -800, nearDepot = x < 330 && x + w > -120 && y < 240 && y + h > -60;
    if (nearRoad || nearTrack || nearDepot) continue;
    out.push([x, y, w, h, tones[Math.floor(rand() * tones.length)]]);
  }
  return out;
})();
const TREES: [number, number, number][] = (() => {
  let s = 31;
  const rand = () => { s = (s * 1664525 + 1013904223) % 4294967296; return s / 4294967296; };
  return Array.from({ length: 70 }, (_, i): [number, number, number] => [300 + rand() * 40, -130 + i * 7 + rand() * 4, 7 + rand() * 6]);
})();

export type Aftermath = 'none' | 'blast' | 'burning';
export interface SceneOptions {
  /** After the hit: the flash washes the glass out, then the bowser is a fire and a plume rises. `since` is seconds after impact. */
  aftermath?: Aftermath; since?: number;
}

/** The scene as SVG shapes in glass mm about the crosshairs. */
export function tgpScene(view: PodView, opts: SceneOptions = {}) {
  const cam = camera(view);
  const poly = (pts: P3[], fill: string, extra = '') => `<path d="M${pts.map(p => cam(p).map(n).join(' ')).join('L')}Z" fill="${fill}"${extra}/>`;
  const flat = (pts: [number, number][], fill: string, z = 0) => poly(pts.map(([x, y]) => [x, y, z] as P3), fill);
  const rect = (x0: number, y0: number, x1: number, y1: number, fill: string, z = 0) => flat([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], fill, z);
  const strip = (a: [number, number], b: [number, number], w: number, fill: string) => {
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = (-(b[1] - a[1]) / len) * w / 2, ny = ((b[0] - a[0]) / len) * w / 2;
    return flat([[a[0] + nx, a[1] + ny], [b[0] + nx, b[1] + ny], [b[0] - nx, b[1] - ny], [a[0] - nx, a[1] - ny]], fill);
  };
  const disc = (x: number, y: number, rad: number, fill: string, z = 0) => flat(Array.from({ length: 12 }, (_, k): [number, number] => [x + rad * Math.cos((k * Math.PI) / 6), y + rad * Math.sin((k * Math.PI) / 6)]), fill, z);
  const camAt = view.jet;
  const dist = (x: number, y: number) => Math.hypot(x - camAt[0], y - camAt[1]);
  const burning = opts.aftermath === 'burning', since = opts.since ?? 0;

  // Ground, fields, then the roads and the depot.
  let out = `<g stroke="none"><rect x="-400" y="-400" width="800" height="800" fill="#3c3c38"/>`;
  out += FIELDS.map(([x, y, w, h, fill]) => rect(x, y, x + w, y + h, fill)).join('');
  out += strip([-3200, -140], [3200, -140], 26, '#6c6c66') + strip([-3200, -140], [3200, -140], 1.2, '#8c8c86');
  out += strip([-760, -2600], [-760, 2600], 22, '#686862');
  out += strip([20, -140], [20, -8], 12, '#56564f');
  out += rect(WALL[0], WALL[2], WALL[1], WALL[3], '#5a5a55');
  out += rect(-24, 0, 110, 90, '#64645e');
  // Perimeter wall: four strips a little lighter, as a warm edge.
  out += rect(WALL[0] - 2, WALL[2] - 2, WALL[1] + 2, WALL[2] + 1, '#7a7a74') + rect(WALL[0] - 2, WALL[3] - 1, WALL[1] + 2, WALL[3] + 2, '#7a7a74') +
    rect(WALL[0] - 2, WALL[2], WALL[0] + 1, WALL[3], '#7a7a74') + rect(WALL[1] - 1, WALL[2], WALL[1] + 2, WALL[3], '#7a7a74');
  // The ditch and the tree line east of the depot.
  out += strip([290, -150], [290, 420], 9, '#2e2e2b');
  out += TREES.map(([x, y, r]) => disc(x, y, r, '#2a2a27') + disc(x - r * 0.15, y + r * 0.2, r * 0.55, '#3c3c37')).join('');

  // Solids far to near: building walls and roofs, and vehicle boxes.
  const solids: { d: number; svg: string }[] = [];
  const addBox = (x0: number, y0: number, l: number, w: number, h: number, z0: number, c: [string, string, string]) => {
    const faces: { pts: P3[]; fill: string; mx: number; my: number }[] = [
      { pts: [[x0, y0, z0 + h], [x0 + l, y0, z0 + h], [x0 + l, y0 + w, z0 + h], [x0, y0 + w, z0 + h]], fill: c[0], mx: x0 + l / 2, my: y0 + w / 2 },
      { pts: [[x0, y0, z0], [x0 + l, y0, z0], [x0 + l, y0, z0 + h], [x0, y0, z0 + h]], fill: c[1], mx: x0 + l / 2, my: y0 },
      { pts: [[x0, y0 + w, z0], [x0 + l, y0 + w, z0], [x0 + l, y0 + w, z0 + h], [x0, y0 + w, z0 + h]], fill: c[1], mx: x0 + l / 2, my: y0 + w },
      { pts: [[x0, y0, z0], [x0, y0 + w, z0], [x0, y0 + w, z0 + h], [x0, y0, z0 + h]], fill: c[2], mx: x0, my: y0 + w / 2 },
      { pts: [[x0 + l, y0, z0], [x0 + l, y0 + w, z0], [x0 + l, y0 + w, z0 + h], [x0 + l, y0, z0 + h]], fill: c[2], mx: x0 + l, my: y0 + w / 2 },
    ];
    faces.forEach((f, i) => solids.push({ d: dist(f.mx, f.my) + (i === 0 ? -0.5 : 0), svg: poly(f.pts, f.fill) }));
  };
  // Building shadows: cooler ground to the north-west of each.
  for (const b of BUILDINGS) out += flat([[b.x0, b.y0], [b.x1, b.y0], [b.x1 - b.h * 0.7, b.y1 + b.h * 0.7], [b.x0 - b.h * 0.7, b.y1 + b.h * 0.7]], '#444440');
  for (const b of BUILDINGS) addBox(b.x0, b.y0, b.x1 - b.x0, b.y1 - b.y0, b.h, 0, ROOF);
  for (const v of VEHICLES) {
    if (v.target && opts.aftermath && opts.aftermath !== 'none') continue;
    for (const p of v.parts) addBox(v.at[0] + p.at[0], v.at[1] + p.at[1], p.size[0], p.size[1], p.size[2], p.z ?? 0, [p.top, p.side, p.end]);
  }
  out += solids.sort((a, b) => b.d - a.d).map(s => s.svg).join('');

  // The hit: a dark crater, hot wreckage, a fire, and a plume that spreads and thins.
  if (opts.aftermath && opts.aftermath !== 'none') {
    const [tx, ty] = TARGET;
    out += disc(tx + 16, ty + 4, 24, '#2c2c29') + disc(tx + 16, ty + 4, 15, '#1f1f1d');
    out += [[-2, -4, 6], [18, 12, 5], [36, 2, 7], [9, 16, 4], [28, -6, 4]].map(([dx, dy, r]) => disc(tx + dx, ty + dy + 4, r, '#b8b8b2', 1)).join('');
    if (burning) {
      const k = Math.max(0.4, 1 - since / 40);
      out += disc(tx + 14, ty + 6, 12 * k, '#f2f2ee', 3) + disc(tx + 14, ty + 6, 6 * k, '#ffffff', 4);
      const spread = 1 + since * 0.35, fade = Math.max(0, 0.5 - since / 30);
      for (let i = 0; i < 7; i++) {
        const a = i * 0.9, r = (20 + i * 9) * spread;
        out += disc(tx + 14 + Math.cos(a) * r * 0.5 + since * 4, ty + 6 + Math.sin(a) * r * 0.5 + since * 2, r, '#9c9c96', 14 + i * 5).replace('/>', ` fill-opacity="${n(fade)}"/>`);
      }
    }
  }
  out += '</g>';
  // The blast washes the glass out: the screen goes white, then clears to the fire.
  if (opts.aftermath === 'blast') out += `<rect x="-400" y="-400" width="800" height="800" fill="#ffffff" fill-opacity="${n(Math.max(0, 1 - since * 0.8))}"/>`;
  return out;
}

/* ---------------------------------------------------------------- other sensors and the sky */

export type Sensor = 'whot' | 'bhot' | 'tv';
const hex = (c: string) => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
/** Daylight colours by how bright the infrared grey is: shadow and trees, fields, soil, concrete, metal. */
const DAYLIGHT: [number, number[]][] = [
  [0.1, [30, 44, 24]], [0.2, [70, 98, 46]], [0.28, [128, 134, 76]], [0.36, [150, 134, 92]], [0.45, [138, 136, 130]], [0.65, [182, 178, 164]], [1, [240, 236, 224]],
];
function daylight(l: number) {
  const hi = DAYLIGHT.findIndex(([at]) => l <= at);
  if (hi <= 0) return DAYLIGHT[Math.max(0, hi)][1];
  const [a, ca] = DAYLIGHT[hi - 1], [b, cb] = DAYLIGHT[hi], t = (l - a) / (b - a);
  return ca.map((v, i) => Math.round(v + (cb[i] - v) * t));
}
const toHex = (c: number[]) => '#' + c.map(v => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('');

/** The white-hot picture seen by another sensor: black-hot swaps hot and cold, the TV camera paints daylight colours. */
export function recolour(scene: string, sensor: Sensor) {
  if (sensor === 'whot') return scene;
  return scene.replace(/#[0-9a-f]{6}/gi, c => {
    const rgb = hex(c);
    return sensor === 'bhot' ? toHex(rgb.map(v => 70 + (255 - v) * 0.5)) : toHex(daylight((rgb[0] + rgb[1] + rgb[2]) / 765));
  });
}

/** The laser spot on the target: a bright star with a halo, `at` in glass mm about the crosshairs. */
export const laserSpot = ([x, y]: [number, number]) =>
  `<circle cx="${n(x)}" cy="${n(y)}" r="3.4" fill="#ffffff" fill-opacity="0.35"/><circle cx="${n(x)}" cy="${n(y)}" r="1.5" fill="#ffffff"/>` +
  `<path d="M${n(x - 5)} ${n(y)}H${n(x + 5)}M${n(x)} ${n(y - 5)}V${n(y + 5)}" stroke="#ffffff" stroke-width="0.4" fill="none"/>`;

/**
 * An aircraft seen through the pod's air-to-air mode: a hot-engined shape against dark sky, nose-on at an angle, its
 * contrail streaming behind. `at` is the offset from the crosshairs in glass mm; `wingspan` is drawn from the real
 * size (ft) at `range` NM for a field of view of `fov` degrees. Illustrative.
 */
export function skyScene(opts: { fov: number; range: number; at?: [number, number]; wingspan?: number; sensor?: Sensor }) {
  const [cx, cy] = opts.at ?? [0, 0];
  const deg = (opts.wingspan ?? 48) / (opts.range * FT_NM) * (180 / Math.PI);
  const w = Math.max(3, deg * ((2 * GLASS) / opts.fov)), u = w / 10;
  const P = (pts: [number, number][]) => `M${pts.map(([x, y]) => `${n(cx + x * u)} ${n(cy + y * u)}`).join('L')}Z`;
  const hot = opts.sensor === 'bhot' ? '#101010' : '#f4f4f0', body = opts.sensor === 'bhot' ? '#4a4a48' : '#8e8e88';
  let out = `<g stroke="none"><rect x="-400" y="-400" width="800" height="800" fill="#2a2a28"/>` +
    `<rect x="-400" y="${n(cy + 24)}" width="800" height="400" fill="#383835"/><rect x="-400" y="${n(cy + 20)}" width="800" height="5" fill="#33332f"/>`;
  out += `<path d="${P([[-4, -0.3], [-60, -22], [-62, -18], [-4, 0.6]])}" fill="#b4b4ae" fill-opacity="0.45"/>` +
    `<path d="${P([[-4, 0.4], [-120, -40], [-124, -35], [-4, 1.2]])}" fill="#b4b4ae" fill-opacity="0.22"/>`;
  out += `<path d="${P([[-5, 0], [-1, -0.8], [6, -0.4], [9, 0.2], [6, 0.9], [-1, 1], [-5, 0.8]])}" fill="${body}"/>` +
    `<path d="${P([[1, 0.4], [-3, -4.6], [-1.6, -4.6], [3, 0.2]])}" fill="${body}"/><path d="${P([[1, 0.6], [-3, 5.6], [-1.6, 5.6], [3, 0.8]])}" fill="${body}"/>` +
    `<path d="${P([[-4, 0.3], [-5.4, -1.8], [-4.6, -1.8], [-3.4, 0.2]])}" fill="${body}"/>` +
    `<circle cx="${n(cx - 5.2 * u)}" cy="${n(cy + 0.4 * u)}" r="${n(Math.max(0.6, 0.7 * u))}" fill="${hot}"/></g>`;
  return out;
}
