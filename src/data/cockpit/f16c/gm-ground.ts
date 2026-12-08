import { JET, GROUND, LAT0, LON0 } from './hud-ground.ts';

/**
 * Where the ground is on the F-16C's FCR air-to-ground formats, shared by the formats (`mfd-fcr-gm.ts`) and the radar
 * pictures under them (`scripts/three/radar-ground.ts`). Pixels are those of the 660 px grid the MFD formats are traced
 * on: in the NORM field of view the jet at the bottom centre, the range scale 441 px up the screen, the scanned sector's
 * edges running out at 30° to the horizontal from (245, 548) and (416.5, 548). Ground points are NM east and north of
 * the scene's origin.
 */
type P = [number, number];

export const GM_SCALE = 10;
export const GM_OWN: P = [330.75, 548];
export const GM_SECTOR = { left: 245, right: 416.5, bottom: 548 };
/** The square of the grid the picture covers: the MFD's glass. */
export const GM_GLASS = { x: 85, y: 85.5, size: 489 };
const MIDDLE: P = [GM_GLASS.x + GM_GLASS.size / 2, GM_GLASS.y + GM_GLASS.size / 2];

export interface RadarScene { terrain: 'land' | 'sea'; jet: P; heading: number; scale: 10 | 20; agl: number; origin: P }

const towards = (from: P, bearing: number, nm: number): P => [from[0] + nm * Math.sin((bearing * Math.PI) / 180), from[1] + nm * Math.cos((bearing * Math.PI) / 180)];

/** The line of parked Su-24s on the air base's western apron (invented), noses north. */
export const PARKED: P[] = [0, 1, 2, 3, 4].map(i => [-0.57 + i * 0.034, 0.1839 - i * 0.0015]);
/** An Su-24's 24.6 m in NM: true to the mapped hangars. */
export const PARKED_LENGTH = 24.6 / 1852;
/** The expand procedure's steerpoint, near enough the aircraft for them to be in the DBS2 patch, and the one slewed to. */
export const BASE_STPT: P = [-0.52, 0.34];
export const BASE_TARGET: P = PARKED[1];

export const SCENES = {
  /** The markpoint and position fix scene: the HUD's, 4 NM short of the southern runway's midpoint. */
  mark: { terrain: 'land', jet: JET, heading: GROUND.heading, scale: 10, agl: GROUND.agl, origin: [LAT0, LON0] },
  /** The air base 7 NM away and 30° right of the nose, where Doppler beam sharpening works. */
  strike: { terrain: 'land', jet: towards(BASE_TARGET, 87, 7), heading: 237, scale: 10, agl: 8000, origin: [LAT0, LON0] },
  /** The same geometry on the 20 NM scale the expand procedure starts on. */
  search: { terrain: 'land', jet: towards(BASE_TARGET, 87, 7), heading: 237, scale: 20, agl: 8000, origin: [LAT0, LON0] },
  /** Open sea short of an invented coast, heading east. */
  sea: { terrain: 'sea', jet: [0, 0], heading: 90, scale: 20, agl: 8000, origin: [35.55, 35.3] },
} satisfies Record<string, RadarScene>;
export type SceneId = keyof typeof SCENES;

const axes = (s: RadarScene) => {
  const h = (s.heading * Math.PI) / 180;
  return { fwd: [Math.sin(h), Math.cos(h)] as P, right: [Math.cos(h), -Math.sin(h)] as P };
};
/** The ground point `ahead` and `right` NM of the jet. */
export const offJet = (id: SceneId, right: number, ahead: number): P => {
  const s = SCENES[id], { fwd, right: r } = axes(s);
  return [s.jet[0] + ahead * fwd[0] + right * r[0], s.jet[1] + ahead * fwd[1] + right * r[1]];
};

/** What the format's picture shows: the ground point at the middle of the glass and the grid px to a NM. */
export interface Frame { scene: SceneId; centre: P; pxNm: number }
export const normFrame = (scene: SceneId): Frame => {
  const pxNm = 441 / SCENES[scene].scale;
  return { scene, pxNm, centre: offJet(scene, (MIDDLE[0] - GM_OWN[0]) / pxNm, (GM_OWN[1] - MIDDLE[1]) / pxNm) };
};
/** An expanded view: a patch `nm` across filling the format. */
export const patchFrame = (scene: SceneId, centre: P, nm: number): Frame => ({ scene, centre, pxNm: 441 / nm });

export const toPx = (f: Frame, [e, n]: P): P => {
  const { fwd, right } = axes(SCENES[f.scene]), dx = e - f.centre[0], dy = n - f.centre[1];
  return [MIDDLE[0] + (dx * right[0] + dy * right[1]) * f.pxNm, MIDDLE[1] - (dx * fwd[0] + dy * fwd[1]) * f.pxNm];
};
export const toGround = (f: Frame, [x, y]: P): P => {
  const { fwd, right } = axes(SCENES[f.scene]), r = (x - MIDDLE[0]) / f.pxNm, a = (MIDDLE[1] - y) / f.pxNm;
  return [f.centre[0] + a * fwd[0] + r * right[0], f.centre[1] + a * fwd[1] + r * right[1]];
};

/** The pixel showing a ground point on the markpoint scene's map. */
export const gmPx = (g: P): P => toPx(normFrame('mark'), g);

/** The highway across the markpoint scene's far ground and the convoy on it, lead vehicle first. */
export const HIGHWAY: P[] = ([[120, 205], [205, 232], [262, 254], [330, 282], [430, 300], [540, 350]] as P[]).map(p => toGround(normFrame('mark'), p));
const along = (a: P, b: P, t: number): P => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
export const CONVOY: P[] = [0.78, 0.7, 0.62, 0.54, 0.46].map(t => along(HIGHWAY[2], HIGHWAY[3], t));
/** The convoy procedure's steerpoint: on the highway ahead of where the vehicles are seen. */
export const ROAD_STPT: P = along(HIGHWAY[3], HIGHWAY[4], 0.05);

/** The ships (invented), the first the one designated; `length` in metres. */
export const SHIPS: { at: P; heading: number; length: number }[] = [
  { at: offJet('sea', -3, 11), heading: 40, length: 180 },
  { at: offJet('sea', 2.2, 13.5), heading: 170, length: 120 },
  { at: offJet('sea', 0.6, 7.5), heading: 105, length: 60 },
];
export const SEA_STPT: P = offJet('sea', -1.2, 12.4);

/**
 * How sharp a picture is: the beam's smear in azimuth (rad) and range (NM), and the side of a resolution cell (NM). A
 * whole map has no cells, and its speckle's grain in range and azimuth instead. The cells are matched by eye to the
 * guide's expanded view screenshots (pp. 439–441), not measured in the sim.
 */
const SHARPNESS = {
  norm: { az: 0.0035, rg: 0.014, cell: 0, grain: 0.03, grainAz: 0.0042, speckle: 0.5 },
  exp: { az: 0.0028, rg: 0.012, cell: 0.019, grain: 0, grainAz: 0, speckle: 0.34 },
  dbs1: { az: 0.0012, rg: 0.008, cell: 0.014, grain: 0, grainAz: 0, speckle: 0.34 },
  dbs2: { az: 0.0004, rg: 0.004, cell: 0.005, grain: 0, grainAz: 0, speckle: 0.35 },
};

export interface RadarView extends Frame {
  /** The picture's side as a multiple of the glass: a larger one can be slewed under fixed crosshairs. */
  over: number;
  sharp: (typeof SHARPNESS)['norm'];
  /** Sea clutter: as ground map shows it, not rejected. */
  clutter?: boolean;
}
const view = (f: Frame, sharp: keyof typeof SHARPNESS, over = 1, clutter = false): RadarView => ({ ...f, over, sharp: SHARPNESS[sharp], clutter });

export const PATCH_NM = { exp: 2.5, dbs2: 0.625, seaExp: 5 };
export const RADAR_VIEWS = {
  'gm-map': view(normFrame('mark'), 'norm'),
  'gx-map': view(normFrame('strike'), 'norm'),
  'gx-far': view(normFrame('search'), 'norm'),
  'gx-exp': view(patchFrame('strike', BASE_STPT, PATCH_NM.exp), 'exp'),
  'gx-dbs1': view(patchFrame('strike', BASE_STPT, PATCH_NM.exp), 'dbs1'),
  'gx-dbs2': view(patchFrame('strike', BASE_STPT, PATCH_NM.dbs2), 'dbs2', 1.6),
  'gt-exp': view(patchFrame('mark', ROAD_STPT, PATCH_NM.exp), 'exp', 1.5),
  'se-gm': view(normFrame('sea'), 'norm', 1, true),
  'se-map': view(normFrame('sea'), 'norm'),
  'se-exp': view(patchFrame('sea', SHIPS[0].at, PATCH_NM.seaExp), 'exp'),
} satisfies Record<string, RadarView>;
export type RadarViewId = keyof typeof RADAR_VIEWS;
