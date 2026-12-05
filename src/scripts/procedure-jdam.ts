/**
 * The flown parts of the JDAM procedure: two level run-ins at 8,000 ft, one on the steerpoint (PRE) and one on a gun
 * designated through the HUD (VIS), each steered onto the azimuth steering line and flown into the launch zone. The
 * country behind the HUD is the unguided bombs' (strike-ground.ts). The paths and numbers are illustrative.
 */
import { hudFont, hudPx, jdamCue, type JdamCue } from '../data/cockpit/f16c/hud';
import { FPM_AT } from '../data/cockpit/f16c/hud-ground';
import { renderHudCue } from '../data/cockpit/render';
import { fromRelease, ground, makePath, steeringError, type Fl, type Plan } from '../data/cockpit/f16c/strike-flight';
import { onHud } from '../data/cockpit/f16c/strike-ground';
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
/** The ZU-23, in open ground west of the approach. */
const GUN: Point = [-3000, -7600];
const prePath = run(PRE, -62000, 2.4), visPath = run(GUN, GUN[1] - 62000, -3);

const onGlass = (p?: Point) => p && Math.abs(p[0]) < 10 && p[1] > -3 && p[1] < 13.5 ? p : undefined;
const cueAt = (fl: Fl, target: Point) => ({
  sl: Math.max(-9, Math.min(9, steeringError(fl, target))),
  nm: Math.hypot(ground(fl, target), fl.h) / NM,
  brg: (450 + Math.atan2(target[0] - fl.x, target[1] - fl.y) * 180 / Math.PI) % 360,
});
const flownReadings = (fl: Fl, target: Point) => readings(fl, 90, false, {
  'hud.slant-range': +(Math.hypot(ground(fl, target), fl.h) / NM).toFixed(1), 'hud.steerpoint-distance': Math.round(ground(fl) / NM), 'hud.ttg': Math.round(ground(fl, target) / fl.v),
});
const T_RANGE = 49, T_REL = 51;
const RANGE_MS = { pre: 6000, vis: 12000 };

/*
 * The gun fires 3 s bursts at the jet and its tracer burns out well short. The arc is drawn on the glass, not flown in
 * the world: seen from the thing being shot at, a true path is all but a point.
 */
const BURST = { fire: 3, gap: 1.5, every: 0.16, flight: 1.8 };
/** The burst clock for a still picture: a full stream in the air. */
const STILL = 2.4;
/** The burst clock at path time `t`, in the viewer's seconds: the run into range plays faster than the jet flies. */
const burstClock = (t: number) => STILL + Math.min(t, STEER_END) + Math.max(0, t - STEER_END) * RANGE_MS.vis / 1000 / (T_RANGE - STEER_END);
const inGlass = ([x, y]: Point) => Math.abs(x - B[0]) < 175 && y > 10 && y < 425;
function gunScene(fl: Fl, clock: number) {
  const seen = onHud(fl, fl.gam + fl.aoa, [GUN[0], GUN[1], 0]);
  if (!seen) return '';
  const g: Point = [B[0] + seen[0] * DEG, B[1] + seen[1] * DEG], dx = FPM_AT[0] - g[0], rise = Math.max(60, g[1] - (B[1] + fl.aoa * DEG));
  const mid: Point = [g[0] + dx * 0.2 - 40, g[1] - rise * 1.2], end: Point = [g[0] + dx * 0.8 + 35, g[1] - rise * 0.35];
  const along = (u: number, stray: number): Point => {
    const v = 1 - (1 - Math.max(0, u)) ** 1.5;
    return [0, 1].map(i => (1 - v) ** 2 * g[i] + 2 * v * (1 - v) * mid[i] + v ** 2 * end[i] + (i ? 0 : stray * v)) as Point;
  };
  const period = BURST.fire + BURST.gap;
  let art = '';
  for (let n = Math.floor((clock - BURST.flight) / period); n <= Math.floor(clock / period); n++) {
    for (let k = 0; k * BURST.every < BURST.fire; k++) {
      const u = (clock - n * period - k * BURST.every) / BURST.flight;
      if (u < 0.02 || u > 1) continue;
      const stray = Math.sin(k * 7.3 + n * 2.1) * 14, from = along(u - 0.04, stray), to = along(u, stray);
      if (!inGlass(from) || !inGlass(to)) continue;
      const fade = Math.min(1, (1 - u) / 0.3).toFixed(2), line = hudPx.line(from, to);
      art += `<g opacity="${fade}" stroke-linecap="round" fill="none"><path d="${line}" stroke="#ff7a2f" stroke-width="${hudPx.len(4.5)}"/><path d="${line}" stroke="#fff1c4" stroke-width="${hudPx.len(1.8)}"/></g>`;
    }
  }
  if (!inGlass(g)) return art;
  const firing = ((clock % period) + period) % period < BURST.fire;
  const [cx, cy] = hudPx.at(...g);
  const spot = (r: number, fill: string) => `<circle cx="${cx.toFixed(3)}" cy="${cy.toFixed(3)}" r="${hudPx.len(r)}" fill="${fill}" stroke="none"/>`;
  return art + (firing ? spot(6, '#ffb347') : spot(5, '#e6e1d2')) + spot(3, '#231a12');
}

const draw = (carrier: string, cue: JdamCue): Pick<Frame, 'x' | 'artwork'> => ({
  x: { 'hud.harm-cues': carrier }, artwork: { 'hud.harm-cues': renderHudCue(hudFont, jdamCue({ ...cue, id: carrier })) },
});
/** The run-in at `t`, the box over the target while it is on the glass. */
const frame = (path: (t: number) => Fl, target: Point, carrier: string, t: number): Frame => {
  const fl = path(t), td = onGlass(onHud(fl, fl.gam + fl.aoa, [target[0], target[1], 0]));
  return { r: flownReadings(fl, target), ...draw(carrier, { id: carrier, ...cueAt(fl, target), td, ...(target === GUN ? { scene: gunScene(fl, burstClock(t)) } : {}) }) };
};
/** After the release: level, then a gentle turn away. */
const away = (path: (t: number) => Fl, tRel: number, target: Point, carrier: string) => {
  const after = fromRelease(path, tRel, [[0, 0]], [[0, 0], [1, 0], [2.5, 35], [20, 35]]);
  return (s: number): Frame => {
    const fl = after(s);
    const x = { 'hud.harm-cues': target === GUN ? carrier : 'none' };
    return { r: flownReadings(fl, target), x, artwork: { 'hud.harm-cues': target === GUN ? gunScene(fl, burstClock(tRel) + s * 5 / 8) : '' } };
  };
};

const runIn = (path: (t: number) => Fl, target: Point, carrier: string, rangeMs: number) => ({
  rangeAt: T_RANGE, rangeMs, tRel: T_REL, frame: (t: number) => frame(path, target, carrier, t), away: away(path, T_REL, target, carrier),
});
export const jdamPre = runIn(prePath, PRE, 'jdam-run', RANGE_MS.pre);
export const jdamVis = runIn(visPath, GUN, 'jdam-vis', RANGE_MS.vis);

/** The ground point under a place on the HUD, wings level (the inverse of `onHud`); at or above the horizon it is held at `FAR` ahead. */
const FAR = 120000, RAD = Math.PI / 180;
function groundUnder(fl: Fl, [az, down]: Point): Point {
  const th = (fl.gam + fl.aoa) * RAD, c = Math.cos(th), sn = Math.sin(th), k = down * RAD, yaw = fl.hdg * RAD;
  const ahead = k * c > sn ? Math.min(FAR, fl.h * (c + k * sn) / (k * c - sn)) : FAR;
  const right = az * RAD * (ahead * c - fl.h * sn);
  return [fl.x + ahead * Math.sin(yaw) + right * Math.cos(yaw), fl.y + ahead * Math.cos(yaw) - right * Math.sin(yaw)];
}

/** The designator box slewed by hand on the second run-in: from the flight path marker to the gun. The readouts are to the point under the box. */
const start = visPath(0), gunAt = onHud(start, start.gam + start.aoa, [GUN[0], GUN[1], 0])!;
const offsets = ([x, y]: Point): Point => [(x - B[0]) / DEG, (y - B[1]) / DEG];
const boxAt = (at: Point, id = 'jdam-slew') => jdamCue({ id, ...cueAt(start, groundUnder(start, offsets(at))), td: offsets(at), scene: gunScene(start, STILL), undesignated: true });
const marker: Point = [FPM_AT[0], B[1] + start.aoa * DEG];
const readingsAt = (at: Point) => flownReadings(start, groundUnder(start, offsets(at)));
export const JDAM_SLEW = { target: [B[0] + gunAt[0] * DEG, B[1] + gunAt[1] * DEG] as Point, start: marker, cue: boxAt, readings: readingsAt };
/** The second run-in with the box not yet moved. */
export const visSlewFrame = (): Frame => ({
  r: readingsAt(marker),
  x: { 'hud.harm-cues': 'jdam-slew' }, artwork: { 'hud.harm-cues': renderHudCue(hudFont, boxAt(marker)) },
});
/** The same moment before VIS: still PRE, so the cues are for the steerpoint. */
export const visBeforeFrame = (): Frame => ({
  r: flownReadings(start, PRE),
  ...draw('jdam-run', { id: 'jdam-run', ...cueAt(start, PRE), td: onGlass(onHud(start, start.gam + start.aoa, [PRE[0], PRE[1], 0])), scene: gunScene(start, STILL) }),
});
