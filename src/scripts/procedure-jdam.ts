/**
 * The flown parts of the JDAM procedure: two level run-ins at 8,000 ft, one on the steerpoint (PRE) and one on a gun
 * designated through the HUD (VIS), each steered onto the azimuth steering line and flown into the launch zone; and the
 * JSOW's higher, longer run-in at 25,000 ft. The country behind the HUD is the unguided bombs' (strike-ground.ts). The paths and numbers are illustrative.
 */
import { hudFont, hudPx, jdamCue, type JdamCue } from '../data/cockpit/f16c/hud';
import { FPM_AT } from '../data/cockpit/f16c/hud-ground';
import { renderHudCue } from '../data/cockpit/render';
import { fromRelease, ground, makePath, steeringError, type Fl, type Plan } from '../data/cockpit/f16c/strike-flight';
import { onHud } from '../data/cockpit/f16c/strike-ground';
import { readings, type Frame } from './procedure-strike';

const DEG = 25.9, RAD = Math.PI / 180, B: [number, number] = [575, 52.4], NM = 6076.12;
const STEER = { in: 1.2, hold: 3.2, out: 1.4 };
export const STEER_END = STEER.in + STEER.hold + STEER.out;
type Point = [number, number];

/** A level run starting with the target `off` degrees right of the nose (negative: left), banked onto it. */
function run(target: Point, startY: number, off: number, h = 8000, v = 760) {
  const plan = (bank: number): Plan => ({
    start: { x: target[0], y: startY, h, hdg: -off, gam: 0, roll: 0, v }, gam: [[0, 0]],
    roll: [[0, 0], [STEER.in, bank], [STEER.in + STEER.hold, bank], [STEER_END, 0]],
  });
  const side = Math.sign(off);
  let lo = 0, hi = 45;
  for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (side * steeringError(makePath(plan(side * m))(STEER_END), target) > 0) lo = m; else hi = m; }
  return makePath(plan(side * (lo + hi) / 2));
}
const PRE: Point = [0, 0];
/** The ZU-23, in open ground west of the approach. At these ranges it is no more than a speck. */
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
 * The ZU-23's fire: 3 s bursts toward the jet, each tracer flown as a point with square-law drag and gravity from the
 * gun's place on the ground, and shown until it burns out, well short. Muzzle velocity, drag, elevation, aim-off and
 * burn time are illustrative.
 */
const BURST = { fire: 3, gap: 1.5, every: 0.16 };
const ROUND = { v: 3180, drag: 0.000116, elev: 45, off: 10, burn: 6.5, dt: 0.02, streak: 0.1 };
/** The burst clock for a still picture: a burst under way and the one before it still in the air. */
const STILL = 2.4;
/** The burst clock at path time `t`, in the viewer's seconds: the run into range plays faster than the jet flies. */
const burstClock = (t: number) => STILL + Math.min(t, STEER_END) + Math.max(0, t - STEER_END) * RANGE_MS.vis / 1000 / (T_RANGE - STEER_END);
/** One round's distance over the ground and height, every `dt` of its flight. */
const FLIGHT: Point[] = (() => {
  const out: Point[] = [[0, 0]];
  let s = 0, z = 0, vs = ROUND.v * Math.cos(ROUND.elev * RAD), vz = ROUND.v * Math.sin(ROUND.elev * RAD);
  for (let t = 0; t < ROUND.burn; t += ROUND.dt) {
    const k = ROUND.drag * Math.hypot(vs, vz) * ROUND.dt;
    vs -= k * vs;
    vz -= k * vz + 32.17 * ROUND.dt;
    s += vs * ROUND.dt;
    z += vz * ROUND.dt;
    out.push([s, z]);
  }
  return out;
})();
const aim = (() => { const from = visPath(0); return Math.atan2(from.x - GUN[0], from.y - GUN[1]) - ROUND.off * RAD; })();
/** Where a round is `age` seconds after leaving the gun; `stray` (-1..1) spreads the burst. */
function roundAt(age: number, stray: number): [number, number, number] {
  const i = Math.min(FLIGHT.length - 2, Math.floor(age / ROUND.dt)), f = Math.min(1, age / ROUND.dt - i);
  const [s, z] = [0, 1].map(n => FLIGHT[i][n] + (FLIGHT[i + 1][n] - FLIGHT[i][n]) * f);
  const az = aim + stray * 0.12 * RAD;
  return [GUN[0] + s * Math.sin(az), GUN[1] + s * Math.cos(az), z * (1 + stray * 0.004)];
}
/** A tracer's colour as it cools, from white-hot to dull red. */
const HEAT = [[255, 238, 180], [255, 140, 45], [190, 45, 25]];
const heat = (u: number) => {
  const i = u < 0.5 ? 0 : 1, f = u * 2 - i;
  return `rgb(${HEAT[i].map((c, n) => Math.round(c + (HEAT[i + 1][n] - c) * f)).join(',')})`;
};
const inGlass = ([x, y]: Point) => Math.abs(x - B[0]) < 175 && y > 10 && y < 425;
function gunScene(fl: Fl, clock: number) {
  const project = (p: [number, number, number]): Point | undefined => {
    const seen = onHud(fl, fl.gam + fl.aoa, p);
    return seen && [B[0] + seen[0] * DEG, B[1] + seen[1] * DEG];
  };
  const period = BURST.fire + BURST.gap;
  let art = '';
  for (let n = Math.floor((clock - ROUND.burn - BURST.fire) / period); n <= Math.floor(clock / period); n++) {
    for (let k = 0; k * BURST.every < BURST.fire; k++) {
      const age = clock - n * period - k * BURST.every, u = age / ROUND.burn;
      if (u <= 0 || u >= 1) continue;
      const stray = Math.sin(k * 7.3 + n * 2.1);
      const head = project(roundAt(age, stray)), tail = project(roundAt(Math.max(0, age - ROUND.streak), stray));
      if (!head || !tail) continue;
      const long = Math.hypot(head[0] - tail[0], head[1] - tail[1]), stretch = Math.max(1, 2 / (long || 1));
      const from: Point = [head[0] + (tail[0] - head[0]) * stretch, head[1] + (tail[1] - head[1]) * stretch];
      if (!inGlass(head) || !inGlass(from)) continue;
      const mid: Point = [(from[0] + head[0]) / 2, (from[1] + head[1]) / 2];
      const part = (a: Point, b: Point, alpha: number) => `<path d="${hudPx.line(a, b)}" stroke="${heat(u)}" stroke-width="${hudPx.len(1.3)}" opacity="${alpha.toFixed(2)}" fill="none"/>`;
      art += part(from, mid, 0.35 * (1 - u * u)) + part(mid, head, 1 - u * u);
    }
  }
  const gun = project([GUN[0], GUN[1], 0]);
  if (!gun || !inGlass(gun)) return art;
  const [cx, cy] = hudPx.at(...gun);
  const spot = (r: number, fill: string) => `<circle cx="${cx.toFixed(3)}" cy="${cy.toFixed(3)}" r="${hudPx.len(r)}" fill="${fill}" stroke="none"/>`;
  const phase = ((clock % period) + period) % period, flash = phase < BURST.fire && phase % BURST.every < BURST.every * 0.6;
  return art + spot(1.1, '#1d1812') + (flash ? spot(1.5, '#ffd98a') : '');
}

const JSOW_DLZ = { scale: 80, min: 5, max: 32, label: 'JIZ' };
const draw = (carrier: string, cue: JdamCue): Pick<Frame, 'x' | 'artwork'> => ({
  x: { 'hud.harm-cues': carrier }, artwork: { 'hud.harm-cues': renderHudCue(hudFont, jdamCue({ ...cue, id: carrier, releaseCue: carrier === 'wcmd-run', ...(carrier === 'jsow-run' ? { dlz: JSOW_DLZ } : {}) })) },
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
/** The CBU-105 flies the same pre-planned run-in, with the dispenser's release cue on the HUD. */
export const wcmdPre = runIn(prePath, PRE, 'wcmd-run', RANGE_MS.pre);

/** The JSOW's PRE run-in: higher, faster and from much further out, so the speeds the HUD reads are set to suit. */
const jsowPath = run(PRE, -40 * NM, 2.4, 25000, 900);
const JSOW_T = { range: 64, rel: 68 };
const atHeight = (f: Frame): Frame => ({ ...f, r: { ...f.r, 'hud.velocity': 370, 'hud.mach': 0.89 } });
const jsowAway = away(jsowPath, JSOW_T.rel, PRE, 'jsow-run');
export const jsowPre: typeof jdamPre = {
  rangeAt: JSOW_T.range, rangeMs: 8000, tRel: JSOW_T.rel, frame: t => atHeight(frame(jsowPath, PRE, 'jsow-run', t)), away: s => atHeight(jsowAway(s)),
};

/** The ground point under a place on the HUD, wings level (the inverse of `onHud`); at or above the horizon it is held at `FAR` ahead. */
const FAR = 120000;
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
/** The same moment before VIS: still PRE, so the cues are for the steerpoint. `s` runs up to 0, the still picture. */
export const visBeforeFrame = (s = 0): Frame => ({
  r: flownReadings(start, PRE),
  ...draw('jdam-run', { id: 'jdam-run', ...cueAt(start, PRE), td: onGlass(onHud(start, start.gam + start.aoa, [PRE[0], PRE[1], 0])), scene: gunScene(start, STILL + s) }),
});
