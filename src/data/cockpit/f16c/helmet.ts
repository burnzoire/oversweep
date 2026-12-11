/**
 * The look-around helmet view of the HMCS designation procedures: where things are about the jet, and the symbology
 * drawn on the visor for a head position. Directions are [azimuth right of the nose, elevation] in degrees; the view
 * is in the units of `hmcs-view.ts` (mm about the aiming cross). Symbol shapes follow the guide's p. 428, 550-552 and
 * 576 figures; their sizes on the visor, the bore ellipse's included, are taken by eye.
 */
import type { MfdDisplay } from '../types';

export type Dir = [number, number];
type Page = MfdDisplay['pages'][number];
type Word = Page['words'][number];

export interface HelmetState {
  head: Dir;
  /** Symbology on the visor (the SYMBOLOGY INT knob out of OFF). */
  on: boolean;
  mode: 'NAV' | 'DGFT' | 'VIS';
  /** The radar bore ellipse round the aiming cross. */
  ellipse: boolean;
  locked: boolean;
  /** The mark cue: riding the aiming cross, or fixed to the ground. */
  cue: 'none' | 'cross' | 'ground';
  /** The selected steerpoint's diamond on the markpoint, with its number. */
  steerpoint?: number;
}

export interface HelmetScene {
  world: 'air' | 'ground';
  /** The jet's heading, airspeed and altitude. */
  heading: number; kcas: number; altitude: number;
  /** The bandit or the landmark. */
  target: Dir;
  /** Slant range to it, feet. */
  range: number;
}

const NM_FT = 6076.12, MARK_NM = 2.5;
export const MARK_AGL = 3000;
const RAD = Math.PI / 180;
/** The bandit's aspect, degrees from its tail, negative from its left. */
export const AIR_ASPECT = -105;
export const AIR: HelmetScene = { world: 'air', heading: 360, kcas: 370, altitude: 28000, target: [48, 6], range: 3000 };
export const GROUND_MARK: HelmetScene = {
  world: 'ground', heading: 212, kcas: 350, altitude: 3820,
  target: [55, +(-Math.atan(MARK_AGL / (MARK_NM * NM_FT)) / RAD).toFixed(2)], range: Math.hypot(MARK_AGL, MARK_NM * NM_FT),
};

export const VIEW_W = 140, VIEW_H = 100, FOV_V = 40;
const F = VIEW_H / 2 / Math.tan((FOV_V / 2) * RAD);
export const LIMIT: { az: number; el: [number, number] } = { az: 150, el: [-45, 70] };

/** x right, y up, z back. */
export const vector = ([az, el]: Dir): [number, number, number] =>
  [Math.sin(az * RAD) * Math.cos(el * RAD), Math.sin(el * RAD), -Math.cos(az * RAD) * Math.cos(el * RAD)];

/** A direction in the head's own axes. */
function seen(dir: Dir, [az, el]: Dir) {
  const [x, y, z] = vector(dir), s = Math.sin(az * RAD), c = Math.cos(az * RAD);
  const right = x * c + z * s, ahead = x * s - z * c;
  const e = el * RAD;
  return { right, up: y * Math.cos(e) - ahead * Math.sin(e), ahead: ahead * Math.cos(e) + y * Math.sin(e) };
}
/** Where a direction falls on the view; undefined behind the head. */
export function project(dir: Dir, head: Dir): [number, number] | undefined {
  const p = seen(dir, head);
  return p.ahead > 0.05 ? [(p.right / p.ahead) * F, -(p.up / p.ahead) * F] : undefined;
}
/** Degrees between two directions. */
export function between(a: Dir, b: Dir) {
  const u = vector(a), v = vector(b);
  return Math.acos(Math.max(-1, Math.min(1, u[0] * v[0] + u[1] * v[1] + u[2] * v[2]))) / RAD;
}
export const clampHead = ([az, el]: Dir): Dir => [
  Math.max(-LIMIT.az, Math.min(LIMIT.az, az)), Math.max(LIMIT.el[0], Math.min(LIMIT.el[1], el)),
];

const r = (v: number) => +v.toFixed(2);
const line = (...p: [number, number][]) => 'M' + p.map(([x, y]) => `${r(x)} ${r(y)}`).join('L');
const box = (x: number, y: number, w: number, h: number) => line([x - w / 2, y - h / 2], [x + w / 2, y - h / 2], [x + w / 2, y + h / 2], [x - w / 2, y + h / 2]) + 'Z';
const ring = (x: number, y: number, rx: number, ry = rx, n = 32) =>
  line(...Array.from({ length: n }, (_, i): [number, number] => [x + rx * Math.cos((i / n) * 2 * Math.PI), y + ry * Math.sin((i / n) * 2 * Math.PI)])) + 'Z';
const word = (t: string, x: number, y: number, a?: Word['a']): Word => ({ t, at: [r(x), r(y)], c: 'green', ...(a ? { a } : {}) });

const SHOWN_X = 44, SHOWN_Y = 30, TAPE_Y = 33, TAPE_PER_DEG = 0.9;
export const BORE_ELLIPSE: [number, number] = [8, 11.5];
const inShown = ([x, y]: [number, number]) => Math.abs(x) < SHOWN_X && Math.abs(y) < SHOWN_Y;

/**
 * The visor blanks where the HUD is and down inside the cockpit (p. 552-553, both on as the guide's figure shows them).
 * The areas' edges are taken by eye from the model's HUD, glareshield and canopy rails.
 */
export const blanked = ([az, el]: Dir) =>
  (Math.abs(az) < 12 && el < 6) || el < -14 - 26 * Math.min(1, Math.abs(az) / 90);

export const headingSeen = (scene: HelmetScene, head: Dir) => ((Math.round(scene.heading + head[0]) % 360) + 360) % 360 || 360;

export function helmetPage(scene: HelmetScene, s: HelmetState): Page {
  const words: Word[] = [], paths: string[] = [];
  const page = (): Page => ({ id: 'helmet', words, paths: paths.length ? [{ d: paths.join(''), c: 'green' }] : [] });
  if (!s.on || blanked(s.head)) return page();

  paths.push(line([-4, 0], [-1, 0]), line([1, 0], [4, 0]), line([0, -4], [0, -1]), line([0, 1], [0, 4]));
  words.push(word(String(scene.kcas), -36.5, 0), word(String(scene.altitude), 38, 0), word('1.0', -24, -8, 'end'), word(s.mode, -24, 18, 'end'));
  paths.push(box(-36.5, 0, 12, 5), box(38, 0, 17, 5));

  const heading = headingSeen(scene, s.head), exact = scene.heading + s.head[0];
  for (let h = Math.ceil((exact - 14) / 5) * 5; h <= exact + 14; h += 5) {
    const x = (h - exact) * TAPE_PER_DEG;
    paths.push(line([x, TAPE_Y], [x, TAPE_Y + (h % 10 ? 1 : 2)]));
    if (h % 10 === 0) words.push(word(String((((h % 360) + 360) % 360) / 10 || 36).padStart(2, '0'), x, TAPE_Y + 4.5));
  }
  paths.push(line([0, TAPE_Y - 2.5], [0, TAPE_Y - 0.5]), box(0, TAPE_Y + 10.5, 11, 5));
  words.push(word(String(heading).padStart(3, '0'), 0, TAPE_Y + 10.5));

  if (s.ellipse) paths.push(ring(0, 0, ...BORE_ELLIPSE));
  if (s.cue === 'cross') paths.push(ring(0, 0, 2.6), ring(0, 0, 0.4));

  const at = project(scene.target, s.head);
  if (s.cue === 'ground' && at && inShown(at)) paths.push(ring(at[0], at[1], 2.6), ring(at[0], at[1], 0.4));
  if (s.steerpoint) {
    const nm = scene.range / NM_FT;
    const three = (n: number) => String(Math.round(n)).padStart(3, '0');
    words.push(word(`${three(nm)}>${three(s.steerpoint)}`, 24, 24, 'start'), word(`B ${nm.toFixed(1).padStart(5, '0')}`, 24, 18, 'start'));
    const diamond = (x: number, y: number) => line([x, y - 4], [x + 4, y], [x, y + 4], [x - 4, y]) + 'Z';
    if (at && inShown(at)) paths.push(diamond(...at));
    else {
      // Out of view it waits at the edge toward the steerpoint, crossed through (p. 551).
      const p = seen(scene.target, s.head), n = Math.hypot(p.right, p.up) || 1;
      const x = (p.right / n) * 20, y = (-p.up / n) * 20;
      paths.push(diamond(x, y), line([x - 2, y - 2], [x + 2, y + 2]), line([x - 2, y + 2], [x + 2, y - 2]));
    }
  }
  if (s.locked) {
    words.push(word(`F ${String(Math.round(scene.range / 100)).padStart(3, '0')}`, 24, 18, 'start'));
    if (at && inShown(at)) {
      paths.push(box(at[0], at[1], 8, 8));
      words.push(word(String(Math.round((scene.altitude + scene.range * Math.sin(scene.target[1] * RAD)) / 1000)), at[0], at[1] + 7.5));
    } else {
      // The target locator line, from the aiming cross toward the target.
      const p = seen(scene.target, s.head), n = Math.hypot(p.right, p.up) || 1;
      paths.push(line([(p.right / n) * 5, (-p.up / n) * 5], [(p.right / n) * 18, (-p.up / n) * 18]));
    }
  }
  return page();
}
