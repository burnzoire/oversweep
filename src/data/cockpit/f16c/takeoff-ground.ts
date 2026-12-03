import plan from '../../airfield-plans/batumi.json' with { type: 'json' };
import { HUD_BOX, worldSlot } from '../world.ts';

/**
 * The ground seen through the HUD on the takeoff roll: Batumi's runway 13, from the airfield's map data
 * (OpenStreetMap, `airfield-plans/batumi.json`: runway, taxiways, apron, terminal). This is the layout;
 * `scripts/three/hud-worlds.ts` draws it in 3D from the pilot's eye as it moves up the runway and the jet pitches.
 *
 * Not in the map data, so drawn as assumptions: the runway's markings and lights (a generic pattern), the building
 * heights (the terminal 30 ft) and the support vehicles. The fields are scattered by a seeded generator and stand
 * for farmland, not mapped.
 */
const FT_LAT = 60 * 6076.12;
interface Feature { type: string; widthM?: number; line?: [number, number][]; rings?: [number, number][][] }
const features = plan.features as unknown as Feature[];
const of = (type: string) => features.filter(f => f.type === type);

const [RW0, RW1] = of('runway')[0].line!;
const LON_FT = FT_LAT * Math.cos((RW0[0] * Math.PI) / 180);
const east = (p: [number, number]) => (p[1] - RW0[1]) * LON_FT, north = (p: [number, number]) => (p[0] - RW0[0]) * FT_LAT;
const HEAD = Math.atan2(east(RW1), north(RW1));
/** Runway frame: u feet along runway 13 from its start, v feet to the right of the centreline. */
const rw = (p: [number, number]): [number, number] => [east(p) * Math.sin(HEAD) + north(p) * Math.cos(HEAD), east(p) * Math.cos(HEAD) - north(p) * Math.sin(HEAD)];
export const RUNWAY = { length: Math.hypot(east(RW1), north(RW1)), half: (of('runway')[0].widthM ?? 45) * 3.2808 / 2, heading: (HEAD * 180) / Math.PI };

/** `u` feet along runway 13 from its start, `eye` the eye's height above it and `pitch` the boresight's, degrees. */
export interface View { u: number; eye: number; pitch: number; v?: number; hdg?: number; roll?: number; approach?: 'day' | 'night' }

export const takeoffGround = (view: View) =>
  worldSlot({ k: 'takeoff', u: +view.u.toFixed(1), eye: +view.eye.toFixed(1), pitch: +view.pitch.toFixed(2), ...(view.approach ? { v: +(view.v ?? 0).toFixed(1), hdg: +(view.hdg ?? 0).toFixed(1), roll: +(view.roll ?? 0).toFixed(1), approach: view.approach } : {}) }, HUD_BOX);

/** Farmland patches in the runway frame: [u, v, length, width, fill]. */
export const FIELDS: [number, number, number, number, string][] = (() => {
  let s = 11;
  const rand = () => { s = (s * 1664525 + 1013904223) % 4294967296; return s / 4294967296; };
  const tones = ['#4f6a3a', '#5b7442', '#46603a', '#6b7a48', '#56703e', '#62703f'];
  const out: [number, number, number, number, string][] = [];
  for (let i = 0; i < 260; i++) {
    const u = -1200 + rand() * 12500, side = rand() < 0.5 ? -1 : 1, v = side * (320 + rand() ** 1.4 * 3400);
    out.push([u, side > 0 ? v : v - 60, 80 + rand() * 320, 50 + rand() * 220, tones[Math.floor(rand() * tones.length)]]);
  }
  return out;
})();

const ringsOf = (type: string) => of(type).flatMap(f => f.rings!.map(r => r.map(rw)));
export const AERODROME = (plan.aerodrome.rings as unknown as [number, number][][]).map(r => r.map(rw));
export const APRON = ringsOf('apron');
export const TAXIWAYS = of('taxiway').map(f => ({ line: f.line!.map(rw), w: (f.widthM ?? 23) * 3.2808 }));
export const TAXI_LIGHTS: [number, number][] = TAXIWAYS.flatMap(t => t.line.slice(1).flatMap((b, i) => {
  const a = t.line[i], len = Math.hypot(b[0] - a[0], b[1] - a[1]), nu = -(b[1] - a[1]) / (len || 1), nv = (b[0] - a[0]) / (len || 1), out: [number, number][] = [];
  for (let d = 0; d < len; d += 120) out.push([a[0] + (b[0] - a[0]) * d / len + nu * (t.w / 2 + 3), a[1] + (b[1] - a[1]) * d / len + nv * (t.w / 2 + 3)]);
  return out;
})).filter(([u, v]) => u > -100 && u < 6000 && Math.abs(v) < 900);
export const BUILDINGS = ringsOf('terminal').map(ring => ({ ring, h: 30 }));

/**
 * The runway numbers, small as in the aerial (about 30 ft): "13" at the start, upright to a pilot rolling along the
 * runway, and "31" at the far end, upright to one landing from the other way: seven-segment rectangles [u0, u1, v0, v1].
 */
export const NUMBERS: [number, number, number, number][] = (() => {
  const t = 2.5, h = 30, w = 10, out: [number, number, number, number][] = [];
  const glyph = (u0: number, dv: number, parts: string) => {
    const vl = dv, vr = dv + w, um = u0 + h / 2;
    const r: [number, number, number, number][] = [];
    if (parts.includes('a')) r.push([u0 + h - t, u0 + h, vl, vr]);
    if (parts.includes('g')) r.push([um - t / 2, um + t / 2, vl, vr]);
    if (parts.includes('d')) r.push([u0, u0 + t, vl, vr]);
    if (parts.includes('f')) r.push([um, u0 + h, vl, vl + t]);
    if (parts.includes('e')) r.push([u0, um, vl, vl + t]);
    if (parts.includes('b')) r.push([um, u0 + h, vr - t, vr]);
    if (parts.includes('c')) r.push([u0, um, vr - t, vr]);
    return r;
  };
  out.push(...glyph(135, -12, 'bc'), ...glyph(135, 2, 'abgcd'));
  // The far end's "31": the same glyphs turned half a turn about the middle of the pair (u 8000, v -3).
  const uc = RUNWAY.length - 145, vc = -5;
  for (const r of [...glyph(uc - h / 2, -12, 'abgcd'), ...glyph(uc - h / 2, 2, 'bc')]) out.push([2 * uc - r[1], 2 * uc - r[0], 2 * vc - r[3], 2 * vc - r[2]]);
  return out;
})();

/** Support vehicles beside the runway, clear of the edge lights: not in the map data, so illustrative. Runway frame. */
export const VEHICLES: { kind: 'fire' | 'car' | 'bowser'; u: number; v: number }[] = [
  { kind: 'fire', u: 1262, v: 132 }, { kind: 'car', u: 1908, v: -146 }, { kind: 'bowser', u: 3017, v: 144 },
];
