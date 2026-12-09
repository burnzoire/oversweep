/**
 * The flown parts of the four unguided bomb procedures and the rocket attack: for each, the jet's path (strike-flight.ts), what the HUD draws from it
 * (the CCIP pipper, the CCRP steering line and target box, the pop-up symbols) and the country behind it (strike-ground.ts).
 * Every frame comes from the same positions, so the cues, the ground, the bomb and the pull away agree. The paths and the
 * numbers on the HUD are illustrative.
 */
import { ccipCue, ccrpCue, hudFont, popCue, rocketCue } from '../data/cockpit/f16c/hud';
import { FPM_AT, GROUND } from '../data/cockpit/f16c/hud-ground';
import { renderHudCue } from '../data/cockpit/render';
import { FPS_PER_KT, bomb, bombAt, fromRelease, ground, impact, makePath, solveStart, steeringError, type Fl, type Keys, type Plan } from '../data/cockpit/f16c/strike-flight';
import { BOWSER_X, onHud, offBoresight, strikeGround } from '../data/cockpit/f16c/strike-ground';

export interface Frame { x: Record<string, string>; r: Record<string, number>; artwork: Record<string, string> }
const DEG = 25.9, B: [number, number] = [575, 52.4];
const ELEVATION = 1500;
const MACH = (v: number) => +(v / 1090).toFixed(2);
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
const inGlass = (p?: [number, number]) => !!p && Math.abs(p[0]) < 10 && p[1] > -3 && p[1] < 13.5;

/** The readings that put the jet on the HUD's tapes and the ground behind them. `ref` is the compass heading of the approach. */
export const readings = (fl: Fl, ref: number, ridge: boolean, extra: Record<string, number> = {}): Record<string, number> => ({
  'hud.altitude': Math.round(fl.h + ELEVATION), 'hud.radar-alt': Math.round(fl.h), 'hud.velocity': Math.round(fl.v / FPS_PER_KT), 'hud.mach': MACH(fl.v),
  'hud.heading': Math.round((((ref + fl.hdg) % 360) + 360) % 360), 'hud.pitch': +(fl.gam + fl.aoa).toFixed(2), 'hud.fpm-elevation': -+fl.aoa.toFixed(2), 'hud.roll': +fl.roll.toFixed(1),
  'hud.slant-range': +(Math.hypot(ground(fl), fl.h) / 6076.12).toFixed(1), 'hud.steerpoint-distance': Math.round(ground(fl) / 6076.12), 'hud.g': +fl.n.toFixed(1),
  'sg.x': fl.x, 'sg.y': fl.y, 'sg.h': fl.h, 'sg.hdg': fl.hdg, 'sg.roll': fl.roll, 'sg.pitch': fl.gam + fl.aoa, 'sg.aoa': fl.aoa, 'sg.ridge': ridge ? 1 : 0, 'sg.since': -1, 'sg.bomb': 0, 'sg.bx': 0, 'sg.by': 0, 'sg.bz': 0, 'sg.rocket': 0,
  ...extra,
});
/** The country for a set of readings (the scenario's `ground`). */
export const groundOf = (r: Record<string, number>) => r['sg.x'] === undefined ? '' : strikeGround({
  fl: { x: r['sg.x'], y: r['sg.y'], h: r['sg.h'], hdg: r['sg.hdg'], gam: 0, roll: r['sg.roll'], v: 0, n: 1, aoa: r['sg.aoa'] }, pitch: r['sg.pitch'], fpm: [0, r['sg.aoa'] * 25.9 / 3], ridge: r['sg.ridge'] === 1,
  ...(r['sg.bomb'] ? { bomb: [r['sg.bx'], r['sg.by'], r['sg.bz']] as [number, number, number] } : {}), ...(r['sg.since'] >= 0 ? { since: r['sg.since'] } : {}),
  ...(r['sg.rocket'] ? { rocket: { from: [r['sg.lx'], r['sg.ly'], r['sg.lz']] as [number, number, number], to: [r['sg.tx'], r['sg.ty']] as [number, number] } } : {}),
});
/** What a bomb procedure's HUD shows before a flown frame goes over it. */
export const BOMB_HUD = {
  'hud.altitude': 9500, 'hud.velocity': 450, 'hud.mach': 0.7, 'hud.heading': 90, 'hud.roll': 0, 'hud.fpm-azimuth': 0, 'hud.g': 1, 'hud.max-g': 2.4, 'hud.radar-alt': 8000,
  'hud.pitch': GROUND.pitch, 'hud.fpm-elevation': -GROUND.pitch, 'hud.steerpoint-azimuth': 0, 'hud.steerpoint-elevation': -40, 'hud.steering-cue': 0, 'hud.steering': 0, 'hud.steerpoint': 4, 'hud.steerpoint-distance': 4, 'hud.slant-range': 4, 'hud.ttg': 32,
};
export const BOMB_X = { 'hud.screen': 'on', 'hud.master-arm': 'none', 'hud.master-mode': 'nav', 'hud.harm-cues': 'none', 'hud.soi': 'on', 'hud.laser': 'none', 'hud.slant-range-source': 'b', 'hud.ground': 'strike' };
const frame = (r: Record<string, number>, cue: { id: string } | undefined, carrier: string): Frame => ({
  x: { 'hud.harm-cues': cue ? carrier : 'none' }, r, artwork: { 'hud.harm-cues': cue ? renderHudCue(hudFont, { ...(cue as Parameters<typeof renderHudCue>[1]), id: carrier }) : '' },
});

/** The pull away after a release: the jet levels out near `climb` degrees and rolls to `bank` right, the bomb falls and, if it lands, bursts. */
const away = (path: (t: number) => Fl, tRel: number, drag: number, ref: number, ridge: boolean, climb: number, bank: number, boost = 0, rockets = false, hold = 0) => {
  const f0 = path(tRel), store = { ...f0, v: f0.v + boost }, after = fromRelease(path, tRel, [[0, f0.gam], [hold, f0.gam], [hold + 3, climb], [hold + 20, climb]], [[0, f0.roll], [hold, f0.roll], [hold + 2.5, bank], [hold + 20, bank]]), fall = bomb(store, drag).t, [ix, iy] = impact(store, drag);
  const trail: Record<string, number> = rockets ? { 'sg.rocket': 1, 'sg.lx': f0.x, 'sg.ly': f0.y, 'sg.lz': f0.h, 'sg.tx': ix, 'sg.ty': iy } : {};
  return (s: number): Frame => {
    const fl = after(s), b = bombAt(store, drag, s);
    return frame(readings(fl, ref, ridge, { ...trail, 'sg.since': s - fall >= 0 ? s - fall : -1, ...(b ? { 'sg.bomb': 1, 'sg.bx': b[0], 'sg.by': b[1], 'sg.bz': b[2] } : {}) }), undefined, '');
  };
};

/** Where the bomb let go at `tRel` lands from the target: beyond it along the heading, and right of it. */
const miss = (plan: Plan, tRel: number, drag: number) => {
  const f = makePath(plan)(tRel), [ix, iy] = impact(f, drag), a = f.hdg * Math.PI / 180;
  return { along: iy * Math.cos(a) + ix * Math.sin(a), across: ix * Math.cos(a) - iy * Math.sin(a) };
};
/** A path whose bomb lands on the target at `tRel`, its start moved along the approach. */
const solved = (plan: Plan, tRel: number, drag: number) => makePath(solveStart(plan, tRel, drag));

// ---- CCIP: a 30 degree dive, released at 3,000 ft; a second pass in a shallow dive, post-designate. ----
const SLICK = 0.9, AIR = 0.75;
const dive1 = solved({ start: { x: 0, y: -9000, h: 3000 + 380 * 5, hdg: 0, gam: -30, roll: 0, v: 760 }, gam: [[0, -30]], roll: [[0, 0]] }, 5, SLICK);
const dive2 = solved({ start: { x: 0, y: -9000, h: 5000 + 197 * 12, hdg: 0, gam: -15, roll: 0, v: 760 }, gam: [[0, -15]], roll: [[0, 0]] }, 12, SLICK);
const ccipFrame = (path: (t: number) => Fl, t: number, ref = 90): Frame => {
  const fl = path(t), p = onHud(fl, fl.gam + fl.aoa, [...impact(fl, SLICK), 0]), y = p ? B[1] + p[1] * DEG : Infinity;
  return frame(readings(fl, ref, false), ccipCue({ id: 'ccip-run', pip: y - FPM_AT[1], tdc: !(y < 418) }), 'ccip-run');
};
const locator = (p: [number, number] | undefined, unseen: number) => String(Math.min(90, Math.round((p ? offBoresight(p) : unseen) / 10) * 10));
/** The CCRP steering line's offset from the marker: the heading error to the target, not where the target shows through the glass. */
const steeringLine = (fl: Fl, target: [number, number]) => clamp(steeringError(fl, target), -9, 9);
const ccrpCueAt = (fl: Fl, tRel: number, t: number, target: [number, number], id: string) => {
  const p = onHud(fl, fl.gam + fl.aoa, [target[0], target[1], 0]);
  return ccrpCue({ id, sl: steeringLine(fl, target), ttr: tRel - t, ...(inGlass(p) ? { td: p! } : { tll: locator(p, 30) }) });
};
const ccrpFrame = (path: (t: number) => Fl, tRel: number, t: number, ref: number, ridge = false, extra: Record<string, number> = {}): Frame => {
  const fl = path(t);
  return frame(readings(fl, ref, ridge, extra), ccrpCueAt(fl, tRel, t, [0, 0], 'ccrp-run'), 'ccrp-run');
};
/** First time the pipper is on the glass. */
const pipperIn = (() => { for (let t = 0; t < 5; t += 0.1) { const fl = dive1(t), p = onHud(fl, fl.gam + fl.aoa, [...impact(fl, SLICK), 0]); if (p && B[1] + p[1] * DEG < 405) return +t.toFixed(1); } return 1; })();

export const ccip = {
  t1: pipperIn, tRel: 5, tRel2: 12,
  frame: (t: number) => ccipFrame(dive1, t),
  frame2: (t: number) => ccipFrame(dive2, t),
  hold2: (t: number) => ccrpFrame(dive2, 12, t, 90),
  away: away(dive1, 5, SLICK, 90, false, 3, 30),
  away2: away(dive2, 12, SLICK, 90, false, 3, 30),
  start: () => readings(dive1(0), 90, false),
};

// ---- Rockets: a 20 degree dive, fired at about 7,000 ft slant range. ----
const BOOST = 2000, ROCKET_REL = 7, IN_RANGE_FT = 8000, FIRE_SECS = 4.5;
const boosted = (fl: Fl): Fl => ({ ...fl, v: fl.v + BOOST });
const rocketPath = (() => {
  const plan: Plan = { start: { x: BOWSER_X, y: -11000, h: 2450 + 260 * ROCKET_REL, hdg: 0, gam: -20, roll: 0, v: 760 }, gam: [[0, -20]], roll: [[0, 0]] };
  const beyond = impact(boosted(makePath(plan)(ROCKET_REL)), 1)[1];
  return makePath({ ...plan, start: { ...plan.start, y: plan.start.y - beyond } });
})();
const rocketFrame = (t: number): Frame => {
  const fl = rocketPath(t), aim = impact(boosted(fl), 1), p = onHud(fl, fl.gam + fl.aoa, [...aim, 0])!;
  const slant = Math.hypot(ground(fl, aim), fl.h), inRange = slant < IN_RANGE_FT;
  return frame(readings(fl, 90, false, { 'hud.slant-range': +(slant / 6076.12).toFixed(1) }), rocketCue({ id: 'rocket-run', pip: B[1] + p[1] * DEG - FPM_AT[1], inRange }), 'rocket-run');
};
export const rocket = {
  tRel: ROCKET_REL,
  fireSecs: FIRE_SECS,
  frame: rocketFrame,
  away: away(rocketPath, ROCKET_REL, 1, 90, false, 10, 45, BOOST, true),
  fire: away(rocketPath, ROCKET_REL, 1, 90, false, 10, 45, BOOST, true, FIRE_SECS),
  start: () => rocketFrame(0).r,
};

// ---- CCRP: a level run at 3,000 ft, steered by bank onto the line, released 34 s after the start. ----
const STEER = { start: -2.4, in: 1.2, hold: 3.2, out: 1.4 };
const ccrpPlan = (bank: number, y = -30000): Plan => ({ start: { x: 0, y, h: 3000, hdg: STEER.start, gam: 0, roll: 0, v: 760 }, gam: [[0, 0]], roll: [[0, 0], [STEER.in, bank], [STEER.in + STEER.hold, bank], [STEER.in + STEER.hold + STEER.out, 0]] });
const ccrpPath = (() => {
  let plan = ccrpPlan(20);
  for (let k = 0; k < 4; k++) {
    plan = solveStart(plan, 34, SLICK);
    let lo = 4, hi = 40;
    for (let i = 0; i < 40; i++) {
      const m = (lo + hi) / 2, f = makePath(ccrpPlan(m, plan.start.y))(STEER.in + STEER.hold + STEER.out);
      // Positive while the target is still right of the heading: more bank.
      const rel = Math.atan2(-f.x, -f.y) * 180 / Math.PI - f.hdg;
      if (rel > 0) lo = m; else hi = m;
    }
    plan = ccrpPlan((lo + hi) / 2, plan.start.y);
  }
  return makePath(plan);
})();
export const ccrp = {
  tRel: 34, tHold: 24, steerEnd: STEER.in + STEER.hold + STEER.out,
  frame: (t: number) => ccrpFrame(ccrpPath, 34, t, 30),
  away: away(ccrpPath, 34, SLICK, 30, false, 3, 30),
  start: () => readings(ccrpPath(0), 30, false),
};

// ---- Pop-up and toss: a low run-in at 200 ft; the pull-up point is where the clock starts. ----
const POP_RP: [number, number] = [0, -25500];
const POP_ERR: [number, number] = [190, 130];
// The roll-in stops short of fully inverted, so the pull down also turns the jet toward the target; both rolls are flown at low g.
const PULL_BANK = 176, UNLOADED = 0.2;
const popPath = (() => {
  const make = (hold: number) => {
    const t2 = 2 + hold, tD = t2 + 4, tRel = tD + 12, pull = t2 + 1, upright = tD + 1.5;
    const planFor = (hdg: number): Plan => ({
      // Placed so that the straight run-in, flown back from here, crosses the reference point.
      start: { x: (-20500 - POP_RP[1]) * Math.tan(hdg * Math.PI / 180), y: -20500, h: 200, hdg, gam: 0, roll: 0, v: 810 }, gam: [[0, 0], [2, 28], [t2, 28], [tD, -15], [60, -15]],
      roll: [[0, 0], [t2 - 0.5, 0], [pull, PULL_BANK], [tD, PULL_BANK], [upright, 0], [60, 0]],
      gLimit: [[t2 - 1, 4.5], [t2 - 0.5, UNLOADED], [pull - 0.3, UNLOADED], [pull, 4.5], [tD - 0.3, 4.5], [tD, UNLOADED], [upright - 0.3, UNLOADED], [upright, 4.5]],
    });
    let lo = -20, hi = 6;
    for (let i = 0; i < 30; i++) { const m = (lo + hi) / 2; if (miss(planFor(m), tRel, AIR).across > 0) hi = m; else lo = m; }
    const plan = planFor((lo + hi) / 2);
    return { plan, t2, tD, tRel, miss: miss(plan, tRel, AIR).along };
  };
  let lo = 1, hi = 14;
  for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (make(m).miss < 0) lo = m; else hi = m; }
  const best = make((lo + hi) / 2);
  return { ...best, path: makePath(best.plan) };
})();
const OA: [number, number] = (() => { const f = popPath.path(popPath.t2 + 1); return [f.x + 650, f.y]; })();
/** The pull-up point circle: directly over the point it is out of the projection, so it is held below the glass. */
const pupAt = (fl: Fl, pitch: number, [x, y]: [number, number], t: number) => onHud(fl, pitch, [x, y, 0]) ?? (t <= 0 ? [0, 90] as [number, number] : undefined);
const popSymbols = (t: number, designated: boolean) => {
  const fl = popPath.path(t), pitch = fl.gam + fl.aoa, e = designated ? [0, 0] : POP_ERR;
  const sym = (x: number, y: number) => onHud(fl, pitch, [x + e[0], y + e[1], 0]);
  const pup = pupAt(fl, pitch, [e[0], e[1] - 20500], t), oa = sym(OA[0], OA[1]), tgt = sym(0, 0), rp = sym(...POP_RP);
  return { fl, rp, pup, oa, tgt, sl: steeringLine(fl, [e[0], e[1]]), edge: !inGlass(pup) };
};
const popFrame = (t: number, designated: boolean, tRel = popPath.tRel, ttrNow?: number): Frame => {
  const { fl, rp, pup, oa, tgt, sl, edge } = popSymbols(t, designated);
  const ttr = ttrNow ?? clamp(tRel - t, 0, 40);
  const cue = popCue({
    id: 'pop-run', sl, ttr,
    ...(pup ? { pup: edge ? [clamp(pup[0], -9, 9), clamp(pup[1], -2, 12)] as [number, number] : pup, pupEdge: edge } : {}),
    ...(inGlass(rp) ? { rp } : {}), ...(inGlass(oa) ? { oa } : {}), ...(inGlass(tgt) ? { td: tgt! } : { tll: locator(tgt, 40) }),
  });
  return frame(readings(fl, 90, true), cue, 'pop-toss');
};
export const popup = {
  rp: (POP_RP[1] + 20500) / 810, t2: popPath.t2, tD: popPath.tD, tRel: popPath.tRel,
  frame: popFrame,
  symbols: popSymbols,
  away: away(popPath.path, popPath.tRel, AIR, 90, true, 3, 30),
  releaseFrame: (t: number) => ccrpFrame(popPath.path, popPath.tRel, t, 90, true),
  start: () => readings(popPath.path(-16), 90, true),
};
export const POP_ROAD = POP_RP;

// ---- Reference points and plan entry: a study view of the same country from 1,200 ft, left of the run-in, so the symbols stand apart. ----
const STUDY = makePath({ start: { x: -600, y: -40500, h: 1200, hdg: 0, gam: 0, roll: 0, v: 810 }, gam: [[0, 0]], roll: [[0, 0]] })(0);
/** Offset aimpoint 1 as its DEST page gives it: 268°, 14,000 ft from the target, on a run-in of 090°. */
const STUDY_OA: [number, number] = [14000 * Math.sin(2 * Math.PI / 180), -14000 * Math.cos(2 * Math.PI / 180)];
/** Where the study view draws each symbol: the planned point, off the ground by the navigation error. `vip`: the road junction is the steerpoint. */
export const studySymbols = () => {
  const fl = STUDY, pitch = fl.gam + fl.aoa, sym = ([x, y]: [number, number]) => onHud(fl, pitch, [x + POP_ERR[0], y + POP_ERR[1], 0])!;
  return { rp: sym(POP_RP), pup: sym([0, -20500]), oa: sym(STUDY_OA), tgt: sym([0, 0]), sl: steeringLine(fl, [POP_ERR[0], POP_ERR[1]]) };
};
export const studyFrame = (vip = false): Frame => {
  const { rp, pup, oa, tgt, sl } = studySymbols();
  const [sx, sy] = vip ? POP_RP : [0, 0], to = Math.hypot(STUDY.x - sx, STUDY.y - sy);
  const cue = popCue({ id: 'pop-run', sl, ttr: 40, rp, pup, td: tgt, ...(vip ? {} : { oa }) });
  const extra = { 'hud.steerpoint': vip ? 3 : 4, 'hud.slant-range': +(Math.hypot(to, STUDY.h) / 6076.12).toFixed(1), 'hud.steerpoint-distance': Math.round(to / 6076.12), 'hud.ttg': Math.round(to / STUDY.v) };
  return frame(readings(STUDY, 90, true, { 'hud.alow': 200, ...extra }), cue, 'pop-toss');
};
// Its own frame: due east, with the offset aimpoint at its DEST figures.
const OVERHEAD = makePath({ start: { x: POP_RP[0], y: POP_RP[1], h: 200, hdg: 0, gam: 0, roll: 0, v: 810 }, gam: [[0, 0]], roll: [[0, 0]] })(0);
/** Directly over the reference point, before and after designating it. */
export const overflyFrame = (designated: boolean): Frame => {
  const fl = OVERHEAD, pitch = fl.gam + fl.aoa, e = designated ? [0, 0] : POP_ERR;
  const sym = ([x, y]: [number, number]) => onHud(fl, pitch, [x + e[0], y + e[1], 0]);
  const pup = pupAt(fl, pitch, [e[0], e[1] - 20500], 0)!, oa = sym(STUDY_OA), tgt = sym([0, 0]), edge = !inGlass(pup);
  const cue = popCue({
    id: 'pop-run', sl: steeringLine(fl, [e[0], e[1]]), ttr: 40,
    pup: edge ? [clamp(pup[0], -9, 9), clamp(pup[1], -2, 12)] as [number, number] : pup, pupEdge: edge,
    ...(inGlass(oa) ? { oa } : {}), ...(inGlass(tgt) ? { td: tgt! } : { tll: locator(tgt, 40) }),
  });
  return frame(readings(fl, 90, true, { 'hud.ttg': Math.round(-POP_RP[1] / fl.v) }), cue, 'pop-toss');
};

// The toss: a little left of the target at the start of the run-in, banked right onto the line, then pulled up at time 0.
const TOSS_RUN = 10, TOSS_REL = 12;
const tossPlan = (bank: number, y = -31000): Plan => ({ start: { x: 0, y, h: 200, hdg: -0.5, gam: 0, roll: 0, v: 810 }, gam: [[0, 0], [TOSS_RUN, 0], [TOSS_RUN + 2, 20], [70, 20]], roll: [[0, 0], [1.5, 0], [2.2, bank], [5.2, bank], [5.9, 0]] });
const tossPath = (() => {
  const tRel = TOSS_RUN + TOSS_REL;
  let plan = tossPlan(8);
  for (let k = 0; k < 4; k++) {
    plan = solveStart(plan, tRel, SLICK);
    let lo = 0, hi = 30;
    for (let i = 0; i < 30; i++) { const m = (lo + hi) / 2; if (miss(tossPlan(m, plan.start.y), tRel, SLICK).across > 0) hi = m; else lo = m; }
    plan = tossPlan((lo + hi) / 2, plan.start.y);
  }
  const path = makePath(plan);
  return (t: number) => path(t + TOSS_RUN);
})();
/** The toss's reference point is planned 5,000 ft short of its pull-up point, as the pop-up's is. */
const tossSymbols = (t: number) => {
  const fl = tossPath(t), pitch = fl.gam + fl.aoa, over = tossPath(0);
  return { rp: onHud(fl, pitch, [over.x, over.y - 5000, 0]) };
};
const tossFrame = (t: number): Frame => {
  const fl = tossPath(t), pitch = fl.gam + fl.aoa, over = tossPath(0), { rp } = tossSymbols(t);
  const pup = pupAt(fl, pitch, [over.x, over.y], t), tgt = onHud(fl, pitch, [0, 0, 0]), edge = !inGlass(pup);
  const cue = popCue({
    id: 'pop-run', sl: steeringLine(fl, [0, 0]), ttr: clamp(TOSS_REL - t, 0, 40),
    ...(pup ? { pup: edge ? [clamp(pup[0], -9, 9), clamp(pup[1], -2, 12)] as [number, number] : pup, pupEdge: edge } : {}),
    ...(inGlass(rp) ? { rp } : {}), tll: locator(tgt, 40),
  });
  return frame(readings(fl, 90, true), cue, 'pop-toss');
};
export const toss = {
  tRel: TOSS_REL, tHold: 2, frame: tossFrame, symbols: tossSymbols,
  releaseFrame: (t: number) => ccrpFrame(tossPath, TOSS_REL, t, 90, true),
  away: away(tossPath, TOSS_REL, SLICK, 90, true, 3, 30),
  start: () => readings(tossPath(-TOSS_RUN), 90, true),
};
const inMode = (f: Frame, mode: string): Frame => ({ ...f, x: { ...f.x, 'hud.master-mode': mode } });
export const studyView = (vip = false) => inMode(studyFrame(vip), vip ? 'vipcrp' : 'vrpcrp');
export const overflyView = (designated: boolean) => inMode(overflyFrame(designated), 'vrpcrp');
export type { Keys };
