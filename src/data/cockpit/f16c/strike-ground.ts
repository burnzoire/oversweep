import type { Fl } from './strike-flight.ts';

import { offRoads, HUD_ROLL_REACH, worldSlot } from '../world.ts';

/**
 * The country seen through the HUD in the unguided bomb procedures: grass, tilled fields, dirt, roads, tree lines,
 * villages, a ridge and the target's yard. This is the layout; `scripts/three/hud-worlds.ts` draws it in 3D from the
 * jet's position, heading, pitch and bank. Everything here is made up: a seeded generator lays out the fields, trees
 * and buildings.
 *
 * World frame: feet, the target at the origin, x to the right of the approach, y along it, z up.
 */
const NEAR = 12;
type P3 = [number, number, number];
export interface Cam { fl: Fl; /** Boresight climb angle (the pitch the HUD reads). */ pitch: number; /** Where the flight path marker sits, mm. */ fpm: [number, number]; ridge?: boolean; /** A bomb in flight, and seconds since the target was hit. */ bomb?: P3; since?: number; /** Rockets: where they left and where they strike; `bomb` is then the rocket in flight. */ rocket?: { from: P3; to: [number, number] } }

let seed = 7;
const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
const pick = <T,>(a: T[]) => a[Math.floor(rnd() * a.length)];
export const GRASS = '#5d8239';
const FIELDS = ['#6b9440', '#7da048', '#8c9c4c', '#a09a52', '#8a6f4b', '#6e5a3d', '#587e3a', '#9aa656'];
interface Patch { pts: [number, number][]; fill: string }
interface Solid { x: number; y: number; kind: 'tree' | 'house' | 'shed' | 'tank' | 'truck' | 'bowser'; w: number; l: number; h: number; fill: string; roof: string }
export const patches: Patch[] = [], roads: { pts: [number, number][]; w: number; fill: string }[] = [], solids: Solid[] = [];

const cell = (x0: number, y0: number, s: number) => {
  const j = () => (rnd() - 0.5) * s * 0.1;
  patches.push({ pts: [[x0 + j(), y0 + j()], [x0 + s + j(), y0 + j()], [x0 + s + j(), y0 + s + j()], [x0 + j(), y0 + s + j()]], fill: pick(FIELDS) });
};
for (let x = -6000; x < 6000; x += 1000) for (let y = -14000; y < 8000; y += 1000) cell(x, y, 1000);
for (let x = -14000; x < 14000; x += 2600) for (let y = -40000; y < -14000; y += 2600) if (Math.abs(x) >= 6000 || y < -14000) cell(x, y, 2600);
for (let x = -14000; x < 14000; x += 7000) for (let y = -80000; y < -40000; y += 7000) cell(x, y, 7000);
for (const [x, y] of [[-14000, -14000], [8000, -14000]] as [number, number][]) for (let i = 0; i < 3; i++) for (let j = 0; j < 7; j++) cell(x + i * 2000, y + j * 3000, 2000);

const road = (pts: [number, number][], w: number, fill = '#6d6a64') => roads.push({ pts, w, fill });
road([[2200, -80000], [2600, -50000], [1900, -30000], [2300, -12000], [1800, -3000], [2000, 8000]], 34);
road([[-14000, -4200], [-6000, -3900], [0, -4000], [6000, -4300], [14000, -4100]], 30);
road([[2000, -3000], [900, -1200], [0, -300]], 18, '#8f7f5e');
// The two roads cross at the reference point the pop-up and reference points procedures plan, 25,500 ft short of the target.
road([[-14000, -25000], [-5000, -26500], [0, -25500], [2400, -24500], [14000, -26000]], 44, '#aaa598');
road([[-5200, -40000], [-2900, -33000], [0, -25500], [900, -21500], [2144, -19000]], 44, '#aaa598');
road([[-5000, -9500], [-3500, -9000], [-3500, -6000]], 14, '#8f7f5e');

const box = (x: number, y: number, w: number, l: number, h: number, fill: string, roof: string, kind: Solid['kind'] = 'house') => solids.push({ x, y, kind, w, l, h, fill, roof });
const WALLS = ['#c4b9a0', '#b3a98f', '#cfc6b0', '#a89c82'], ROOFS = ['#8c5a44', '#7b7468', '#a0674c', '#6e6a62'];
const village = (cx: number, cy: number, n: number, spread: number) => { for (let i = 0; i < n; i++) box(cx + (rnd() - 0.5) * spread, cy + (rnd() - 0.5) * spread, 40 + rnd() * 60, 30 + rnd() * 40, 20 + rnd() * 25, pick(WALLS), pick(ROOFS)); };
village(-3600, -7500, 9, 700); village(4200, -30000, 14, 1400); village(-2600, 2800, 7, 600); village(3400, -14500, 8, 800); village(-6000, -26000, 10, 1000);
// The target's yard: a dirt compound with sheds, a warehouse, tanks and the truck column along its access road.
patches.push({ pts: [[-420, -380], [380, -420], [420, 260], [-380, 300]], fill: '#8a7550' });
box(-210, 170, 150, 70, 34, '#b8b2a2', '#7d786d', 'shed'); box(140, 130, 70, 40, 24, '#a8a090', '#6e6a62', 'shed'); box(-300, -60, 60, 36, 20, '#b3a98f', '#8c5a44');
solids.push({ x: 230, y: -120, kind: 'tank', w: 44, l: 44, h: 26, fill: '#9a9c92', roof: '#b9bcb2' }, { x: 290, y: -140, kind: 'tank', w: 44, l: 44, h: 26, fill: '#9a9c92', roof: '#b9bcb2' });
// A column of Ural trucks, nose along the approach; the fuel bowser in its middle is the target.
export const BOWSER_X = 24;
for (let i = 0; i < 5; i++) box(BOWSER_X + (i - 2) * 52, i === 2 ? 0 : -250, 24, 60, 24, '#8f8a62', '#b5a780', i === 2 ? 'bowser' : 'truck');
const tree = (x: number, y: number, r: number) => solids.push({ x, y, kind: 'tree', w: r, l: r, h: r * 2.2, fill: pick(['#2f5a2a', '#3a6a30', '#284d26']), roof: '#4f8040' });
for (let i = 0; i < 700; i++) { const near = i < 320; tree((rnd() - 0.5) * (near ? 12000 : 28000), near ? -16000 + rnd() * 24000 : -45000 + rnd() * 30000, 14 + rnd() * 12); }
for (const [x, y, n] of [[-600, -600, 14], [700, 400, 12], [-900, 300, 10]] as number[][]) for (let i = 0; i < n; i++) tree(x + (rnd() - 0.5) * 500, y + (rnd() - 0.5) * 400, 16 + rnd() * 8);
/** The main road's easting at northing `y`. */
const mainRoad = (y: number) => {
  const pts = roads[0].pts, i = Math.max(1, pts.findIndex(p => p[1] >= y)), [[x0, y0], [x1, y1]] = [pts[i - 1], pts[i]];
  return x0 + ((x1 - x0) * (y - y0)) / (y1 - y0);
};
const lining = (offset: number, y: number) => { const x = offset + (rnd() - 0.5) * 20, at = y + rnd() * 60; tree(mainRoad(at) + x, at, 14 + rnd() * 6); };
for (let y = -14000; y < 7000; y += 140) { lining(-62, y); lining(62, y); }
const ways = roads.map(r => ({ line: r.pts, w: r.w }));
for (let i = solids.length - 1; i >= 0; i--) { const o = solids[i]; if (o.kind === 'tree' && !offRoads(ways, o.x, o.y, o.w)) solids.splice(i, 1); }

/** The country beyond the area laid out above, a block at a time. */
export const BLOCK = { w: 14000, l: 11000, x0: -14000, y0: 8000 };
export const laidOut = (i: number, j: number) => i >= 0 && i < 2 && j >= -8 && j < 0;
export function block(i: number, j: number) {
  let state = (Math.imul(i, 73856093) ^ Math.imul(j, 19349663) ^ 0x5f3759df) >>> 0;
  const r = () => { state = (state * 1664525 + 1013904223) >>> 0; return state / 4294967296; };
  const one = <T,>(a: T[]) => a[Math.floor(r() * a.length)];
  const x0 = BLOCK.x0 + i * BLOCK.w, y0 = BLOCK.y0 + j * BLOCK.l, w = BLOCK.w / 5, l = BLOCK.l / 4;
  const fields: Patch[] = [], lanes: typeof roads = [], things: Solid[] = [];
  for (let a = 0; a < 5; a++) for (let b = 0; b < 4; b++) {
    if (r() < 0.2) continue;
    const x = x0 + a * w, y = y0 + b * l, jit = () => (r() - 0.5) * 240;
    fields.push({ pts: [[x + jit(), y + jit()], [x + w + jit(), y + jit()], [x + w + jit(), y + l + jit()], [x + jit(), y + l + jit()]], fill: one(FIELDS) });
  }
  // The yard's main road carries on north.
  if (i === 1 && j >= 0) lanes.push({ pts: Array.from({ length: 12 }, (_, k) => [2000 + 700 * Math.sin((y0 + k * 1000 - BLOCK.y0) / 7000), y0 + k * 1000] as [number, number]), w: 34, fill: '#6d6a64' });
  if (((j % 3) + 3) % 3 === 0) lanes.push({ pts: [[x0, y0 + 600], [x0 + BLOCK.w / 2, y0 + 900 + r() * 700], [x0 + BLOCK.w, y0 + 600]], w: 22, fill: '#8f7f5e' });
  const plant = (x: number, y: number, size: number) => {
    if (offRoads(lanes.map(o => ({ line: o.pts, w: o.w })), x, y, size)) things.push({ x, y, kind: 'tree', w: size, l: size, h: size * 2.2, fill: one(['#2f5a2a', '#3a6a30', '#284d26']), roof: '#4f8040' });
  };
  for (let n = 0; n < 45; n++) plant(x0 + r() * BLOCK.w, y0 + r() * BLOCK.l, 14 + r() * 12);
  const hedge = y0 + l * (1 + Math.floor(r() * 3)), from = x0 + r() * BLOCK.w / 2;
  for (let n = 0; n < 30; n++) plant(from + n * 150, hedge + (r() - 0.5) * 50, 14 + r() * 8);
  if (r() < 0.25) {
    const cx = x0 + 1500 + r() * (BLOCK.w - 3000), cy = y0 + 1500 + r() * (BLOCK.l - 3000);
    for (let n = 0; n < 8; n++) things.push({ x: cx + (r() - 0.5) * 900, y: cy + (r() - 0.5) * 900, kind: 'house', w: 40 + r() * 60, l: 30 + r() * 40, h: 20 + r() * 25, fill: one(WALLS), roof: one(ROOFS) });
  }
  return { fields, lanes, things };
}

export const RIDGE_Y = [-8200, -6800, -5400, -4600];
export const ridgeZ = (x: number) => 380 + 170 * Math.sin(x / 2300) + 90 * Math.sin(x / 700);
const n2 = (v: number) => +v.toFixed(2);

/** The world slot for a frame, turned with the bank about the flight path marker. */
export function strikeGround(cam: Cam): string {
  const { fl } = cam, [x, y] = cam.fpm, r = HUD_ROLL_REACH;
  const slot = worldSlot({
    k: 'strike', at: [n2(fl.x), n2(fl.y), n2(fl.h)], hdg: n2(fl.hdg), pitch: n2(cam.pitch), ridge: !!cam.ridge, since: n2(cam.since ?? -1),
    ...(cam.bomb ? { bomb: cam.bomb.map(n2) as P3 } : {}),
    ...(cam.rocket ? { rocket: { from: cam.rocket.from.map(n2) as P3, to: cam.rocket.to.map(n2) as [number, number] } } : {}),
  }, [x - r, y - r, 2 * r, 2 * r]);
  return `<g transform="rotate(${n2(-fl.roll)} ${n2(x)} ${n2(y)})">${slot}</g>`;
}

/** A world point on the HUD: degrees right of and below the boresight cross, or undefined behind the jet. */
export function onHud(fl: Fl, pitch: number, [x, y, z]: P3): [number, number] | undefined {
  const yaw = fl.hdg * Math.PI / 180, th = pitch * Math.PI / 180, dx = x - fl.x, dy = y - fl.y, dz = z - fl.h;
  const hz = dx * Math.sin(yaw) + dy * Math.cos(yaw), rr = dx * Math.cos(yaw) - dy * Math.sin(yaw);
  const pf = hz * Math.cos(th) + dz * Math.sin(th), pu = -hz * Math.sin(th) + dz * Math.cos(th);
  if (pf < NEAR) return undefined;
  // The world is drawn by a flat projection, so places on the HUD are tangents, in degrees at the boresight's scale.
  const deg = 180 / Math.PI, az = (rr / pf) * deg, up = fl.aoa + (pu / pf) * deg, bank = fl.roll * Math.PI / 180;
  return [az * Math.cos(bank) - up * Math.sin(bank), fl.aoa - (az * Math.sin(bank) + up * Math.cos(bank))];
}
/** How far off the boresight a place from `onHud` really is, in degrees: the flat projection stretches it. */
export const offBoresight = (p: [number, number]) => Math.atan(Math.hypot(...p) * Math.PI / 180) * 180 / Math.PI;
export const RIDGE = { front: RIDGE_Y[0], top: RIDGE_Y[1] };
