import { worldSlot, type Aftermath, type P3, type Sensor } from '../world.ts';

/**
 * The targeting pod's picture of a fuel depot and of an aircraft: the layout, and where a point of it falls on the MFD
 * glass (mm about the crosshairs) for a camera that looks from the jet at an aim point. `scripts/three/pod-worlds.ts`
 * draws the picture in 3D.
 *
 * Not from the guide or the map data: the depot, its roads and fields are an illustration (the fields come from a
 * seeded generator). The fields of view are the guide's p. 492 figures: WIDE 3.6 degrees, NARO 1 degree (the guide's
 * WIDE brackets, p. 495 item 18, mark the NARO area). Vehicles are modelled at their real size.
 */
export type { Aftermath, P3, Sensor };

/** Glass half-width in mm (the MFD opening less its inset, on the guide's 4.8 px a mm figure). */
export const GLASS = (519 / 2 - 15) / 4.8;
export const FOV = { wide: 3.6, narrow: 1 } as const;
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

/** Vehicles in the yard, centred on `at`, `heading` degrees. The target is the Ural fuel bowser. */
export const VEHICLES: { at: [number, number]; heading: number; kind: 'bowser' | 'truck' | 'car'; target?: boolean }[] = [
  { at: [TARGET[0], TARGET[1]], heading: 90, kind: 'bowser', target: true },
  { at: [76, 24], heading: 90, kind: 'truck' },
  { at: [104, 56], heading: 90, kind: 'truck' },
  { at: [-20, 21], heading: 74, kind: 'car' },
];
export const BUILDINGS: { x0: number; x1: number; y0: number; y1: number; h: number }[] = [
  { x0: 130, x1: 245, y0: 95, y1: 158, h: 22 },
  { x0: 150, x1: 184, y0: 28, y1: 52, h: 12 },
  { x0: -52, x1: -20, y0: 102, y1: 130, h: 10 },
];
export const WALL: [number, number, number, number] = [-60, 260, -10, 172];

/** Farmland, scattered by a seeded generator and kept clear of the roads and the depot. */
export const FIELDS: [number, number, number, number, string][] = (() => {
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
export const TREES: [number, number, number][] = (() => {
  let s = 31;
  const rand = () => { s = (s * 1664525 + 1013904223) % 4294967296; return s / 4294967296; };
  // Between the lane east of the depot and open country, north of the main road.
  return Array.from({ length: 70 }, (_, i): [number, number, number] => [310 + rand() * 40, -110 + i * 7 + rand() * 4, 7 + rand() * 6]);
})();

export interface SceneOptions {
  /** After the hit: the flash washes the glass out, then the bowser is a fire and a plume rises. `since` is seconds after impact. */
  aftermath?: Aftermath; since?: number;
}

/** The pages set the picture a little off the glass's centre (the crosshairs'), so it is drawn that much past the glass. */
const OFF_CENTRE = 0.7;
const over = (half: number): [number, number, number, number] => [-half - OFF_CENTRE, -half - OFF_CENTRE, 2 * (half + OFF_CENTRE), 2 * (half + OFF_CENTRE)];

/** The depot's picture over the glass, or over `span` glasses where it is slewed under the crosshairs. */
export const tgpScene = (view: PodView, opts: SceneOptions = {}, sensor: Sensor = 'whot', span = 1, digital = 1) => worldSlot(
  { k: 'depot', jet: view.jet, aim: view.aim, fov: view.fov, sensor, aftermath: opts.aftermath ?? 'none', since: +(opts.since ?? 0).toFixed(2), ...(digital > 1 ? { digital } : {}) },
  over(GLASS * span),
);

/** The laser spot on the target: a bright star with a halo, `at` in glass mm about the crosshairs. */
export const laserSpot = ([x, y]: [number, number]) =>
  `<circle cx="${n(x)}" cy="${n(y)}" r="3.4" fill="#ffffff" fill-opacity="0.35"/><circle cx="${n(x)}" cy="${n(y)}" r="1.5" fill="#ffffff"/>` +
  `<path d="M${n(x - 5)} ${n(y)}H${n(x + 5)}M${n(x)} ${n(y - 5)}V${n(y + 5)}" stroke="#ffffff" stroke-width="0.4" fill="none"/>`;

/** An aircraft seen through the pod's air-to-air mode, `at` from the crosshairs in glass mm, at `range` NM. Illustrative. */
export const skyScene = (opts: { fov: number; range: number; at?: [number, number]; sensor?: Sensor }) =>
  worldSlot({ k: 'air', fov: opts.fov, range: opts.range, at: opts.at ?? [0, 0], sensor: opts.sensor ?? 'whot' }, over(GLASS));
