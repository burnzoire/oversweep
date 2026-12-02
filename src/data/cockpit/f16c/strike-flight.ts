/**
 * A flight path for the unguided bomb procedures: the jet's position, heading, climb angle and bank at any time, a
 * bomb's fall from it, and the ground point where the bomb would land. World frame: feet, the target at the origin,
 * x to the right of the approach and y along it (the approach runs toward +y), heights above the ground. Headings are
 * degrees right of the approach. All of it is illustrative: a point-mass jet at constant speed turning at the bank it
 * is given, and a bomb that falls in a vacuum with its range cut by a drag factor.
 */
export const G = 32.2;
export const AOA = 3.74;
export const FPS_PER_KT = 1.68781;
const RAD = Math.PI / 180;

export interface Fl { x: number; y: number; h: number; hdg: number; gam: number; roll: number; v: number }
export type Keys = [number, number][];

/** Piecewise-linear value of `keys` (time, value) at `t`, flat outside them. */
export const ramp = (keys: Keys, t: number) => {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) {
    if (t <= keys[i][0]) { const [t0, a] = keys[i - 1], [t1, b] = keys[i]; return a + (b - a) * (t - t0) / (t1 - t0); }
  }
  return keys[keys.length - 1][1];
};

export interface Plan { start: Fl; /** Climb angle and bank by time from the start, in degrees. */ gam?: Keys; roll?: Keys }
const STEP = 0.05, SPAN = 80;

/** The path as a function of time; before time 0 the jet is on its starting heading, level, the same speed. */
export function makePath(plan: Plan): (t: number) => Fl {
  const states: Fl[] = [{ ...plan.start }];
  for (let i = 1; i <= SPAN / STEP; i++) {
    const p = states[i - 1], t = (i - 1) * STEP;
    const gam = plan.gam ? ramp(plan.gam, t) : p.gam, roll = plan.roll ? ramp(plan.roll, t) : p.roll;
    const hdg = p.hdg + (Math.abs(roll) <= 60 ? ((G * Math.tan(roll * RAD)) / p.v) * STEP / RAD : 0);
    const vh = p.v * Math.cos(gam * RAD), mid = (p.hdg + hdg) / 2 * RAD;
    states.push({ x: p.x + vh * Math.sin(mid) * STEP, y: p.y + vh * Math.cos(mid) * STEP, h: p.h + p.v * Math.sin(gam * RAD) * STEP, hdg, gam, roll, v: p.v });
  }
  return t => {
    if (t < 0) {
      const s = states[0], k = -t * s.v * Math.cos(s.gam * RAD), a = s.hdg * RAD;
      return { ...s, x: s.x - k * Math.sin(a), y: s.y - k * Math.cos(a), h: s.h - s.v * Math.sin(s.gam * RAD) * -t };
    }
    const f = Math.min(t / STEP, states.length - 1), i = Math.floor(f), a = states[i], b = states[Math.min(i + 1, states.length - 1)], k = f - i;
    const m = (p: number, q: number) => p + (q - p) * k;
    return { x: m(a.x, b.x), y: m(a.y, b.y), h: m(a.h, b.h), hdg: m(a.hdg, b.hdg), gam: m(a.gam, b.gam), roll: m(a.roll, b.roll), v: a.v };
  };
}

/** A bomb let go from `f`: its fall time and the ground distance it covers along the heading (`drag` is the share of the vacuum range it keeps). */
export function bomb(f: Fl, drag: number) {
  const vz = f.v * Math.sin(f.gam * RAD), vh = f.v * Math.cos(f.gam * RAD);
  const t = (vz + Math.sqrt(vz * vz + 2 * G * Math.max(f.h, 0))) / G;
  return { t, range: vh * t * drag, vz, vh };
}
/** Where the bomb lands if let go now. */
export function impact(f: Fl, drag: number): [number, number] {
  const { range } = bomb(f, drag), a = f.hdg * RAD;
  return [f.x + range * Math.sin(a), f.y + range * Math.cos(a)];
}
/** A bomb in flight `t` seconds after it left `f`: position, with its path scaled to land where `impact` says. */
export function bombAt(f: Fl, drag: number, t: number): [number, number, number] | undefined {
  const b = bomb(f, drag);
  if (t < 0 || t > b.t) return undefined;
  const a = f.hdg * RAD, run = (b.range / b.t) * t;
  return [f.x + run * Math.sin(a), f.y + run * Math.cos(a), f.h + b.vz * t - (G / 2) * t * t];
}
/** Ground distance from the jet to a point. */
export const ground = (f: Fl, [px, py]: [number, number] = [0, 0]) => Math.hypot(px - f.x, py - f.y);

/**
 * Move the start back or forward along the approach (`y`) until the bomb let go at `tRel` seconds lands on the target.
 * `plan.start.y` is the first guess's sign: the start must be short of the target.
 */
export function solveStart(plan: Plan, tRel: number, drag: number, target: [number, number] = [0, 0]): Plan {
  const miss = (y: number) => {
    const f = makePath({ ...plan, start: { ...plan.start, y } })(tRel), [ix, iy] = impact(f, drag);
    return (iy - target[1]) * Math.cos(f.hdg * RAD) + (ix - target[0]) * Math.sin(f.hdg * RAD);
  };
  let lo = -90000, hi = 0;
  for (let i = 0; i < 40; i++) { const mid = (lo + hi) / 2; if (miss(mid) < 0) lo = mid; else hi = mid; }
  return { ...plan, start: { ...plan.start, y: (lo + hi) / 2 } };
}
/** The path's `tRel`, as a path whose clock starts at the release (a pull away). */
export const fromRelease = (path: (t: number) => Fl, tRel: number, gam: Keys, roll: Keys): (t: number) => Fl => makePath({ start: path(tRel), gam, roll });
