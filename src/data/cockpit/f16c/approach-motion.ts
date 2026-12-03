/**
 * The F-16C recoveries to Batumi's runway 13, sampled by time for the HUD, the EHSI, the AoA indexer, the pattern
 * diagram and the ground picture: a straight-in approach with a TACAN course intercept, the overhead pattern and a
 * night ILS approach. All three end in the same touchdown, roll-out and turn off.
 *
 * Fixed by the guide (pp. 150-153, 244-246): initial at 1,500 ft and 300 KCAS; level break of about 70° and 3 G;
 * downwind at 200-220 KCAS and 1,500 ft; base turn abeam the roll-out point, marker about 5° below the horizon,
 * 30-45° of bank, about 11° AoA; roll-out about 1 NM out and 300 ft up; 2.5° visual final at 11-13° AoA; ILS
 * localizer first, glideslope from below, decision height 200 ft; touchdown at 13° AoA or less; nose held up to about
 * 100 knots; nosewheel steering below 30 knots.
 *
 * An illustration, not the sim's numbers: the starting points and intercept angle, the speeds off final, the pattern's
 * width (including the easing out on downwind), the decelerations and the taxi speeds.
 */
export const FIELD = { elevation: 33, eye: 8.5, heading: 124, onSpeed: 145, lower: 100, nws: 30, aoa: 12, tacan: 4000, localizer: 9100 } as const;

const KT = 1.6878, RAD = Math.PI / 180, G = 32.17, NM = 6076.12;
const clamp = (x: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, x));
const smooth = (x: number) => { const c = clamp(x, 0, 1); return c * c * (3 - 2 * c); };
const toward = (from: number, to: number, step: number) => from + clamp(to - from, -step, step);

/** Runway frame: u feet along runway 13 from its threshold, v feet right of the centreline; headings right of the runway's. */
export interface Point { u: number; v: number; hdg: number; /** Radians turned per foot, right positive. */ curve: number }
interface Segment { length: number; turn: number }

/** The turn off onto a taxiway near the far end, from the airfield's map data (`airfield-plans/batumi.json`). */
export const EXIT: [number, number][] = [[6649, 0], [6717, -5], [6796, -52], [6852, -133], [6880, -174]];

const STEP = 10;
/** Rounds the corners of the map's turn off into one curve: from `from` on, near the exit, each point is averaged with its neighbours. */
function round(points: Point[], from: number) {
  const reach = 20, raw = points.map(p => [p.u, p.v]);
  for (let i = from; i < points.length; i++) {
    if (raw[i][0] < EXIT[0][0] - 300) continue;
    const n = Math.min(reach, i, points.length - 1 - i), span = raw.slice(i - n, i + n + 1);
    points[i].u = span.reduce((sum, p) => sum + p[0], 0) / span.length;
    points[i].v = span.reduce((sum, p) => sum + p[1], 0) / span.length;
  }
  for (let i = from; i < points.length - 1; i++) {
    const a = points[i], b = points[i + 1];
    if (a.u < EXIT[0][0] - 300) continue;
    const hdg = Math.atan2(b.v - a.v, b.u - a.u) / RAD;
    a.hdg = hdg + 360 * Math.round((points[i - 1].hdg - hdg) / 360);
  }
  points[points.length - 1].hdg = points[points.length - 2].hdg;
}
function track(start: { u: number; v: number; hdg: number }, segments: Segment[]) {
  const out: Point[] = [];
  let { u, v, hdg } = start;
  for (const seg of segments) {
    const n = Math.max(1, Math.round(seg.length / STEP)), ds = seg.length / n, dh = seg.turn / n;
    for (let i = 0; i < n; i++) {
      out.push({ u, v, hdg, curve: (dh * RAD) / ds });
      u += Math.cos((hdg + dh / 2) * RAD) * ds;
      v += Math.sin((hdg + dh / 2) * RAD) * ds;
      hdg += dh;
    }
  }
  // Down the runway to the turn off, then along the taxiway.
  const runway = out.length;
  // Carried on past the taxiway's end while rounding, so that the curve eases out there.
  const [a, b] = EXIT.slice(-2), on = 400 / Math.hypot(b[0] - a[0], b[1] - a[1]);
  const line: [number, number][] = [[u, 0], ...EXIT, [b[0] + (b[0] - a[0]) * on, b[1] + (b[1] - a[1]) * on]];
  for (let k = 1; k < line.length; k++) {
    const [a, b] = [line[k - 1], line[k]], len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const n = Math.max(1, Math.round(len / STEP)), head = Math.round(hdg / 360) * 360 + Math.atan2(b[1] - a[1], b[0] - a[0]) / RAD;
    for (let i = 0; i < n; i++) out.push({ u: a[0] + ((b[0] - a[0]) * i) / n, v: a[1] + ((b[1] - a[1]) * i) / n, hdg: head, curve: 0 });
  }
  round(out, runway);
  out.splice(-Math.round(400 / STEP));
  const dist = [0];
  for (let i = 1; i < out.length; i++) dist.push(dist[i - 1] + Math.hypot(out[i].u - out[i - 1].u, out[i].v - out[i - 1].v));
  return {
    length: dist[dist.length - 1],
    at(s: number): Point {
      let lo = 0, hi = dist.length - 1;
      while (hi - lo > 1) { const m = (lo + hi) >> 1; if (dist[m] <= s) lo = m; else hi = m; }
      const a = out[lo], b = out[hi], k = clamp((s - dist[lo]) / (dist[hi] - dist[lo] || 1), 0, 1);
      return { u: a.u + (b.u - a.u) * k, v: a.v + (b.v - a.v) * k, hdg: a.hdg + (b.hdg - a.hdg) * k, curve: a.curve };
    },
  };
}

export interface Frame {
  t: number;
  u: number;
  v: number;
  hdg: number;
  /** Bank, right wing down positive. */
  roll: number;
  /** KCAS. */
  kt: number;
  pitch: number;
  /** Climb angle of the flight path (°), negative descending. */
  gamma: number;
  aoa: number;
  /** Feet the main wheels are above the runway. */
  agl: number;
  /** The most load factor pulled so far. */
  maxG: number;
}

export type Moment = 'turn' | 'course' | 'glide' | 'dh' | 'breakStart' | 'breakEnd' | 'lead' | 'base' | 'rollout' | 'flare' | 'touch' | 'lower' | 'noseDown' | 'speedbrake' | 'nws' | 'corner' | 'end';

interface Profile {
  path: ReturnType<typeof track>;
  kt: number;
  agl: number;
  /** Distances along the path at which the moments of the lateral track come. */
  marks: Partial<Record<Moment, number>>;
  /** Target speed and the rate toward it (kt/s) while airborne. */
  speed(s: number): [number, number];
  /** The glide path flown down to the flare: its angle and where it meets the runway. */
  glide: { angle: number; aim: number };
  /** The descent angle the flare eases to (°). */
  sink?: number;
  /** The flare begins here. */
  flare(p: Point, agl: number): boolean;
  /** Heights flown by distance, in place of level flight, between two marks (into and round the final turn). */
  descent?: { from: number; to: number; height(k: number): number };
}

const DT = 0.02;
/** Seconds taken to ease from level flight into the descent on the glide path. */
const JOIN = 10;
function fly(pr: Profile) {
  const frames: Frame[] = [];
  const T = {} as Record<Moment, number>;
  const mark = (m: Moment, t: number) => { T[m] ??= t; };
  let s = 0, kt = pr.kt, agl = pr.agl, gamma = 0, roll = 0, maxG = 1, down = false, flareFrom = FIELD.aoa as number;
  const gsAt = (u: number) => (pr.glide.aim - u) * Math.tan(pr.glide.angle * RAD);
  for (let i = 0; i < 40000; i++) {
    const t = i * DT, p = pr.path.at(s);
    for (const [m, at] of Object.entries(pr.marks)) if (s >= at!) mark(m as Moment, t);
    if (!T.flare && T.glide !== undefined && pr.flare(p, agl)) { mark('flare', t); flareFrom = Math.min(13, (FIELD.aoa * (FIELD.onSpeed / kt) ** 2)); }
    const flaring = T.flare === undefined ? -1 : t - T.flare;
    // On the ground the jet taxis flat; in the air the bank is what holds the track's curve.
    const bank = down ? 0 : clamp(Math.atan(((kt * KT) ** 2 * p.curve) / G) / RAD, -75, 75);
    roll = toward(roll, bank, 40 * DT);
    let aoa = Math.min(13, (FIELD.aoa * (FIELD.onSpeed / kt) ** 2) / Math.cos(roll * RAD));
    let pitch = gamma + aoa;
    if (!down) {
      if (flaring >= 0) {
        const sink = pr.sink ?? 0.6;
        gamma = -sink - (pr.glide.angle - sink) * Math.exp(-flaring / 0.65);
        aoa = flareFrom + 0.5 * smooth(flaring / 1.5);
        pitch = gamma + aoa;
        if (agl <= 0) { down = true; mark('touch', t); }
      } else {
        const d = pr.descent;
        let want = 0;
        if (d && s >= d.from && s < d.to) {
          const k = (s - d.from) / (d.to - d.from);
          want = -Math.atan((d.height(k) - d.height(k + 0.001)) / (0.001 * (d.to - d.from))) / RAD;
        } else if (T.glide !== undefined || ((!d || s >= d.to) && gsAt(p.u) <= agl + (d ? 12 : (JOIN / 2) * kt * KT * Math.tan(pr.glide.angle * RAD)))) {
          // From level flight the descent starts half the easing time before the path is reached.
          mark('glide', t);
          const eased = d ? 1 : smooth((t - T.glide) / JOIN);
          // Follow the glide path, correcting what height is left over from joining it.
          want = -pr.glide.angle * eased - clamp((agl - gsAt(p.u)) / 120, -0.8, 0.8) * eased ** 2;
        }
        gamma = toward(gamma, want, 1.2 * DT);
        pitch = gamma + aoa;
        if (T.glide !== undefined && agl <= 200) mark('dh', t);
      }
    }
    let decel = 0;
    if (down) {
      agl = 0; gamma = 0; roll = 0;
      if (T.lower === undefined && kt <= FIELD.lower) mark('lower', t);
      if (T.lower !== undefined && T.noseDown === undefined && t >= T.lower + 3) { mark('noseDown', t); T.speedbrake = t + 3; }
      if (kt <= FIELD.nws) mark('nws', t);
      pitch = 11.9 + 0.6 * (1 - smooth((t - T.touch) / 1.5));
      if (T.lower !== undefined) pitch = 11.9 - 11.4 * smooth((t - T.lower) / 3);
      aoa = pitch;
      decel = T.lower === undefined ? 4.5 : T.noseDown === undefined ? 3 : t < T.speedbrake ? 5 : 7;
      if (T.nws !== undefined) {
        // Roll on to the turn off, slowing for the corner.
        const target = p.u > EXIT[0][0] - 700 ? 10 : 25;
        decel = clamp(kt - target, -2, 3);
        if (p.u >= EXIT[0][0] - 250) mark('corner', t);
      }
    } else if (flaring >= 0) decel = 2.5;
    maxG = Math.max(maxG, 1 / Math.cos(roll * RAD));
    frames.push({ t, u: p.u, v: p.v, hdg: p.hdg, roll, kt, pitch, gamma, aoa, agl: Math.max(0, agl), maxG });
    if (s >= pr.path.length - 1) { mark('end', t); break; }
    if (down || flaring >= 0) kt -= decel * DT;
    else { const [target, rate] = pr.speed(s); kt = toward(kt, target, rate * DT); }
    const ds = kt * KT * Math.cos(gamma * RAD) * DT;
    s += ds;
    if (!down) agl += kt * KT * Math.sin(gamma * RAD) * DT;
  }
  return {
    T, frames,
    /** The jet `t` seconds into the recovery. */
    at(t: number): Frame {
      const f = clamp(t / DT, 0, frames.length - 1), i = Math.floor(f), k = f - i;
      const a = frames[i], b = frames[Math.min(frames.length - 1, i + 1)];
      const m = (x: number, y: number) => x + (y - x) * k;
      return { t, u: m(a.u, b.u), v: m(a.v, b.v), hdg: m(a.hdg, b.hdg), roll: m(a.roll, b.roll), kt: m(a.kt, b.kt), pitch: m(a.pitch, b.pitch), gamma: m(a.gamma, b.gamma), aoa: m(a.aoa, b.aoa), agl: m(a.agl, b.agl), maxG: m(a.maxG, b.maxG) };
    },
  };
}
export type Flight = ReturnType<typeof fly>;

/** From right of the extended centreline on a heading 30° left of the runway's, turning onto it and running in. */
function intercept(o: { u: number; offset: number; kt: number; agl: number; glide: { angle: number; aim: number }; slow: number; sink?: number; flare: Profile['flare'] }) {
  const R = 9000, angle = 30, lead = (o.offset - R * (1 - Math.cos(angle * RAD))) / Math.sin(angle * RAD);
  const course = o.u + lead * Math.cos(angle * RAD) + R * Math.sin(angle * RAD), arc = R * angle * RAD;
  const path = track({ u: o.u, v: o.offset, hdg: -angle }, [{ length: lead, turn: 0 }, { length: arc, turn: angle }, { length: -course, turn: 0 }]);
  return fly({
    path, kt: o.kt, agl: o.agl, glide: o.glide, sink: o.sink, flare: o.flare,
    marks: { turn: lead, course: lead + arc },
    speed: s => (s < lead + arc ? [o.kt, 0] : [FIELD.onSpeed, o.slow]),
  });
}

const overrun = (p: Point) => p.u >= -210;

export const STRAIGHT_IN = intercept({ u: -72000, offset: 9000, kt: 250, agl: 1500, glide: { angle: 2.5, aim: 0 }, slow: 3, sink: 0.3, flare: overrun });
export const ILS = intercept({ u: -83000, offset: 9000, kt: 220, agl: 2000, glide: { angle: 3, aim: 1000 }, slow: 2, flare: (_p, agl) => agl <= 18 });

/** The overhead: initial up the runway, a right break over the touchdown point, downwind, and one turn from base to final. */
export const PATTERN_SHAPE = { start: -14000, breakAt: 500, breakR: 2850, finalR: 3480, rollout: -6871, lead: 3550 } as const;
export const PATTERN = (() => {
  const P = PATTERN_SHAPE, run = P.breakAt - P.start, half = Math.PI * P.breakR;
  // Downwind eases out in a shallow S from the break's width to the final turn's.
  const along = P.breakAt - P.rollout, wider = 2 * (P.finalR - P.breakR);
  const bend = 2 * Math.atan(wider / along), bendR = along / (2 * Math.sin(bend)), leg = bendR * bend;
  const turn = Math.PI * P.finalR;
  const path = track({ u: P.start, v: 0, hdg: 0 }, [
    { length: run, turn: 0 }, { length: half, turn: 180 },
    { length: leg, turn: -bend / RAD }, { length: leg, turn: bend / RAD },
    { length: turn, turn: 180 }, { length: -P.rollout, turn: 0 },
  ]);
  const base = run + half + 2 * leg, rollout = base + turn;
  const top = 1500, bottom = 330, from = base - P.lead;
  // The turn alone is too short to lose the height with the marker no more than 5° low, so the nose goes down
  // `lead` feet before it: lowered, held in a steady descent, then eased to the 2.5° path at the roll-out.
  const IN = 0.1, OUT = 0.07, end = Math.tan(2.5 * RAD) * (rollout - from);
  const steady = (top - bottom - (end * OUT) / 2) / (1 - IN / 2 - OUT / 2);
  const fallen = (k: number) => {
    if (k <= IN) return (steady * k * k) / (2 * IN);
    const held = steady * (IN / 2 + Math.min(k, 1 - OUT) - IN);
    const x = Math.max(0, Math.min(k, 1) - (1 - OUT));
    return held + steady * x + ((end - steady) * x * x) / (2 * OUT);
  };
  return fly({
    path, kt: 300, agl: top, glide: { angle: 2.5, aim: 0 }, flare: overrun,
    marks: { breakStart: run, breakEnd: run + half, lead: from, base, rollout },
    // The speed holds for the first 900 ft of downwind, while the gear comes down.
    // 150.5 knots puts the angle of attack just over 11° wings level and under 13° at the turn's 30° of bank.
    speed: s => (s < run ? [300, 0] : s < run + half + 900 ? [205, 4.6] : s < rollout ? [150.5, 7] : [FIELD.onSpeed, 0.9]),
    descent: { from, to: rollout, height: k => top - fallen(k) },
  });
})();

/** The AoA indexer light for an angle of attack (guide p. 44). */
export const indexerLight = (aoa: number) => (aoa >= 14 ? 'high' : aoa > 11 ? 'optimal' : 'low');

const wrap = (d: number) => ((((d + 180) % 360) + 360) % 360) - 180;
const compass = (rel: number) => Math.round((((FIELD.heading + rel) % 360) + 360) % 360);

/** The HUD readings for a frame. Velocity reads 0 below the scale's 60 kt. The steerpoint is on the field. */
export function approachHud(f: Frame) {
  const du = FIELD.tacan - f.u, range = Math.hypot(du, f.v);
  const az = wrap(Math.atan2(-f.v, du) / RAD - f.hdg);
  // Past the field the diamond holds at the edge of its travel.
  const shown = +clamp(az, -15, 15).toFixed(1);
  return {
    'hud.velocity': f.kt < 60 ? 0 : Math.round(f.kt),
    'hud.mach': +(f.kt / 661.5).toFixed(2),
    'hud.altitude': Math.round((FIELD.elevation + f.agl) / 10) * 10,
    'hud.radar-alt': Math.round(f.agl / 10) * 10,
    'hud.heading': compass(f.hdg) || 360,
    'hud.pitch': +f.pitch.toFixed(2),
    'hud.fpm-elevation': +(f.gamma - f.pitch).toFixed(2),
    'hud.fpm-azimuth': 0,
    'hud.aoa': +f.aoa.toFixed(2),
    'hud.roll': +f.roll.toFixed(1),
    'hud.g': +(1 / Math.cos(f.roll * RAD)).toFixed(1),
    'hud.max-g': +f.maxG.toFixed(1),
    'hud.steerpoint-azimuth': shown,
    'hud.steerpoint-elevation': +clamp(-Math.atan2(f.agl, range) / RAD - f.pitch, -25, 10).toFixed(1),
    'hud.steering-cue': +clamp(az, -10, 10).toFixed(1),
    'hud.steering': Math.round(az),
    'hud.steerpoint-distance': Math.round(range / NM),
    'hud.slant-range': +(range / NM).toFixed(1),
    'hud.steerpoint': 1,
    'hud.ttg': Math.round((range / NM / Math.max(f.kt, 150)) * 3600),
  };
}

/** Degrees the jet is right of the line to a point on the centreline. */
const offCourse = (f: Frame, to: number) => Math.atan2(f.v, Math.max(1000, to - f.u)) / RAD;

/** The EHSI in TCN mode (dots 5°) or with the localizer in a PLS mode (dots 1.25°), the course set to the runway's. */
export function approachEhsi(f: Frame, source: 'tacan' | 'ils') {
  const du = FIELD.tacan - f.u, range = Math.hypot(du, f.v);
  const dots = source === 'ils' ? -offCourse(f, FIELD.localizer) / 1.25 : -offCourse(f, FIELD.tacan) / 5;
  return {
    'ehsi.heading': compass(f.hdg),
    'ehsi.heading-set': FIELD.heading,
    'ehsi.course': FIELD.heading,
    'ehsi.course-set': FIELD.heading,
    'ehsi.bearing': compass(Math.atan2(-f.v, du) / RAD),
    'ehsi.deviation': +clamp(dots, -2.5, 2.5).toFixed(2),
    'ehsi.range': +(range / NM).toFixed(1),
  };
}

/**
 * The ILS symbols, in degrees of the HUD about the flight path marker. The guide gives their sense (p. 248) and no
 * scale, so how far they move and how early the circle calls a turn are illustrations. The circle stands off by the
 * bank still to be put on (`bank` is the bank wanted). Without the glideslope it steers left and right only.
 */
export function ilsHud(f: Frame, glideslope: boolean, bank: number) {
  const side = offCourse(f, FIELD.localizer);
  const above = Math.atan2(f.agl, Math.max(500, ILS_AIM - f.u)) / RAD - 3;
  // Level from below until the glideslope bar is nearly on the marker, then down to hold it.
  const climb = above > 0 ? -3 - above * 2 : -3 * clamp(1 + above / 0.15, 0, 1);
  return {
    'hud.ils-localizer': +clamp(-side * 1.2, -2.5, 2.5).toFixed(2),
    'hud.ils-glideslope': +clamp(-above * 3, -3, 3).toFixed(2),
    'hud.ils-steer-x': +clamp((bank - f.roll) / 10, -3, 3).toFixed(2),
    'hud.ils-steer-y': glideslope ? +clamp((climb - f.gamma) * 0.8, -3, 3).toFixed(2) : 0,
  };
}
const ILS_AIM = 1000;

/** The boresight's line of sight for the ground behind the HUD: in a bank, the angle of attack swings the nose toward the turn. */
export const sight = (f: Frame) => ({
  u: f.u, v: f.v, eye: FIELD.eye + f.agl, roll: f.roll,
  pitch: f.gamma + (f.pitch - f.gamma) * Math.cos(f.roll * RAD),
  hdg: f.hdg + (f.pitch - f.gamma) * Math.sin(f.roll * RAD),
});
