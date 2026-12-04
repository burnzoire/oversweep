/**
 * The flown parts of the JDAM procedure: two level run-ins at 8,000 ft, one on the steerpoint (PRE) and one on a shed
 * designated through the HUD (VIS), each steered onto the azimuth steering line and flown into the launch zone. The
 * country behind the HUD is the unguided bombs' (strike-ground.ts). The paths and numbers are illustrative.
 */
import { hudFont, jdamCue, type JdamCue } from '../data/cockpit/f16c/hud';
import { FPM_AT } from '../data/cockpit/f16c/hud-ground';
import { renderHudCue } from '../data/cockpit/render';
import { fromRelease, ground, makePath, steeringError, type Fl, type Plan } from '../data/cockpit/f16c/strike-flight';
import { SHED, onHud } from '../data/cockpit/f16c/strike-ground';
import { readings, type Frame } from './procedure-strike';

const DEG = 25.9, B: [number, number] = [575, 52.4], NM = 6076.12;
const STEER = { in: 1.2, hold: 3.2, out: 1.4 };
export const STEER_END = STEER.in + STEER.hold + STEER.out;
type Point = [number, number];

/** A level run starting with the target `off` degrees right of the nose (negative: left), banked onto it. */
function run(target: Point, startY: number, off: number) {
  const plan = (bank: number): Plan => ({
    start: { x: target[0], y: startY, h: 8000, hdg: -off, gam: 0, roll: 0, v: 760 }, gam: [[0, 0]],
    roll: [[0, 0], [STEER.in, bank], [STEER.in + STEER.hold, bank], [STEER_END, 0]],
  });
  const side = Math.sign(off);
  let lo = 0, hi = 45;
  for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (side * steeringError(makePath(plan(side * m))(STEER_END), target) > 0) lo = m; else hi = m; }
  return makePath(plan(side * (lo + hi) / 2));
}
const PRE: Point = [0, 0];
const prePath = run(PRE, -62000, 2.4), visPath = run(SHED, SHED[1] - 62000, -3);

const onGlass = (p?: Point) => p && Math.abs(p[0]) < 10 && p[1] > -3 && p[1] < 13.5 ? p : undefined;
const cueAt = (fl: Fl, target: Point) => ({
  sl: Math.max(-9, Math.min(9, steeringError(fl, target))),
  nm: Math.hypot(ground(fl, target), fl.h) / NM,
  brg: (450 + Math.atan2(target[0] - fl.x, target[1] - fl.y) * 180 / Math.PI) % 360,
});
const flownReadings = (fl: Fl, target: Point) => readings(fl, 90, false, {
  'hud.slant-range': +(Math.hypot(ground(fl, target), fl.h) / NM).toFixed(1), 'hud.steerpoint-distance': Math.round(ground(fl) / NM), 'hud.ttg': Math.round(ground(fl, target) / fl.v),
});
const draw = (carrier: string, cue: JdamCue): Pick<Frame, 'x' | 'artwork'> => ({
  x: { 'hud.harm-cues': carrier }, artwork: { 'hud.harm-cues': renderHudCue(hudFont, jdamCue({ ...cue, id: carrier })) },
});
/** The run-in at `t`, the box over the target while it is on the glass. */
const frame = (path: (t: number) => Fl, target: Point, carrier: string, t: number): Frame => {
  const fl = path(t), td = onGlass(onHud(fl, fl.gam + fl.aoa, [target[0], target[1], 0]));
  return { r: flownReadings(fl, target), ...draw(carrier, { id: carrier, ...cueAt(fl, target), ...(td ? { td, ...(target === SHED ? { shed: td } : {}) } : {}) }) };
};
/** After the release: level, then a gentle turn away. */
const away = (path: (t: number) => Fl, tRel: number, target: Point) => {
  const after = fromRelease(path, tRel, [[0, 0]], [[0, 0], [1, 0], [2.5, 35], [20, 35]]);
  return (s: number): Frame => ({ r: flownReadings(after(s), target), x: { 'hud.harm-cues': 'none' }, artwork: { 'hud.harm-cues': '' } });
};

const T_RANGE = 49, T_REL = 51;
const runIn = (path: (t: number) => Fl, target: Point, carrier: string) => ({
  rangeAt: T_RANGE, tRel: T_REL, frame: (t: number) => frame(path, target, carrier, t), away: away(path, T_REL, target),
});
export const jdamPre = runIn(prePath, PRE, 'jdam-run');
export const jdamVis = runIn(visPath, SHED, 'jdam-vis');

/** The ground point under a place on the HUD, wings level (the inverse of `onHud`); at or above the horizon it is held at `FAR` ahead. */
const FAR = 120000, RAD = Math.PI / 180;
function groundUnder(fl: Fl, [az, down]: Point): Point {
  const th = (fl.gam + fl.aoa) * RAD, c = Math.cos(th), sn = Math.sin(th), k = down * RAD, yaw = fl.hdg * RAD;
  const ahead = k * c > sn ? Math.min(FAR, fl.h * (c + k * sn) / (k * c - sn)) : FAR;
  const right = az * RAD * (ahead * c - fl.h * sn);
  return [fl.x + ahead * Math.sin(yaw) + right * Math.cos(yaw), fl.y + ahead * Math.cos(yaw) - right * Math.sin(yaw)];
}

/** The designator box slewed by hand on the second run-in: from the flight path marker to the shed. The readouts are to the point under the box. */
const start = visPath(0), shedAt = onHud(start, start.gam + start.aoa, [SHED[0], SHED[1], 0])!;
const offsets = ([x, y]: Point): Point => [(x - B[0]) / DEG, (y - B[1]) / DEG];
const boxAt = (at: Point, id = 'jdam-slew') => jdamCue({ id, ...cueAt(start, groundUnder(start, offsets(at))), td: offsets(at), shed: shedAt, undesignated: true });
const marker: Point = [FPM_AT[0], B[1] + start.aoa * DEG];
const readingsAt = (at: Point) => flownReadings(start, groundUnder(start, offsets(at)));
export const JDAM_SLEW = { target: [B[0] + shedAt[0] * DEG, B[1] + shedAt[1] * DEG] as Point, start: marker, cue: boxAt, readings: readingsAt };
/** The second run-in with the box not yet moved. */
export const visSlewFrame = (): Frame => ({
  r: readingsAt(marker),
  x: { 'hud.harm-cues': 'jdam-slew' }, artwork: { 'hud.harm-cues': renderHudCue(hudFont, boxAt(marker)) },
});
/** The same moment before VIS: still PRE, so the cues are for the steerpoint. */
export const visBeforeFrame = (): Frame => ({
  r: flownReadings(start, PRE),
  ...draw('jdam-run', { id: 'jdam-run', ...cueAt(start, PRE), td: onGlass(onHud(start, start.gam + start.aoa, [PRE[0], PRE[1], 0])), shed: shedAt }),
});
