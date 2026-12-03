/**
 * AGM-65 seeker and targeting pod video under the WPN and TGP formats: the two scenes' layouts and cameras, and where
 * their points of interest fall in each picture. `scripts/three/still-worlds.ts` models them in 3D. The AGM-65H is a
 * black-and-white TV picture, the AGM-65D and the pod infrared white-hot. Illustrative scenes.
 *
 * Assumed (the DCS guide gives no figure): Maverick fields of view 5 degrees wide and 2.5 narrow (the WPN page's
 * expand brackets outline half the picture), pod 1 degree (NARO, as the guide's boresight image p. 679 shows it).
 * Each picture is square, 768 px to its own measure, and spans `k` fields of view so it can be slewed; the glass shows
 * the middle one.
 *
 * World frame: metres, x east, y north, z up, the origin on the scene's steerpoint.
 */
import type { StillId } from '../world.ts';

const FT = 0.3048, NM = 1852, N = 768;
type P = [number, number];
export type Unit = 't72' | 'bmp2' | 'ural' | 'house' | 'barn' | 'kiln' | 'shed' | 'chimney' | 'trees';
export interface Placed { unit: Unit; at: P; /** Compass heading of the unit's length. */ heading: number }
export interface Site { units: Placed[]; roads: P[][]; roadWidth: number }
export interface StillCamera { site: 'column' | 'brickworks' | 'tanks'; eye: [number, number, number]; aim: P; fov: number; k: number }

const SW: P = [-Math.SQRT1_2, -Math.SQRT1_2];
const LEAD: P = [120, 120];
const CHIMNEY: P = [156, 45];
/** A road through `from` on compass heading `heading` to the horizon: straight for `straight` metres either way, then winding gently. */
const road = (heading: number, straight: number, from: P = [0, 0]): P[] => {
  const h = (heading * Math.PI) / 180, [fx, fy] = [Math.sin(h), Math.cos(h)];
  const half = Array.from({ length: 161 }, (_, i): P => {
    const d = straight + i * 250, s = i * 250;
    return [d, 14 * (1 - Math.cos(s / 650)) - 22 * (1 - Math.cos(s / 1900))];
  });
  return [...half.map(([d, off]): P => [-d, -off]).reverse(), ...half].map(([d, off]): P => [from[0] + fx * d + fy * off, from[1] + fy * d - fx * off]);
};
const column = (unit: Unit, i: number): Placed => ({ unit, at: [LEAD[0] - SW[0] * 40 * i, LEAD[1] - SW[1] * 40 * i], heading: 225 });

export const SITES: Record<StillCamera['site'], Site> = {
  // PRE shot: steerpoint 5 is a crossroads, and an armoured column drives toward it from the north-east.
  column: {
    units: [column('t72', 0), column('t72', 1), column('t72', 2), column('bmp2', 3), column('ural', 4),
      { unit: 'house', at: [-32, 26], heading: 0 }, { unit: 'house', at: [38, -30], heading: 90 }],
    roads: [road(90, 300), road(45, 500, LEAD)],
    roadWidth: 7,
  },
  // Boresight: steerpoint 3 is a road junction with a brickworks clear of it to the east; the base of the kiln chimney is the boresight point.
  brickworks: {
    units: [{ unit: 'kiln', at: [100, 45], heading: 90 }, { unit: 'chimney', at: CHIMNEY, heading: 0 }, { unit: 'shed', at: [100, 18], heading: 90 },
      { unit: 'shed', at: [100, 72], heading: 90 }, { unit: 'house', at: [-30, -25], heading: 0 }, { unit: 'house', at: [-35, 30], heading: 90 }],
    roads: [road(90, 300), road(0, 300)],
    roadWidth: 6,
  },
  // Handoff target: steerpoint 5 is a farm-track junction, two T-72s and a BMP-2 by a tree line.
  tanks: {
    units: [{ unit: 't72', at: [35, 25], heading: 10 }, { unit: 't72', at: [55, 50], heading: 25 }, { unit: 'bmp2', at: [15, 55], heading: 300 },
      { unit: 'trees', at: [78, 72], heading: 90 }, { unit: 'barn', at: [-40, 25], heading: 0 }, { unit: 'house', at: [-30, -25], heading: 90 }],
    roads: [road(90, 300), road(0, 300).filter(([, y]) => y >= 0).concat([[0, 0]]).sort((a, b) => a[1] - b[1])],
    roadWidth: 6,
  },
};

/** The eye `slantNm` short of the origin on a track of `track` degrees. */
const eyeAt = (altFt: number, slantNm: number, track = 0): [number, number, number] => {
  const back = Math.sqrt((slantNm * NM) ** 2 - (altFt * FT) ** 2), a = (track * Math.PI) / 180;
  return [-back * Math.sin(a), -back * Math.cos(a), altFt * FT];
};
/** The infrared scenes are approached off their roads' axes, so that buildings and vehicles show two sides and the roads run away. */
const OBLIQUE = 35;
const PRE_EYE = eyeAt(8000, 4), BORE_EYE = eyeAt(8000, 10, OBLIQUE), TGT_EYE = eyeAt(8000, 5, OBLIQUE);
/** Boresight: the seeker on the jet's boresight, 8.5 degrees above the line to the crossroads, looks beyond the target area. */
const BORE_AIM: P = [0, PRE_EYE[1] + PRE_EYE[2] / Math.tan(Math.asin((8000 * FT) / (4 * NM)) - (8.5 * Math.PI) / 180)];

/** Where a ground point (or a point `z` up) falls in a picture, px of 768. */
export function project(c: Pick<StillCamera, 'eye' | 'aim' | 'fov' | 'k'>, [x, y]: P, z = 0): P {
  const f = [c.aim[0] - c.eye[0], c.aim[1] - c.eye[1], -c.eye[2]], len = Math.hypot(...f), u = f.map(v => v / len);
  const rl = Math.hypot(u[0], u[1]), r = [u[1] / rl, -u[0] / rl, 0];
  const up = [r[1] * u[2] - r[2] * u[1], r[2] * u[0] - r[0] * u[2], r[0] * u[1] - r[1] * u[0]];
  const focal = N / 2 / Math.tan((c.fov * c.k * Math.PI) / 360);
  const d = [x - c.eye[0], y - c.eye[1], z - c.eye[2]], dot = (a: number[]) => a[0] * d[0] + a[1] * d[1] + a[2] * d[2];
  return [N / 2 + (focal * dot(r)) / dot(u), N / 2 - (focal * dot(up)) / dot(u)];
}

/** Image px per glass px: a PRE picture spans this many of the 489 px glass. */
export const MAV_VIDEO_K = 1.6;
const tv = (aim: P, fov: number): StillCamera => ({ site: 'column', eye: PRE_EYE, aim, fov, k: MAV_VIDEO_K });
const brickworks = (fov: number, k: number): StillCamera => ({ site: 'brickworks', eye: BORE_EYE, aim: [0, 0], fov, k });
const tanks = (fov: number, k: number): StillCamera => ({ site: 'tanks', eye: TGT_EYE, aim: [0, 0], fov, k });

export const CAMERAS = {
  'mav-tv-wide': tv([0, 0], 5),
  'mav-tv-bore': tv(BORE_AIM, 5),
  'mav-tv-narrow': tv(LEAD, 2.5),
  'mav-ir-wide-boresight': brickworks(5, 1.9),
  'mav-ir-narrow-boresight': brickworks(2.5, 2.5),
  'tgp-ir-boresight': brickworks(1, 3.9),
  'mav-ir-wide-target': tanks(5, 1.9),
  'mav-ir-narrow-target': tanks(2.5, 2.2),
  'tgp-ir-target': tanks(1, 3),
} satisfies Partial<Record<StillId, StillCamera>>;
type CameraId = keyof typeof CAMERAS;
const video = (id: CameraId) => `world:${id}`;

/** The WPN crosshair is 4.7 px left of and 7.2 px above the glass centre on the 660 px MFD grid. */
const CROSS_OFF: P = [(-4.7 / 489) * (N / MAV_VIDEO_K), (-7.2 / 489) * (N / MAV_VIDEO_K)];
/** The TV pictures are shifted so that what the seeker looks at lands under the crosshair, not the glass centre. */
export const shiftOf = (id: StillId): P => (id.startsWith('mav-tv') ? CROSS_OFF : [0, 0]);

/** PRE scene, AGM-65H (TV), wide field of view: steerpoint 5 (the crossroads) and the column on the north-east road. */
export const MAV_TV_WIDE = video('mav-tv-wide');
/** BORE: the same scene through the seeker on the jet's boresight. */
export const MAV_TV_BORE = video('mav-tv-bore');
/** Narrow field of view, centred on the lead T-72 (under the crosshairs). */
export const MAV_TV_NARROW = video('mav-tv-narrow');
const inTvWide = (p: P, z: number): P => { const [x, y] = project(CAMERAS['mav-tv-wide'], p, z); return [x + CROSS_OFF[0], y + CROSS_OFF[1]]; };
/** In the wide picture (image px): the crossroads and the lead T-72. */
export const MAV_TV_SPI: P = inTvWide([0, 0], 0);
export const MAV_TV_LEAD: P = inTvWide(LEAD, 1.1);
/** The third T-72, the last tank of the column (the BMP-2 and the truck follow it). */
export const MAV_TV_TANK3: P = inTvWide(SITES.column.units[2].at, 1.1);

export const MAV_IR_B_WIDE = video('mav-ir-wide-boresight');
export const MAV_IR_B_NARROW = video('mav-ir-narrow-boresight');
export const TGP_IR_B = video('tgp-ir-boresight');
export const MAV_IR_T_WIDE = video('mav-ir-wide-target');
export const MAV_IR_T_NARROW = video('mav-ir-narrow-target');
export const TGP_IR_T = video('tgp-ir-target');

/** The steerpoint junction (`spi`) and the chimney or lead T-72 (`aim`) in a picture, and how many glasses it spans. */
const points = (id: CameraId, aim: P, z: number) => ({ spi: project(CAMERAS[id], [0, 0]), aim: project(CAMERAS[id], aim, z), k: CAMERAS[id].k });
const TANK: P = [35, 25];
export const IR = {
  bWide: points('mav-ir-wide-boresight', CHIMNEY, 1.5),
  bNarrow: points('mav-ir-narrow-boresight', CHIMNEY, 1.5),
  bTgp: points('tgp-ir-boresight', CHIMNEY, 1.5),
  tWide: points('mav-ir-wide-target', TANK, 1.1),
  tNarrow: points('mav-ir-narrow-target', TANK, 1.1),
  tTgp: points('tgp-ir-target', TANK, 1.1),
};
export type IrPic = (typeof IR)[keyof typeof IR];
/** The page offset (page units, from px via `mm`) that puts picture point `p` under crosshairs at `cross` (660 px grid), the glass centred at 329.5, 330. */
export const underIn = (pic: { k: number }, cross: readonly [number, number], p: readonly [number, number]): [number, number] => {
  const g = 489 / (768 / pic.k);
  const c = [384 + (cross[0] - 329.5) / g, 384 + (cross[1] - 330) / g];
  return [(p[0] - c[0]) * g, (p[1] - c[1]) * g];
};
