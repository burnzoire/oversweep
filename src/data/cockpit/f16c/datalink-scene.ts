import type { MfdColour, MfdDisplay } from '../types';
import { c, poly, w } from './mfd-had.ts';
import { ring } from './mfd-fcr.ts';

/**
 * The datalink (TNDL) procedures' scene, shared by the HSD, FCR and HUD pages: Viper 1-2 (number 2 of a four-ship) on
 * a combat air patrol at 22,000 ft heading 360°, steerpoint 4 (the CAP point) 10 NM ahead. Positions are NM east and
 * north of the jet; courses in degrees; altitudes in thousands of feet. An illustration, not traced: the guide's
 * figures (pp. 474-476, 478, 481, 483) give the symbols, not this picture.
 */
type P = [number, number];
type Page = MfdDisplay['pages'][number];

export const DL_OWN_ALT = 22000;
export interface Track { at: P; alt: number; course: number }
export const DL = {
  m1: { at: [-5, 12], alt: 23, course: 360 },
  m3: { at: [9, 3], alt: 21, course: 360 },
  m4: { at: [7, -7], alt: 24, course: 360 },
  donor: { at: [-12, 20], alt: 25, course: 360 },
  /** The lead hostile (bugged by flight member 1) and the trail (bugged by members 3 and 4): AWACS surveillance tracks, hot. */
  lead: { at: polarNm(-12, 45), alt: 25, course: 165 },
  trail: { at: polarNm(-20, 50), alt: 25, course: 170 },
  unknown: { at: polarNm(40, 30), alt: 8, course: 270 },
  friendly: { at: [-18, 28], alt: 12, course: 90 },
} satisfies Record<string, Track>;
/** Steerpoint 4, the CAP point; the received markpoint (501) and SEAD target (107). */
export const DL_STPT: P = [0, 10];
export const DL_MKPT: P = [15, 28];
export const DL_SEAD: P = [8, 40];
function polarNm(az: number, nm: number): P {
  const a = (az * Math.PI) / 180;
  return [nm * Math.sin(a), nm * Math.cos(a)];
}
/** Azimuth off the nose (°) and range (NM) of a point. */
export const azRange = ([e, n]: P) => ({ az: (Math.atan2(e, n) * 180) / Math.PI, nm: Math.hypot(e, n) });

/* ---------------------------------------------------- symbols, in 660 px MFD image units */

const toward = ([x, y]: P, deg: number, r: number): P => [x + r * Math.sin((deg * Math.PI) / 180), y - r * Math.cos((deg * Math.PI) / 180)];
/** The vector (course line) from the symbol's edge, `from` to `to` px out (p. 457 key). */
const vector = (p: P, course: number, from: number, to: number) => poly([toward(p, course, from), toward(p, course, to)]);

export interface Ink { paths: NonNullable<Page['paths']>; words: Page['words'] }
const add = (ink: Ink, d: string, colour: MfdColour, o: { fill?: boolean; dash?: boolean } = {}) => { if (d) ink.paths.push({ d, c: colour, ...o }); };
const alt = (n: number) => String(Math.round(n)).padStart(2, '0');

/** Flight member PPLI (p. 457, p. 474): a blue circle (r 10) with the member number in it, vector, altitude below. */
export function member(ink: Ink, p: P, n: number, t: Track) {
  add(ink, ring(p, 10) + vector(p, t.course, 10, 21), 'cyan');
  ink.words.push(c(w(String(n), p[0], p[1]), 'cyan'), c(w(alt(t.alt), p[0], p[1] + 25), 'cyan'));
}
/** Donor PPLI (p. 457, p. 478): a green circle (r 8) with a dot in it. */
export function donor(ink: Ink, p: P, t: Track) {
  add(ink, ring(p, 8) + vector(p, t.course, 8, 18), 'green');
  add(ink, ring(p, 2.2, 12), 'green', { fill: true });
  ink.words.push(c(w(alt(t.alt), p[0], p[1] + 23), 'green'));
}
/** Hostile track (p. 457, p. 478): an open red triangle, its apex along the course (13 px wide, 14 px long) and the vector on from the apex. */
export function hostile(ink: Ink, p: P, t: Track, over?: string) {
  const apex = toward(p, t.course, 8), b = toward(p, t.course, -6);
  add(ink, poly([apex, toward(b, t.course + 90, 6.5), toward(b, t.course - 90, 6.5)], true) + vector(p, t.course, 8, 17), 'red');
  ink.words.push(c(w(alt(t.alt), p[0], p[1] + 25), 'red'));
  if (over) ink.words.push(c(w(over, p[0], p[1] - 27), 'red'));
}
/** Unknown track: an open white square (12 px), vector from its edge. */
export function unknown(ink: Ink, p: P, t: Track) {
  add(ink, poly([[p[0] - 6, p[1] - 6], [p[0] + 6, p[1] - 6], [p[0] + 6, p[1] + 6], [p[0] - 6, p[1] + 6]], true) + vector(p, t.course, 6, 15), 'white');
  ink.words.push(w(alt(t.alt), p[0], p[1] + 23));
}
/** Friendly surveillance track: an open green circle (r 8), no dot. */
export function friendly(ink: Ink, p: P, t: Track) {
  add(ink, ring(p, 8) + vector(p, t.course, 8, 17), 'green');
  ink.words.push(c(w(alt(t.alt), p[0], p[1] + 23), 'green'));
}
/** PDLT octagon (p. 476: 22 px across the flats round the track), in the track's colour. */
export const octagon = ([x, y]: P, r = 12) => poly(Array.from({ length: 8 }, (_, i): P => toward([x, y], 22.5 + 45 * i, r)), true);
/** Received markpoint (p. 457, p. 481): a white X, 10 px. */
export const markX = ([x, y]: P) => poly([[x - 5, y - 5.5], [x + 5, y + 5.5]]) + poly([[x + 5, y - 5.5], [x - 5, y + 5.5]]);
/** SEAD target (p. 457, p. 483): the radar's character in yellow with a slash across it. */
export function seadSymbol(ink: Ink, [x, y]: P, t: string) {
  ink.words.push(c(w(t, x, y), 'yellow'));
  add(ink, poly([[x - 7, y + 8], [x + 7, y - 8]]), 'yellow');
}
/** A lock line (p. 474, p. 481, p. 483): dashed, in the member's colour, from the edge of its circle to `gap` px short of the target. */
export function lockLine(from: P, to: P, gap = 10): string {
  const dx = to[0] - from[0], dy = to[1] - from[1], len = Math.hypot(dx, dy), u: P = [dx / len, dy / len];
  return poly([[from[0] + u[0] * 10, from[1] + u[1] * 10], [to[0] - u[0] * gap, to[1] - u[1] * gap]]);
}
