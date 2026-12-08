/**
 * The F-16C autopilot procedure's flight, sampled by time for the HUD and the EHSI: level at 20,000 ft, a heading
 * capture, two steerpoint captures, then hand-flown bank and pitch changes taken over by the attitude hold modes.
 *
 * The bank limit of 30° is the autopilot's (guide p. 131). The rest is an illustration, not the sim's flight model:
 * roll and pitch rates, how a turn eases out, the speed lost in the climb and the steerpoints' places.
 */
const RAD = Math.PI / 180, G = 32.17, NM = 6076.12, DT = 0.1;
const ROLL_RATE = 10, PITCH_RATE = 1.5, TERRAIN = 1500, COURSE = 90;
export const AOA = 3, BANK_LIMIT = 30;

/** East and north of the start, NM. */
export const STEERPOINTS = { 2: [40, 0], 3: [30, 25] } as const;
export type Steerpoint = keyof typeof STEERPOINTS;

export interface State {
  x: number; y: number; hdg: number;
  /** Right wing down positive. */
  roll: number;
  /** Climb angle of the flight path (°). */
  gamma: number;
  alt: number; kt: number;
}
export interface Leg { secs: number; at(t: number): State; end: State }

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const toward = (from: number, to: number, step: number) => from + clamp(to - from, -step, step);
const compass = (d: number) => ((d % 360) + 360) % 360;
/** The shorter way round from `from` to `to`, right positive. */
export const turnBy = (from: number, to: number) => compass(to - from + 180) - 180;
export const bearingTo = (s: State, n: Steerpoint) => {
  const [x, y] = STEERPOINTS[n];
  return { brg: compass(Math.atan2(x - s.x, y - s.y) / RAD), nm: Math.hypot(x - s.x, y - s.y) };
};

type Command = (s: State) => { bank: number; gamma?: number };

function step(s: State, c: ReturnType<Command>): State {
  const roll = toward(s.roll, c.bank, ROLL_RATE * DT), gamma = toward(s.gamma, c.gamma ?? s.gamma, PITCH_RATE * DT);
  const tas = s.kt * 1.33 * (NM / 3600);
  const hdg = compass(s.hdg + ((G * Math.tan(roll * RAD)) / tas / RAD) * DT);
  const ground = (tas / NM) * DT;
  return {
    x: s.x + Math.sin(hdg * RAD) * ground, y: s.y + Math.cos(hdg * RAD) * ground, hdg, roll, gamma,
    alt: s.alt + tas * Math.sin(gamma * RAD) * DT, kt: s.kt - (gamma / 5) * 0.5 * DT,
  };
}

function fly(start: State, command: Command, until: (s: State, t: number) => boolean): Leg {
  const frames = [start];
  for (let t = 0; !until(frames[frames.length - 1], t) && t < 300; t += DT) frames.push(step(frames[frames.length - 1], command(frames[frames.length - 1])));
  const secs = +((frames.length - 1) * DT).toFixed(1);
  return { secs, end: frames[frames.length - 1], at: t => frames[clamp(Math.round(t / DT), 0, frames.length - 1)] };
}

const capture = (start: State, heading: (s: State) => number): Leg => {
  const leg = fly(start, s => ({ bank: clamp(turnBy(s.hdg, heading(s)) * 3, -BANK_LIMIT, BANK_LIMIT) }),
    (s, t) => t > 1 && Math.abs(turnBy(s.hdg, heading(s))) < 0.3 && Math.abs(s.roll) < 1);
  Object.assign(leg.end, { roll: 0, hdg: Math.round(heading(leg.end) * 10) / 10 });
  return leg;
};
const timed = (start: State, secs: number, bank: number, gamma?: number) => fly(start, () => ({ bank, gamma }), (_, t) => t >= secs - DT / 2);

export const START: State = { x: 0, y: 0, hdg: 90, roll: 0, gamma: 0, alt: 20000, kt: 350 };
export const HEADING_SET = 120;

const heading = capture(START, () => HEADING_SET);
const steer2 = capture(heading.end, s => bearingTo(s, 2).brg);
const steer3 = capture(steer2.end, s => bearingTo(s, 3).brg);
const bankByHand = timed(steer3.end, 4, 20);
const holdBank = timed(bankByHand.end, 20, 20);
const climbByHand = timed(holdBank.end, 5, 0, 5);
const climb = timed(climbByHand.end, 20, 0, 5);
const levelByHand = timed(climb.end, 5, 0, 0);

export const LEGS = { heading, steer2, steer3, bankByHand, holdBank, climbByHand, climb, levelByHand };

/** Where the HUD draws the steerpoint symbols (° right of and above the boresight), pinned at its edges. */
export function steerpointOnHud(s: State, n: Steerpoint) {
  const to = bearingTo(s, n);
  const az = turnBy(s.hdg, to.brg), el = -(AOA + s.gamma + Math.atan((s.alt - TERRAIN) / (to.nm * NM)) / RAD);
  const shown = { az: +clamp(az, -6, 6).toFixed(1), el: +clamp(el, -13, 0).toFixed(1) };
  return { ...shown, outside: Math.abs(az) > 6 || el < -13 };
}

export function autopilotReadings(s: State, steerpoint: Steerpoint): Record<string, number> {
  const to = bearingTo(s, steerpoint), off = turnBy(s.hdg, to.brg);
  const { az, el } = steerpointOnHud(s, steerpoint), g = 1 / Math.cos(s.roll * RAD);
  const hdg = Math.round(s.hdg) % 360;
  return {
    'hud.altitude': Math.round(s.alt / 10) * 10, 'hud.radar-alt': Math.round((s.alt - TERRAIN) / 10) * 10,
    'hud.velocity': Math.round(s.kt), 'hud.mach': +((s.kt / 350) * 0.76).toFixed(2), 'hud.heading': hdg || 360,
    'hud.roll': +s.roll.toFixed(1), 'hud.pitch': +(s.gamma + AOA).toFixed(1), 'hud.fpm-elevation': -AOA, 'hud.fpm-azimuth': 0,
    'hud.g': +g.toFixed(1), 'hud.max-g': 1.2,
    'hud.steerpoint': steerpoint, 'hud.steerpoint-azimuth': az, 'hud.steering-cue': az, 'hud.steering': Math.round(off),
    'hud.steerpoint-elevation': el,
    'hud.steerpoint-distance': Math.round(to.nm), 'hud.slant-range': +Math.hypot(to.nm, (s.alt - TERRAIN) / NM).toFixed(1), 'hud.ttg': Math.round((to.nm / (s.kt * 1.33)) * 3600),
    'ehsi.heading': hdg, 'ehsi.course': COURSE, 'ehsi.course-set': COURSE, 'ehsi.bearing': Math.round(to.brg) % 360, 'ehsi.range': +to.nm.toFixed(1),
    'ehsi.deviation': +clamp(turnBy(COURSE, to.brg) / 5, -2.5, 2.5).toFixed(2),
  };
}
